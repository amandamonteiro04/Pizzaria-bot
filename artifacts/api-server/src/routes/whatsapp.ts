import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getOrCreateSession, updateSession, resetSession, getAllSessions } from "../lib/whatsapp-sessions";
import { processMessage } from "../lib/ai-agent";
import { calculateDeliveryFee } from "../lib/delivery";
import { printOrder } from "../lib/thermal-printer";
import { MENU } from "../lib/menu";
import type { OrderItem } from "@workspace/db";

const router = Router();

router.post("/whatsapp/webhook", async (req, res) => {
  const { phone, message, name } = req.body as { phone: string; message: string; name?: string };

  if (!phone || !message) {
    res.status(400).json({ error: "phone and message are required" });
    return;
  }

  const session = getOrCreateSession(phone);

  if (message.toLowerCase() === "cancelar" || message.toLowerCase() === "cancel") {
    resetSession(phone);
    res.json({ reply: "Pedido cancelado. Quando quiser fazer um novo pedido, é só mandar mensagem! 😊" });
    return;
  }

  if (message.toLowerCase() === "novo" || message.toLowerCase() === "novo pedido") {
    resetSession(phone);
    const freshSession = getOrCreateSession(phone);
    const response = await processMessage(freshSession, "Olá, quero fazer um pedido", undefined);
    updateSession(phone, { history: [...freshSession.history, { role: "user", content: "Olá" }, { role: "assistant", content: response.message }] });
    res.json({ reply: response.message });
    return;
  }

  let contextInfo = "";
  if (session.items.length > 0) {
    const itemsList = session.items.map(i => `${i.quantity}x ${i.name} (${i.modifications?.join(", ") || "padrão"}) = R$${((i.unitPrice * i.quantity) / 100).toFixed(2)}`).join("\n");
    contextInfo += `Itens no pedido:\n${itemsList}\nSubtotal: R$${(session.subtotal / 100).toFixed(2)}`;
  }
  if (session.customerName) contextInfo += `\nNome do cliente: ${session.customerName}`;
  if (session.address) contextInfo += `\nEndereço: ${session.address}\nTaxa de entrega: R$${(session.deliveryFee / 100).toFixed(2)}`;
  if (session.state) contextInfo += `\nEstado da conversa: ${session.state}`;

  const agentResponse = await processMessage(session, message, contextInfo || undefined);
  const { extractedData } = agentResponse;

  let updatedItems = [...session.items];
  let subtotal = session.subtotal;

  if (extractedData.items && extractedData.items.length > 0) {
    for (const extracted of extractedData.items) {
      const menuItem = MENU.find(m =>
        m.name.toLowerCase().includes(extracted.name.toLowerCase()) ||
        extracted.name.toLowerCase().includes(m.name.toLowerCase()) ||
        m.id.toLowerCase().includes(extracted.name.toLowerCase().replace(/\s+/g, "-"))
      );

      if (menuItem) {
        const existingIndex = updatedItems.findIndex(i => i.name === menuItem.name);
        const orderItem: OrderItem = {
          name: menuItem.name,
          quantity: extracted.quantity || 1,
          unitPrice: menuItem.price,
          modifications: extracted.modifications || [],
          notes: extracted.notes,
        };

        if (existingIndex >= 0 && (!extracted.modifications || extracted.modifications.length === 0)) {
          updatedItems[existingIndex] = {
            ...updatedItems[existingIndex],
            quantity: (updatedItems[existingIndex].quantity || 1) + (extracted.quantity || 1),
          };
        } else {
          updatedItems.push(orderItem);
        }
      }
    }

    subtotal = updatedItems.reduce((sum, item) => sum + (item.unitPrice * (item.quantity || 1)), 0);
    updateSession(phone, { items: updatedItems, subtotal });
  }

  if (extractedData.customerName && !session.customerName) {
    updateSession(phone, { customerName: extractedData.customerName });
  }

  let currentDeliveryFee = session.deliveryFee;
  let currentTotal = session.total;

  if (extractedData.address && !session.address) {
    const deliveryInfo = await calculateDeliveryFee(extractedData.address);
    if (deliveryInfo.valid) {
      currentDeliveryFee = deliveryInfo.fee;
      currentTotal = subtotal + currentDeliveryFee;
      updateSession(phone, {
        address: extractedData.address,
        deliveryFee: currentDeliveryFee,
        total: currentTotal,
      });
      contextInfo += `\nTaxa de entrega calculada: ${deliveryInfo.feeText} (${deliveryInfo.distanceKm.toFixed(1)} km)`;
    }
  }

  if (extractedData.paymentMethod) {
    updateSession(phone, { paymentMethod: extractedData.paymentMethod });
  }

  if (extractedData.orderConfirmed && session.items.length > 0) {
    const currentSession = getOrCreateSession(phone);
    const finalTotal = currentSession.subtotal + currentSession.deliveryFee;
    updateSession(phone, { total: finalTotal, state: "confirmed" });

    try {
      const [savedOrder] = await db.insert(ordersTable).values({
        sessionId: phone,
        customerName: currentSession.customerName,
        customerPhone: phone,
        address: currentSession.address,
        items: currentSession.items,
        subtotal: currentSession.subtotal,
        deliveryFee: currentSession.deliveryFee,
        total: finalTotal,
        paymentMethod: currentSession.paymentMethod,
        status: "confirmed",
      }).returning();

      if (savedOrder) {
        updateSession(phone, { orderId: savedOrder.id, state: "done" });

        const printResult = await printOrder({
          id: savedOrder.id,
          customerName: currentSession.customerName,
          customerPhone: phone,
          address: currentSession.address,
          items: currentSession.items,
          subtotal: currentSession.subtotal,
          deliveryFee: currentSession.deliveryFee,
          total: finalTotal,
          paymentMethod: currentSession.paymentMethod,
          notes: null,
          createdAt: new Date(),
        });

        req.log.info({ orderId: savedOrder.id, printed: printResult.success }, "Order saved and printed");
      }
    } catch (err) {
      req.log.error({ err }, "Error saving/printing order");
    }
  }

  const updatedHistory = [
    ...session.history,
    { role: "user" as const, content: message },
    { role: "assistant" as const, content: agentResponse.message },
  ];
  updateSession(phone, { history: updatedHistory.slice(-40) });

  res.json({ reply: agentResponse.message });
});

router.get("/whatsapp/orders", async (req, res) => {
  const orders = await db.select().from(ordersTable).orderBy(ordersTable.createdAt);
  res.json({ orders });
});

router.get("/whatsapp/sessions", (req, res) => {
  const sessions = getAllSessions().map(s => ({
    phone: s.phone,
    state: s.state,
    customerName: s.customerName,
    itemCount: s.items.length,
    total: s.total,
    updatedAt: s.updatedAt,
  }));
  res.json({ sessions });
});

router.post("/whatsapp/orders/:id/print", async (req, res) => {
  const id = parseInt(req.params["id"] ?? "0");
  const orders = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
  const order = orders[0];

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const printResult = await printOrder({
    id: order.id,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    address: order.address,
    items: (order.items as OrderItem[]) || [],
    subtotal: order.subtotal ?? 0,
    deliveryFee: order.deliveryFee ?? 0,
    total: order.total ?? 0,
    paymentMethod: order.paymentMethod,
    notes: order.notes,
    createdAt: order.createdAt,
  });

  res.json(printResult);
});

router.delete("/whatsapp/sessions/:phone", (req, res) => {
  const phone = req.params["phone"] ?? "";
  resetSession(phone);
  res.json({ success: true, message: "Session reset" });
});

export default router;

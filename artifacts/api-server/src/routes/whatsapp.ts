import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getOrCreateSession, updateSession, resetSession, getAllSessions } from "../lib/whatsapp-sessions";
import { processMessage } from "../lib/ai-agent";
import { calculateDeliveryFee } from "../lib/delivery";
import { printOrder } from "../lib/thermal-printer";
import { MENU } from "../lib/menu";
import type { MenuItem } from "../lib/menu";
import type { OrderItem } from "@workspace/db";

const router = Router();

// Maps common ambiguous spoken names to specific menu IDs
const NAME_TO_ID: Record<string, string> = {
  "mussarela": "pizza-mussarela",
  "pizza mussarela": "pizza-mussarela",
  "calabresa": "pizza-calabresa-1",
  "pizza calabresa": "pizza-calabresa-1",
  "frango": "pizza-frango-1",
  "pizza frango": "pizza-frango-1",
  "frango com catupiry": "pizza-frango-2",
  "frango catupiry": "pizza-frango-2",
  "frango com mussarela": "pizza-frango-3",
  "atum": "pizza-atum-1",
  "pizza atum": "pizza-atum-1",
  "sardinha": "pizza-sardinha-1",
  "pizza sardinha": "pizza-sardinha-1",
  "lombo": "pizza-lombo-1",
  "pizza lombo": "pizza-lombo-1",
  "rucula": "pizza-rucula-1",
  "rúcula": "pizza-rucula-1",
  "pizza rúcula": "pizza-rucula-1",
  "camarão": "pizza-camarao-1",
  "pizza camarao": "pizza-camarao-1",
  "bacalhau": "pizza-bacalhau-1",
  "pizza bacalhau": "pizza-bacalhau-1",
};

function findMenuItem(extractedId: string | undefined, extractedName: string, modifications: string[]): MenuItem | undefined {
  // 1. Use extracted ID if provided and valid
  if (extractedId) {
    const byId = MENU.find(m => m.id === extractedId);
    if (byId) return byId;
  }

  const nameLower = extractedName.toLowerCase().trim();

  // 2. Check explicit name→ID map (handles common ambiguous cases)
  const mappedId = NAME_TO_ID[nameLower];
  if (mappedId) {
    const mapped = MENU.find(m => m.id === mappedId);
    if (mapped) return mapped;
  }

  // 3. Check if modifications hint at a specific variant
  const hasCatupiry = modifications.some(m => m.toLowerCase().includes("catupiry"));
  const hasMussarela = modifications.some(m => m.toLowerCase().includes("mussarela"));

  if (nameLower.includes("frango") && hasCatupiry) {
    const m = MENU.find(m => m.id === "pizza-frango-2");
    if (m) return m;
  }
  if (nameLower.includes("frango") && hasMussarela) {
    const m = MENU.find(m => m.id === "pizza-frango-3");
    if (m) return m;
  }

  // 4. Exact name match (case-insensitive)
  const exact = MENU.find(m => m.name.toLowerCase() === nameLower);
  if (exact) return exact;

  // 5. Exact name match without accent / special chars
  const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const exactNorm = MENU.find(m => normalize(m.name) === normalize(nameLower));
  if (exactNorm) return exactNorm;

  // 6. The name starts with the extracted name — pick shortest match (most basic)
  const startMatches = MENU.filter(m => normalize(m.name).startsWith(normalize(nameLower)));
  if (startMatches.length > 0) {
    startMatches.sort((a, b) => a.name.length - b.name.length);
    return startMatches[0];
  }

  // 7. The extracted name contains the menu name — pick shortest (most basic)
  const containsMatches = MENU.filter(m => normalize(nameLower).includes(normalize(m.name)) || normalize(m.name).includes(normalize(nameLower)));
  if (containsMatches.length > 0) {
    containsMatches.sort((a, b) => a.name.length - b.name.length);
    return containsMatches[0];
  }

  return undefined;
}

async function saveAndPrintOrder(phone: string, sessionPhone: string, log: (data: object, msg: string) => void) {
  const currentSession = getOrCreateSession(phone);
  if (currentSession.orderId) return; // Already saved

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
      await printOrder({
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
      log({ orderId: savedOrder.id }, "Order saved and printed");
    }
  } catch (err) {
    log({ err }, "Error saving/printing order");
  }
}

router.post("/whatsapp/webhook", async (req, res) => {
  const { phone, message } = req.body as { phone: string; message: string };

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
    const itemsList = session.items.map(i =>
      `${i.quantity}x ${i.name}${i.modifications?.length ? " (" + i.modifications.join(", ") + ")" : ""} = R$${((i.unitPrice * (i.quantity || 1)) / 100).toFixed(2)}`
    ).join("\n");
    contextInfo += `Itens no pedido:\n${itemsList}\nSubtotal: R$${(session.subtotal / 100).toFixed(2)}`;
  }
  if (session.customerName) contextInfo += `\nNome do cliente: ${session.customerName}`;
  if (session.address) {
    contextInfo += `\nEndereço: ${session.address}`;
    contextInfo += `\nTaxa de entrega: R$${(session.deliveryFee / 100).toFixed(2)}`;
    contextInfo += `\nTotal: R$${((session.subtotal + session.deliveryFee) / 100).toFixed(2)}`;
  }
  if (session.state) contextInfo += `\nEstado: ${session.state}`;

  // PRÉ-CALCULAR taxa de entrega ANTES de chamar a IA
  // Quando o cliente tem nome mas não tem endereço, a mensagem atual É o endereço
  let preCalculatedDelivery: { fee: number; feeText: string; distanceKm: number; address: string } | null = null;
  const isAddressStep = session.customerName && !session.address && session.items.length > 0 && session.state === "ask_address";
  if (isAddressStep) {
    const deliveryInfo = await calculateDeliveryFee(message);
    if (deliveryInfo.valid) {
      preCalculatedDelivery = {
        fee: deliveryInfo.fee,
        feeText: deliveryInfo.feeText,
        distanceKm: deliveryInfo.distanceKm,
        address: message,
      };
      const total = session.subtotal + deliveryInfo.fee;
      contextInfo += `\nEndereço: ${message}`;
      contextInfo += `\nTaxa de entrega calculada: ${deliveryInfo.feeText} (${deliveryInfo.distanceKm.toFixed(1)} km)`;
      contextInfo += `\nTotal do pedido: R$${(total / 100).toFixed(2).replace(".", ",")}`;
      contextInfo += `\n[OBRIGATÓRIO] Confirme o endereço, informe que o total é R$${(total / 100).toFixed(2).replace(".", ",")} e pergunte a forma de pagamento (dinheiro, cartão ou PIX).`;
    } else {
      contextInfo += `\n[SISTEMA] ${deliveryInfo.message}`;
    }
  }

  const agentResponse = await processMessage(session, message, contextInfo || undefined);
  const { extractedData } = agentResponse;

  // Process items
  let updatedItems = [...session.items];
  let subtotal = session.subtotal;

  if (extractedData.items && extractedData.items.length > 0) {
    for (const extracted of extractedData.items) {
      const menuItem = findMenuItem(extracted.id, extracted.name, extracted.modifications || []);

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

  // Process name — when name extracted, transition to ask_address state
  if (extractedData.customerName && !session.customerName) {
    updateSession(phone, { customerName: extractedData.customerName, state: "ask_address" });
  }

  // Apply pre-calculated delivery (from pre-calc step above, reliable)
  if (preCalculatedDelivery && !session.address) {
    updateSession(phone, {
      address: preCalculatedDelivery.address,
      deliveryFee: preCalculatedDelivery.fee,
      total: subtotal + preCalculatedDelivery.fee,
      state: "ask_payment",
    });
  } else if (extractedData.address && !session.address) {
    // Fallback: AI extracted an address (for cases not caught by pre-calc)
    const deliveryInfo = await calculateDeliveryFee(extractedData.address);
    if (deliveryInfo.valid) {
      updateSession(phone, {
        address: extractedData.address,
        deliveryFee: deliveryInfo.fee,
        total: subtotal + deliveryInfo.fee,
        state: "ask_payment",
      });
    }
  }

  // Process payment — save order when payment is confirmed (final step)
  if (extractedData.paymentMethod) {
    updateSession(phone, { paymentMethod: extractedData.paymentMethod, state: "ask_payment" });
    const currentSession = getOrCreateSession(phone);
    if (!currentSession.orderId && currentSession.items.length > 0 && currentSession.address) {
      await saveAndPrintOrder(phone, phone, (data, msg) => req.log.info(data, msg));
    }
  }

  // Infer state transitions from conversation context when not explicitly set
  const afterSession = getOrCreateSession(phone);
  if (afterSession.state === "greeting" && afterSession.items.length > 0) {
    updateSession(phone, { state: "taking_order" });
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

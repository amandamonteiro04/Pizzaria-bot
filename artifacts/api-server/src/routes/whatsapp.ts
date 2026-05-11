import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getOrCreateSession, updateSession, resetSession, getAllSessions, getSession } from "../lib/whatsapp-sessions";
import { processMessage } from "../lib/ai-agent";
import { calculateDeliveryFee } from "../lib/delivery";
import { printOrder } from "../lib/thermal-printer";
import { MENU, calculateAddonPrice } from "../lib/menu";
import type { MenuItem, AddonPortion } from "../lib/menu";
import type { OrderItem } from "@workspace/db";
import { getDeliveryTime } from "../lib/store-config";
import { sendTextMessage, isZapiConfigured } from "../lib/zapi";

const router = Router();

// --- Menu PDF helpers ---

function getServerBaseUrl(): string {
  const domain = process.env["REPLIT_DEV_DOMAIN"];
  if (domain) return `https://${domain}`;
  const port = process.env["PORT"] || "8080";
  return `http://localhost:${port}`;
}

type MenuRequest = "general" | "esfihas" | "sopas" | "beirutes" | null;

function detectMenuRequest(message: string): MenuRequest {
  const lower = message.toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // remove acentos

  // Só aciona se o cliente estiver pedindo o cardápio/menu explicitamente
  const hasMenu = /card[aã]pio|cardapio|menu|o que tem\??$|o que voces tem|o que voc[eê]s t[eê]m/.test(lower);
  if (!hasMenu) return null;

  if (/esfiha|esfira/.test(lower)) return "esfihas";
  if (/sopa|caldo/.test(lower)) return "sopas";
  if (/beirute/.test(lower)) return "beirutes";

  return "general";
}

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
  // esfihas doces genéricas — mapeadas para esfiha-doce (sabor fica em modifications)
  "esfiha de brigadeiro": "esfiha-doce",
  "esfiha brigadeiro": "esfiha-doce",
  "esfiha de beijinho": "esfiha-doce",
  "esfiha beijinho": "esfiha-doce",
  "esfiha de banana": "esfiha-doce",
  "esfiha de prestígio": "esfiha-doce",
  "esfiha prestigio": "esfiha-doce",
  "esfiha de mineirinha": "esfiha-doce",
  "esfiha de romeu e julieta": "esfiha-doce",
  "esfiha romeu e julieta": "esfiha-doce",
  "esfiha de mms": "esfiha-doce",
  "esfiha de bombom": "esfiha-doce",
  // esfihas doces com ID próprio (preço R$17)
  "esfiha de chocolate ao leite": "esfiha-chocolate-leite",
  "esfiha chocolate ao leite": "esfiha-chocolate-leite",
  "esfiha de chocolate com avela": "esfiha-chocolate-avela",
  "esfiha de chocolate com avelã": "esfiha-chocolate-avela",
  "esfiha chocolate com avelã": "esfiha-chocolate-avela",
  "esfiha de chocolate": "esfiha-chocolate-leite",
  "esfiha de pistache": "esfiha-pistache",
  "esfiha pistache": "esfiha-pistache",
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
  // (prevents charging the ingredient as a paid addon when it already defines the pizza variant)
  const hasCatupiry = modifications.some(m => m.toLowerCase().includes("catupiry"));
  const hasMussarela = modifications.some(m => m.toLowerCase().includes("mussarela"));
  const hasBufala = modifications.some(m => /b[uú]fala/i.test(m));

  // Variant table: base keyword → { catupiry, mussarela, bufala } IDs
  const VARIANT_MAP: Array<{ pattern: RegExp; catupiry?: string; mussarela?: string; bufala?: string }> = [
    { pattern: /frango/,           catupiry: "pizza-frango-2",      mussarela: "pizza-frango-3" },
    { pattern: /r[uú]cula/,        catupiry: "pizza-rucula-2",      mussarela: "pizza-rucula-1", bufala: "pizza-rucula-3" },
    { pattern: /calabresa/,        catupiry: "pizza-calabresa-4",   mussarela: "pizza-calabresa-2" },
    { pattern: /sardinha/,         catupiry: "pizza-sardinha-3",    mussarela: "pizza-sardinha-2" },
    { pattern: /lombo/,            catupiry: "pizza-lombo-3",       mussarela: "pizza-lombo-2" },
    { pattern: /atum/,             catupiry: "pizza-atum-3",        mussarela: "pizza-atum-4" },
    { pattern: /bacalhau/,         catupiry: "pizza-bacalhau-3",    mussarela: "pizza-bacalhau-2" },
    { pattern: /cama[rã]|camaro/,  catupiry: "pizza-camarao-3",     mussarela: "pizza-camarao-2" },
    { pattern: /palmito/,          catupiry: "pizza-palmito-2",     mussarela: "pizza-palmito-1" },
    { pattern: /brocolis|brócolis/,catupiry: "pizza-brocolis-2",    mussarela: "pizza-brocolis-1" },
    { pattern: /berinjela/,        catupiry: "pizza-berinjela-2",   mussarela: "pizza-berinjela-1" },
    { pattern: /escarola/,         catupiry: "pizza-escarola-2",    mussarela: "pizza-escarola-1" },
    { pattern: /milho/,            catupiry: "pizza-milho-2",       mussarela: "pizza-milho-1" },
    { pattern: /peito.de.peru|peru/,catupiry:"pizza-peito-peru-2",  mussarela: "pizza-peito-peru-1" },
    { pattern: /baiana/,           catupiry: "pizza-baiana-2",      mussarela: "pizza-baiana-1" },
    { pattern: /alho/,             catupiry: "pizza-alho-oleo-2",   mussarela: "pizza-alho-oleo-1" },
  ];

  for (const variant of VARIANT_MAP) {
    if (variant.pattern.test(nameLower)) {
      const targetId = hasBufala && variant.bufala ? variant.bufala
        : hasCatupiry && variant.catupiry ? variant.catupiry
        : hasMussarela && variant.mussarela ? variant.mussarela
        : null;
      if (targetId) {
        const m = MENU.find(m => m.id === targetId);
        if (m) return m;
      }
      break; // matched the base, no variant found — continue to name matching
    }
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

// ── Meio a meio helpers ───────────────────────────────────────────────────────

function parseMeioAMeioFlavors(notes: string): [string, string] | null {
  // Matches "MEIO A MEIO: Sabor1 / Sabor2"
  const m = notes.match(/meio a meio\s*:\s*(.+?)\s*\/\s*(.+)/i);
  if (m?.[1] && m?.[2]) return [m[1].trim(), m[2].trim()];
  return null;
}

function lookupMenuByName(name: string): MenuItem | undefined {
  const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  return (
    MENU.find(m => norm(m.name) === norm(name)) ??
    MENU.find(m => norm(name).includes(norm(m.name))) ??
    MENU.find(m => norm(m.name).includes(norm(name)))
  );
}

/**
 * When the AI (despite instructions) still returns TWO items for meio a meio,
 * detect the pair and merge them into ONE item at the higher price.
 * Also corrects the price when meio a meio uses only the first flavor's ID
 * but the second flavor is more expensive.
 */
function reconcileMeioAMeio(items: OrderItem[]): OrderItem[] {
  // --- Case A: two items both marked as half-pizza ---
  const isHalf = (item: OrderItem) => {
    const mods = (item.modifications || []).join(" ").toLowerCase();
    const notes = (item.notes || "").toLowerCase();
    return /\b(meio\s*a\s*meio|metade|1\/2)\b/.test(mods + " " + notes);
  };

  const halfItems = items.filter(isHalf);
  const rest = items.filter(i => !isHalf(i));

  if (halfItems.length === 2) {
    const [a, b] = halfItems;
    const primary   = a.unitPrice >= b.unitPrice ? a : b;
    const secondary = primary === a ? b : a;
    const cleanMods = [
      ...(primary.modifications   || []).filter(m => !/\b(meio|metade|1\/2)\b/i.test(m)),
      ...(secondary.modifications || []).filter(m => !/\b(meio|metade|1\/2)\b/i.test(m)),
    ].filter((v, i, arr) => arr.indexOf(v) === i);

    // Coleta observações do cliente de ambas as metades (excluindo o próprio identificador)
    const collectCustomerNotes = (item: OrderItem) => {
      const n = item.notes ?? "";
      return n.includes(" | ") ? n.split(" | ").slice(1).join(" | ").trim() : "";
    };
    const combinedCustomerNotes = [collectCustomerNotes(primary), collectCustomerNotes(secondary)]
      .filter(Boolean).join("; ");
    const mergedBaseNote = `Meio a meio: ${primary.name} + ${secondary.name}`;
    const mergedNote = [mergedBaseNote, combinedCustomerNotes].filter(Boolean).join(" | ");

    const merged: OrderItem = {
      name: `${primary.name} / ${secondary.name} (meio a meio)`,
      quantity: 1,
      unitPrice: primary.unitPrice,
      modifications: cleanMods,
      notes: mergedNote,
    };
    return [...rest, merged];
  }

  // --- Case B: ONE item already extracted as meio a meio by the AI ---
  // Ensure the price is the max of both halves.
  return items.map(item => {
    const isMeio = (item.modifications || []).some(m => /meio\s*a\s*meio/i.test(m))
      || /meio\s*a\s*meio/i.test(item.notes ?? "")
      || /meio\s*a\s*meio/i.test(item.name);
    if (!isMeio) return item;

    // Try to extract flavor names from notes OR from the item name itself
    const notes = item.notes ?? "";
    let flavors = parseMeioAMeioFlavors(notes);

    if (!flavors) {
      // Try to parse from name: "Sabor1 / Sabor2 (meio a meio)" or "Sabor1 / Sabor2"
      const nameMatch = item.name.match(/^(.+?)\s*\/\s*(.+?)(?:\s*\(meio\s*a\s*meio\))?$/i);
      if (nameMatch?.[1] && nameMatch?.[2]) {
        flavors = [
          nameMatch[1].replace(/^pizza\s+/i, "").trim(),
          nameMatch[2].replace(/^pizza\s+/i, "").replace(/\(meio\s*a\s*meio\)/i, "").trim(),
        ];
      }
    }

    if (!flavors) return item;

    const [f1, f2] = flavors;
    const m1 = lookupMenuByName(f1);
    const m2 = lookupMenuByName(f2);

    if (m1 && m2) {
      const higherPrice = Math.max(m1.price, m2.price);
      const higherItem  = m1.price >= m2.price ? m1 : m2;
      const lowerItem   = m1.price >= m2.price ? m2 : m1;

      const isBroto = (item.modifications || []).some(m => /\bbroto\b/i.test(m));
      const basePrice = isBroto
        ? Math.ceil(higherPrice * 0.75 / 100) * 100
        : higherPrice;

      // Preservar preço de adicionais já calculados (ex: cebola, catupiry extra)
      // Se o item já tem um preço maior que o base, a diferença são os adicionais — mantê-la.
      const addonSurcharge = Math.max(0, item.unitPrice - basePrice);
      const finalPrice = basePrice + addonSurcharge;

      // Preservar labels de adicionais nas modifications (ex: "com cebola")
      const baseMods = isBroto ? ["meio a meio", "broto"] : ["meio a meio"];
      const addonMods = (item.modifications || []).filter(
        m => !/\b(meio\s*a\s*meio|broto)\b/i.test(m)
      );
      const finalMods = [...baseMods, ...addonMods].filter(
        (v, i, arr) => arr.findIndex(x => x.toLowerCase() === v.toLowerCase()) === i
      );

      // Preserva observações do cliente (ex: "massa fina") que vêm depois do " | "
      const existingNote = item.notes ?? "";
      const baseNote = `Meio a meio: ${higherItem.name} + ${lowerItem.name}`;
      const customerNoteFromExisting = existingNote.includes(" | ")
        ? existingNote.split(" | ").slice(1).join(" | ").trim()
        : "";
      const preservedNote = [baseNote, customerNoteFromExisting].filter(Boolean).join(" | ");

      return {
        ...item,
        name: `${higherItem.name} / ${lowerItem.name} (meio a meio)`,
        unitPrice: finalPrice,
        modifications: finalMods,
        notes: preservedNote,
      };
    }

    return item;
  });
}

// ─────────────────────────────────────────────────────────────────────────────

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

// Fila de processamento por telefone — garante que mensagens do mesmo cliente
// sejam processadas em sequência, evitando condições de corrida.
const phoneQueues = new Map<string, Promise<unknown>>();

function enqueue<T>(phone: string, task: () => Promise<T>): Promise<T> {
  const prev = phoneQueues.get(phone) ?? Promise.resolve();
  const next = prev.then(task, task); // continua mesmo se a anterior falhou
  phoneQueues.set(phone, next.then(() => {}, () => {}));
  return next;
}

router.post("/whatsapp/webhook", (req, res) => {
  const { phone, message } = req.body as { phone: string; message: string };

  if (!phone || !message) {
    res.status(400).json({ error: "phone and message are required" });
    return;
  }

  // Detect if this is an internal call (from callInternalBot in zapi.ts)
  const isInternal = req.headers["x-source"] === "internal";

  // If called externally AND Z-API is configured, intercept res.json to also
  // send the reply back to the customer via Z-API send-text.
  // This handles the case where Z-API is configured to call this endpoint
  // directly instead of /api/zapi/webhook.
  if (!isInternal && isZapiConfigured()) {
    const originalJson = res.json.bind(res) as typeof res.json;
    (res.json as unknown as (body: unknown) => typeof res) = (data: unknown) => {
      const reply = (data as { reply?: string })?.reply?.trim();
      if (reply) {
        const cleanPhone = phone.replace(/@[a-z.]+$/i, ""); // strip @c.us if present
        sendTextMessage(cleanPhone, reply).catch((err: unknown) =>
          req.log.error({ err, phone: cleanPhone }, "Z-API: falha ao enviar resposta do webhook direto"),
        );
      }
      return originalJson(data);
    };
  }

  enqueue(phone, async () => {
    await handleWebhook(phone, message, req, res);
  }).catch(() => {
    if (!res.headersSent) res.status(500).json({ error: "Internal error" });
  });
});

// Palavras-chave que indicam que o cliente quer falar com um humano
const NEEDS_HUMAN_KEYWORDS = ["atendente", "falar com pessoa", "falar com alguém", "humano", "responsável", "dono", "quero falar com"];

async function handleWebhook(phone: string, message: string, req: import("express").Request, res: import("express").Response) {
  const session = getOrCreateSession(phone);

  // Sempre atualiza a última mensagem do cliente
  updateSession(phone, { lastCustomerMessage: message, lastMessageAt: new Date() });

  // Bot pausado (modo humano): apenas registra a mensagem, não responde
  if (session.botPaused) {
    updateSession(phone, {
      history: [...session.history, { role: "user", content: message }],
      needsHuman: true,
    });
    res.json({ reply: "" });
    return;
  }

  // Detecta pedido de atendente humano
  const msgLower = message.toLowerCase();
  const askedForHuman = NEEDS_HUMAN_KEYWORDS.some(kw => msgLower.includes(kw));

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

  // --- Menu PDF detection ---
  const menuRequest = detectMenuRequest(message);
  if (menuRequest) {
    const base = getServerBaseUrl();

    const menuMap: Record<Exclude<MenuRequest, null>, { file: string; filename: string; reply: string }> = {
      general:  { file: "cardapio.pdf",          filename: "Cardápio - La Piacenza.pdf",           reply: "Aqui está nosso cardápio completo! 😍 Quando quiser fazer o pedido, é só me chamar! 🍕" },
      esfihas:  { file: "cardapio-esfihas.pdf",  filename: "Cardápio de Esfihas - La Piacenza.pdf", reply: "Aqui está nosso cardápio de esfihas! 😍 Qualquer dúvida ou pra fazer o pedido, é só falar! 🥙" },
      sopas:    { file: "cardapio-sopas.pdf",    filename: "Cardápio de Sopas - La Piacenza.pdf",   reply: "Aqui está nosso cardápio de sopas! 🍲 Qualquer dúvida ou pra fazer o pedido, é só falar!" },
      beirutes: { file: "cardapio-beirutes.pdf", filename: "Cardápio de Beirutes - La Piacenza.pdf",reply: "Aqui está nosso cardápio de beirutes! 😋 Qualquer dúvida ou pra fazer o pedido, é só falar!" },
    };

    const { file, filename, reply: replyText } = menuMap[menuRequest];

    res.json({
      reply: replyText,
      mediaUrl: `${base}/public/pdfs/${file}`,
      mediaType: "document",
      mediaFilename: filename,
    });
    return;
  }

  // Time-of-day greeting hint for the AI
  const hourBRT = new Date().getUTCHours() - 3; // Brasília time (UTC-3)
  const period = hourBRT >= 5 && hourBRT < 12 ? "manhã"
    : hourBRT >= 12 && hourBRT < 18 ? "tarde"
    : "noite";
  let contextInfo = `Horário atual: boa ${period}. Previsão de entrega atual: ${getDeliveryTime()}.`;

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
    const sessionTotal = ((session.subtotal + session.deliveryFee) / 100).toFixed(2).replace(".", ",");
    contextInfo += `\nTOTAL DO PEDIDO (itens + entrega): R$${sessionTotal} — use ESTE valor ao mencionar o total, nunca só o subtotal.`;
  }
  if (session.state) contextInfo += `\nEstado: ${session.state}`;

  // PRÉ-CALCULAR taxa de entrega ANTES de chamar a IA
  // Condição: cliente tem nome, ainda não tem endereço, tem itens no pedido
  // e a mensagem parece um endereço (tem padrão de rua/bairro) OU o estado é ask_address
  const looksLikeAddress = (msg: string) => {
    const m = msg.toLowerCase();
    // Reject very short messages or messages that look like names/greetings
    if (m.length < 5 || /^(sim|não|nao|ok|oi|olá|ola|s|n)$/i.test(m.trim())) return false;
    // Matches street patterns or neighborhood/district patterns or just a standalone address word
    return /\b(rua|r\.|av\.|avenida|al\.|alameda|estrada|trav\.|travessa|vila|jardim|parque|bairro|centro|cidade)\b/i.test(msg)
      || session.state === "ask_address";
  };

  let preCalculatedDelivery: { fee: number; feeText: string; distanceKm: number; address: string } | null = null;
  const isAddressStep = session.customerName && !session.address && session.items.length > 0 && looksLikeAddress(message);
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
      const totalFmt = (total / 100).toFixed(2).replace(".", ",");
      contextInfo += `\nEndereço: ${message}`;
      contextInfo += `\nTaxa de entrega: ${deliveryInfo.feeText}`;
      contextInfo += `\nTOTAL DO PEDIDO (itens + entrega): R$${totalFmt}`;
      contextInfo += `\n[OBRIGATÓRIO] Use EXATAMENTE o valor R$${totalFmt} ao informar o total. NÃO use o subtotal dos itens. Confirme o endereço, diga "Total: R$${totalFmt}" e pergunte a forma de pagamento.`;
    } else {
      contextInfo += `\n[SISTEMA] ${deliveryInfo.message}`;
    }
  }

  const agentResponse = await processMessage(session, message, contextInfo || undefined);
  const { extractedData } = agentResponse;

  // Pausa o bot SOMENTE quando o cliente pede atendente explicitamente
  if (askedForHuman) {
    updateSession(phone, { needsHuman: true, botPaused: true });
  }

  // Process items
  // Snapshot BEFORE this message — used to decide merge vs new-item.
  // Items added during this loop iteration must NEVER merge with each other.
  const previousItems = [...session.items];
  let updatedItems = [...session.items];
  let subtotal = session.subtotal;

  // ── Remoção de itens: intent "remove_item" ───────────────────────────────
  if (extractedData.intent === "remove_item" && extractedData.items && extractedData.items.length > 0) {
    for (const extracted of extractedData.items) {
      const menuItem = findMenuItem(extracted.id, extracted.name, extracted.modifications || []);
      if (!menuItem) continue;
      const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      const removeQty = extracted.quantity || 1;

      // Find index in updatedItems matching by menu item name (exact or normalized)
      const idx = updatedItems.findIndex(i => {
        // match by exact name, or menu name contained, or calzone prefix
        return norm(i.name) === norm(menuItem.name)
          || norm(i.name).includes(norm(menuItem.name))
          || norm(i.name).startsWith("calzone de " + norm(menuItem.name));
      });
      if (idx >= 0) {
        const existing = updatedItems[idx];
        const existingQty = existing.quantity || 1;
        if (existingQty <= removeQty) {
          // Remove entirely
          updatedItems.splice(idx, 1);
        } else {
          // Reduce quantity
          updatedItems[idx] = { ...existing, quantity: existingQty - removeQty };
        }
      }
    }
    subtotal = updatedItems.reduce((sum, item) => sum + (item.unitPrice * (item.quantity || 1)), 0);
    updateSession(phone, { items: updatedItems, subtotal });
  } else if (extractedData.items && extractedData.items.length > 0) {
    for (const extracted of extractedData.items) {
      const isMeioAMeio = !!(extracted.halfAndHalfWith)
        || (extracted.modifications || []).some(m => /meio\s*a\s*meio/i.test(m))
        || /meio\s*a\s*meio/i.test(extracted.notes ?? "");

      if (isMeioAMeio) {
        // Meio a meio: look up both flavors and price at the higher one
        const item1 = findMenuItem(extracted.id, extracted.name, []);
        const item2Id = extracted.halfAndHalfWith;
        const item2 = item2Id ? MENU.find(m => m.id === item2Id) : undefined;

        const price1 = item1?.price ?? 0;
        const price2 = item2?.price ?? 0;
        const higherPrice = Math.max(price1, price2);
        const primaryItem = price1 >= price2 ? item1 : item2;
        const secondaryItem = price1 >= price2 ? item2 : item1;

        const name1 = primaryItem?.name ?? extracted.name;
        const name2 = secondaryItem?.name ?? (item2Id ?? "");
        const combinedName = name2 ? `${name1} / ${name2} (meio a meio)` : extracted.name;

        // Detecta broto nas modificações, nome, notas OU na mensagem original do cliente
        const isBrotoMeio = (extracted.modifications || []).some(m => /\bbroto\b/i.test(m))
          || /\bbroto\b/i.test(extracted.notes ?? "")
          || /\bbroto\b/i.test(extracted.name)
          || /\bbroto\b/i.test(message);
        const basePrice = higherPrice > 0 ? higherPrice : (item1?.price ?? 0);
        let meioPrice = isBrotoMeio ? Math.ceil(basePrice * 0.75 / 100) * 100 : basePrice;

        // Processar addons do meio a meio (ex: cebola extra num dos lados)
        // Também faz fallback: varre modifications/notes por ingredientes pagos que
        // o extrator colocou no lugar errado.
        // Ingredientes que são SEMPRE adicionais (nunca nomes de pizza)
        const MEIO_ADDON_PATTERNS: Array<{ regex: RegExp; ingredient: string }> = [
          { regex: /\bcebola\b/i,      ingredient: "cebola" },
          { regex: /\bmilho\b/i,       ingredient: "milho" },
          { regex: /\bpalmito\b/i,     ingredient: "palmito" },
          { regex: /\bchampignon\b/i,  ingredient: "champignon" },
          { regex: /\bovo\b|\bovos\b/i,ingredient: "ovo" },
          { regex: /\balho\b/i,        ingredient: "alho" },
          { regex: /\bpeperoni\b|\bpepperoni\b/i, ingredient: "peperoni" },
        ];
        // Constrói lista final de addons: os explícitos + os inferidos de modifications/notes
        const allAddons = [...(extracted.addons ?? [])];
        const existingAddonIngredients = new Set(allAddons.map(a => a.ingredient.toLowerCase()));
        const modsAndNotes = [
          ...(extracted.modifications ?? []),
          extracted.notes ?? "",
        ].join(" ").toLowerCase();
        for (const pat of MEIO_ADDON_PATTERNS) {
          if (pat.regex.test(modsAndNotes) && !existingAddonIngredients.has(pat.ingredient)) {
            allAddons.push({ ingredient: pat.ingredient, portion: "metade" });
          }
        }

        const meioAddonLabels: string[] = [];
        for (const addon of allAddons) {
          const portion: AddonPortion = (addon.portion as AddonPortion) || "metade";
          const addonPrice = calculateAddonPrice(addon.ingredient, portion, isBrotoMeio);
          if (addonPrice > 0) meioPrice += addonPrice;
          // Monta label indicando em qual metade vai (se halfFor informado)
          const halfForId = (addon as { ingredient: string; portion?: string; halfFor?: string }).halfFor;
          const halfName = halfForId ? MENU.find(m => m.id === halfForId)?.name : undefined;
          const ingDisplay = addon.ingredient.toLowerCase() === "cebola" ? "cebola" : addon.ingredient;
          const label = halfName
            ? `com ${ingDisplay} (no ${halfName})`
            : `com ${ingDisplay}`;
          meioAddonLabels.push(label);
        }

        const meioMods = [
          ...(isBrotoMeio ? ["meio a meio", "broto"] : ["meio a meio"]),
          ...meioAddonLabels,
        ];
        // Preserva observações do cliente (massa fina, bem passado etc.) junto com o identificador
        const meioBaseNote = name2 ? `Meio a meio: ${name1} + ${name2}` : "";
        const meioCustomerNote = (extracted.notes ?? "").trim();
        const finalMeioNotes = [meioBaseNote, meioCustomerNote].filter(Boolean).join(" | ");
        const newMeioItem: OrderItem = {
          name: combinedName,
          quantity: 1,
          unitPrice: meioPrice,
          modifications: meioMods,
          notes: finalMeioNotes,
        };

        // Verifica se já existe um item meio a meio com a mesma combinação de sabores
        // (pode acontecer quando o cliente manda observação como mensagem separada)
        const existingMeioIdx = updatedItems.findIndex(it => {
          const isMeioItem = (it.modifications || []).some(m => /meio\s*a\s*meio/i.test(m));
          if (!isMeioItem) return false;
          // Compara pelos sabores que compõem o item — pela nota ou pelo nome
          const itNote = it.notes ?? "";
          const hasSameFlavors = itNote.includes(name1) && itNote.includes(name2 ?? "");
          const hasSameNamePart = it.name.includes(name1) || (name2 ? it.name.includes(name2) : false);
          return hasSameFlavors || hasSameNamePart;
        });

        if (existingMeioIdx >= 0) {
          // Atualiza o item existente mesclando notas do cliente e preço (mantém o mais alto)
          const existing = updatedItems[existingMeioIdx];
          const existingBaseNote = (existing.notes ?? "").split(" | ")[0];
          const existingCustomerNote = (existing.notes ?? "").includes(" | ")
            ? (existing.notes ?? "").split(" | ").slice(1).join(" | ").trim()
            : "";
          const newCustomerNote = meioCustomerNote;
          const mergedCustomerNote = [existingCustomerNote, newCustomerNote]
            .filter(Boolean).join("; ");
          const mergedNote = [existingBaseNote || meioBaseNote, mergedCustomerNote]
            .filter(Boolean).join(" | ");
          // Mescla mods sem duplicar
          const mergedMods = [...(existing.modifications ?? [])];
          for (const m of meioMods) {
            if (!mergedMods.some(x => x.toLowerCase() === m.toLowerCase())) {
              mergedMods.push(m);
            }
          }
          updatedItems[existingMeioIdx] = {
            ...existing,
            unitPrice: Math.max(existing.unitPrice, meioPrice),
            modifications: mergedMods,
            notes: mergedNote,
          };
        } else {
          updatedItems.push(newMeioItem);
        }
        continue;
      }

      const menuItem = findMenuItem(extracted.id, extracted.name, extracted.modifications || []);
      if (menuItem) {
        const mods = extracted.modifications || [];

        // Items com identityMods=true (ex: Esfiha Especial) têm mods que definem o produto —
        // cada pedido desses é sempre um item separado, nunca mesclado com outro igual.
        if (menuItem.identityMods) {
          const mods = extracted.modifications || [];
          // Para Esfihas Especiais, constrói nome descritivo com os ingredientes
          let itemName = menuItem.name;
          if (mods.length > 0 && menuItem.id.startsWith("esfiha-especial")) {
            const flavor = mods.join(" com ");
            itemName = `Esfiha de ${flavor}`;
          }
          const orderItem: OrderItem = {
            name: itemName,
            quantity: extracted.quantity || 1,
            unitPrice: menuItem.price,
            modifications: mods,
            notes: extracted.notes,
          };
          updatedItems.push(orderItem);
          continue;
        }

        // Busca exata pelo nome do item — usa APENAS itens de mensagens ANTERIORES
        // (previousItems) para evitar que dois itens do mesmo pedido se mesclem entre si.
        let existingIndex = previousItems.findIndex(i => i.name === menuItem.name);

        // Fallback: se não achou pelo nome exato mas há modificações (AI pode ter trocado a variante),
        // tenta encontrar um item no pedido com o mesmo "nome base" (sem número da variante)
        if (existingIndex === -1 && mods.length > 0) {
          const baseName = menuItem.name.replace(/\s+\d+$/, "").toLowerCase();
          const fuzzyIdx = previousItems.findIndex(i => i.name.replace(/\s+\d+$/, "").toLowerCase() === baseName);
          if (fuzzyIdx >= 0) existingIndex = fuzzyIdx;
        }
        // Detecta broto nas modificações, nome, notas OU na mensagem original do cliente
        const isBroto = mods.some(m => /\bbroto\b/i.test(m))
          || /\bbroto\b/i.test(extracted.name)
          || /\bbroto\b/i.test(extracted.notes ?? "")
          || /\bbroto\b/i.test(message);
        // Broto = 75% do preço da pizza inteira (arredondado para CIMA ao real inteiro mais próximo)
        let rawPrice = isBroto ? Math.ceil(menuItem.price * 0.75 / 100) * 100 : menuItem.price;

        // Adicionais fixos por modificação (massa integral, bordas)
        for (const mod of mods) {
          const ml = mod.toLowerCase();
          if (/massa integral/i.test(ml)) rawPrice += 1500;
          else if (/borda vulcao mussarela/i.test(ml)) rawPrice += 2500;
          else if (/borda vulcao/i.test(ml)) rawPrice += 2200;
          else if (/borda/i.test(ml)) rawPrice += 1600;
        }

        // Adicionais pagos por ingrediente (porção variável)
        // Verifica se um ingrediente já é padrão do item (não cobrar)
        const defaultIngNorm = (menuItem.defaultIngredients ?? []).map(d => d.toLowerCase());
        const isDefaultIng = (ing: string): boolean => {
          const ingN = ing.toLowerCase().trim();
          return defaultIngNorm.some(di => di === ingN || di.includes(ingN) || ingN.includes(di));
        };

        const addonModLabels: string[] = [];
        for (const addon of extracted.addons ?? []) {
          // Se o ingrediente já é padrão do sabor, não cobra e não exibe como addon
          if (isDefaultIng(addon.ingredient)) continue;

          const portion: AddonPortion = (addon.portion as AddonPortion) || "inteira";
          const addonPrice = calculateAddonPrice(addon.ingredient, portion, isBroto);
          if (addonPrice > 0) rawPrice += addonPrice;
          // Gera o label legível para o ticket
          const ingLower = addon.ingredient.toLowerCase();
          let label: string;
          if (ingLower === "trocar parmesao mussarela") label = "trocar parmesão por mussarela";
          else if (ingLower === "trocar presunto peru") label = "trocar presunto por peito de peru";
          else if (ingLower === "trocar mussarela catupiry") label = "trocar mussarela por catupiry";
          else if (ingLower === "mais molho") label = "mais molho";
          else label = `com ${addon.ingredient}`;
          addonModLabels.push(label);
        }

        // Merge addon labels into modifications so they appear on the ticket
        // Avoid duplicates (AI might still list "com X" in mods AND addons)
        const seen = new Set(mods.map(m => m.toLowerCase()));
        const uniqueAddonLabels = addonModLabels.filter(l => !seen.has(l.toLowerCase()));
        let allMods = [...mods, ...uniqueAddonLabels];

        // POST-PROCESSAMENTO TRÊS TERÇOS:
        // 1. Resolve "1/3 <id>" → "1/3 <Nome>" (segurança caso AI use ID)
        // 2. Remove labels de addon avulsos que já estão embutidos numa string de terço "(com X)"
        if (menuItem.id === "pizza-tres-tercos") {
          // Primeiro resolve IDs e descobre que labels já estão embutidos nos terços
          const embeddedInTerco = new Set<string>();

          allMods = allMods.map(mod => {
            const m = mod.match(/^1\/3\s+(.+)$/);
            if (m) {
              const rest = m[1].trim();
              // Resolve ID cru → Nome legível (segurança)
              const foundById = MENU.find(mi => mi.id === rest || mi.id === rest.replace(/\s.*$/, "").toLowerCase());
              const resolved = foundById ? `1/3 ${foundById.name}` : `1/3 ${rest}`;

              // Extrai labels embutidos: "1/3 Portuguesa 1 (com milho)" → "com milho"
              const parenMatch = resolved.match(/\(([^)]+)\)/g);
              if (parenMatch) {
                parenMatch.forEach(p => embeddedInTerco.add(p.replace(/[()]/g, "").toLowerCase()));
              }
              return resolved;
            }
            return mod;
          });

          // Remove labels avulsos de addon que já estão embutidos num terço
          allMods = allMods.filter(mod => {
            const lower = mod.toLowerCase();
            // Se é uma entrada "1/3 ..." mantém sempre
            if (lower.startsWith("1/3 ")) return true;
            // Remove se o label avulso já aparece embutido (ex: "com milho" ⊆ "(com milho)")
            return !Array.from(embeddedInTerco).some(embedded => embedded.includes(lower));
          });
        }

        // Calzone personalizado: quando uma pizza tem "calzone" nas mods,
        // renomeia para "Calzone de X" e remove "calzone" da lista de mods visíveis.
        let displayName = menuItem.name;
        const calzoneIdx = allMods.findIndex(m => m.toLowerCase() === "calzone");
        if (calzoneIdx >= 0 && menuItem.category.startsWith("Pizza")) {
          // Usa o nome extraído pela AI se vier como "Calzone de ...", senão constrói a partir do nome da pizza
          if (extracted.name?.toLowerCase().startsWith("calzone")) {
            displayName = extracted.name;
          } else {
            displayName = `Calzone de ${menuItem.name}`;
          }
          allMods = allMods.filter((_, i) => i !== calzoneIdx);
        }

        const orderItem: OrderItem = {
          name: displayName,
          quantity: extracted.quantity || 1,
          unitPrice: rawPrice,
          modifications: allMods,
          notes: extracted.notes,
        };

        // Helper: mescla notas sem duplicar (separa por "; ")
        const mergeItemNotes = (existingNote: string | undefined, newNote: string | undefined): string | undefined => {
          if (!newNote) return existingNote;
          if (!existingNote) return newNote;
          if (existingNote.toLowerCase().includes(newNote.toLowerCase())) return existingNote;
          return `${existingNote}; ${newNote}`;
        };

        // quantity=0 = sinalização do extrator: "somente observação/modificação, não novo pedido"
        const isObservationOnly = extracted.quantity === 0;

        if (existingIndex >= 0) {
          const existing = updatedItems[existingIndex];
          const existingMods = existing.modifications || [];
          const newMods = orderItem.modifications || [];

          if (newMods.length === 0) {
            if (isObservationOnly || orderItem.notes) {
              // Observação pura — mescla notes sem aumentar quantidade
              updatedItems[existingIndex] = {
                ...existing,
                notes: mergeItemNotes(existing.notes, orderItem.notes),
              };
            } else {
              // Sem novas modificações e sem observações — cliente quer outro igual
              updatedItems[existingIndex] = {
                ...existing,
                quantity: (existing.quantity || 1) + (orderItem.quantity || 1),
              };
            }
          } else {
            // Verifica se as mods são idênticas às existentes (cliente pediu a mesma pizza de novo)
            const allNewAlreadyExist = newMods.every(m =>
              existingMods.some(e => e.toLowerCase() === m.toLowerCase())
            );
            if (allNewAlreadyExist && existingMods.length > 0 && !isObservationOnly) {
              // Duplicata exata — aumenta quantidade (mas mescla notes se houver)
              updatedItems[existingIndex] = {
                ...existing,
                quantity: (existing.quantity || 1) + (orderItem.quantity || 1),
                notes: mergeItemNotes(existing.notes, orderItem.notes),
              };
            } else {
              // Mods novas (ou item sem mods) — mescla incrementalmente
              // Preço incremental = somente o custo dos novos mods/addons (sem o preço base)
              const basePizzaPrice = isBroto
                ? Math.ceil(menuItem.price * 0.75 / 100) * 100
                : menuItem.price;
              const priceIncrement = isObservationOnly ? 0 : rawPrice - basePizzaPrice;
              // Acumula mods sem duplicar
              const mergedMods = [...existingMods];
              for (const m of newMods) {
                if (!mergedMods.some(e => e.toLowerCase() === m.toLowerCase())) {
                  mergedMods.push(m);
                }
              }
              updatedItems[existingIndex] = {
                ...existing,
                unitPrice: existing.unitPrice + priceIncrement,
                modifications: mergedMods,
                notes: mergeItemNotes(existing.notes, orderItem.notes),
              };
            }
          }
        } else {
          updatedItems.push(orderItem);
        }
      }
    }

    // Merge / correct any meio a meio items
    updatedItems = reconcileMeioAMeio(updatedItems);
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
}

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
    subtotal: s.subtotal,
    total: s.total,
    updatedAt: s.updatedAt,
    botPaused: s.botPaused,
    needsHuman: s.needsHuman,
    lastCustomerMessage: s.lastCustomerMessage,
    lastMessageAt: s.lastMessageAt,
  }));
  res.json({ sessions });
});

// Alterna pausa do bot para uma sessão específica
router.patch("/whatsapp/sessions/:phone/toggle-bot", (req, res) => {
  const phone = decodeURIComponent(req.params["phone"] ?? "");
  const session = getSession(phone);
  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }
  const botPaused = !session.botPaused;
  updateSession(phone, { botPaused, needsHuman: botPaused ? session.needsHuman : false });
  res.json({ botPaused });
});

// Limpa o alerta de needsHuman sem retomar o bot
router.patch("/whatsapp/sessions/:phone/resolve", (req, res) => {
  const phone = decodeURIComponent(req.params["phone"] ?? "");
  updateSession(phone, { needsHuman: false });
  res.json({ success: true });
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

import { useState, useEffect, useCallback, useRef } from "react";
import "./index.css";
import { qzManager, loadSettings, saveSettings, type PrinterSettings } from "./lib/qz";
import { buildReceipt, WIDTH_58MM, WIDTH_80MM } from "./lib/escpos";
import { PrinterSettingsModal } from "./components/PrinterSettingsModal";

type Session = {
  phone: string;
  state: string;
  customerName: string | null;
  itemCount: number;
  subtotal: number;
  total: number;
  updatedAt: string;
  botPaused: boolean;
  needsHuman: boolean;
  lastCustomerMessage: string | null;
  lastMessageAt: string | null;
};

function playAlertBeep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.5);
  } catch (_) {}
}

// Distinct urgent sound for WhatsApp disconnection: 3 descending pulses
function playDisconnectBeep() {
  try {
    const ctx = new AudioContext();
    const frequencies = [520, 420, 320];
    frequencies.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "square";
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.28;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.35, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.22);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  } catch (_) {}
}

function sendDisconnectNotification() {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  new Notification("📵 WhatsApp Desconectado", {
    body: "O WhatsApp da pizzaria foi desconectado. Reconecte pelo app Z-API.",
    icon: "/favicon.ico",
    requireInteraction: true,
  });
}

function sendBrowserNotification(phone: string, message: string | null) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  new Notification("⚠️ Atenção Humana Necessária", {
    body: `${phone}${message ? `: "${message}"` : ""} — bot pausado`,
    icon: "/favicon.ico",
  });
}

type OrderItem = {
  name: string;
  quantity: number;
  unitPrice: number;
  modifications?: string[];
  notes?: string;
};

type Order = {
  id: number;
  sessionId: string;
  customerName: string | null;
  customerPhone: string | null;
  address: string | null;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string | null;
  status: string;
  notes: string | null;
  createdAt: string | null;
  printedAt: string | null;
};

type Stats = {
  today: {
    totalOrders: number;
    confirmedOrders: number;
    totalRevenue: number;
    totalRevenueText: string;
  };
  allTime: {
    totalOrders: number;
  };
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Pendente",
  confirmed: "Confirmado",
  preparing: "Preparando",
  delivering: "Saiu para entrega",
  done: "Entregue",
  cancelled: "Cancelado",
};

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-300",
  confirmed: "bg-blue-100 text-blue-800 border-blue-300",
  preparing: "bg-purple-100 text-purple-800 border-purple-300",
  delivering: "bg-orange-100 text-orange-800 border-orange-300",
  done: "bg-green-100 text-green-800 border-green-300",
  cancelled: "bg-red-100 text-red-800 border-red-300",
};

const PAYMENT_ICONS: Record<string, string> = {
  dinheiro: "💵",
  pix: "📱",
  cartão: "💳",
  debito: "💳",
  credito: "💳",
};

function formatCurrency(cents: number): string {
  return `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
}

function formatTime(dateStr: string | null): string {
  if (!dateStr) return "--";
  const d = new Date(dateStr);
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

const BASE = "/api";

async function fetchOrders(): Promise<Order[]> {
  const res = await fetch(`${BASE}/dashboard/orders`);
  if (!res.ok) return [];
  const data = await res.json() as { orders: Order[] };
  return data.orders ?? [];
}

async function fetchStats(): Promise<Stats | null> {
  const res = await fetch(`${BASE}/dashboard/stats`);
  if (!res.ok) return null;
  return res.json() as Promise<Stats>;
}

async function updateOrderStatus(id: number, status: string): Promise<void> {
  await fetch(`${BASE}/dashboard/orders/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
}

async function printOrderApi(id: number): Promise<{ success: boolean; message: string; receiptText: string }> {
  const res = await fetch(`${BASE}/whatsapp/orders/${id}/print`, { method: "POST" });
  return res.json() as Promise<{ success: boolean; message: string; receiptText: string }>;
}

async function fetchSessions(): Promise<Session[]> {
  const res = await fetch(`${BASE}/whatsapp/sessions`);
  if (!res.ok) return [];
  const data = await res.json() as { sessions: Session[] };
  return data.sessions ?? [];
}

async function toggleBotSession(phone: string): Promise<{ botPaused: boolean }> {
  const res = await fetch(`${BASE}/whatsapp/sessions/${encodeURIComponent(phone)}/toggle-bot`, { method: "PATCH" });
  return res.json() as Promise<{ botPaused: boolean }>;
}

async function resolveHuman(phone: string): Promise<void> {
  await fetch(`${BASE}/whatsapp/sessions/${encodeURIComponent(phone)}/resolve`, { method: "PATCH" });
}

async function fetchDeliveryTime(): Promise<string> {
  const res = await fetch(`${BASE}/dashboard/config/delivery-time`);
  if (!res.ok) return "45-60 min";
  const data = await res.json() as { deliveryTime: string };
  return data.deliveryTime;
}

async function saveDeliveryTime(value: string): Promise<void> {
  await fetch(`${BASE}/dashboard/config/delivery-time`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ deliveryTime: value }),
  });
}

const DELIVERY_PRESETS = ["20-30 min", "30-40 min", "40-60 min", "50-70 min", "60-80 min", "1h a 1h30", "1h30 a 2h"];

function OrderCard({
  order,
  onStatusChange,
  onPrint,
  printing,
}: {
  order: Order;
  onStatusChange: (id: number, status: string) => void;
  onPrint: (id: number) => void;
  printing: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  const paymentKey = order.paymentMethod?.toLowerCase() ?? "";
  const paymentIcon = Object.entries(PAYMENT_ICONS).find(([k]) => paymentKey.includes(k))?.[1] ?? "💰";

  return (
    <div className="bg-white rounded-xl border border-orange-100 shadow-sm overflow-hidden">
      <div
        className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-orange-50 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          <div className="bg-orange-500 text-white font-bold rounded-lg w-10 h-10 flex items-center justify-center text-sm">
            #{order.id}
          </div>
          <div>
            <div className="font-semibold text-gray-900">{order.customerName ?? "Cliente"}</div>
            <div className="text-xs text-gray-500">{formatTime(order.createdAt)} · {order.customerPhone}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-gray-900">{formatCurrency(order.total)}</span>
          <span className={`text-xs px-2 py-1 rounded-full border font-medium ${STATUS_COLORS[order.status] ?? "bg-gray-100 text-gray-600"}`}>
            {STATUS_LABELS[order.status] ?? order.status}
          </span>
          <span className="text-gray-400">{expanded ? "▲" : "▼"}</span>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-orange-100 px-4 py-3 space-y-3">
          <div className="text-sm text-gray-600">
            <span className="font-medium">Endereço:</span> {order.address ?? "Não informado"}
          </div>

          <div>
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Itens</div>
            <div className="space-y-2">
              {(order.items ?? []).map((item, i) => {
                const allMods = item.modifications ?? [];
                const isAddon = (m: string) => {
                  const l = m.toLowerCase();
                  return l.startsWith("com ") || l.startsWith("trocar ") || l.startsWith("sem ") || l === "mais molho";
                };
                const flavorMods = allMods.filter(m => !isAddon(m));
                const addonMods = allMods.filter(m => isAddon(m));
                return (
                  <div key={i} className="text-sm bg-white rounded-lg border border-gray-100 px-3 py-2 shadow-sm">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-1.5 min-w-0">
                        <span className="font-bold text-orange-500 shrink-0">{item.quantity}×</span>
                        <span className="font-semibold text-gray-800 leading-tight">{item.name}</span>
                      </div>
                      <span className="text-gray-400 text-xs shrink-0 font-medium">{formatCurrency(item.unitPrice * item.quantity)}</span>
                    </div>
                    {flavorMods.length > 0 && (
                      <div className="mt-1 text-xs text-gray-500 leading-relaxed pl-1">
                        {flavorMods.map((m, j) => (
                          <div key={j}>• {m}</div>
                        ))}
                      </div>
                    )}
                    {addonMods.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5 pl-1">
                        {addonMods.map((m, j) => (
                          <span key={j} className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-700 border border-orange-200">
                            + {m}
                          </span>
                        ))}
                      </div>
                    )}
                    {item.notes && (
                      <div className="mt-1.5 flex items-start gap-1.5 px-2 py-1.5 bg-amber-50 border border-amber-200 rounded-md">
                        <span className="text-amber-500 shrink-0">📝</span>
                        <span className="text-xs font-semibold text-amber-800 leading-snug">{item.notes}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-sm space-y-1">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span><span>{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Taxa de entrega</span><span>{formatCurrency(order.deliveryFee)}</span>
            </div>
            <div className="flex justify-between font-bold text-gray-900 text-base border-t border-orange-100 pt-1 mt-1">
              <span>Total</span><span>{formatCurrency(order.total)}</span>
            </div>
          </div>

          <div className="text-sm text-gray-600">
            <span className="font-medium">Pagamento:</span> {paymentIcon} {order.paymentMethod ?? "Não informado"}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <div className="flex gap-1 flex-wrap">
              {Object.entries(STATUS_LABELS).filter(([k]) => k !== order.status && k !== "cancelled").map(([k, v]) => (
                <button
                  key={k}
                  onClick={() => onStatusChange(order.id, k)}
                  className="text-xs px-2 py-1 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  {v}
                </button>
              ))}
            </div>
            <button
              onClick={() => onPrint(order.id)}
              disabled={printing}
              className="flex items-center gap-1.5 text-xs px-3 py-1 rounded-lg bg-orange-500 text-white font-medium hover:bg-orange-600 disabled:opacity-60 transition-colors"
            >
              🖨 {printing ? "Imprimindo..." : "Reimprimir"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"all" | "active">("active");
  const [printMsg, setPrintMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [receiptModal, setReceiptModal] = useState<{ id: number; text: string } | null>(null);
  const [printingId, setPrintingId] = useState<number | null>(null);
  const [simPhone, setSimPhone] = useState("5511999998888");
  const [simMsg, setSimMsg] = useState("");
  const [simReply, setSimReply] = useState<string | null>(null);
  const [simLoading, setSimLoading] = useState(false);
  const [activeSection, setActiveSection] = useState<"orders" | "simulator" | "integration">("orders");
  const [deliveryTime, setDeliveryTime] = useState("45-60 min");
  const [deliveryEditing, setDeliveryEditing] = useState(false);
  const [deliveryInput, setDeliveryInput] = useState("");
  const [deliverySaving, setDeliverySaving] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [zapiStatus, setZapiStatus] = useState<{
    configured: boolean;
    connected: boolean;
    phone: string | null;
    webhookUrl?: string;
    lastDisconnectedAt?: string | null;
    lastConnectedAt?: string | null;
    clientTokenSet?: boolean;
    features?: {
      audioTranscription: boolean;
      imageSupport: boolean;
      deduplication: boolean;
      reconnectionMonitoring: boolean;
    };
  } | null>(null);
  const [zapiCopied, setZapiCopied] = useState(false);
  const [testSendPhone, setTestSendPhone] = useState("");
  const [testSendResult, setTestSendResult] = useState<{ ok: boolean; status: number; response: unknown; debug?: unknown } | null>(null);
  const [testSendLoading, setTestSendLoading] = useState(false);
  const [disconnectBanner, setDisconnectBanner] = useState<{ at: string } | null>(null);
  const zapiConnectedRef = useRef<boolean | null>(null);
  const [printerSettingsOpen, setPrinterSettingsOpen] = useState(false);
  const [printerSettings, _setPrinterSettings] = useState<PrinterSettings>(loadSettings);

  const printerSettingsRef = useRef<PrinterSettings>(printerSettings);
  const knownNeedsHuman = useRef<Set<string>>(new Set());
  const knownOrderIds = useRef<Set<number>>(new Set());
  const initialLoaded = useRef(false);

  const updatePrinterSettings = (s: PrinterSettings) => {
    _setPrinterSettings(s);
    printerSettingsRef.current = s;
    saveSettings(s);
  };

  const showPrintMsg = (text: string, ok: boolean) => {
    setPrintMsg({ text, ok });
    setTimeout(() => setPrintMsg(null), 5000);
  };

  const doPrint = useCallback(async (order: Order, silent = false): Promise<void> => {
    const settings = printerSettingsRef.current;

    if (qzManager.isConnected() && settings.printerName) {
      try {
        const width = settings.paperWidth === "58mm" ? WIDTH_58MM : WIDTH_80MM;
        const receipt = buildReceipt(
          {
            id: order.id,
            customerName: order.customerName,
            customerPhone: order.customerPhone,
            address: order.address,
            items: order.items,
            subtotal: order.subtotal,
            deliveryFee: order.deliveryFee,
            total: order.total,
            paymentMethod: order.paymentMethod,
            notes: order.notes,
            createdAt: order.createdAt,
          },
          width
        );
        for (let i = 0; i < settings.copies; i++) {
          await qzManager.print(settings.printerName, receipt);
        }
        if (!silent) {
          showPrintMsg(
            `✓ ${settings.copies} via${settings.copies > 1 ? "s" : ""} impressa${settings.copies > 1 ? "s" : ""} (QZ Tray · ${settings.paperWidth})`,
            true
          );
        }
        return;
      } catch (e) {
        if (!silent) {
          showPrintMsg("QZ Tray falhou — usando impressão via servidor", false);
        }
      }
    }

    // Fallback: API server print
    const result = await printOrderApi(order.id);
    if (!silent) {
      showPrintMsg(result.message, result.success);
      if (result.receiptText) {
        setReceiptModal({ id: order.id, text: result.receiptText });
      }
    }
  }, []);

  const fetchZapiStatus = useCallback(async () => {
    try {
      const res = await fetch(`${BASE}/zapi/status`);
      if (!res.ok) return;
      const data = await res.json() as NonNullable<typeof zapiStatus>;
      setZapiStatus(data);

      const wasConnected = zapiConnectedRef.current;
      const isNowConnected = data.connected;

      // Transition: connected → disconnected
      if (wasConnected === true && isNowConnected === false && data.configured) {
        playDisconnectBeep();
        sendDisconnectNotification();
        setDisconnectBanner({ at: data.lastDisconnectedAt ?? new Date().toISOString() });
      }

      // Transition: disconnected → connected — clear banner
      if (wasConnected === false && isNowConnected === true) {
        setDisconnectBanner(null);
      }

      zapiConnectedRef.current = isNowConnected;
    } catch (_) {}
  }, []);

  const load = useCallback(async () => {
    const [o, s, dt, sess] = await Promise.all([fetchOrders(), fetchStats(), fetchDeliveryTime(), fetchSessions()]);

    // Detect new orders for auto-print
    let newOrders: Order[] = [];
    if (!initialLoaded.current) {
      o.forEach(order => knownOrderIds.current.add(order.id));
      initialLoaded.current = true;
    } else {
      newOrders = o.filter(order => !knownOrderIds.current.has(order.id));
      o.forEach(order => knownOrderIds.current.add(order.id));
    }

    setOrders(o);
    setStats(s);
    setDeliveryTime(dt);
    setSessions(sess);

    // Human attention notifications
    sess.filter(s => s.needsHuman).forEach(s => {
      if (!knownNeedsHuman.current.has(s.phone)) {
        knownNeedsHuman.current.add(s.phone);
        playAlertBeep();
        sendBrowserNotification(s.phone, s.lastCustomerMessage);
      }
    });
    sess.filter(s => !s.needsHuman).forEach(s => knownNeedsHuman.current.delete(s.phone));
    setLoading(false);

    // Auto-print new orders
    if (printerSettingsRef.current.autoPrint && newOrders.length > 0) {
      for (const newOrder of newOrders) {
        await doPrint(newOrder, true);
      }
    }
  }, [doPrint]);

  const handleDeliverySave = async (value: string) => {
    if (!value.trim()) return;
    setDeliverySaving(true);
    await saveDeliveryTime(value.trim());
    setDeliveryTime(value.trim());
    setDeliveryEditing(false);
    setDeliverySaving(false);
  };

  useEffect(() => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
    load();
    fetchZapiStatus();
    const interval = setInterval(load, 5000);
    const zapiInterval = setInterval(fetchZapiStatus, 30000);
    return () => { clearInterval(interval); clearInterval(zapiInterval); };
  }, [load, fetchZapiStatus]);

  const handleStatusChange = async (id: number, status: string) => {
    await updateOrderStatus(id, status);
    await load();
  };

  const handleToggleBot = async (phone: string) => {
    await toggleBotSession(phone);
    await load();
  };

  const handleResolveHuman = async (phone: string) => {
    await resolveHuman(phone);
    await load();
  };

  const handlePrint = async (id: number) => {
    const order = orders.find(o => o.id === id);
    if (!order) return;
    setPrintingId(id);
    try {
      await doPrint(order, false);
    } finally {
      setPrintingId(null);
    }
  };

  const handleSimulate = async () => {
    if (!simMsg.trim()) return;
    setSimLoading(true);
    setSimReply(null);
    try {
      const res = await fetch("/api/whatsapp/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: simPhone, message: simMsg }),
      });
      const data = await res.json() as { reply: string };
      setSimReply(data.reply);
      setSimMsg("");
      await load();
    } finally {
      setSimLoading(false);
    }
  };

  const needsHumanSessions = sessions.filter(s => s.needsHuman || s.botPaused);
  const activeSessions = sessions.filter(s => s.state !== "done" && s.state !== "confirmed");
  const activeOrders = orders.filter(o => !["done", "cancelled"].includes(o.status));
  const displayOrders = activeTab === "active" ? activeOrders : orders;

  const qzConnected = qzManager.isConnected();
  const autoPrintOn = printerSettings.autoPrint;

  return (
    <div className="min-h-screen bg-orange-50">

      {/* WhatsApp disconnect alert banner — fixed, always on top */}
      {disconnectBanner && (
        <div className="fixed top-0 left-0 right-0 z-50 flex items-center gap-3 bg-red-600 text-white px-4 py-3 shadow-lg animate-[slideDown_0.3s_ease-out]">
          <span className="text-2xl shrink-0 animate-pulse">📵</span>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-sm">WhatsApp Desconectado!</div>
            <div className="text-xs text-red-200">
              Desconectado às {new Date(disconnectBanner.at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} — Abra o Z-API e escaneie o QR Code para reconectar.
            </div>
          </div>
          <a
            href="https://app.z-api.io"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 text-xs font-semibold bg-white text-red-700 rounded-lg px-3 py-1.5 hover:bg-red-50 transition-colors"
          >
            Abrir Z-API →
          </a>
          <button
            onClick={() => setDisconnectBanner(null)}
            className="shrink-0 text-red-200 hover:text-white text-lg leading-none ml-1"
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>
      )}

      <header className={`bg-white border-b border-orange-200 sticky z-10 shadow-sm ${disconnectBanner ? "top-[60px]" : "top-0"}`}>
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-orange-500 rounded-xl flex items-center justify-center text-white text-xl">🍕</div>
            <div>
              <div className="font-bold text-gray-900 text-lg leading-none">Pizzaria La Piacenza</div>
              <div className="text-xs text-gray-500">Painel de Pedidos</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {stats && (
              <div className="text-right">
                <div className="text-xs text-gray-500">Hoje</div>
                <div className="font-bold text-orange-600">{stats.today.totalOrders} pedidos</div>
              </div>
            )}
            {/* Printer button */}
            <button
              onClick={() => setPrinterSettingsOpen(true)}
              title="Configurar impressora térmica"
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl border font-medium transition-colors ${
                qzConnected
                  ? autoPrintOn
                    ? "border-green-300 bg-green-50 text-green-700 hover:bg-green-100"
                    : "border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100"
                  : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
              }`}
            >
              🖨
              <span className="hidden sm:inline">
                {qzConnected ? (autoPrintOn ? "Auto-imp. ON" : "Impressora OK") : "Impressora"}
              </span>
              <span className={`w-2 h-2 rounded-full shrink-0 ${qzConnected ? (autoPrintOn ? "bg-green-500" : "bg-blue-500") : "bg-gray-300"}`} />
            </button>
          </div>
        </div>
        <div className="max-w-4xl mx-auto px-4 pb-0 flex gap-1">
          <button
            onClick={() => setActiveSection("orders")}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 transition-colors ${activeSection === "orders" ? "border-orange-500 text-orange-600" : "border-transparent text-gray-500 hover:text-gray-700"}`}
          >
            Pedidos
          </button>
          <button
            onClick={() => setActiveSection("simulator")}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 transition-colors ${activeSection === "simulator" ? "border-orange-500 text-orange-600" : "border-transparent text-gray-500 hover:text-gray-700"}`}
          >
            Simulador WhatsApp
          </button>
          <button
            onClick={() => { setActiveSection("integration"); fetchZapiStatus(); }}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 transition-colors ${activeSection === "integration" ? "border-orange-500 text-orange-600" : "border-transparent text-gray-500 hover:text-gray-700"}`}
          >
            Integração
            <span className={`w-1.5 h-1.5 rounded-full ${zapiStatus?.connected ? "bg-green-500" : zapiStatus?.configured ? "bg-yellow-400" : "bg-gray-300"}`} />
          </button>
        </div>
      </header>

      {/* Delivery time banner */}
      <div className="bg-amber-50 border-b border-amber-200">
        <div className="max-w-4xl mx-auto px-4 py-2 flex items-center gap-3">
          <span className="text-amber-700 text-sm font-medium">🛵 Tempo de entrega:</span>
          {deliveryEditing ? (
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex gap-1 flex-wrap">
                {DELIVERY_PRESETS.map(p => (
                  <button
                    key={p}
                    onClick={() => handleDeliverySave(p)}
                    disabled={deliverySaving}
                    className="text-xs px-2 py-1 rounded-lg bg-amber-100 border border-amber-300 text-amber-800 hover:bg-amber-200 transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>
              <div className="flex gap-1">
                <input
                  value={deliveryInput}
                  onChange={e => setDeliveryInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleDeliverySave(deliveryInput)}
                  placeholder="Ou digite..."
                  className="text-xs border border-amber-300 rounded-lg px-2 py-1 w-28 focus:outline-none focus:ring-2 focus:ring-amber-300"
                  autoFocus
                />
                <button
                  onClick={() => handleDeliverySave(deliveryInput)}
                  disabled={deliverySaving || !deliveryInput.trim()}
                  className="text-xs px-2 py-1 rounded-lg bg-amber-500 text-white font-medium hover:bg-amber-600 disabled:opacity-50"
                >
                  {deliverySaving ? "..." : "OK"}
                </button>
                <button
                  onClick={() => setDeliveryEditing(false)}
                  className="text-xs px-2 py-1 rounded-lg border border-amber-300 text-amber-700 hover:bg-amber-100"
                >
                  ✕
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => { setDeliveryEditing(true); setDeliveryInput(deliveryTime); }}
              className="flex items-center gap-1 text-sm font-bold text-amber-900 bg-amber-100 border border-amber-300 rounded-lg px-3 py-1 hover:bg-amber-200 transition-colors"
            >
              {deliveryTime} <span className="text-amber-500 text-xs">✏️</span>
            </button>
          )}
          <span className="text-xs text-amber-600">— o bot informa isso ao cliente na confirmação</span>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* Print feedback */}
        {printMsg && (
          <div className={`mb-4 p-3 rounded-lg border text-sm font-medium ${printMsg.ok ? "bg-green-100 text-green-800 border-green-300" : "bg-red-100 text-red-800 border-red-300"}`}>
            {printMsg.text}
          </div>
        )}

        {/* Receipt modal (API fallback preview) */}
        {receiptModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setReceiptModal(null)}>
            <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-6" onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-gray-900">Comprovante Pedido #{receiptModal.id}</h3>
                <button onClick={() => setReceiptModal(null)} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
              </div>
              <pre className="bg-gray-900 text-green-400 text-xs p-4 rounded-lg overflow-auto max-h-96 font-mono whitespace-pre-wrap">{receiptModal.text}</pre>
            </div>
          </div>
        )}

        {activeSection === "orders" && (
          <div>
            {/* Human attention sessions */}
            {needsHumanSessions.length > 0 && (
              <div className="mb-5">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-semibold text-red-600 uppercase tracking-wide">⚠️ Atenção necessária</span>
                  <span className="bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">{needsHumanSessions.length}</span>
                </div>
                <div className="space-y-2">
                  {needsHumanSessions.map(s => (
                    <div key={s.phone} className="bg-white rounded-xl border-2 border-red-300 shadow-sm overflow-hidden">
                      <div className="px-4 py-3 flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-gray-900">{s.customerName ?? s.phone}</span>
                            {s.customerName && <span className="text-xs text-gray-400">{s.phone}</span>}
                            {s.needsHuman && <span className="text-xs px-2 py-0.5 bg-red-100 text-red-700 border border-red-300 rounded-full font-semibold">Precisa de humano</span>}
                            {s.botPaused && <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 border border-gray-300 rounded-full">Bot pausado</span>}
                          </div>
                          {s.lastCustomerMessage && (
                            <div className="mt-1 text-sm text-gray-700 bg-gray-50 rounded-lg px-3 py-2 border border-gray-200 line-clamp-2">
                              💬 {s.lastCustomerMessage}
                            </div>
                          )}
                          {s.lastMessageAt && (
                            <div className="text-xs text-gray-400 mt-1">{formatTime(s.lastMessageAt)}</div>
                          )}
                        </div>
                        <div className="flex flex-col gap-1.5 shrink-0">
                          <button
                            onClick={() => handleToggleBot(s.phone)}
                            className={`text-xs px-3 py-1.5 rounded-lg font-semibold border transition-colors ${s.botPaused ? "bg-green-100 text-green-700 border-green-300 hover:bg-green-200" : "bg-gray-100 text-gray-600 border-gray-300 hover:bg-gray-200"}`}
                          >
                            {s.botPaused ? "▶ Retomar bot" : "⏸ Pausar bot"}
                          </button>
                          {s.needsHuman && (
                            <button
                              onClick={() => handleResolveHuman(s.phone)}
                              className="text-xs px-3 py-1.5 rounded-lg font-semibold border bg-red-50 text-red-600 border-red-200 hover:bg-red-100 transition-colors"
                            >
                              ✓ Resolver alerta
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Active sessions without alerts */}
            {activeSessions.filter(s => !s.needsHuman && !s.botPaused).length > 0 && (
              <div className="mb-4">
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                  💬 Conversas em andamento ({activeSessions.filter(s => !s.needsHuman && !s.botPaused).length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeSessions.filter(s => !s.needsHuman && !s.botPaused).map(s => (
                    <div key={s.phone} className="bg-white rounded-lg border border-gray-200 shadow-sm px-3 py-2 flex items-center gap-2 text-sm">
                      <span className="text-green-500 text-xs">🤖</span>
                      <span className="font-medium text-gray-700">{s.customerName ?? s.phone}</span>
                      <span className="text-xs text-gray-400">{s.itemCount > 0 ? `${s.itemCount} item(ns)` : s.state}</span>
                      <button
                        onClick={() => handleToggleBot(s.phone)}
                        className="text-xs text-gray-400 hover:text-gray-600 border border-gray-200 rounded px-1.5 py-0.5"
                        title="Pausar bot"
                      >
                        ⏸
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between mb-4">
              <div className="flex bg-white rounded-xl border border-orange-200 overflow-hidden shadow-sm">
                <button
                  onClick={() => setActiveTab("active")}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === "active" ? "bg-orange-500 text-white" : "text-gray-600 hover:bg-orange-50"}`}
                >
                  Ativos ({activeOrders.length})
                </button>
                <button
                  onClick={() => setActiveTab("all")}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === "all" ? "bg-orange-500 text-white" : "text-gray-600 hover:bg-orange-50"}`}
                >
                  Todos ({orders.length})
                </button>
              </div>
              <button
                onClick={load}
                className="p-2 rounded-xl bg-white border border-orange-200 text-gray-600 hover:bg-orange-50 transition-colors shadow-sm"
                title="Atualizar"
              >
                🔄
              </button>
            </div>

            {loading ? (
              <div className="text-center py-16 text-gray-400">Carregando pedidos...</div>
            ) : displayOrders.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <div className="text-5xl mb-3">📋</div>
                <div className="font-medium text-gray-500">Nenhum pedido encontrado</div>
                <div className="text-sm mt-1">Os pedidos do WhatsApp aparecem aqui automaticamente</div>
              </div>
            ) : (
              <div className="space-y-3">
                {displayOrders.map(order => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    onStatusChange={handleStatusChange}
                    onPrint={handlePrint}
                    printing={printingId === order.id}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeSection === "simulator" && (
          <div className="max-w-lg mx-auto">
            <div className="bg-white rounded-xl border border-orange-200 shadow-sm overflow-hidden">
              <div className="bg-green-600 text-white px-4 py-3 flex items-center gap-2">
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center text-lg">📱</div>
                <div>
                  <div className="font-semibold">Simulador WhatsApp</div>
                  <div className="text-xs text-green-200">Teste o bot aqui mesmo</div>
                </div>
              </div>

              <div className="p-4">
                <div className="mb-3">
                  <label className="text-xs font-medium text-gray-500 block mb-1">Número do cliente</label>
                  <input
                    value={simPhone}
                    onChange={e => setSimPhone(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                    placeholder="5511999998888"
                  />
                </div>

                {simReply && (
                  <div className="mb-4 bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-sm text-gray-800 whitespace-pre-wrap">
                    <div className="text-xs text-green-600 font-medium mb-1">Resposta do bot:</div>
                    {simReply}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    value={simMsg}
                    onChange={e => setSimMsg(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSimulate()}
                    placeholder="Digite uma mensagem..."
                    className="flex-1 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                    disabled={simLoading}
                  />
                  <button
                    onClick={handleSimulate}
                    disabled={simLoading || !simMsg.trim()}
                    className="bg-orange-500 text-white rounded-xl px-4 py-2 font-medium text-sm hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {simLoading ? "..." : "Enviar"}
                  </button>
                </div>

                <div className="mt-3">
                  <div className="text-xs text-gray-400 mb-2">Exemplos rápidos:</div>
                  <div className="flex flex-wrap gap-2">
                    {["Quero um x-tudo", "Pizza calabresa sem cebola", "2 coca-colas geladas", "Quanto custa o x-bacon?"].map(msg => (
                      <button
                        key={msg}
                        onClick={() => setSimMsg(msg)}
                        className="text-xs px-2 py-1 bg-orange-50 border border-orange-200 text-orange-700 rounded-lg hover:bg-orange-100 transition-colors"
                      >
                        {msg}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
              <div className="font-semibold mb-1">Como integrar com o WhatsApp real?</div>
              <div className="text-xs space-y-1">
                <p>Endpoint para receber mensagens: <code className="bg-blue-100 px-1 rounded">POST /api/whatsapp/webhook</code></p>
                <p>Corpo: <code className="bg-blue-100 px-1 rounded">{"{ phone, message, name? }"}</code></p>
                <p>Resposta: <code className="bg-blue-100 px-1 rounded">{"{ reply: string }"}</code></p>
                <p className="mt-2">Compatible com WhatsApp Business API (Meta), Evolution API, Baileys, WPPConnect, etc.</p>
              </div>
            </div>
          </div>
        )}

        {activeSection === "integration" && (
          <div className="max-w-2xl mx-auto space-y-4">

            {/* Status card */}
            <div className="bg-white rounded-2xl border border-orange-100 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-green-600 to-green-500 px-6 py-4 flex items-center gap-3">
                <span className="text-3xl">💬</span>
                <div className="text-white">
                  <div className="font-bold text-lg leading-tight">Integração Z-API</div>
                  <div className="text-green-100 text-xs">WhatsApp Business · Recebimento automático de pedidos</div>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  {zapiStatus?.connected ? (
                    <span className="flex items-center gap-1.5 text-xs font-semibold bg-white/20 text-white rounded-full px-3 py-1">
                      <span className="w-2 h-2 bg-green-300 rounded-full animate-pulse" />
                      Conectado
                    </span>
                  ) : zapiStatus?.configured ? (
                    <span className="flex items-center gap-1.5 text-xs font-semibold bg-white/20 text-white rounded-full px-3 py-1">
                      <span className="w-2 h-2 bg-yellow-300 rounded-full" />
                      Configurado
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-xs font-semibold bg-white/20 text-white rounded-full px-3 py-1">
                      <span className="w-2 h-2 bg-gray-300 rounded-full" />
                      Não configurado
                    </span>
                  )}
                </div>
              </div>

              <div className="p-6 space-y-4">

                {/* Disconnect alert */}
                {zapiStatus?.configured && !zapiStatus.connected && zapiStatus.lastDisconnectedAt && (
                  <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                    <span className="text-xl mt-0.5">⚠️</span>
                    <div>
                      <div className="text-sm font-semibold text-red-700">WhatsApp desconectado</div>
                      <div className="text-xs text-red-600 mt-0.5">
                        Última desconexão: {new Date(zapiStatus.lastDisconnectedAt).toLocaleString("pt-BR")}
                      </div>
                      <div className="text-xs text-red-500 mt-1">Abra o app Z-API e escaneie o QR Code novamente para reconectar.</div>
                    </div>
                  </div>
                )}

                {/* WhatsApp number */}
                {zapiStatus?.phone && (
                  <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                    <span className="text-xl">📱</span>
                    <div className="flex-1">
                      <div className="text-xs text-green-600 font-semibold uppercase tracking-wide">Número conectado</div>
                      <div className="font-bold text-green-800">{zapiStatus.phone}</div>
                    </div>
                    {zapiStatus.lastConnectedAt && (
                      <div className="text-right">
                        <div className="text-xs text-green-500">Desde</div>
                        <div className="text-xs font-medium text-green-700">{new Date(zapiStatus.lastConnectedAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</div>
                      </div>
                    )}
                  </div>
                )}

                {/* Feature badges */}
                <div>
                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Recursos ativos</div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { icon: "🎤", label: "Transcrição de áudio", desc: "Whisper AI", active: true },
                      { icon: "🖼️", label: "Suporte a imagens", desc: "usa legenda do WhatsApp", active: true },
                      { icon: "🔁", label: "Anti-duplicação", desc: "dedup por messageId (60s)", active: true },
                      { icon: "📡", label: "Monitor de conexão", desc: "detecta desconexão", active: true },
                      { icon: "🤖", label: "Criação de pedido", desc: "automática via IA", active: true },
                      { icon: "🖨️", label: "Impressão automática", desc: "2 vias ao confirmar", active: true },
                      { icon: "✅", label: "Confirmação ao cliente", desc: "resposta automática", active: true },
                      { icon: "🚫", label: "Ignora grupos", desc: "só chats diretos", active: true },
                    ].map(f => (
                      <div key={f.label} className="flex items-center gap-2.5 bg-gray-50 border border-gray-100 rounded-xl px-3 py-2.5">
                        <span className="text-base">{f.icon}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-gray-700 leading-tight">{f.label}</div>
                          <div className="text-[10px] text-gray-400 leading-tight truncate">{f.desc}</div>
                        </div>
                        <span className="ml-auto shrink-0 w-1.5 h-1.5 rounded-full bg-green-500" />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Webhook URL */}
                <div>
                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">URL do Webhook (configurar na Z-API)</div>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 bg-gray-900 text-green-400 text-xs px-4 py-3 rounded-xl font-mono truncate">
                      {zapiStatus?.webhookUrl ?? `${BASE}/zapi/webhook`}
                    </code>
                    <button
                      onClick={() => {
                        const url = zapiStatus?.webhookUrl ?? `${BASE}/zapi/webhook`;
                        navigator.clipboard.writeText(url).then(() => {
                          setZapiCopied(true);
                          setTimeout(() => setZapiCopied(false), 2000);
                        });
                      }}
                      className="shrink-0 text-xs px-3 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium transition-colors"
                    >
                      {zapiCopied ? "✓ Copiado" : "📋 Copiar"}
                    </button>
                  </div>
                </div>

                {/* Variables status */}
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { name: "ZAPI_INSTANCE_ID", key: "instanceId", label: "Instance ID", desc: "Identificador da instância" },
                    { name: "ZAPI_TOKEN", key: "token", label: "Token", desc: "Token da instância" },
                    { name: "ZAPI_CLIENT_TOKEN", key: "clientToken", label: "Client-Token", desc: "Obrigatório para envio de mensagens" },
                  ].map(v => (
                    <div key={v.name} className={`flex items-center justify-between rounded-xl px-4 py-2.5 border ${zapiStatus?.configured && v.key === "clientToken" && !zapiStatus.features ? "bg-red-50 border-red-200" : "bg-gray-50 border-gray-100"}`}>
                      <div className="flex-1 min-w-0">
                        <code className="text-xs font-mono text-gray-700">{v.name}</code>
                        <div className="text-[10px] text-gray-400 leading-tight">{v.desc}</div>
                      </div>
                      {zapiStatus?.configured && v.key !== "clientToken" ? (
                        <span className="ml-2 shrink-0 text-xs font-semibold text-green-600 bg-green-100 px-2 py-0.5 rounded-full">✓ Definida</span>
                      ) : zapiStatus?.clientTokenSet && v.key === "clientToken" ? (
                        <span className="ml-2 shrink-0 text-xs font-semibold text-green-600 bg-green-100 px-2 py-0.5 rounded-full">✓ Definida</span>
                      ) : (
                        <span className="ml-2 shrink-0 text-xs font-semibold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">⚠ Obrigatória</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Test send */}
            {zapiStatus?.configured && zapiStatus.clientTokenSet && (
              <div className="bg-white rounded-2xl border border-blue-100 shadow-sm p-6">
                <div className="font-bold text-gray-900 mb-1">🧪 Testar envio de mensagem</div>
                <div className="text-xs text-gray-500 mb-4">Envia uma mensagem de teste diretamente pelo Z-API para verificar se o envio está funcionando.</div>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    placeholder="Número com DDD (ex: 5511999999999)"
                    value={testSendPhone}
                    onChange={e => setTestSendPhone(e.target.value.replace(/\D/g, ""))}
                    className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                  />
                  <button
                    disabled={testSendLoading || testSendPhone.length < 10}
                    onClick={async () => {
                      setTestSendLoading(true);
                      setTestSendResult(null);
                      try {
                        const r = await fetch(`${BASE}/zapi/test-send`, {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ phone: testSendPhone, message: "✅ Teste do bot - envio funcionando!" }),
                        });
                        const data = await r.json() as typeof testSendResult;
                        setTestSendResult(data);
                      } catch {
                        setTestSendResult({ ok: false, status: 0, response: "Erro de rede" });
                      } finally {
                        setTestSendLoading(false);
                      }
                    }}
                    className="shrink-0 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-semibold transition-colors"
                  >
                    {testSendLoading ? "Enviando..." : "Enviar teste"}
                  </button>
                </div>
                {testSendResult && (
                  <div className={`mt-3 rounded-xl px-4 py-3 text-xs font-mono whitespace-pre-wrap break-all ${testSendResult.ok ? "bg-green-50 text-green-800 border border-green-200" : "bg-red-50 text-red-800 border border-red-200"}`}>
                    {testSendResult.ok
                      ? `✅ Enviado com sucesso!\nID: ${(testSendResult.response as Record<string, string>)?.messageId ?? "-"}`
                      : `❌ Erro ${testSendResult.status}\n${JSON.stringify(testSendResult.response, null, 2)}`}
                  </div>
                )}
              </div>
            )}

            {/* Setup instructions */}
            <div className="bg-white rounded-2xl border border-orange-100 shadow-sm p-6">
              <div className="font-bold text-gray-900 mb-4">📋 Como configurar passo a passo</div>
              <ol className="space-y-4 text-sm text-gray-700">
                <li className="flex gap-3">
                  <span className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">1</span>
                  <div>
                    <div className="font-semibold">Crie uma conta na Z-API</div>
                    <div className="text-gray-500 text-xs mt-0.5">Acesse <span className="font-mono text-orange-600">app.z-api.io</span> e crie uma instância de WhatsApp.</div>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">2</span>
                  <div>
                    <div className="font-semibold">Copie o Instance ID e o Token</div>
                    <div className="text-gray-500 text-xs mt-0.5">Na dashboard da Z-API, vá em sua instância → encontre o <span className="font-mono">Instance ID</span> e o <span className="font-mono">Token</span>.</div>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">3</span>
                  <div>
                    <div className="font-semibold">Defina as variáveis de ambiente no Replit</div>
                    <div className="text-gray-500 text-xs mt-0.5">Abra a aba <span className="font-mono text-orange-600">Secrets</span> no Replit e adicione:</div>
                    <div className="mt-2 bg-gray-900 text-green-400 font-mono text-xs rounded-lg p-3 space-y-1">
                      <div>ZAPI_INSTANCE_ID = <span className="text-yellow-300">sua-instance-id</span></div>
                      <div>ZAPI_TOKEN = <span className="text-yellow-300">seu-token</span></div>
                      <div className="text-gray-500"># Opcional — para segurança extra:</div>
                      <div>ZAPI_CLIENT_TOKEN = <span className="text-yellow-300">seu-client-token</span></div>
                    </div>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">4</span>
                  <div>
                    <div className="font-semibold">Configure o Webhook na Z-API</div>
                    <div className="text-gray-500 text-xs mt-0.5">Na Z-API, vá em <span className="font-mono">Webhooks → On Message Received</span> e cole a URL acima.</div>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">5</span>
                  <div>
                    <div className="font-semibold">Conecte o WhatsApp</div>
                    <div className="text-gray-500 text-xs mt-0.5">Na Z-API, escaneie o QR Code com o WhatsApp Business da pizzaria. Os pedidos passarão a chegar automaticamente aqui.</div>
                  </div>
                </li>
              </ol>
            </div>

            {/* How it works */}
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 text-sm text-blue-800">
              <div className="font-semibold mb-2">⚡ Como funciona</div>
              <div className="space-y-1.5 text-xs text-blue-700">
                <p>1. Cliente envia mensagem no WhatsApp Business da pizzaria</p>
                <p>2. Z-API encaminha a mensagem para o webhook <code className="bg-blue-100 px-1 rounded">/api/zapi/webhook</code></p>
                <p>3. O bot de IA processa o pedido (mesmo bot do simulador)</p>
                <p>4. A resposta é enviada de volta ao cliente via Z-API automaticamente</p>
                <p>5. Pedidos confirmados aparecem neste painel em tempo real</p>
              </div>
            </div>

          </div>
        )}
      </main>

      {/* Printer settings modal */}
      <PrinterSettingsModal
        open={printerSettingsOpen}
        onClose={() => setPrinterSettingsOpen(false)}
        settings={printerSettings}
        onSettingsChange={updatePrinterSettings}
      />
    </div>
  );
}

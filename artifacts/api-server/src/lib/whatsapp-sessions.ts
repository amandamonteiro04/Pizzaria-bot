import type { OrderItem } from "@workspace/db";

export type ConversationState = "greeting" | "taking_order" | "ask_address" | "confirm_address" | "ask_name" | "ask_more" | "confirm_order" | "ask_payment" | "confirmed" | "done";

export type Session = {
  id: string;
  phone: string;
  state: ConversationState;
  customerName: string | null;
  address: string | null;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string | null;
  orderId: number | null;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  createdAt: Date;
  updatedAt: Date;
  // Modo humano
  botPaused: boolean;
  needsHuman: boolean;
  lastCustomerMessage: string | null;
  lastMessageAt: Date | null;
};

const sessions = new Map<string, Session>();

export function getOrCreateSession(phone: string): Session {
  let session = sessions.get(phone);
  if (!session) {
    session = {
      id: phone,
      phone,
      state: "greeting",
      customerName: null,
      address: null,
      items: [],
      subtotal: 0,
      deliveryFee: 0,
      total: 0,
      paymentMethod: null,
      orderId: null,
      history: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      botPaused: false,
      needsHuman: false,
      lastCustomerMessage: null,
      lastMessageAt: null,
    };
    sessions.set(phone, session);
  }
  return session;
}

export function updateSession(phone: string, updates: Partial<Session>): Session {
  const session = getOrCreateSession(phone);
  Object.assign(session, updates, { updatedAt: new Date() });
  sessions.set(phone, session);
  return session;
}

export function resetSession(phone: string): Session {
  sessions.delete(phone);
  return getOrCreateSession(phone);
}

export function getAllSessions(): Session[] {
  return Array.from(sessions.values());
}

export function getSession(phone: string): Session | undefined {
  return sessions.get(phone);
}

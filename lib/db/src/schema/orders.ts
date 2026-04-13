import { pgTable, serial, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const ordersTable = pgTable("orders", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  customerName: text("customer_name"),
  customerPhone: text("customer_phone"),
  address: text("address"),
  items: jsonb("items").$type<OrderItem[]>(),
  subtotal: integer("subtotal").default(0),
  deliveryFee: integer("delivery_fee").default(0),
  total: integer("total").default(0),
  paymentMethod: text("payment_method"),
  status: text("status").notNull().default("pending"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  printedAt: timestamp("printed_at"),
});

export type OrderItem = {
  name: string;
  quantity: number;
  unitPrice: number;
  modifications?: string[];
  notes?: string;
};

export const insertOrderSchema = createInsertSchema(ordersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof ordersTable.$inferSelect;

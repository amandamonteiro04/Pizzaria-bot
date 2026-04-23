import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable } from "@workspace/db";
import { desc, eq, sql } from "drizzle-orm";
import { getDeliveryTime, setDeliveryTime } from "../lib/store-config";

const router = Router();

router.get("/dashboard/orders", async (req, res) => {
  const limit = parseInt((req.query["limit"] as string) ?? "50");
  const status = req.query["status"] as string | undefined;

  let query = db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt)).limit(limit);

  const orders = await query;

  const filtered = status ? orders.filter(o => o.status === status) : orders;
  res.json({ orders: filtered });
});

router.get("/dashboard/stats", async (req, res) => {
  const orders = await db.select().from(ordersTable);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayOrders = orders.filter(o => o.createdAt && new Date(o.createdAt) >= today);
  const totalRevenue = todayOrders.reduce((sum, o) => sum + (o.total ?? 0), 0);
  const confirmedOrders = todayOrders.filter(o => o.status === "confirmed").length;

  res.json({
    today: {
      totalOrders: todayOrders.length,
      confirmedOrders,
      totalRevenue,
      totalRevenueText: `R$ ${(totalRevenue / 100).toFixed(2).replace(".", ",")}`,
    },
    allTime: {
      totalOrders: orders.length,
    },
  });
});

router.get("/dashboard/config/delivery-time", (req, res) => {
  res.json({ deliveryTime: getDeliveryTime() });
});

router.put("/dashboard/config/delivery-time", (req, res) => {
  const { deliveryTime } = req.body as { deliveryTime?: string };
  if (!deliveryTime || typeof deliveryTime !== "string" || deliveryTime.trim().length === 0) {
    res.status(400).json({ error: "deliveryTime é obrigatório" });
    return;
  }
  setDeliveryTime(deliveryTime);
  res.json({ deliveryTime: getDeliveryTime() });
});

router.patch("/dashboard/orders/:id/status", async (req, res) => {
  const id = parseInt(req.params["id"] ?? "0");
  const { status } = req.body as { status: string };

  if (!["pending", "confirmed", "preparing", "delivering", "done", "cancelled"].includes(status)) {
    res.status(400).json({ error: "Invalid status" });
    return;
  }

  const updated = await db.update(ordersTable).set({ status, updatedAt: new Date() }).where(eq(ordersTable.id, id)).returning();
  res.json({ order: updated[0] });
});

export default router;

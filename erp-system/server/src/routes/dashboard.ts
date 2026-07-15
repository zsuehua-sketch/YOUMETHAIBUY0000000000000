import { Router } from "express";
import { db } from "../db/client.js";
import { invoices, customers, products, inventoryLogs } from "../db/schema.js";
import { requireAuth } from "../middleware/auth.js";
import { desc, eq, sql } from "drizzle-orm";

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

dashboardRouter.get("/summary", async (_req, res) => {
  const allInvoices = await db.select().from(invoices);
  const allCustomers = await db.select().from(customers);
  const allProducts = await db.select().from(products);

  const totalRevenue = allInvoices.filter((i) => i.status === "paid").reduce((s, i) => s + i.total, 0);
  const unpaidCount = allInvoices.filter((i) => ["confirmed", "pending"].includes(i.status)).length;
  const lowStockCount = allProducts.filter((p) => p.currentStock <= (p.minStock || 0)).length;

  // 近6个月月度收入（按 paid 发票的创建月份粗略统计）
  const monthlyMap: Record<string, number> = {};
  for (const inv of allInvoices) {
    if (inv.status !== "paid") continue;
    const month = String(inv.createdAt).slice(0, 7); // YYYY-MM
    monthlyMap[month] = (monthlyMap[month] || 0) + inv.total;
  }
  const monthlyRevenue = Object.entries(monthlyMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([month, total]) => ({ month, total }));

  res.json({
    totalRevenue,
    invoiceCount: allInvoices.length,
    unpaidCount,
    customerCount: allCustomers.length,
    productCount: allProducts.length,
    lowStockCount,
    monthlyRevenue,
  });
});

dashboardRouter.get("/recent-transactions", async (_req, res) => {
  const rows = await db
    .select({
      id: inventoryLogs.id,
      type: inventoryLogs.type,
      quantity: inventoryLogs.quantity,
      createdAt: inventoryLogs.createdAt,
      productName: products.name,
      invoiceId: inventoryLogs.invoiceId,
    })
    .from(inventoryLogs)
    .leftJoin(products, eq(inventoryLogs.productId, products.id))
    .orderBy(desc(inventoryLogs.createdAt))
    .limit(10);
  res.json(rows);
});

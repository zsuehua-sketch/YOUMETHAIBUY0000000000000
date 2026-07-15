import { Router } from "express";
import { z } from "zod";
import { db } from "../db/client.js";
import { inventoryLogs, products, companySettings } from "../db/schema.js";
import { eq, desc, sql, lte } from "drizzle-orm";
import { requireAuth, requireRole } from "../middleware/auth.js";

export const inventoryRouter = Router();
inventoryRouter.use(requireAuth);

// 库存流水列表
inventoryRouter.get("/logs", async (_req, res) => {
  const rows = await db
    .select({
      id: inventoryLogs.id,
      type: inventoryLogs.type,
      quantity: inventoryLogs.quantity,
      notes: inventoryLogs.notes,
      createdAt: inventoryLogs.createdAt,
      invoiceId: inventoryLogs.invoiceId,
      productId: inventoryLogs.productId,
      productName: products.name,
    })
    .from(inventoryLogs)
    .leftJoin(products, eq(inventoryLogs.productId, products.id))
    .orderBy(desc(inventoryLogs.createdAt))
    .limit(200);
  res.json(rows);
});

// 低库存预警
inventoryRouter.get("/alerts", async (_req, res) => {
  const settingsRows = await db.select().from(companySettings).limit(1);
  const rows = await db.select().from(products);
  const low = rows.filter((p) => p.currentStock <= (p.minStock || 0));
  res.json(low);
});

const adjustSchema = z.object({
  productId: z.number(),
  type: z.enum(["in", "out", "adjust"]),
  quantity: z.number(),
  notes: z.string().optional(),
});

// 手动入库/出库/调整
inventoryRouter.post("/adjust", requireRole("staff"), async (req, res) => {
  const parsed = adjustSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.errors[0].message });
  const { productId, type, quantity, notes } = parsed.data;

  const rows = await db.select().from(products).where(eq(products.id, productId));
  const product = rows[0];
  if (!product) return res.status(404).json({ error: "产品不存在" });

  let delta = 0;
  if (type === "in") delta = Math.abs(quantity);
  else if (type === "out") delta = -Math.abs(quantity);
  else delta = quantity; // adjust 允许正负，直接指定增减量

  const newStock = product.currentStock + delta;
  if (newStock < 0) return res.status(400).json({ error: "库存不足，无法出库" });

  await db.update(products).set({ currentStock: newStock }).where(eq(products.id, productId));
  await db.insert(inventoryLogs).values({
    productId,
    type,
    quantity: delta,
    notes,
    createdBy: req.user!.id,
  });

  res.json({ success: true, currentStock: newStock });
});

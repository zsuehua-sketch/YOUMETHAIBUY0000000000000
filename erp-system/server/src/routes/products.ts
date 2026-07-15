import { Router } from "express";
import { z } from "zod";
import { db } from "../db/client.js";
import { products } from "../db/schema.js";
import { eq, like, desc } from "drizzle-orm";
import { requireAuth, requireRole } from "../middleware/auth.js";

export const productsRouter = Router();
productsRouter.use(requireAuth);

productsRouter.get("/", async (req, res) => {
  const q = (req.query.q as string) || "";
  const rows = q
    ? await db.select().from(products).where(like(products.name, `%${q}%`)).orderBy(desc(products.id))
    : await db.select().from(products).orderBy(desc(products.id));
  res.json(rows);
});

const productSchema = z.object({
  name: z.string().min(1, "请填写产品名称"),
  sku: z.string().optional(),
  unit: z.string().optional(),
  unitPrice: z.number().min(0),
  currentStock: z.number().min(0).optional(),
  minStock: z.number().min(0).optional(),
  category: z.string().optional(),
  description: z.string().optional(),
});

productsRouter.post("/", requireRole("staff"), async (req, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.errors[0].message });
  const [created] = await db.insert(products).values(parsed.data).returning();
  res.status(201).json(created);
});

productsRouter.put("/:id", requireRole("staff"), async (req, res) => {
  const id = Number(req.params.id);
  const parsed = productSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.errors[0].message });
  await db.update(products).set(parsed.data).where(eq(products.id, id));
  res.json({ success: true });
});

productsRouter.delete("/:id", requireRole("manager"), async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(products).where(eq(products.id, id));
  res.json({ success: true });
});

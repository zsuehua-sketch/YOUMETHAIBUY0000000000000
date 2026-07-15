import { Router } from "express";
import { z } from "zod";
import { db } from "../db/client.js";
import { customers, invoices } from "../db/schema.js";
import { eq, like, desc } from "drizzle-orm";
import { requireAuth, requireRole } from "../middleware/auth.js";

export const customersRouter = Router();
customersRouter.use(requireAuth);

customersRouter.get("/", async (req, res) => {
  const q = (req.query.q as string) || "";
  const rows = q
    ? await db.select().from(customers).where(like(customers.companyName, `%${q}%`)).orderBy(desc(customers.id))
    : await db.select().from(customers).orderBy(desc(customers.id));
  res.json(rows);
});

customersRouter.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const rows = await db.select().from(customers).where(eq(customers.id, id));
  if (!rows[0]) return res.status(404).json({ error: "客户不存在" });

  const invoiceHistory = await db
    .select()
    .from(invoices)
    .where(eq(invoices.customerId, id))
    .orderBy(desc(invoices.createdAt));

  res.json({ ...rows[0], invoices: invoiceHistory });
});

const customerSchema = z.object({
  companyName: z.string().min(1, "请填写公司名称"),
  taxId: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  contactPerson: z.string().optional(),
  category: z.enum(["vip", "normal", "new"]).optional(),
  creditLimit: z.number().optional(),
  paymentTerms: z.string().optional(),
});

customersRouter.post("/", requireRole("staff"), async (req, res) => {
  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.errors[0].message });
  const [created] = await db.insert(customers).values(parsed.data).returning();
  res.status(201).json(created);
});

customersRouter.put("/:id", requireRole("staff"), async (req, res) => {
  const id = Number(req.params.id);
  const parsed = customerSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.errors[0].message });
  await db.update(customers).set(parsed.data).where(eq(customers.id, id));
  res.json({ success: true });
});

customersRouter.delete("/:id", requireRole("manager"), async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(customers).where(eq(customers.id, id));
  res.json({ success: true });
});

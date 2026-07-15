import { Router } from "express";
import { z } from "zod";
import { db } from "../db/client.js";
import { invoices, invoiceItems, customers, products, inventoryLogs, companySettings } from "../db/schema.js";
import { eq, desc, and, gte, lte } from "drizzle-orm";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { generateInvoiceNumber } from "../utils/invoiceNumber.js";
import { generateInvoicePdf } from "../pdf/invoicePdf.js";

export const invoicesRouter = Router();
invoicesRouter.use(requireAuth);

// 列表：支持按状态、客户、日期范围、发票号筛选
invoicesRouter.get("/", async (req, res) => {
  const { status, from, to, q } = req.query as Record<string, string>;
  let rows = await db
    .select({
      id: invoices.id,
      invoiceNumber: invoices.invoiceNumber,
      status: invoices.status,
      total: invoices.total,
      createdAt: invoices.createdAt,
      customerId: invoices.customerId,
      customerName: customers.companyName,
    })
    .from(invoices)
    .leftJoin(customers, eq(invoices.customerId, customers.id))
    .orderBy(desc(invoices.createdAt));

  if (status) rows = rows.filter((r) => r.status === status);
  if (from) rows = rows.filter((r) => r.createdAt >= from);
  if (to) rows = rows.filter((r) => r.createdAt <= to + " 23:59:59");
  if (q)
    rows = rows.filter(
      (r) =>
        r.invoiceNumber.toLowerCase().includes(q.toLowerCase()) ||
        (r.customerName || "").toLowerCase().includes(q.toLowerCase())
    );

  res.json(rows);
});

// 详情（含明细项）
invoicesRouter.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const rows = await db.select().from(invoices).where(eq(invoices.id, id));
  if (!rows[0]) return res.status(404).json({ error: "发票不存在" });

  const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, id));
  const customerRows = await db.select().from(customers).where(eq(customers.id, rows[0].customerId));

  res.json({ ...rows[0], items, customer: customerRows[0] });
});

const itemSchema = z.object({
  productId: z.number().optional(),
  description: z.string().min(1),
  quantity: z.number().positive(),
  unitPrice: z.number().min(0),
});

const createSchema = z.object({
  customerId: z.number(),
  items: z.array(itemSchema).min(1, "至少添加一项产品/服务"),
  whtRate: z.number().min(0).optional(),
  notes: z.string().optional(),
});

invoicesRouter.post("/", requireRole("staff"), async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.errors[0].message });
  const { customerId, items, whtRate = 0, notes } = parsed.data;

  const settingsRows = await db.select().from(companySettings).limit(1);
  const vatRate = settingsRows[0]?.vatRate ?? 7;

  const subtotal = items.reduce((sum, it) => sum + it.quantity * it.unitPrice, 0);
  const vatAmount = Math.round(subtotal * (vatRate / 100) * 100) / 100;
  const whtAmount = Math.round(subtotal * (whtRate / 100) * 100) / 100;
  const total = Math.round((subtotal + vatAmount - whtAmount) * 100) / 100;

  const invoiceNumber = await generateInvoiceNumber();

  const [created] = await db
    .insert(invoices)
    .values({
      invoiceNumber,
      customerId,
      status: "draft",
      subtotal,
      vatRate,
      vatAmount,
      whtRate,
      whtAmount,
      total,
      notes,
      createdBy: req.user!.id,
    })
    .returning();

  for (const it of items) {
    await db.insert(invoiceItems).values({
      invoiceId: created.id,
      productId: it.productId,
      description: it.description,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      amount: Math.round(it.quantity * it.unitPrice * 100) / 100,
    });
  }

  res.status(201).json(created);
});

const updateSchema = z.object({
  customerId: z.number().optional(),
  items: z.array(itemSchema).optional(),
  whtRate: z.number().optional(),
  notes: z.string().optional(),
});

// 编辑（仅草稿状态可编辑明细）
invoicesRouter.put("/:id", requireRole("staff"), async (req, res) => {
  const id = Number(req.params.id);
  const rows = await db.select().from(invoices).where(eq(invoices.id, id));
  const invoice = rows[0];
  if (!invoice) return res.status(404).json({ error: "发票不存在" });
  if (invoice.status !== "draft") return res.status(400).json({ error: "仅草稿状态的发票可以编辑" });

  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.errors[0].message });
  const { customerId, items, whtRate, notes } = parsed.data;

  if (items) {
    await db.delete(invoiceItems).where(eq(invoiceItems.invoiceId, id));
    const subtotal = items.reduce((sum, it) => sum + it.quantity * it.unitPrice, 0);
    const vatAmount = Math.round(subtotal * (invoice.vatRate / 100) * 100) / 100;
    const effectiveWht = whtRate ?? invoice.whtRate;
    const whtAmount = Math.round(subtotal * (effectiveWht / 100) * 100) / 100;
    const total = Math.round((subtotal + vatAmount - whtAmount) * 100) / 100;

    for (const it of items) {
      await db.insert(invoiceItems).values({
        invoiceId: id,
        productId: it.productId,
        description: it.description,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        amount: Math.round(it.quantity * it.unitPrice * 100) / 100,
      });
    }

    await db
      .update(invoices)
      .set({
        customerId: customerId ?? invoice.customerId,
        subtotal,
        vatAmount,
        whtRate: effectiveWht,
        whtAmount,
        total,
        notes: notes ?? invoice.notes,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(invoices.id, id));
  } else {
    await db
      .update(invoices)
      .set({ customerId: customerId ?? invoice.customerId, notes: notes ?? invoice.notes })
      .where(eq(invoices.id, id));
  }

  res.json({ success: true });
});

// 状态流转：confirmed 时自动扣库存；从 confirmed/paid 取消时自动回滚库存
invoicesRouter.post("/:id/status", requireRole("staff"), async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({ status: z.enum(["draft", "pending", "confirmed", "paid", "cancelled"]) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "状态不合法" });
  const newStatus = parsed.data.status;

  const rows = await db.select().from(invoices).where(eq(invoices.id, id));
  const invoice = rows[0];
  if (!invoice) return res.status(404).json({ error: "发票不存在" });

  const wasStockDeducted = ["confirmed", "paid"].includes(invoice.status);
  const willDeductStock = ["confirmed", "paid"].includes(newStatus);

  // confirmed 时扣库存（仅首次从非扣减状态转入时执行）
  if (!wasStockDeducted && willDeductStock) {
    const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, id));
    for (const item of items) {
      if (!item.productId) continue;
      const pRows = await db.select().from(products).where(eq(products.id, item.productId));
      const product = pRows[0];
      if (!product) continue;
      const newStock = product.currentStock - item.quantity;
      await db.update(products).set({ currentStock: newStock }).where(eq(products.id, item.productId));
      await db.insert(inventoryLogs).values({
        productId: item.productId,
        type: "sale",
        quantity: -item.quantity,
        invoiceId: id,
        notes: `发票 ${invoice.invoiceNumber} 确认，自动扣库存`,
        createdBy: req.user!.id,
      });
    }
  }

  // 取消时回滚库存（仅之前已扣减过的才回滚）
  if (wasStockDeducted && newStatus === "cancelled") {
    const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, id));
    for (const item of items) {
      if (!item.productId) continue;
      const pRows = await db.select().from(products).where(eq(products.id, item.productId));
      const product = pRows[0];
      if (!product) continue;
      const newStock = product.currentStock + item.quantity;
      await db.update(products).set({ currentStock: newStock }).where(eq(products.id, item.productId));
      await db.insert(inventoryLogs).values({
        productId: item.productId,
        type: "in",
        quantity: item.quantity,
        invoiceId: id,
        notes: `发票 ${invoice.invoiceNumber} 取消，库存回滚`,
        createdBy: req.user!.id,
      });
    }
  }

  await db.update(invoices).set({ status: newStatus, updatedAt: new Date().toISOString() }).where(eq(invoices.id, id));
  res.json({ success: true });
});

invoicesRouter.delete("/:id", requireRole("manager"), async (req, res) => {
  const id = Number(req.params.id);
  const rows = await db.select().from(invoices).where(eq(invoices.id, id));
  if (!rows[0]) return res.status(404).json({ error: "发票不存在" });
  if (rows[0].status !== "draft") return res.status(400).json({ error: "仅草稿状态的发票可以删除" });
  await db.delete(invoiceItems).where(eq(invoiceItems.invoiceId, id));
  await db.delete(invoices).where(eq(invoices.id, id));
  res.json({ success: true });
});

// PDF 下载
invoicesRouter.get("/:id/pdf", async (req, res) => {
  const id = Number(req.params.id);
  const rows = await db.select().from(invoices).where(eq(invoices.id, id));
  const invoice = rows[0];
  if (!invoice) return res.status(404).json({ error: "发票不存在" });

  const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, id));
  const customerRows = await db.select().from(customers).where(eq(customers.id, invoice.customerId));
  const settingsRows = await db.select().from(companySettings).limit(1);
  const docType = (req.query.type as string) || "invoice";

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="${invoice.invoiceNumber}.pdf"`);

  generateInvoicePdf(res, {
    invoice,
    items,
    customer: customerRows[0],
    company: settingsRows[0],
    docType,
  });
});

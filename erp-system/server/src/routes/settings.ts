import { Router } from "express";
import { z } from "zod";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { db } from "../db/client.js";
import { companySettings } from "../db/schema.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { eq } from "drizzle-orm";

export const settingsRouter = Router();
settingsRouter.use(requireAuth);

const uploadDir = `${process.env.DATA_DIR || "./data"}/uploads`;
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

settingsRouter.get("/", async (_req, res) => {
  const rows = await db.select().from(companySettings).limit(1);
  res.json(rows[0] || {});
});

const settingsSchema = z.object({
  companyName: z.string().optional(),
  taxId: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  website: z.string().optional(),
  invoicePrefix: z.string().optional(),
  invoiceStartNumber: z.number().optional(),
  bankName: z.string().optional(),
  bankBranch: z.string().optional(),
  bankAccountNumber: z.string().optional(),
  bankAccountName: z.string().optional(),
  vatRate: z.number().optional(),
  whtRate: z.number().optional(),
  lowStockThreshold: z.number().optional(),
});

settingsRouter.put("/", requireRole("admin"), async (req, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.errors[0].message });
  const rows = await db.select().from(companySettings).limit(1);
  const id = rows[0]?.id;
  if (id) {
    await db.update(companySettings).set(parsed.data).where(eq(companySettings.id, id));
  }
  res.json({ success: true });
});

settingsRouter.post("/logo", requireRole("admin"), upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "未收到文件" });
  const url = `/uploads/${req.file.filename}`;
  const rows = await db.select().from(companySettings).limit(1);
  const id = rows[0]?.id;
  if (id) {
    await db.update(companySettings).set({ logoUrl: url }).where(eq(companySettings.id, id));
  }
  res.json({ url });
});

settingsRouter.post("/stamp", requireRole("admin"), upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "未收到文件" });
  const url = `/uploads/${req.file.filename}`;
  const rows = await db.select().from(companySettings).limit(1);
  const id = rows[0]?.id;
  if (id) {
    await db.update(companySettings).set({ stampUrl: url }).where(eq(companySettings.id, id));
  }
  res.json({ url });
});

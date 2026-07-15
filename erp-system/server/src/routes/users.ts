import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "../db/client.js";
import { users, auditLogs } from "../db/schema.js";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole } from "../middleware/auth.js";

export const usersRouter = Router();
usersRouter.use(requireAuth, requireRole("admin"));

usersRouter.get("/", async (_req, res) => {
  const rows = await db
    .select({
      id: users.id,
      username: users.username,
      name: users.name,
      role: users.role,
      isActive: users.isActive,
      createdAt: users.createdAt,
    })
    .from(users);
  res.json(rows);
});

const createSchema = z.object({
  username: z.string().min(3, "用户名至少3位"),
  password: z.string().min(6, "密码至少6位"),
  name: z.string().min(1, "请填写姓名"),
  role: z.enum(["admin", "manager", "staff", "viewer"]),
});

usersRouter.post("/", async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.errors[0].message });

  const { username, password, name, role } = parsed.data;
  const existing = await db.select().from(users).where(eq(users.username, username));
  if (existing.length > 0) return res.status(400).json({ error: "该用户名已存在" });

  const passwordHash = await bcrypt.hash(password, 10);
  const [created] = await db
    .insert(users)
    .values({ username, passwordHash, name, role, isActive: true })
    .returning();

  await db.insert(auditLogs).values({
    userId: req.user!.id,
    action: "create_user",
    targetType: "user",
    targetId: created.id,
    detail: `创建账号 ${username}`,
  });

  res.status(201).json({ id: created.id, username, name, role });
});

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  role: z.enum(["admin", "manager", "staff", "viewer"]).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(6).optional(),
});

usersRouter.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.errors[0].message });

  const patch: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.password) {
    patch.passwordHash = await bcrypt.hash(parsed.data.password, 10);
    delete patch.password;
  }

  await db.update(users).set(patch).where(eq(users.id, id));

  await db.insert(auditLogs).values({
    userId: req.user!.id,
    action: "update_user",
    targetType: "user",
    targetId: id,
    detail: `更新账号 #${id}`,
  });

  res.json({ success: true });
});

usersRouter.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user!.id) return res.status(400).json({ error: "不能停用自己的账号" });
  // 采用软删除（停用），避免破坏历史数据关联
  await db.update(users).set({ isActive: false }).where(eq(users.id, id));
  res.json({ success: true });
});

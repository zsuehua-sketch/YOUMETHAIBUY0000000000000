import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "../db/client.js";
import { users, auditLogs } from "../db/schema.js";
import { eq } from "drizzle-orm";
import { signToken } from "../utils/jwt.js";
import { requireAuth } from "../middleware/auth.js";

export const authRouter = Router();

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "请输入用户名和密码" });

  const { username, password } = parsed.data;
  const rows = await db.select().from(users).where(eq(users.username, username));
  const user = rows[0];

  if (!user || !user.isActive) {
    return res.status(401).json({ error: "用户名或密码错误" });
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: "用户名或密码错误" });
  }

  const token = signToken({
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
  });

  await db.insert(auditLogs).values({
    userId: user.id,
    action: "login",
    detail: `用户 ${user.username} 登录`,
  });

  res.json({
    token,
    user: { id: user.id, username: user.username, name: user.name, role: user.role },
  });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  res.json({ user: req.user });
});

const changePasswordSchema = z.object({
  oldPassword: z.string().min(1),
  newPassword: z.string().min(6, "新密码至少6位"),
});

authRouter.post("/change-password", requireAuth, async (req, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.errors[0].message });
  }
  const { oldPassword, newPassword } = parsed.data;

  const rows = await db.select().from(users).where(eq(users.id, req.user!.id));
  const user = rows[0];
  if (!user) return res.status(404).json({ error: "用户不存在" });

  const ok = await bcrypt.compare(oldPassword, user.passwordHash);
  if (!ok) return res.status(400).json({ error: "旧密码不正确" });

  const newHash = await bcrypt.hash(newPassword, 10);
  await db.update(users).set({ passwordHash: newHash }).where(eq(users.id, user.id));

  res.json({ success: true });
});

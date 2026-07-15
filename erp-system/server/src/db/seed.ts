import "dotenv/config";
import bcrypt from "bcryptjs";
import { db, ensureTables } from "./client.js";
import { users } from "./schema.js";
import { eq } from "drizzle-orm";

async function main() {
  ensureTables();

  const username = process.env.ADMIN_USERNAME || "admin";
  const password = process.env.ADMIN_PASSWORD || "Admin@123456";
  const name = process.env.ADMIN_NAME || "系统管理员";

  const existing = await db.select().from(users).where(eq(users.username, username));
  if (existing.length > 0) {
    console.log(`管理员账号 "${username}" 已存在，跳过创建。`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await db.insert(users).values({
    username,
    passwordHash,
    name,
    role: "admin",
    isActive: true,
  });

  console.log("========================================");
  console.log("管理员账号创建成功：");
  console.log(`  用户名: ${username}`);
  console.log(`  密码:   ${password}`);
  console.log("  请登录后立即在「用户管理」中修改密码。");
  console.log("========================================");
}

main().then(() => process.exit(0));

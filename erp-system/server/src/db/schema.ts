import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// ============ 用户与权限 ============
export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: text("role", { enum: ["admin", "manager", "staff", "viewer"] })
    .notNull()
    .default("staff"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

// ============ 客户 ============
export const customers = sqliteTable("customers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  companyName: text("company_name").notNull(),
  taxId: text("tax_id"),
  address: text("address"),
  phone: text("phone"),
  email: text("email"),
  contactPerson: text("contact_person"),
  category: text("category", { enum: ["vip", "normal", "new"] }).default("new"),
  creditLimit: real("credit_limit").default(0),
  paymentTerms: text("payment_terms"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

// ============ 产品 ============
export const products = sqliteTable("products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  sku: text("sku").unique(),
  unit: text("unit").default("pcs"),
  unitPrice: real("unit_price").notNull().default(0),
  currentStock: integer("current_stock").notNull().default(0),
  minStock: integer("min_stock").notNull().default(0),
  category: text("category"),
  description: text("description"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

// ============ 发票 ============
export const invoices = sqliteTable("invoices", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  invoiceNumber: text("invoice_number").notNull().unique(),
  customerId: integer("customer_id")
    .notNull()
    .references(() => customers.id),
  status: text("status", {
    enum: ["draft", "pending", "confirmed", "paid", "cancelled"],
  })
    .notNull()
    .default("draft"),
  subtotal: real("subtotal").notNull().default(0),
  vatRate: real("vat_rate").notNull().default(7),
  vatAmount: real("vat_amount").notNull().default(0),
  whtRate: real("wht_rate").notNull().default(0),
  whtAmount: real("wht_amount").notNull().default(0),
  total: real("total").notNull().default(0),
  notes: text("notes"),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const invoiceItems = sqliteTable("invoice_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  invoiceId: integer("invoice_id")
    .notNull()
    .references(() => invoices.id),
  productId: integer("product_id").references(() => products.id),
  description: text("description").notNull(),
  quantity: real("quantity").notNull().default(1),
  unitPrice: real("unit_price").notNull().default(0),
  amount: real("amount").notNull().default(0),
});

// ============ 库存流水 ============
export const inventoryLogs = sqliteTable("inventory_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id),
  type: text("type", { enum: ["in", "out", "sale", "adjust"] }).notNull(),
  quantity: integer("quantity").notNull(),
  invoiceId: integer("invoice_id").references(() => invoices.id),
  notes: text("notes"),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

// ============ 公司设置（单行表） ============
export const companySettings = sqliteTable("company_settings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  companyName: text("company_name").default("Youmethaibuy Co., Ltd."),
  taxId: text("tax_id"),
  address: text("address"),
  phone: text("phone"),
  email: text("email"),
  website: text("website"),
  logoUrl: text("logo_url"),
  stampUrl: text("stamp_url"),
  invoicePrefix: text("invoice_prefix").default("INV"),
  invoiceStartNumber: integer("invoice_start_number").default(1),
  bankName: text("bank_name"),
  bankBranch: text("bank_branch"),
  bankAccountNumber: text("bank_account_number"),
  bankAccountName: text("bank_account_name"),
  vatRate: real("vat_rate").default(7),
  whtRate: real("wht_rate").default(3),
  lowStockThreshold: integer("low_stock_threshold").default(5),
});

// ============ 操作日志（审计） ============
export const auditLogs = sqliteTable("audit_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").references(() => users.id),
  action: text("action").notNull(),
  targetType: text("target_type"),
  targetId: integer("target_id"),
  detail: text("detail"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

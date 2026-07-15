import { db } from "../db/client.js";
import { invoices, companySettings } from "../db/schema.js";
import { sql } from "drizzle-orm";

// 生成格式：{PREFIX}-{YYYY}-{XXXX}，序号在当前年份内递增
export async function generateInvoiceNumber(): Promise<string> {
  const settingsRows = await db.select().from(companySettings).limit(1);
  const prefix = settingsRows[0]?.invoicePrefix || "INV";
  const year = new Date().getFullYear();

  const countRow = await db
    .select({ count: sql<number>`count(*)` })
    .from(invoices)
    .where(sql`invoice_number LIKE ${prefix + "-" + year + "-%"}`)
    .get();

  const nextSeq = (countRow?.count || 0) + 1;
  const seqStr = String(nextSeq).padStart(4, "0");
  return `${prefix}-${year}-${seqStr}`;
}

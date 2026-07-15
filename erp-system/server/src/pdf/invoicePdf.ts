import PDFDocument from "pdfkit";
import type { Response } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// 泰文字体（覆盖泰文+拉丁文+数字，作为默认字体）
const FONT_THAI = path.resolve(__dirname, "../../assets/fonts/NotoSansThai-Regular.ttf");
// 中文字体（覆盖简体中文，遇到中文字符时切换）
const FONT_CJK = path.resolve(__dirname, "../../assets/fonts/NotoSansCJKsc-Regular.otf");

const CJK_REGEX = /[\u3400-\u9FFF\uF900-\uFAFF]/;

// 将一段文字按"是否含中文"切分为若干个 run，分别用合适的字体绘制在同一行上，
// 从而支持中/泰/英混排（发票模板里大量出现 "English / ไทย" 或客户填写的中文名称）。
function drawMixedText(doc: PDFKit.PDFDocument, text: string, x: number, y: number, opts: PDFKit.Mixins.TextOptions = {}) {
  const str = String(text ?? "");
  const runs: { text: string; cjk: boolean }[] = [];
  let current = "";
  let currentIsCjk: boolean | null = null;

  for (const ch of str) {
    const isCjk = CJK_REGEX.test(ch);
    if (currentIsCjk === null || isCjk === currentIsCjk) {
      current += ch;
      currentIsCjk = isCjk;
    } else {
      runs.push({ text: current, cjk: !!currentIsCjk });
      current = ch;
      currentIsCjk = isCjk;
    }
  }
  if (current) runs.push({ text: current, cjk: !!currentIsCjk });
  if (runs.length === 0) runs.push({ text: "", cjk: false });

  for (let i = 0; i < runs.length; i++) {
    const run = runs[i];
    const isLast = i === runs.length - 1;
    doc.font(run.cjk ? FONT_CJK : FONT_THAI);
    if (i === 0) {
      doc.text(run.text, x, y, { ...opts, continued: !isLast });
    } else {
      doc.text(run.text, { ...opts, continued: !isLast });
    }
  }
}

const DOC_TITLES: Record<string, string> = {
  invoice: "INVOICE / ใบแจ้งหนี้",
  tax_invoice_original: "TAX INVOICE (ORIGINAL) / ต้นฉบับใบกำกับภาษี",
  tax_invoice_copy: "TAX INVOICE (COPY) / สำเนาใบกำกับภาษี",
  receipt_original: "RECEIPT (ORIGINAL) / ต้นฉบับใบเสร็จรับเงิน",
  receipt_copy: "RECEIPT (COPY) / สำเนาใบเสร็จรับเงิน",
};

interface PdfParams {
  invoice: any;
  items: any[];
  customer: any;
  company: any;
  docType: string;
}

export function generateInvoicePdf(res: Response, { invoice, items, customer, company, docType }: PdfParams) {
  const doc = new PDFDocument({ size: "A4", margin: 40 });
  doc.registerFont("thai", FONT_THAI);
  doc.registerFont("cjk", FONT_CJK);
  doc.font("thai");
  doc.pipe(res);

  const title = DOC_TITLES[docType] || DOC_TITLES.invoice;
  const t = (text: string, x: number, y: number, opts?: PDFKit.Mixins.TextOptions) =>
    drawMixedText(doc, text, x, y, opts);

  // 抬头
  doc.fontSize(16);
  t(company?.companyName || "Company Name", 40, 40);
  doc.fontSize(9);
  t(company?.address || "", 40, 60, { width: 260 });
  t(`Tax ID: ${company?.taxId || "-"}`, 40, doc.y);
  t(`Tel: ${company?.phone || "-"}`, 40, doc.y);

  doc.fontSize(12);
  t(title, 300, 40, { width: 255, align: "right" });
  doc.fontSize(9);
  t(`No: ${invoice.invoiceNumber}`, 300, 80, { width: 255, align: "right" });
  t(`Date: ${String(invoice.createdAt).slice(0, 10)}`, 300, 92, { width: 255, align: "right" });

  doc.moveTo(40, 120).lineTo(555, 120).stroke();

  // 客户信息
  doc.fontSize(10);
  t("Bill To / ลูกค้า:", 40, 130);
  t(customer?.companyName || "-", 40, 145);
  doc.fontSize(9);
  t(customer?.address || "", 40, 160, { width: 260 });
  t(`Tax ID: ${customer?.taxId || "-"}`, 40, doc.y);

  // 明细表头
  let y = 220;
  doc.fontSize(9);
  t("Description", 40, y);
  t("Qty", 320, y, { width: 50, align: "right" });
  t("Unit Price", 380, y, { width: 70, align: "right" });
  t("Amount", 460, y, { width: 95, align: "right" });
  y += 15;
  doc.moveTo(40, y).lineTo(555, y).stroke();
  y += 8;

  for (const item of items) {
    t(item.description, 40, y, { width: 270 });
    t(String(item.quantity), 320, y, { width: 50, align: "right" });
    t(item.unitPrice.toFixed(2), 380, y, { width: 70, align: "right" });
    t(item.amount.toFixed(2), 460, y, { width: 95, align: "right" });
    y += 18;
  }

  y += 10;
  doc.moveTo(320, y).lineTo(555, y).stroke();
  y += 8;

  t("Subtotal", 380, y, { width: 70, align: "right" });
  t(invoice.subtotal.toFixed(2), 460, y, { width: 95, align: "right" });
  y += 15;
  t(`VAT (${invoice.vatRate}%)`, 380, y, { width: 70, align: "right" });
  t(invoice.vatAmount.toFixed(2), 460, y, { width: 95, align: "right" });
  y += 15;
  if (invoice.whtAmount) {
    t(`WHT (${invoice.whtRate}%)`, 380, y, { width: 70, align: "right" });
    t(`-${invoice.whtAmount.toFixed(2)}`, 460, y, { width: 95, align: "right" });
    y += 15;
  }
  doc.fontSize(11);
  t("Total", 380, y, { width: 70, align: "right" });
  t(invoice.total.toFixed(2), 460, y, { width: 95, align: "right" });

  // 银行信息
  y += 40;
  doc.fontSize(9);
  if (company?.bankName) {
    t("Bank Transfer / โอนเงิน:", 40, y);
    y += 12;
    t(`${company.bankName}  ${company.bankBranch || ""}`, 40, y);
    y += 12;
    t(`A/C: ${company.bankAccountNumber || "-"}  (${company.bankAccountName || "-"})`, 40, y);
    y += 20;
  }

  // 签名区
  y += 20;
  const signY = y;
  const signColWidth = 165;
  t("_______________________", 40, signY);
  t("Received by / ผู้รับสินค้า", 40, signY + 16, { width: signColWidth });
  t("Date: ____________", 40, signY + 44);

  t("_______________________", 220, signY);
  t("Authorized Signature / ผู้มีอำนาจลงนาม", 220, signY + 16, { width: signColWidth });
  t("Date: ____________", 220, signY + 44);

  t("_______________________", 400, signY);
  t("Sent by / ผู้ส่งสินค้า", 400, signY + 16, { width: signColWidth });
  t("Date: ____________", 400, signY + 44);

  doc.end();
}

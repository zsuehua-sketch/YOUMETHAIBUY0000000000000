import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api, getToken } from "../api/client";
import { useAuth, hasRole } from "../context/AuthContext";
import { Download } from "lucide-react";

interface InvoiceDetail {
  id: number;
  invoiceNumber: string;
  status: string;
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  whtRate: number;
  whtAmount: number;
  total: number;
  notes?: string;
  createdAt: string;
  customer: { companyName: string; taxId?: string; address?: string; phone?: string };
  items: { id: number; description: string; quantity: number; unitPrice: number; amount: number }[];
}

const STATUS_LABEL: Record<string, string> = {
  draft: "草稿",
  pending: "待确认",
  confirmed: "已确认",
  paid: "已收款",
  cancelled: "已取消",
};

const STATUS_FLOW: Record<string, string[]> = {
  draft: ["pending", "confirmed"],
  pending: ["confirmed", "cancelled"],
  confirmed: ["paid", "cancelled"],
  paid: [],
  cancelled: [],
};

const PDF_TYPES = [
  { v: "invoice", label: "发票 Invoice" },
  { v: "tax_invoice_original", label: "税务发票正本" },
  { v: "tax_invoice_copy", label: "税务发票副本" },
  { v: "receipt_original", label: "收据正本" },
  { v: "receipt_copy", label: "收据副本" },
];

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [inv, setInv] = useState<InvoiceDetail | null>(null);
  const [pdfType, setPdfType] = useState("tax_invoice_original");

  async function load() {
    const data = await api<InvoiceDetail>(`/invoices/${id}`);
    setInv(data);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function changeStatus(status: string) {
    if (status === "cancelled" && !confirm("确定要取消此发票吗？如已扣减库存将自动回滚。")) return;
    await api(`/invoices/${id}/status`, { method: "POST", body: { status } });
    load();
  }

  function downloadPdf() {
    const token = getToken();
    const url = `/api/invoices/${id}/pdf?type=${pdfType}`;
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.blob())
      .then((blob) => {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `${inv?.invoiceNumber || "invoice"}.pdf`;
        link.click();
      });
  }

  if (!inv) return <div className="text-ink/40 text-sm">加载中...</div>;

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold">{inv.invoiceNumber}</h1>
          <span className="badge bg-accent/10 text-accent mt-1">{STATUS_LABEL[inv.status]}</span>
        </div>
        <div className="flex gap-2">
          <select className="input w-44" value={pdfType} onChange={(e) => setPdfType(e.target.value)}>
            {PDF_TYPES.map((t) => (
              <option key={t.v} value={t.v}>
                {t.label}
              </option>
            ))}
          </select>
          <button onClick={downloadPdf} className="btn-secondary flex items-center gap-1.5">
            <Download size={15} /> 下载PDF
          </button>
        </div>
      </div>

      <div className="card p-6 mb-6">
        <h2 className="text-sm font-medium text-ink/60 mb-2">客户信息</h2>
        <p className="font-medium">{inv.customer?.companyName}</p>
        <p className="text-sm text-ink/60">{inv.customer?.address}</p>
        <p className="text-sm text-ink/60">税号: {inv.customer?.taxId || "-"}</p>
      </div>

      <div className="card overflow-hidden mb-6">
        <table className="table-base">
          <thead>
            <tr>
              <th>描述</th>
              <th>数量</th>
              <th>单价</th>
              <th>金额</th>
            </tr>
          </thead>
          <tbody>
            {inv.items.map((it) => (
              <tr key={it.id}>
                <td>{it.description}</td>
                <td>{it.quantity}</td>
                <td>฿{it.unitPrice.toFixed(2)}</td>
                <td>฿{it.amount.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card p-6 mb-6 max-w-sm ml-auto">
        <div className="flex justify-between text-sm py-1">
          <span className="text-ink/50">小计</span>
          <span>฿{inv.subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm py-1">
          <span className="text-ink/50">VAT ({inv.vatRate}%)</span>
          <span>฿{inv.vatAmount.toFixed(2)}</span>
        </div>
        {inv.whtAmount > 0 && (
          <div className="flex justify-between text-sm py-1">
            <span className="text-ink/50">WHT ({inv.whtRate}%)</span>
            <span>-฿{inv.whtAmount.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between text-base font-semibold pt-2 mt-2 border-t border-line">
          <span>总计</span>
          <span>฿{inv.total.toFixed(2)}</span>
        </div>
      </div>

      {hasRole(user, "staff") && STATUS_FLOW[inv.status]?.length > 0 && (
        <div className="flex gap-3">
          {STATUS_FLOW[inv.status].map((s) => (
            <button
              key={s}
              onClick={() => changeStatus(s)}
              className={s === "cancelled" ? "btn-danger" : "btn-primary"}
            >
              {s === "cancelled" ? "取消发票" : `标记为「${STATUS_LABEL[s]}」`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

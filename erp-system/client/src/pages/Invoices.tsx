import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { Plus, Search } from "lucide-react";

interface InvoiceRow {
  id: number;
  invoiceNumber: string;
  status: string;
  total: number;
  createdAt: string;
  customerName: string;
}

const STATUS_LABEL: Record<string, string> = {
  draft: "草稿",
  pending: "待确认",
  confirmed: "已确认",
  paid: "已收款",
  cancelled: "已取消",
};
const STATUS_COLOR: Record<string, string> = {
  draft: "bg-ink/10 text-ink/60",
  pending: "bg-warn/10 text-warn",
  confirmed: "bg-accent/10 text-accent",
  paid: "bg-accent/20 text-accentDark",
  cancelled: "bg-danger/10 text-danger",
};

export default function Invoices() {
  const [list, setList] = useState<InvoiceRow[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");

  async function load() {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    const rows = await api<InvoiceRow[]>(`/invoices?${params.toString()}`);
    setList(rows);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, status]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold">发票管理</h1>
        <Link to="/invoices/new" className="btn-primary flex items-center gap-1.5">
          <Plus size={16} /> 新建发票
        </Link>
      </div>

      <div className="flex gap-3 mb-4">
        <div className="relative max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/30" />
          <input
            className="input pl-9"
            placeholder="搜索发票号/客户..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select className="input max-w-[160px]" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">全部状态</option>
          {Object.entries(STATUS_LABEL).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>

      <div className="card overflow-hidden">
        <table className="table-base">
          <thead>
            <tr>
              <th>发票号</th>
              <th>客户</th>
              <th>金额</th>
              <th>状态</th>
              <th>创建时间</th>
            </tr>
          </thead>
          <tbody>
            {list.map((inv) => (
              <tr key={inv.id} className="hover:bg-canvas/60">
                <td>
                  <Link to={`/invoices/${inv.id}`} className="font-medium text-accent">
                    {inv.invoiceNumber}
                  </Link>
                </td>
                <td>{inv.customerName || "-"}</td>
                <td>฿{inv.total.toFixed(2)}</td>
                <td>
                  <span className={`badge ${STATUS_COLOR[inv.status]}`}>{STATUS_LABEL[inv.status]}</span>
                </td>
                <td className="text-xs text-ink/40">{String(inv.createdAt).slice(0, 16)}</td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center text-ink/40 py-8">
                  暂无发票
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

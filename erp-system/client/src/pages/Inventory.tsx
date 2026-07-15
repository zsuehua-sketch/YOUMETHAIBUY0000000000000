import { useEffect, useState } from "react";
import { api } from "../api/client";
import { ArrowDownCircle, ArrowUpCircle, Settings2, AlertTriangle } from "lucide-react";

interface Product {
  id: number;
  name: string;
  unit?: string;
  currentStock: number;
  minStock: number;
}
interface Log {
  id: number;
  type: string;
  quantity: number;
  notes?: string;
  createdAt: string;
  productName: string;
  invoiceId?: number;
}

const TYPE_LABEL: Record<string, string> = { in: "入库", out: "出库", sale: "销售出库", adjust: "调整" };
const TYPE_COLOR: Record<string, string> = {
  in: "bg-accent/10 text-accent",
  out: "bg-warn/10 text-warn",
  sale: "bg-ink/10 text-ink/60",
  adjust: "bg-danger/10 text-danger",
};

export default function Inventory() {
  const [products, setProducts] = useState<Product[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [alerts, setAlerts] = useState<Product[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ productId: 0, type: "in", quantity: 1, notes: "" });
  const [error, setError] = useState("");

  async function load() {
    const [p, l, a] = await Promise.all([
      api<Product[]>("/products"),
      api<Log[]>("/inventory/logs"),
      api<Product[]>("/inventory/alerts"),
    ]);
    setProducts(p);
    setLogs(l);
    setAlerts(a);
  }

  useEffect(() => {
    load();
  }, []);

  function openModal(productId?: number) {
    setForm({ productId: productId || products[0]?.id || 0, type: "in", quantity: 1, notes: "" });
    setError("");
    setModalOpen(true);
  }

  async function submit() {
    try {
      if (!form.productId) {
        setError("请选择产品");
        return;
      }
      await api("/inventory/adjust", { method: "POST", body: form });
      setModalOpen(false);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold">库存管理</h1>
        <button onClick={() => openModal()} className="btn-primary flex items-center gap-1.5">
          <Settings2 size={16} /> 出入库/调整
        </button>
      </div>

      {alerts.length > 0 && (
        <div className="card p-4 mb-6 border-warn/40 bg-warn/5">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={16} className="text-warn" />
            <span className="text-sm font-medium">低库存预警</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {alerts.map((p) => (
              <span key={p.id} className="badge bg-white border border-warn/30 text-warn">
                {p.name}：{p.currentStock} / 安全库存 {p.minStock}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-6">
        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-line text-sm font-medium">当前库存</div>
          <table className="table-base">
            <thead>
              <tr>
                <th>产品</th>
                <th>库存</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="font-medium">{p.name}</td>
                  <td className={p.currentStock <= p.minStock ? "text-danger font-medium" : ""}>
                    {p.currentStock} {p.unit}
                  </td>
                  <td className="text-right">
                    <button className="text-accent text-xs" onClick={() => openModal(p.id)}>
                      调整
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-line text-sm font-medium">最近库存流水</div>
          <table className="table-base">
            <thead>
              <tr>
                <th>产品</th>
                <th>类型</th>
                <th>数量</th>
                <th>时间</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td>{l.productName}</td>
                  <td>
                    <span className={`badge ${TYPE_COLOR[l.type]}`}>{TYPE_LABEL[l.type] || l.type}</span>
                  </td>
                  <td className={l.quantity < 0 ? "text-danger" : "text-accent"}>
                    {l.quantity > 0 ? `+${l.quantity}` : l.quantity}
                  </td>
                  <td className="text-xs text-ink/40">{String(l.createdAt).slice(0, 16)}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-center text-ink/40 py-8">
                    暂无流水记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
            <h2 className="text-lg font-semibold mb-5">库存调整</h2>
            {error && <div className="bg-danger/10 text-danger text-sm rounded-lg px-3 py-2 mb-4">{error}</div>}

            <div className="mb-4">
              <label className="label">产品</label>
              <select
                className="input"
                value={form.productId}
                onChange={(e) => setForm({ ...form, productId: Number(e.target.value) })}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}（当前 {p.currentStock}）
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-4">
              <label className="label">操作类型</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { v: "in", label: "入库", icon: ArrowDownCircle },
                  { v: "out", label: "出库", icon: ArrowUpCircle },
                  { v: "adjust", label: "调整", icon: Settings2 },
                ].map((t) => (
                  <button
                    key={t.v}
                    type="button"
                    onClick={() => setForm({ ...form, type: t.v })}
                    className={`flex flex-col items-center gap-1 py-2 rounded-lg border text-xs ${
                      form.type === t.v ? "border-accent bg-accent/5 text-accent" : "border-line text-ink/60"
                    }`}
                  >
                    <t.icon size={16} />
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="label">{form.type === "adjust" ? "增减数量（可负数）" : "数量"}</label>
              <input
                type="number"
                className="input"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
              />
            </div>

            <div className="mb-6">
              <label className="label">备注</label>
              <input
                className="input"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-3">
              <button className="btn-secondary" onClick={() => setModalOpen(false)}>
                取消
              </button>
              <button className="btn-primary" onClick={submit}>
                确认
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

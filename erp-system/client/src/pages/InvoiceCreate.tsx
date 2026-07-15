import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { Plus, Trash2 } from "lucide-react";

interface Customer {
  id: number;
  companyName: string;
}
interface Product {
  id: number;
  name: string;
  unitPrice: number;
}
interface Item {
  productId?: number;
  description: string;
  quantity: number;
  unitPrice: number;
}

export default function InvoiceCreate() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerId, setCustomerId] = useState<number | "">("");
  const [whtRate, setWhtRate] = useState(0);
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<Item[]>([{ description: "", quantity: 1, unitPrice: 0 }]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<Customer[]>("/customers").then(setCustomers);
    api<Product[]>("/products").then(setProducts);
  }, []);

  function updateItem(idx: number, patch: Partial<Item>) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }
  function addItem() {
    setItems((prev) => [...prev, { description: "", quantity: 1, unitPrice: 0 }]);
  }
  function removeItem(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }
  function pickProduct(idx: number, productId: number) {
    const p = products.find((p) => p.id === productId);
    if (!p) return;
    updateItem(idx, { productId: p.id, description: p.name, unitPrice: p.unitPrice });
  }

  const subtotal = items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
  const vatAmount = Math.round(subtotal * 0.07 * 100) / 100;
  const whtAmount = Math.round(subtotal * (whtRate / 100) * 100) / 100;
  const total = Math.round((subtotal + vatAmount - whtAmount) * 100) / 100;

  async function submit() {
    setError("");
    if (!customerId) return setError("请选择客户");
    if (items.some((it) => !it.description || it.quantity <= 0)) return setError("请完整填写产品明细");

    setSaving(true);
    try {
      const created = await api<{ id: number }>("/invoices", {
        method: "POST",
        body: { customerId, items, whtRate, notes },
      });
      navigate(`/invoices/${created.id}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-xl font-semibold mb-6">新建发票</h1>

      {error && <div className="bg-danger/10 text-danger text-sm rounded-lg px-3 py-2 mb-4">{error}</div>}

      <div className="card p-6 mb-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">客户 *</label>
            <select
              className="input"
              value={customerId}
              onChange={(e) => setCustomerId(Number(e.target.value))}
            >
              <option value="">请选择客户</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.companyName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">预扣税 WHT (%)</label>
            <input
              type="number"
              className="input"
              value={whtRate}
              onChange={(e) => setWhtRate(Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      <div className="card p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-medium">产品明细</h2>
          <button onClick={addItem} className="text-accent text-sm flex items-center gap-1">
            <Plus size={14} /> 添加一行
          </button>
        </div>

        <div className="space-y-3">
          {items.map((it, idx) => (
            <div key={idx} className="flex gap-2 items-start">
              <select
                className="input w-40"
                value=""
                onChange={(e) => e.target.value && pickProduct(idx, Number(e.target.value))}
              >
                <option value="">从产品库选择</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <input
                className="input flex-1"
                placeholder="描述"
                value={it.description}
                onChange={(e) => updateItem(idx, { description: e.target.value })}
              />
              <input
                type="number"
                className="input w-20"
                placeholder="数量"
                value={it.quantity}
                onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) })}
              />
              <input
                type="number"
                className="input w-28"
                placeholder="单价"
                value={it.unitPrice}
                onChange={(e) => updateItem(idx, { unitPrice: Number(e.target.value) })}
              />
              <div className="w-24 text-sm py-2 text-right">
                {(it.quantity * it.unitPrice).toFixed(2)}
              </div>
              <button onClick={() => removeItem(idx)} className="text-ink/30 hover:text-danger p-2">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-4">
          <label className="label">备注</label>
          <textarea className="input" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </div>

      <div className="card p-6 mb-6 max-w-sm ml-auto">
        <div className="flex justify-between text-sm py-1">
          <span className="text-ink/50">小计</span>
          <span>฿{subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm py-1">
          <span className="text-ink/50">VAT (7%)</span>
          <span>฿{vatAmount.toFixed(2)}</span>
        </div>
        {whtRate > 0 && (
          <div className="flex justify-between text-sm py-1">
            <span className="text-ink/50">WHT ({whtRate}%)</span>
            <span>-฿{whtAmount.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between text-base font-semibold pt-2 mt-2 border-t border-line">
          <span>总计</span>
          <span>฿{total.toFixed(2)}</span>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <button className="btn-secondary" onClick={() => navigate(-1)}>
          取消
        </button>
        <button className="btn-primary" disabled={saving} onClick={submit}>
          {saving ? "保存中..." : "保存草稿"}
        </button>
      </div>
    </div>
  );
}

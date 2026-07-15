import { useEffect, useState } from "react";
import { api } from "../api/client";
import { Plus, Search, X } from "lucide-react";
import { useAuth, hasRole } from "../context/AuthContext";

interface Product {
  id: number;
  name: string;
  sku?: string;
  unit?: string;
  unitPrice: number;
  currentStock: number;
  minStock: number;
  category?: string;
  description?: string;
}

const EMPTY: Partial<Product> = { name: "", unit: "pcs", unitPrice: 0, currentStock: 0, minStock: 0 };

export default function Products() {
  const { user } = useAuth();
  const [list, setList] = useState<Product[]>([]);
  const [q, setQ] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<Product>>(EMPTY);
  const [error, setError] = useState("");

  async function load() {
    const rows = await api<Product[]>(`/products${q ? `?q=${encodeURIComponent(q)}` : ""}`);
    setList(rows);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  function openCreate() {
    setEditing(EMPTY);
    setError("");
    setModalOpen(true);
  }
  function openEdit(p: Product) {
    setEditing(p);
    setError("");
    setModalOpen(true);
  }

  async function save() {
    try {
      if (!editing.name) {
        setError("请填写产品名称");
        return;
      }
      const payload = {
        ...editing,
        unitPrice: Number(editing.unitPrice) || 0,
        currentStock: Number(editing.currentStock) || 0,
        minStock: Number(editing.minStock) || 0,
      };
      if (editing.id) {
        await api(`/products/${editing.id}`, { method: "PUT", body: payload });
      } else {
        await api("/products", { method: "POST", body: payload });
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold">产品管理</h1>
        {hasRole(user, "staff") && (
          <button onClick={openCreate} className="btn-primary flex items-center gap-1.5">
            <Plus size={16} /> 新增产品
          </button>
        )}
      </div>

      <div className="relative mb-4 max-w-xs">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/30" />
        <input
          className="input pl-9"
          placeholder="搜索产品名称..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="card overflow-hidden">
        <table className="table-base">
          <thead>
            <tr>
              <th>产品名称</th>
              <th>SKU</th>
              <th>单价</th>
              <th>库存</th>
              <th>安全库存</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id} className="hover:bg-canvas/60 cursor-pointer" onClick={() => openEdit(p)}>
                <td className="font-medium">{p.name}</td>
                <td>{p.sku || "-"}</td>
                <td>฿{p.unitPrice.toFixed(2)}</td>
                <td className={p.currentStock <= p.minStock ? "text-danger font-medium" : ""}>
                  {p.currentStock} {p.unit}
                </td>
                <td>{p.minStock}</td>
                <td className="text-right text-accent text-xs">编辑</td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center text-ink/40 py-8">
                  暂无产品数据
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold">{editing.id ? "编辑产品" : "新增产品"}</h2>
              <button onClick={() => setModalOpen(false)}>
                <X size={18} className="text-ink/40" />
              </button>
            </div>

            {error && <div className="bg-danger/10 text-danger text-sm rounded-lg px-3 py-2 mb-4">{error}</div>}

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="label">产品名称 *</label>
                <input
                  className="input"
                  value={editing.name || ""}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </div>
              <div>
                <label className="label">SKU</label>
                <input
                  className="input"
                  value={editing.sku || ""}
                  onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
                />
              </div>
              <div>
                <label className="label">单位</label>
                <input
                  className="input"
                  value={editing.unit || ""}
                  onChange={(e) => setEditing({ ...editing, unit: e.target.value })}
                />
              </div>
              <div>
                <label className="label">单价 (฿)</label>
                <input
                  type="number"
                  className="input"
                  value={editing.unitPrice ?? 0}
                  onChange={(e) => setEditing({ ...editing, unitPrice: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="label">分类</label>
                <input
                  className="input"
                  value={editing.category || ""}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                />
              </div>
              {!editing.id && (
                <div>
                  <label className="label">初始库存</label>
                  <input
                    type="number"
                    className="input"
                    value={editing.currentStock ?? 0}
                    onChange={(e) => setEditing({ ...editing, currentStock: Number(e.target.value) })}
                  />
                </div>
              )}
              <div>
                <label className="label">安全库存</label>
                <input
                  type="number"
                  className="input"
                  value={editing.minStock ?? 0}
                  onChange={(e) => setEditing({ ...editing, minStock: Number(e.target.value) })}
                />
              </div>
              <div className="col-span-2">
                <label className="label">描述</label>
                <textarea
                  className="input"
                  rows={2}
                  value={editing.description || ""}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                />
              </div>
            </div>

            {editing.id && (
              <p className="text-xs text-ink/40 mt-3">
                提示：库存数量请通过「库存管理」页面的入库/出库/调整功能修改，此处仅用于维护产品基础信息。
              </p>
            )}

            <div className="flex justify-end gap-3 mt-6">
              <button className="btn-secondary" onClick={() => setModalOpen(false)}>
                取消
              </button>
              <button className="btn-primary" onClick={save}>
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

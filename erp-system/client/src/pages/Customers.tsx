import { useEffect, useState } from "react";
import { api } from "../api/client";
import { Plus, Search, X } from "lucide-react";
import { useAuth, hasRole } from "../context/AuthContext";

interface Customer {
  id: number;
  companyName: string;
  taxId?: string;
  address?: string;
  phone?: string;
  email?: string;
  contactPerson?: string;
  category?: string;
  creditLimit?: number;
  paymentTerms?: string;
}

const EMPTY: Partial<Customer> = { companyName: "", category: "new" };

export default function Customers() {
  const { user } = useAuth();
  const [list, setList] = useState<Customer[]>([]);
  const [q, setQ] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<Customer>>(EMPTY);
  const [error, setError] = useState("");

  async function load() {
    const rows = await api<Customer[]>(`/customers${q ? `?q=${encodeURIComponent(q)}` : ""}`);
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
  function openEdit(c: Customer) {
    setEditing(c);
    setError("");
    setModalOpen(true);
  }

  async function save() {
    try {
      if (!editing.companyName) {
        setError("请填写公司名称");
        return;
      }
      if (editing.id) {
        await api(`/customers/${editing.id}`, { method: "PUT", body: editing });
      } else {
        await api("/customers", { method: "POST", body: editing });
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  const categoryLabel: Record<string, string> = { vip: "VIP", normal: "普通", new: "新客户" };
  const categoryColor: Record<string, string> = {
    vip: "bg-accent/10 text-accent",
    normal: "bg-ink/10 text-ink/70",
    new: "bg-warn/10 text-warn",
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold">客户管理</h1>
        {hasRole(user, "staff") && (
          <button onClick={openCreate} className="btn-primary flex items-center gap-1.5">
            <Plus size={16} /> 新增客户
          </button>
        )}
      </div>

      <div className="relative mb-4 max-w-xs">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/30" />
        <input
          className="input pl-9"
          placeholder="搜索公司名称..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="card overflow-hidden">
        <table className="table-base">
          <thead>
            <tr>
              <th>公司名称</th>
              <th>联系人</th>
              <th>电话</th>
              <th>税号</th>
              <th>类别</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id} className="hover:bg-canvas/60 cursor-pointer" onClick={() => openEdit(c)}>
                <td className="font-medium">{c.companyName}</td>
                <td>{c.contactPerson || "-"}</td>
                <td>{c.phone || "-"}</td>
                <td>{c.taxId || "-"}</td>
                <td>
                  <span className={`badge ${categoryColor[c.category || "new"]}`}>
                    {categoryLabel[c.category || "new"]}
                  </span>
                </td>
                <td className="text-right text-accent text-xs">编辑</td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center text-ink/40 py-8">
                  暂无客户数据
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
              <h2 className="text-lg font-semibold">{editing.id ? "编辑客户" : "新增客户"}</h2>
              <button onClick={() => setModalOpen(false)}>
                <X size={18} className="text-ink/40" />
              </button>
            </div>

            {error && <div className="bg-danger/10 text-danger text-sm rounded-lg px-3 py-2 mb-4">{error}</div>}

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="label">公司名称 *</label>
                <input
                  className="input"
                  value={editing.companyName || ""}
                  onChange={(e) => setEditing({ ...editing, companyName: e.target.value })}
                />
              </div>
              <div>
                <label className="label">联系人</label>
                <input
                  className="input"
                  value={editing.contactPerson || ""}
                  onChange={(e) => setEditing({ ...editing, contactPerson: e.target.value })}
                />
              </div>
              <div>
                <label className="label">电话</label>
                <input
                  className="input"
                  value={editing.phone || ""}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                />
              </div>
              <div>
                <label className="label">邮箱</label>
                <input
                  className="input"
                  value={editing.email || ""}
                  onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                />
              </div>
              <div>
                <label className="label">税号</label>
                <input
                  className="input"
                  value={editing.taxId || ""}
                  onChange={(e) => setEditing({ ...editing, taxId: e.target.value })}
                />
              </div>
              <div className="col-span-2">
                <label className="label">地址</label>
                <textarea
                  className="input"
                  rows={2}
                  value={editing.address || ""}
                  onChange={(e) => setEditing({ ...editing, address: e.target.value })}
                />
              </div>
              <div>
                <label className="label">客户类别</label>
                <select
                  className="input"
                  value={editing.category || "new"}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                >
                  <option value="new">新客户</option>
                  <option value="normal">普通</option>
                  <option value="vip">VIP</option>
                </select>
              </div>
              <div>
                <label className="label">付款条件</label>
                <input
                  className="input"
                  placeholder="如：月结30天"
                  value={editing.paymentTerms || ""}
                  onChange={(e) => setEditing({ ...editing, paymentTerms: e.target.value })}
                />
              </div>
            </div>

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

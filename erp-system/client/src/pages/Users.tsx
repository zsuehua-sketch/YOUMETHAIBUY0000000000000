import { useEffect, useState } from "react";
import { api } from "../api/client";
import { Plus, X } from "lucide-react";

interface User {
  id: number;
  username: string;
  name: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

const ROLE_LABEL: Record<string, string> = { admin: "管理员", manager: "经理", staff: "员工", viewer: "只读" };

export default function Users() {
  const [list, setList] = useState<User[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ username: "", password: "", name: "", role: "staff" });
  const [error, setError] = useState("");

  async function load() {
    setList(await api<User[]>("/users"));
  }
  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setForm({ username: "", password: "", name: "", role: "staff" });
    setError("");
    setModalOpen(true);
  }

  async function create() {
    try {
      await api("/users", { method: "POST", body: form });
      setModalOpen(false);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function toggleActive(u: User) {
    await api(`/users/${u.id}`, { method: "PUT", body: { isActive: !u.isActive } });
    load();
  }

  async function resetPassword(u: User) {
    const pw = prompt(`为「${u.name}」设置新密码（至少6位）：`);
    if (!pw) return;
    if (pw.length < 6) return alert("密码至少6位");
    await api(`/users/${u.id}`, { method: "PUT", body: { password: pw } });
    alert("密码已重置");
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold">用户管理</h1>
        <button onClick={openCreate} className="btn-primary flex items-center gap-1.5">
          <Plus size={16} /> 新建账号
        </button>
      </div>

      <div className="card overflow-hidden">
        <table className="table-base">
          <thead>
            <tr>
              <th>用户名</th>
              <th>姓名</th>
              <th>角色</th>
              <th>状态</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {list.map((u) => (
              <tr key={u.id}>
                <td className="font-medium">{u.username}</td>
                <td>{u.name}</td>
                <td>
                  <span className="badge bg-ink/10 text-ink/70">{ROLE_LABEL[u.role]}</span>
                </td>
                <td>
                  <span className={`badge ${u.isActive ? "bg-accent/10 text-accent" : "bg-danger/10 text-danger"}`}>
                    {u.isActive ? "启用" : "已停用"}
                  </span>
                </td>
                <td className="text-right space-x-3">
                  <button className="text-accent text-xs" onClick={() => resetPassword(u)}>
                    重置密码
                  </button>
                  <button className="text-danger text-xs" onClick={() => toggleActive(u)}>
                    {u.isActive ? "停用" : "启用"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold">新建账号</h2>
              <button onClick={() => setModalOpen(false)}>
                <X size={18} className="text-ink/40" />
              </button>
            </div>
            {error && <div className="bg-danger/10 text-danger text-sm rounded-lg px-3 py-2 mb-4">{error}</div>}

            <div className="mb-4">
              <label className="label">用户名（登录用）</label>
              <input className="input" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
            </div>
            <div className="mb-4">
              <label className="label">姓名</label>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="mb-4">
              <label className="label">初始密码</label>
              <input
                type="text"
                className="input"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div className="mb-6">
              <label className="label">角色</label>
              <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="admin">管理员（全部权限）</option>
                <option value="manager">经理（可删除数据）</option>
                <option value="staff">员工（日常录入）</option>
                <option value="viewer">只读（仅查看）</option>
              </select>
            </div>

            <div className="flex justify-end gap-3">
              <button className="btn-secondary" onClick={() => setModalOpen(false)}>
                取消
              </button>
              <button className="btn-primary" onClick={create}>
                创建
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

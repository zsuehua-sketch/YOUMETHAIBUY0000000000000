import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(username, password);
      navigate("/");
    } catch (err: any) {
      setError(err.message || "登录失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-sidebar px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-2xl font-semibold text-white tracking-tight">Youmethaibuy</div>
          <div className="text-sm text-white/50 mt-1">ERP 管理系统</div>
        </div>
        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-xl p-7">
          <h1 className="text-lg font-semibold text-ink mb-5">账号登录</h1>

          {error && (
            <div className="bg-danger/10 text-danger text-sm rounded-lg px-3 py-2 mb-4">{error}</div>
          )}

          <div className="mb-4">
            <label className="label">用户名</label>
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
              required
            />
          </div>
          <div className="mb-6">
            <label className="label">密码</label>
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "登录中..." : "登录"}
          </button>

          <p className="text-xs text-ink/40 mt-5 text-center">
            账号由管理员统一创建，如无账号请联系系统管理员
          </p>
        </form>
      </div>
    </div>
  );
}

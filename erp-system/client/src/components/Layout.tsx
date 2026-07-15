import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth, hasRole } from "../context/AuthContext";
import {
  LayoutDashboard,
  Users,
  Package,
  Boxes,
  FileText,
  Settings,
  LogOut,
  UserCog,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/", label: "仪表盘", icon: LayoutDashboard, minRole: "viewer" as const },
  { to: "/customers", label: "客户管理", icon: Users, minRole: "viewer" as const },
  { to: "/products", label: "产品管理", icon: Package, minRole: "viewer" as const },
  { to: "/inventory", label: "库存管理", icon: Boxes, minRole: "viewer" as const },
  { to: "/invoices", label: "发票管理", icon: FileText, minRole: "viewer" as const },
  { to: "/users", label: "用户管理", icon: UserCog, minRole: "admin" as const },
  { to: "/settings", label: "公司设置", icon: Settings, minRole: "admin" as const },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen">
      <aside className="w-60 bg-sidebar text-white flex flex-col shrink-0">
        <div className="px-5 py-5 border-b border-white/10">
          <div className="text-lg font-semibold tracking-tight">Youmethaibuy</div>
          <div className="text-xs text-white/50 mt-0.5">ERP 管理系统</div>
        </div>
        <nav className="flex-1 py-3">
          {NAV_ITEMS.filter((item) => hasRole(user, item.minRole)).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 px-5 py-2.5 text-sm transition-colors ${
                  isActive
                    ? "bg-accent text-white"
                    : "text-white/70 hover:bg-sidebarHover hover:text-white"
                }`
              }
            >
              <item.icon size={17} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="px-5 py-4 border-t border-white/10">
          <div className="text-sm font-medium">{user?.name}</div>
          <div className="text-xs text-white/50 mb-3">
            {{ admin: "管理员", manager: "经理", staff: "员工", viewer: "只读" }[user?.role || "viewer"]}
          </div>
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="flex items-center gap-2 text-xs text-white/60 hover:text-white transition-colors"
          >
            <LogOut size={14} />
            退出登录
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

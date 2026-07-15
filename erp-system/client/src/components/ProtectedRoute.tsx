import { Navigate } from "react-router-dom";
import { useAuth, hasRole, AuthUser } from "../context/AuthContext";
import { ReactNode } from "react";

export function ProtectedRoute({
  children,
  minRole = "viewer",
}: {
  children: ReactNode;
  minRole?: keyof Record<AuthUser["role"], number>;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="flex items-center justify-center h-screen text-ink/40 text-sm">加载中...</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!hasRole(user, minRole)) {
    return (
      <div className="p-10 text-center text-ink/50">
        <p className="text-lg font-medium mb-1">权限不足</p>
        <p className="text-sm">您没有权限访问此页面，请联系管理员。</p>
      </div>
    );
  }
  return <>{children}</>;
}

import { useEffect, useState } from "react";
import { api } from "../api/client";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { TrendingUp, FileText, Users, AlertTriangle } from "lucide-react";

interface Summary {
  totalRevenue: number;
  invoiceCount: number;
  unpaidCount: number;
  customerCount: number;
  productCount: number;
  lowStockCount: number;
  monthlyRevenue: { month: string; total: number }[];
}

export default function Dashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);

  useEffect(() => {
    api<Summary>("/dashboard/summary").then(setSummary);
  }, []);

  if (!summary) return <div className="text-ink/40 text-sm">加载中...</div>;

  const cards = [
    { label: "总收入（已收款）", value: `฿${summary.totalRevenue.toLocaleString()}`, icon: TrendingUp, color: "text-accent" },
    { label: "发票总数", value: summary.invoiceCount, icon: FileText, color: "text-ink" },
    { label: "待处理发票", value: summary.unpaidCount, icon: FileText, color: "text-warn" },
    { label: "客户数", value: summary.customerCount, icon: Users, color: "text-ink" },
  ];

  return (
    <div>
      <h1 className="text-xl font-semibold mb-6">仪表盘</h1>

      <div className="grid grid-cols-4 gap-4 mb-6">
        {cards.map((c) => (
          <div key={c.label} className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-ink/50">{c.label}</span>
              <c.icon size={16} className={c.color} />
            </div>
            <div className="text-2xl font-semibold">{c.value}</div>
          </div>
        ))}
      </div>

      {summary.lowStockCount > 0 && (
        <div className="card p-4 mb-6 flex items-center gap-3 border-warn/40 bg-warn/5">
          <AlertTriangle size={18} className="text-warn shrink-0" />
          <span className="text-sm">
            有 <b>{summary.lowStockCount}</b> 个产品库存已低于安全库存，请及时补货。
          </span>
        </div>
      )}

      <div className="card p-5">
        <h2 className="text-sm font-medium text-ink/70 mb-4">近6个月收入趋势（已收款发票）</h2>
        {summary.monthlyRevenue.length === 0 ? (
          <p className="text-sm text-ink/40">暂无数据</p>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={summary.monthlyRevenue}>
              <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v: number) => `฿${v.toLocaleString()}`} />
              <Bar dataKey="total" fill="#2F7B6C" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

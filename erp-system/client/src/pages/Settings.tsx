import { useEffect, useState } from "react";
import { api, uploadFile } from "../api/client";

interface Settings {
  companyName?: string;
  taxId?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  invoicePrefix?: string;
  bankName?: string;
  bankBranch?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
  vatRate?: number;
  whtRate?: number;
  lowStockThreshold?: number;
  logoUrl?: string;
  stampUrl?: string;
}

export default function SettingsPage() {
  const [form, setForm] = useState<Settings>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api<Settings>("/settings").then(setForm);
  }, []);

  async function save() {
    await api("/settings", { method: "PUT", body: form });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>, kind: "logo" | "stamp") {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await uploadFile(`/settings/${kind}`, file);
    setForm((f) => ({ ...f, [kind === "logo" ? "logoUrl" : "stampUrl"]: res.url }));
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-xl font-semibold mb-6">公司设置</h1>

      <div className="card p-6 mb-6">
        <h2 className="text-sm font-medium text-ink/60 mb-4">基本信息</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">公司名称</label>
            <input className="input" value={form.companyName || ""} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
          </div>
          <div>
            <label className="label">税号</label>
            <input className="input" value={form.taxId || ""} onChange={(e) => setForm({ ...form, taxId: e.target.value })} />
          </div>
          <div>
            <label className="label">电话</label>
            <input className="input" value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="col-span-2">
            <label className="label">地址</label>
            <textarea className="input" rows={2} value={form.address || ""} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div>
            <label className="label">邮箱</label>
            <input className="input" value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="label">网站</label>
            <input className="input" value={form.website || ""} onChange={(e) => setForm({ ...form, website: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="card p-6 mb-6">
        <h2 className="text-sm font-medium text-ink/60 mb-4">Logo / 印章</h2>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="label">公司 Logo</label>
            {form.logoUrl && <img src={form.logoUrl} className="h-12 mb-2 object-contain" />}
            <input type="file" accept="image/*" onChange={(e) => handleUpload(e, "logo")} className="text-sm" />
          </div>
          <div>
            <label className="label">公司印章</label>
            {form.stampUrl && <img src={form.stampUrl} className="h-12 mb-2 object-contain" />}
            <input type="file" accept="image/*" onChange={(e) => handleUpload(e, "stamp")} className="text-sm" />
          </div>
        </div>
      </div>

      <div className="card p-6 mb-6">
        <h2 className="text-sm font-medium text-ink/60 mb-4">发票与税率</h2>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="label">发票前缀</label>
            <input className="input" value={form.invoicePrefix || ""} onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })} />
          </div>
          <div>
            <label className="label">默认 VAT (%)</label>
            <input type="number" className="input" value={form.vatRate ?? 7} onChange={(e) => setForm({ ...form, vatRate: Number(e.target.value) })} />
          </div>
          <div>
            <label className="label">默认 WHT (%)</label>
            <input type="number" className="input" value={form.whtRate ?? 3} onChange={(e) => setForm({ ...form, whtRate: Number(e.target.value) })} />
          </div>
          <div>
            <label className="label">低库存预警阈值</label>
            <input
              type="number"
              className="input"
              value={form.lowStockThreshold ?? 5}
              onChange={(e) => setForm({ ...form, lowStockThreshold: Number(e.target.value) })}
            />
          </div>
        </div>
      </div>

      <div className="card p-6 mb-6">
        <h2 className="text-sm font-medium text-ink/60 mb-4">银行账户信息（显示在发票PDF上）</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">银行名称</label>
            <input className="input" value={form.bankName || ""} onChange={(e) => setForm({ ...form, bankName: e.target.value })} />
          </div>
          <div>
            <label className="label">支行</label>
            <input className="input" value={form.bankBranch || ""} onChange={(e) => setForm({ ...form, bankBranch: e.target.value })} />
          </div>
          <div>
            <label className="label">账号</label>
            <input className="input" value={form.bankAccountNumber || ""} onChange={(e) => setForm({ ...form, bankAccountNumber: e.target.value })} />
          </div>
          <div>
            <label className="label">户名</label>
            <input className="input" value={form.bankAccountName || ""} onChange={(e) => setForm({ ...form, bankAccountName: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button className="btn-primary" onClick={save}>
          保存设置
        </button>
        {saved && <span className="text-sm text-accent">已保存</span>}
      </div>
    </div>
  );
}

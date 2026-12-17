"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/services/api";

const EMPTY = { code: "", name: "", description: "", discountType: "percentage", discountValue: 10, minOrderAmount: 0, maxDiscountAmount: "", usageLimit: "", usageLimitPerCustomer: 1, startsAt: "", expiresAt: "", firstOrderOnly: false };

function money(value) { return `₹${(Number(value || 0) / 100).toLocaleString("en-IN")}`; }

import {useAccess, Pager} from "./AdminWorkspace";
export default function AdminCouponsTab() {
  const can=useAccess();
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try { const res = await apiRequest("/admin/coupons"); setCoupons(res.data || []); }
    catch (err) { setError(err.message || "Unable to load coupons"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  function startEdit(coupon) {
    setEditing(coupon._id);
    setForm({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map(k=>[k,coupon[k]])), startsAt: coupon.startsAt ? coupon.startsAt.slice(0, 10) : "", expiresAt: coupon.expiresAt ? coupon.expiresAt.slice(0, 10) : "" });
    setOpen(true);
  }
  async function save(event) {
    event.preventDefault(); setSaving(true); setError("");
    const payload = { ...form, code: form.code.toUpperCase(), discountValue: Number(form.discountValue), minOrderAmount: Number(form.minOrderAmount || 0), maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : null, usageLimit: form.usageLimit ? Number(form.usageLimit) : null, usageLimitPerCustomer: form.usageLimitPerCustomer ? Number(form.usageLimitPerCustomer) : null, startsAt: form.startsAt || null, expiresAt: form.expiresAt || null };
    try { await apiRequest(editing ? `/admin/coupons/${editing}` : "/admin/coupons", { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload) }); setOpen(false); setEditing(null); await load(); }
    catch (err) { setError(err.message || "Unable to save coupon"); }
    finally { setSaving(false); }
  }
  async function toggle(coupon) {
    try { await apiRequest(`/admin/coupons/${coupon._id}/toggle`, { method: "POST", body: JSON.stringify({ isActive: !coupon.isActive }) }); await load(); }
    catch (err) { setError(err.message || "Unable to update coupon"); }
  }
  const field = (key, label, type = "text") => <label className="text-xs font-semibold text-espresso">{label}<input required={key === "code" || key === "discountValue"} type={type} value={form[key] ?? ""} onChange={(e) => setForm({ ...form, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value })} className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm" /></label>;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="font-serif text-2xl font-semibold text-espresso">Coupons & Discounts</h2><p className="text-xs text-charcoal">Manage promotional codes, limits, and redemption windows.</p></div><button hidden={!can("coupon:create")} type="button" onClick={() => { setEditing(null); setForm(EMPTY); setOpen(true); }} className="rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-linen hover:bg-clay">+ Add Coupon</button></div>
    {error && <div className="rounded-2xl border border-clay/30 bg-clay-soft px-4 py-3 text-xs text-clay-dark">{error}</div>}
    {loading ? <div className="h-40 animate-pulse rounded-3xl bg-oat" /> : <div className="overflow-x-auto rounded-3xl border border-sand bg-white shadow-card"><table className="w-full min-w-[720px] text-left text-sm"><thead className="border-b border-sand text-xs text-charcoal"><tr><th className="p-4">Code</th><th className="p-4">Discount</th><th className="p-4">Minimum</th><th className="p-4">Usage</th><th className="p-4">Status</th><th className="p-4">Actions</th></tr></thead><tbody>{coupons.map((coupon) => <tr key={coupon._id} className="border-b border-sand/60 last:border-0"><td className="p-4"><strong>{coupon.code}</strong><div className="text-xs text-charcoal">{coupon.name}</div></td><td className="p-4">{coupon.discountType === "percentage" ? `${coupon.discountValue}%` : coupon.discountType === "fixed" ? money(coupon.discountValue) : "Free shipping"}</td><td className="p-4">{money(coupon.minOrderAmount)}</td><td className="p-4">{coupon.usedCount || 0}{coupon.usageLimit ? ` / ${coupon.usageLimit}` : ""}</td><td className="p-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${coupon.isActive ? "bg-sage-soft text-sage-dark" : "bg-oat text-charcoal"}`}>{coupon.isActive ? "Active" : "Inactive"}</span></td><td className="p-4"><button hidden={!can("coupon:update")} onClick={() => startEdit(coupon)} className="mr-3 text-xs font-semibold text-espresso">Edit</button><button hidden={!can("coupon:update")} onClick={() => toggle(coupon)} className="text-xs font-semibold text-clay">{coupon.isActive ? "Disable" : "Enable"}</button></td></tr>)}{!coupons.length && <tr><td colSpan="6" className="p-8 text-center text-sm text-charcoal">No coupons configured.</td></tr>}</tbody></table></div>}
    {open && <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/45 p-4"><form onSubmit={save} className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-3xl bg-white p-6 shadow-elevated"><h3 className="font-serif text-xl font-semibold text-espresso">{editing ? "Edit Coupon" : "New Coupon"}</h3><div className="grid gap-3 sm:grid-cols-2">{field("code", "Code")}{field("name", "Name")}<label>Type<select value={form.discountType} onChange={e=>setForm({...form,discountType:e.target.value})}>{["percentage","fixed","free_shipping"].map(t=><option key={t}>{t}</option>)}</select></label> {field("discountValue", form.discountType==="percentage"?"Percentage":"Value (paise)", "number")}{field("minOrderAmount", "Minimum order (paise)", "number")}{field("maxDiscountAmount", "Maximum discount (paise)", "number")}{field("usageLimit", "Total usage limit", "number")}{field("usageLimitPerCustomer", "Per-customer limit", "number")}{field("startsAt", "Starts", "date")}{field("expiresAt", "Expires", "date")}</div><label className="flex items-center gap-2 text-xs font-semibold text-espresso"><input type="checkbox" checked={Boolean(form.firstOrderOnly)} onChange={(e) => setForm({ ...form, firstOrderOnly: e.target.checked })} /> First order only</label><div className="flex justify-end gap-3"><button type="button" onClick={() => setOpen(false)} className="rounded-full border border-sand px-5 py-2 text-xs font-semibold">Cancel</button><button disabled={saving} className="rounded-full bg-espresso px-5 py-2 text-xs font-semibold text-linen">{saving ? "Saving..." : "Save Coupon"}</button></div></form></div>}
  </div>;
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/services/api";

import {useAccess, Pager} from "./AdminWorkspace";
export default function AdminInventoryTab() {
  const can=useAccess();
  const [items, setItems] = useState([]);
  const [movements, setMovements] = useState([]);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page,setPage]=useState(1),[paging,setPaging]=useState(null);
  const [logPage,setLogPage]=useState(1),[logPaging,setLogPaging]=useState(null);
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [newStock, setNewStock] = useState(0);
  const [reason, setReason] = useState("restock");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ page,limit: "20" });
      if (lowStockOnly) qs.set("lowStockOnly", "true");
      if (search.trim()) qs.set("search", search.trim());

      const [invRes, movRes] = await Promise.all([
        apiRequest(`/admin/inventory?${qs.toString()}`),
        apiRequest("/admin/inventory/movements?limit=10&page="+logPage),
      ]);
      setPaging(invRes.pagination);setLogPaging(movRes.pagination);setItems(invRes.data || []);
      setMovements(movRes.data || []);
    } catch (err) {
      setError(err.message || "Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }, [lowStockOnly, search,page,logPage]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  function openAdjust(item) {
    setAdjustTarget(item);
    setNewStock(item.stock);
    setReason("restock");
    setNote("");
  }

  async function handleSaveAdjustment(event) {
    event.preventDefault();
    if (!adjustTarget) return;
    setSaving(true);
    setError("");
    try {
      await apiRequest(`/admin/inventory/${adjustTarget._id}`, {
        method: "PATCH",
        body: JSON.stringify({
          newStock: Number(newStock),
          reason,
          note,
        }),
      });
      setAdjustTarget(null);
      await loadInventory();
    } catch (err) {
      setError(err.message || "Failed to update inventory");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-espresso">Inventory Management</h2>
        <p className="text-xs text-charcoal">
          Monitor stock levels, filter low-stock alerts, and audit stock movement history.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-sand bg-white p-4 shadow-card">
        <input
          type="search"
          value={search}
          onChange={(e) => {setPage(1);setSearch(e.target.value)}}
          placeholder="Search by product name or SKU..."
          className="w-full max-w-md rounded-full border border-sand bg-linen/60 px-4 py-2 text-sm focus:border-clay focus:outline-none"
        />
        <label className="flex items-center gap-2 text-xs font-semibold text-espresso">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => {setPage(1);setLowStockOnly(e.target.checked)}}
          />
          Show low-stock alerts only
        </label>
      </div>

      {error && (
        <div className="rounded-2xl border border-clay/30 bg-clay-soft px-4 py-3 text-xs text-clay-dark">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-56 animate-pulse rounded-3xl bg-oat" />
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-sand bg-white p-4 shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sand text-xs uppercase tracking-wider text-charcoal">
              <tr>
                <th className="py-3 pr-4">Product</th>
                <th className="py-3 pr-4">SKU</th>
                <th className="py-3 pr-4">Stock</th>
                <th className="py-3 pr-4">Alert Threshold</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/60">
              {items.map((item) => {
                const isLow = item.stock <= item.lowStockThreshold;
                return (
                  <tr key={item._id}>
                    <td className="py-3 pr-4 font-medium text-espresso">{item.name}</td>
                    <td className="py-3 pr-4 text-xs text-charcoal">{item.sku || "—"}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isLow ? "bg-clay-soft text-clay-dark" : "bg-sage-soft text-sage-dark"
                        }`}
                      >
                        {item.stock} units
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-xs text-charcoal">{item.lowStockThreshold}</td>
                    <td className="py-3 text-right">
                      <button hidden={!can("inventory:adjust")}
                        type="button"
                        onClick={() => openAdjust(item)}
                        className="text-xs font-semibold text-clay hover:text-clay-dark"
                      >
                        Adjust Stock
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
<Pager pagination={paging} onPage={setPage}/>
        </div>
      )}

      <section className="rounded-3xl border border-sand bg-white p-6 shadow-card">
        <h3 className="font-serif text-xl font-semibold text-espresso">Stock Movement History</h3>
        {movements.length === 0 ? (
          <p className="mt-3 text-xs text-charcoal">No stock adjustments recorded yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sand uppercase tracking-wider text-charcoal">
                <tr>
                  <th className="py-2.5 pr-4">Product</th>
                  <th className="py-2.5 pr-4">Change</th>
                  <th className="py-2.5 pr-4">New Stock</th>
                  <th className="py-2.5 pr-4">Reason</th>
                  <th className="py-2.5">By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60">
                {movements.map((m) => (
                  <tr key={m._id}>
                    <td className="py-2.5 pr-4 font-medium text-espresso">
                      {m.product?.name || "Product"}
                    </td>
                    <td
                      className={`py-2.5 pr-4 font-semibold ${
                        m.delta >= 0 ? "text-sage-dark" : "text-clay-dark"
                      }`}
                    >
                      {m.delta >= 0 ? `+${m.delta}` : m.delta}
                    </td>
                    <td className="py-2.5 pr-4 text-espresso">{m.newStock}</td>
                    <td className="py-2.5 pr-4 capitalize text-charcoal">{m.reason}</td>
                    <td className="py-2.5 text-charcoal">{m.performedBy?.name || "Admin"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
<Pager pagination={logPaging} onPage={setLogPage}/>
          </div>
        )}
      </section>

      {adjustTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/45 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveAdjustment}
            className="w-full max-w-md space-y-4 rounded-3xl border border-sand bg-white p-6 shadow-elevated"
          >
            <h3 className="font-serif text-xl font-semibold text-espresso">
              Adjust Stock: {adjustTarget.name}
            </h3>
            <div>
              <label className="block text-xs font-semibold text-espresso">New Stock Quantity</label>
              <input
                type="number"
                min={0}
                required
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
                className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-espresso">Reason</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm"
              >
                <option value="restock">Restock</option>
                <option value="adjustment">Manual Adjustment</option>
                <option value="return">Customer Return</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-espresso">Note (optional)</label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Supplier batch #42"
                className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="rounded-full border border-sand px-5 py-2 text-xs font-semibold text-espresso"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-espresso px-5 py-2 text-xs font-semibold text-linen hover:bg-clay disabled:opacity-50"
              >
                {saving ? "Updating..." : "Save Stock"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

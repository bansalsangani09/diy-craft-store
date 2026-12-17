"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/services/api";
import ConfirmDialog from "./ConfirmDialog";

import {useAccess, Pager} from "./AdminWorkspace";
export default function AdminCustomersTab() {
  const can=useAccess();
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [profileData, setProfileData] = useState(null);
  const [blockTarget, setBlockTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ page: String(page), limit: "10" });
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter !== "all") qs.set("status", statusFilter);

      const res = await apiRequest(`/admin/customers?${qs.toString()}`);
      setCustomers(res.data || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message || "Failed to load customers");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  async function openProfile(customerId) {
    try {
      const res = await apiRequest(`/admin/customers/${customerId}`);
      setProfileData(res.data);
    } catch (err) {
      setError(err.message || "Failed to load customer profile");
    }
  }

  async function handleToggleBlock() {
    if (!blockTarget) return;
    setSaving(true);
    try {
      await apiRequest(`/admin/customers/${blockTarget.id}/block`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !blockTarget.isActive }),
      });
      setBlockTarget(null);
      await loadCustomers();
    } catch (err) {
      setError(err.message || "Failed to update customer status");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-espresso">Customer Management</h2>
        <p className="text-xs text-charcoal">
          View customer profiles, order history, and manage account access.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-3xl border border-sand bg-white p-4 shadow-card sm:grid-cols-12">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          placeholder="Search customers by name or email..."
          className="rounded-full border border-sand bg-linen/60 px-4 py-2 text-sm sm:col-span-8 focus:border-clay focus:outline-none"
        />
        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="rounded-full border border-sand bg-linen/60 px-4 py-2 text-sm sm:col-span-4 focus:border-clay focus:outline-none"
        >
          <option value="all">All Customers</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </select>
      </div>

      {error && (
        <div className="rounded-2xl border border-clay/30 bg-clay-soft px-4 py-3 text-xs text-clay-dark">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-56 animate-pulse rounded-3xl bg-oat" />
      ) : customers.length === 0 ? (
        <div className="rounded-3xl border border-sand bg-white p-12 text-center text-sm text-charcoal shadow-card">
          No customers found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-sand bg-white p-4 shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sand text-xs uppercase tracking-wider text-charcoal">
              <tr>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Orders</th>
                <th className="py-3 pr-4">Spent</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/60">
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td className="py-3 pr-4 font-medium text-espresso">{customer.name}</td>
                  <td className="py-3 pr-4 text-charcoal">{customer.email}</td>
                  <td className="py-3 pr-4 text-charcoal">{customer.orderCount}</td>
                  <td className="py-3 pr-4 font-medium text-espresso">₹{(customer.totalSpent/100).toFixed(2)}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        customer.isActive
                          ? "bg-sage-soft text-sage-dark"
                          : "bg-clay-soft text-clay-dark"
                      }`}
                    >
                      {customer.isActive ? "Active" : "Blocked"}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openProfile(customer.id)}
                      className="mr-3 text-xs font-semibold text-espresso hover:text-clay"
                    >
                      Profile
                    </button>
                    <button hidden={!can("customer:update")}
                      type="button"
                      onClick={() => setBlockTarget(customer)}
                      className="text-xs font-semibold text-clay hover:text-clay-dark"
                    >
                      {customer.isActive ? "Block" : "Unblock"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {pagination.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between border-t border-sand pt-4 text-xs">
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-full border border-sand px-3 py-1 font-semibold disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-full border border-sand px-3 py-1 font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {profileData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/45 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-sand bg-white p-6 shadow-elevated">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-serif text-xl font-semibold text-espresso">
                  {profileData.customer?.name}
                </h3>
                <p className="text-xs text-charcoal">{profileData.customer?.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setProfileData(null)}
                className="text-sm font-semibold text-charcoal hover:text-espresso"
              >
                &times;
              </button>
            </div>

            <h4 className="mt-5 text-xs font-semibold uppercase tracking-wider text-charcoal">
              Order History ({profileData.orders?.length || 0})
            </h4>
            {profileData.orders?.length > 0 ? (
              <ul className="mt-2 max-h-60 divide-y divide-sand/60 overflow-y-auto text-sm">
                {profileData.orders.map((order) => (
                  <li key={order._id} className="flex justify-between py-2">
                    <span className="font-medium text-espresso">{order.orderNumber}</span>
                    <span className="capitalize text-charcoal">{order.status}</span>
                    <span className="font-semibold text-espresso">₹{(order.totalAmount/100).toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-charcoal">No orders placed yet.</p>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setProfileData(null)}
                className="rounded-full bg-espresso px-5 py-2 text-xs font-semibold text-linen"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(blockTarget)}
        title={blockTarget?.isActive ? "Block Customer" : "Unblock Customer"}
        message={`Are you sure you want to ${
          blockTarget?.isActive ? "block" : "unblock"
        } ${blockTarget?.email}?`}
        confirmLabel={blockTarget?.isActive ? "Block" : "Unblock"}
        destructive={Boolean(blockTarget?.isActive)}
        loading={saving}
        onConfirm={handleToggleBlock}
        onCancel={() => setBlockTarget(null)}
      />
    </div>
  );
}

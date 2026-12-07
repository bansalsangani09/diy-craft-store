"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/services/api";

const ORDER_STATUSES = ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled"];
const PAYMENT_STATUSES = ["unpaid", "paid", "refunded"];

export default function AdminOrdersTab() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updating, setUpdating] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ page: String(page), limit: "10" });
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter !== "all") qs.set("status", statusFilter);

      const res = await apiRequest(`/admin/orders?${qs.toString()}`);
      setOrders(res.data || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function handleStatusUpdate(orderId, updates) {
    setUpdating(true);
    setError("");
    try {
      const res = await apiRequest(`/admin/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify(updates),
      });
      if (selectedOrder && selectedOrder._id === orderId) {
        setSelectedOrder(res.data);
      }
      await loadOrders();
    } catch (err) {
      setError(err.message || "Failed to update order");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-espresso">Order Management</h2>
        <p className="text-xs text-charcoal">
          Track orders, inspect shipping details, and manage status, cancellations, or refunds.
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
          placeholder="Search by order # or recipient name..."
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
          <option value="all">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-2xl border border-clay/30 bg-clay-soft px-4 py-3 text-xs text-clay-dark">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-56 animate-pulse rounded-3xl bg-oat" />
      ) : orders.length === 0 ? (
        <div className="rounded-3xl border border-sand bg-white p-12 text-center text-sm text-charcoal shadow-card">
          No orders found matching your filters.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-sand bg-white p-4 shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sand text-xs uppercase tracking-wider text-charcoal">
              <tr>
                <th className="py-3 pr-4">Order #</th>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Total</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Payment</th>
                <th className="py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/60">
              {orders.map((order) => (
                <tr key={order._id}>
                  <td className="py-3 pr-4 font-semibold text-espresso">{order.orderNumber}</td>
                  <td className="py-3 pr-4 text-charcoal">
                    {order.user?.name || order.shippingAddress?.fullName || "Guest"}
                  </td>
                  <td className="py-3 pr-4 font-medium text-espresso">${order.totalAmount}</td>
                  <td className="py-3 pr-4">
                    <select
                      disabled={updating}
                      value={order.status}
                      onChange={(e) => handleStatusUpdate(order._id, { status: e.target.value })}
                      className="rounded-full border border-sand bg-linen px-3 py-1 text-xs font-semibold capitalize"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 pr-4">
                    <select
                      disabled={updating}
                      value={order.paymentStatus}
                      onChange={(e) =>
                        handleStatusUpdate(order._id, { paymentStatus: e.target.value })
                      }
                      className="rounded-full border border-sand bg-linen px-3 py-1 text-xs font-semibold capitalize"
                    >
                      {PAYMENT_STATUSES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="text-xs font-semibold text-clay hover:text-clay-dark"
                    >
                      View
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

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/45 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-sand bg-white p-6 shadow-elevated">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-serif text-xl font-semibold text-espresso">
                  Order {selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-charcoal">
                  {selectedOrder.shippingAddress?.fullName} ·{" "}
                  {selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="text-sm font-semibold text-charcoal hover:text-espresso"
              >
                &times;
              </button>
            </div>

            <ul className="mt-4 divide-y divide-sand/60 text-sm">
              {(selectedOrder.items || []).map((item, idx) => (
                <li key={idx} className="flex justify-between py-2">
                  <span>
                    {item.quantity} &times; {item.name}
                  </span>
                  <span className="font-medium">${item.price * item.quantity}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex justify-between border-t border-sand pt-3 text-sm font-semibold text-espresso">
              <span>Total</span>
              <span>${selectedOrder.totalAmount}</span>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              {selectedOrder.status !== "cancelled" && (
                <button
                  type="button"
                  disabled={updating}
                  onClick={() =>
                    handleStatusUpdate(selectedOrder._id, {
                      status: "cancelled",
                      paymentStatus:
                        selectedOrder.paymentStatus === "paid" ? "refunded" : "unpaid",
                    })
                  }
                  className="rounded-full border border-clay/40 px-4 py-2 text-xs font-semibold text-clay hover:bg-clay-soft"
                >
                  Cancel &amp; Refund
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-full bg-espresso px-5 py-2 text-xs font-semibold text-linen"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

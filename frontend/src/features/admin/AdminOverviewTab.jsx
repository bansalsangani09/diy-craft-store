"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/services/api";

import {useAccess, Pager} from "./AdminWorkspace";
export default function AdminOverviewTab({ onNavigate }) {
  const can=useAccess();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/admin/overview")
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load dashboard overview");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-3xl bg-oat" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-clay/30 bg-clay-soft p-4 text-sm text-clay-dark">
        {error}
      </div>
    );
  }

  const metrics = data?.metrics || {};
  const salesSeries = data?.salesSeries || [];
  const maxRevenue = Math.max(1, ...salesSeries.map((d) => d.revenue));

  const cards = [
    { label: "Paid sales", value: `₹${(Number(metrics.grossRevenue || 0)/100).toLocaleString("en-IN")}`, accent: "text-espresso" },
    { label: "Total Orders", value: metrics.totalOrders ?? 0, accent: "text-espresso" },
    { label: "Total Customers", value: metrics.totalCustomers ?? 0, accent: "text-espresso" },
    { label: "Total Products", value: metrics.totalProducts ?? 0, accent: "text-espresso" },
    { label: "Pending Orders", value: metrics.pendingOrders ?? 0, accent: "text-clay" },
    { label: "Low-Stock Alerts", value: metrics.lowStockCount ?? 0, accent: "text-clay-dark" },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-3xl border border-sand bg-white p-6 shadow-card"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-charcoal">
              {card.label}
            </p>
            <p className={`mt-2 font-serif text-3xl font-semibold ${card.accent}`}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-3xl border border-sand bg-white p-6 shadow-card lg:col-span-7">
          <h2 className="font-serif text-xl font-semibold text-espresso">Sales Analytics</h2>
          <p className="mt-1 text-xs text-charcoal">Daily paid sales excluding cancelled orders</p>

          {salesSeries.length > 0 ? (
            <div className="mt-6 flex h-52 items-end gap-3 border-b border-sand pb-3">
              {salesSeries.map((point) => {
                const heightPct = Math.max(8, Math.round((point.revenue / maxRevenue) * 100));
                return (
                  <div key={point.date} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-[10px] font-medium text-charcoal">
                      ₹{(point.revenue/100).toFixed(2)}
                    </span>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full max-w-[36px] rounded-t-xl bg-clay transition-all"
                      title={`${point.date}: ₹${(point.revenue/100).toFixed(2)} (${point.orders} orders)`}
                    />
                    <span className="text-[10px] text-charcoal">{point.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-sand bg-linen/60 p-10 text-center text-sm text-charcoal">
              No completed order data yet. Sales bars will appear as orders are placed.
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-sand bg-white p-6 shadow-card lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-espresso">Low-Stock Products</h2>
            <button hidden={!can("inventory:view")}
              type="button"
              onClick={() => onNavigate("inventory")}
              className="text-xs font-semibold text-clay hover:text-clay-dark"
            >
              Manage &rarr;
            </button>
          </div>

          {data?.lowStockProducts?.length > 0 ? (
            <ul className="mt-4 divide-y divide-sand/60">
              {data.lowStockProducts.map((item) => (
                <li key={item._id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-medium text-espresso">{item.name}</p>
                    <p className="text-xs text-charcoal">
                      {item.sku || item.categoryLabel} · Threshold {item.lowStockThreshold}
                    </p>
                  </div>
                  <span className="rounded-full bg-clay-soft px-3 py-1 text-xs font-semibold text-clay-dark">
                    {item.stock} left
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-sm text-charcoal">All products are above low-stock thresholds.</p>
          )}
        </section>
      </div>

      <section className="rounded-3xl border border-sand bg-white p-6 shadow-card">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-espresso">Recent Orders</h2>
          <button hidden={!can("order:view")}
            type="button"
            onClick={() => onNavigate("orders")}
            className="text-xs font-semibold text-clay hover:text-clay-dark"
          >
            View all orders &rarr;
          </button>
        </div>

        {data?.recentOrders?.length > 0 ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-sand text-xs uppercase tracking-wider text-charcoal">
                <tr>
                  <th className="py-3 pr-4">Order #</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Total</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60">
                {data.recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td className="py-3 pr-4 font-semibold text-espresso">{order.orderNumber}</td>
                    <td className="py-3 pr-4 text-charcoal">
                      {order.user?.name || "Guest"}
                    </td>
                    <td className="py-3 pr-4 font-medium text-espresso">₹{(order.totalAmount/100).toFixed(2)}</td>
                    <td className="py-3 pr-4 capitalize text-charcoal">{order.status}</td>
                    <td className="py-3 capitalize text-charcoal">{order.paymentStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-sm text-charcoal">No orders recorded yet.</p>
        )}
      </section>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { formatRoleLabel, useAuth } from "@/context/AuthContext";
import AdminOverviewTab from "@/features/admin/AdminOverviewTab";
import AdminProductsTab from "@/features/admin/AdminProductsTab";
import AdminCategoriesTab from "@/features/admin/AdminCategoriesTab";
import AdminOrdersTab from "@/features/admin/AdminOrdersTab";
import AdminCustomersTab from "@/features/admin/AdminCustomersTab";
import AdminInventoryTab from "@/features/admin/AdminInventoryTab";
import AdminCouponsTab from "@/features/admin/AdminCouponsTab";
import { Reviews, useAccess } from "@/features/admin/AdminWorkspace";
import AdminContent from "@/features/admin/AdminContent";
import AdminCmsSuite from "@/features/admin/AdminCmsSuite";
import { Reports, Shipping, Refunds } from "@/features/admin/AdminOperations";

const ADMIN_TABS = [
  { id: "overview", label: "Overview" },
  { id: "products", label: "Products" },
  { id: "categories", label: "Categories" },
  { id: "orders", label: "Orders" },
  { id: "refund", label: "Refunds" },
  { id: "customers", label: "Customers" },
  { id: "inventory", label: "Inventory" },
  { id: "coupons", label: "Coupons" },
  { id: "reviews", label: "Reviews" },
  { id: "content", label: "Pages & Banners" },
  { id: "cms", label: "CMS Hub" },
  { id: "shipping", label: "Shipping" },
  { id: "reports", label: "Reports" },
  { id: "settings", label: "Settings" },
];

function AdminDashboardShell() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const can = useAccess();
  const permissions = {overview:"dashboard",products:"product",categories:"category",orders:"order",customers:"customer",inventory:"inventory",coupons:"coupon",reviews:"review",content:"content",cms:"content",shipping:"shipment",reports:"report",settings:"settings"};
  const tabs = ADMIN_TABS.filter(t=>can((permissions[t.id]||t.id)+":view"));
  const [requested, setRequested] = useState(()=>typeof window==="undefined" ? "" : new URLSearchParams(window.location.search).get("tab"));
  const activeTab = tabs.find(t=>t.id===requested)?.id || tabs[0]?.id;
  function setActiveTab(id){
    if(!tabs.some(t=>t.id===id))return;
    setRequested(id);
    setSidebarOpen(false);
    window.history.replaceState(null,"","/admin?tab="+id);
  }
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleLogout() {
    await logout();
    router.push("/login");
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      <aside className="min-w-0 break-words lg:w-64 lg:shrink-0">
        <div className="rounded-3xl border border-sand bg-white p-5 shadow-card">
          <div className="flex items-center justify-between lg:block">
            <div>
              <span className="inline-block rounded-full bg-clay-soft px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-clay-dark">
                {formatRoleLabel(user.role)}
              </span>
              <h1 className="mt-2 font-serif text-xl font-semibold text-espresso">
                Hunarloom Admin
              </h1>
              <p className="text-xs text-charcoal">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="rounded-full border border-sand px-3 py-1.5 text-xs font-semibold text-espresso lg:hidden"
            >
              {sidebarOpen ? "Close" : "Menu"}
            </button>
          </div>

          <nav
            aria-label="Admin sidebar navigation"
            className={`mt-6 space-y-1 ${sidebarOpen ? "block" : "hidden lg:block"}`}
          >
            {tabs.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-2xl px-4 py-2.5 text-left text-sm font-medium transition-colors ${
                    selected
                      ? "bg-espresso text-linen"
                      : "text-charcoal hover:bg-oat hover:text-espresso"
                  }`}
                >
                  <span>{tab.label}</span>
                </button>
              );
            })}

            <div className="mt-6 space-y-2 border-t border-sand pt-4">
              <Link
                href="/account"
                className="block rounded-2xl px-4 py-2 text-xs font-semibold text-charcoal hover:bg-oat hover:text-espresso"
              >
                Maker Profile
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full rounded-2xl px-4 py-2 text-left text-xs font-semibold text-clay hover:bg-clay-soft"
              >
                Sign out
              </button>
            </div>
          </nav>
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-x-auto [&_input]:min-w-0 [&_select]:max-w-full">
        {activeTab === "overview" && <AdminOverviewTab onNavigate={setActiveTab} />}
        {activeTab === "products" && <AdminProductsTab />}
        {activeTab === "categories" && <AdminCategoriesTab />}
        {activeTab === "orders" && <AdminOrdersTab />}
        {activeTab === "customers" && <AdminCustomersTab />}
        {activeTab === "inventory" && <AdminInventoryTab />}
        {activeTab === "coupons" && <AdminCouponsTab />}
        {!activeTab && <p>No admin permissions assigned.</p>}
        {activeTab === "reviews" && <Reviews />}
        {activeTab === "content" && <AdminContent key="content" />}
        {activeTab === "cms" && <AdminCmsSuite />}
        {activeTab === "settings" && <AdminContent key="settings" settings />}
        {activeTab === "shipping" && <Shipping />}
        {activeTab === "reports" && <Reports />}
        {activeTab === "refund" && <Refunds />}
      </main>
    </div>
  );
}

export default function AdminPage() {
  return (
    <ProtectedRoute allowedRoles={["admin", "super_admin", "content_manager"]}>
      <AdminDashboardShell />
    </ProtectedRoute>
  );
}

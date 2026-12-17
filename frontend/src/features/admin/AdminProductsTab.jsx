"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/services/api";
import ConfirmDialog from "./ConfirmDialog";

const EMPTY_PRODUCT = {
  name: "",
  sku: "",
  category: "pottery",
  price: 5800,
  stock: 20,
  lowStockThreshold: 10,
  skillLevel: "beginner",
  estimatedDuration: "2 hrs",
  description: "",
  imagesText: "/images/pottery-kit.jpg",
  variants: [],
  type:"kit", bundleItems:[],
  isActive: true,
};

import {useAccess, Pager} from "./AdminWorkspace";
export default function AdminProductsTab() {
  const can=useAccess();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [categoryFilter,setCategoryFilter]=useState(()=>typeof window==="undefined"?"all":new URLSearchParams(window.location.search).get("category")||"all");
  const [categories,setCategories]=useState([]);
  const [kits,setKits]=useState([]);
  useEffect(()=>{
    apiRequest("/categories?includeInactive=true").then(r=>setCategories(r.data)).catch(e=>setError(e.message));
    apiRequest("/products?type=kit&limit=100&includeInactive=true").then(r=>setKits(r.data)).catch(e=>setError(e.message));
  },[]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({
        includeInactive: "true",
        page: String(page),
        limit: "8",
      });
      if (search.trim()) qs.set("search", search.trim());
      if (categoryFilter !== "all") qs.set("category", categoryFilter);

      const res = await apiRequest(`/products?${qs.toString()}`);
      setProducts(res.data || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  function openCreate() {
    setEditingId(null);
    setForm({...EMPTY_PRODUCT,category:categories[0]?.slug||""});
    setFormOpen(true);
  }

  function openEdit(product) {
    setEditingId(product._id);
    setForm({
      name: product.name || "",
      sku: product.sku || "",
      category: product.category || "pottery",
      price: Number(product.price || 0),
      stock: Number(product.stock || 0),
      lowStockThreshold: Number(product.lowStockThreshold ?? 10),
      skillLevel: product.skillLevel || "beginner",
      estimatedDuration: product.estimatedDuration || "",
      description: product.description || "",
      imagesText: (product.images || []).join("\n"),
      variants: product.variants || [],
      type:product.type||"kit", bundleItems:product.bundleItems||[],
      isActive: product.isActive !== false,
    });
    setFormOpen(true);
  }

  function addVariantRow() {
    setForm((prev) => ({
      ...prev,
      variants: [...prev.variants, { name: "Size", value: "Standard", priceDelta: 0, stock: 10 }],
    }));
  }

  function updateVariant(idx, field, val) {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) => (i === idx ? { ...v, [field]: val } : v)),
    }));
  }

  function removeVariant(idx) {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== idx),
    }));
  }

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const images = form.imagesText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        name: form.name,
        sku: form.sku || undefined,
        category: form.category,
        price: Number(form.price),
        stock: Number(form.stock),
        lowStockThreshold: Number(form.lowStockThreshold),
        skillLevel: form.skillLevel,
        estimatedDuration: form.estimatedDuration,
        description: form.description,
        images,
        type:form.type,
        bundleItems:form.type==="bundle"?form.bundleItems:[],
        variants: form.variants.map((v) => ({
          ...v,
          name: v.name,
          value: v.value,
          priceDelta: Number(v.priceDelta || 0),
          stock: Number(v.stock || 0),
        })),
        isActive: form.isActive,
      };

      if (editingId) {
        await apiRequest(`/products/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setFormOpen(false);
      await loadProducts();
    } catch (err) {
      setError(err.message || "Failed to save product");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(product) {
    try {
      await apiRequest(`/products/${product._id}`, {
        method: "PUT",
        body: JSON.stringify({ isActive: !product.isActive }),
      });
      await loadProducts();
    } catch (err) {
      setError(err.message || "Failed to update product status");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await apiRequest(`/products/${deleteTarget._id}`, { method: "DELETE" });
      setDeleteTarget(null);
      await loadProducts();
    } catch (err) {
      setError(err.message || "Failed to delete product");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-espresso">Product Management</h2>
          <p className="text-xs text-charcoal">
            Manage DIY craft kits, SKUs, multiple images, variants, and visibility.
          </p>
        </div>
        <button hidden={!can("product:create")}
          type="button"
          onClick={openCreate}
          className="rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-linen hover:bg-clay"
        >
          + Add Product
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-3xl border border-sand bg-white p-4 shadow-card sm:grid-cols-12">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          placeholder="Search products by name or SKU..."
          className="rounded-full border border-sand bg-linen/60 px-4 py-2 text-sm sm:col-span-8 focus:border-clay focus:outline-none"
        />
        <select
          value={categoryFilter}
          onChange={(e) => {
            setPage(1);
            setCategoryFilter(e.target.value);
          }}
          className="rounded-full border border-sand bg-linen/60 px-4 py-2 text-sm sm:col-span-4 focus:border-clay focus:outline-none"
        >
          <option value="all">All Categories</option>
          {categories.map(cat=><option key={cat._id} value={cat.slug}>{cat.name}</option>)}




        </select>
      </div>

      {error && (
        <div className="rounded-2xl border border-clay/30 bg-clay-soft px-4 py-3 text-xs text-clay-dark">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-64 animate-pulse rounded-3xl bg-oat" />
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-sand bg-white p-4 shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sand text-xs uppercase tracking-wider text-charcoal">
              <tr>
                <th className="py-3 pr-4">Product</th>
                <th className="py-3 pr-4">SKU</th>
                <th className="py-3 pr-4">Category</th>
                <th className="py-3 pr-4">Price</th>
                <th className="py-3 pr-4">Stock</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/60">
              {products.map((product) => (
                <tr key={product._id}>
                  <td className="py-3 pr-4 font-medium text-espresso">{product.name}</td>
                  <td className="py-3 pr-4 text-xs text-charcoal">{product.sku || "—"}</td>
                  <td className="py-3 pr-4 capitalize text-charcoal">{product.category}</td>
                  <td className="py-3 pr-4 font-medium text-espresso">₹{(product.price/100).toFixed(2)}</td>
                  <td className="py-3 pr-4 text-charcoal">{product.stock}</td>
                  <td className="py-3 pr-4">
                    <button hidden={!can("product:update")}
                      type="button"
                      onClick={() => handleToggleActive(product)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        product.isActive
                          ? "bg-sage-soft text-sage-dark"
                          : "bg-oat text-charcoal"
                      }`}
                    >
                      {product.isActive ? "Active" : "Disabled"}
                    </button>
                  </td>
                  <td className="py-3 text-right">
                    <button hidden={!can("product:update")}
                      type="button"
                      onClick={() => openEdit(product)}
                      className="mr-3 text-xs font-semibold text-espresso hover:text-clay"
                    >
                      Edit
                    </button>
                    <button hidden={!can("product:delete")}
                      type="button"
                      onClick={() => setDeleteTarget(product)}
                      className="text-xs font-semibold text-clay hover:text-clay-dark"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {pagination.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between border-t border-sand pt-4 text-xs">
              <span className="text-charcoal">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} items)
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

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-espresso/45 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="my-8 w-full max-w-2xl space-y-4 rounded-3xl border border-sand bg-white p-6 shadow-elevated"
          >
            <h3 className="font-serif text-xl font-semibold text-espresso">
              {editingId ? "Edit Product" : "Add New Product"}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-espresso">Product Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-espresso">SKU</label>
                <input
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  placeholder="POT-MUG-01"
                  className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-espresso">Category</label>
                <select
                  required
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm"
                >
          {categories.map(cat=><option key={cat._id} value={cat.slug}>{cat.name}</option>)}




                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-espresso">Price (paise)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-espresso">Stock</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-espresso">Skill Level</label>
                <select
                  value={form.skillLevel}
                  onChange={(e) => setForm({ ...form, skillLevel: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso">Description</label>
              <textarea
                required
                minLength={10}
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso">
                Product Image URLs (one per line)
              </label>
              <textarea
                rows={2}
                value={form.imagesText}
                onChange={(e) => setForm({ ...form, imagesText: e.target.value })}
                className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-xs font-mono"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-espresso">Variants (optional)</span>
                <button
                  type="button"
                  onClick={addVariantRow}
                  className="text-xs font-semibold text-clay hover:text-clay-dark"
                >
                  + Add Variant
                </button>
              </div>
              {form.type==="bundle" && <p>Existing bundle contents</p>}
              {form.type==="bundle"&&<fieldset><legend>Included kits · quantity</legend>
                {kits.filter(k=>k._id!==editingId).map(k=>{
                  const entry=form.bundleItems.find(b=>b.productId===k._id);
                  return <label key={k._id} className="flex justify-between">{k.name}<input type="number" min="0" className="w-20 border" value={entry?.quantity||0} onChange={e=>{
                    const quantity=Number(e.target.value);
                    const items=form.bundleItems.filter(b=>b.productId!==k._id);
                    if(quantity)items.push({...entry,productId:k._id,quantity});
                    setForm({...form,bundleItems:items});
                  }}/></label>
                })}
              </fieldset>}
              {form.variants.map((variant, idx) => (
                <div key={idx} className="mt-2 grid grid-cols-12 gap-2">
                  <input placeholder="Variant SKU" className="col-span-12 rounded-xl border p-2" value={variant.sku||""} onChange={e=>updateVariant(idx,"sku",e.target.value)}/>
                  <input
                    placeholder="Name (Color)"
                    value={variant.name}
                    onChange={(e) => updateVariant(idx, "name", e.target.value)}
                    className="col-span-3 rounded-xl border border-sand px-2.5 py-1.5 text-xs"
                  />
                  <input
                    placeholder="Value (Clay)"
                    value={variant.value}
                    onChange={(e) => updateVariant(idx, "value", e.target.value)}
                    className="col-span-4 rounded-xl border border-sand px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    placeholder="+paise"
                    value={variant.priceDelta}
                    onChange={(e) => updateVariant(idx, "priceDelta", e.target.value)}
                    className="col-span-2 rounded-xl border border-sand px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Qty"
                    value={variant.stock}
                    onChange={(e) => updateVariant(idx, "stock", e.target.value)}
                    className="col-span-2 rounded-xl border border-sand px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => removeVariant(idx)}
                    className="col-span-1 text-xs font-semibold text-clay"
                  >
                    &times;
                  </button>
                </div>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-espresso">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              Product active &amp; visible on storefront
            </label>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-full border border-sand px-5 py-2 text-xs font-semibold text-espresso"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-espresso px-5 py-2 text-xs font-semibold text-linen hover:bg-clay disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Product"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product"
        message={`Delete "${deleteTarget?.name}" permanently?`}
        confirmLabel="Delete"
        destructive
        loading={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

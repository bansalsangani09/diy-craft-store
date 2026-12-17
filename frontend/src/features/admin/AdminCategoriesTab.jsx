"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/services/api";
import ConfirmDialog from "./ConfirmDialog";

const EMPTY_FORM = {
  name: "",
  shortName: "",
  tagline: "",
  description: "",
  image: "/images/pottery-kit.jpg",
  startingPrice: 0,
  displayOrder: 0,
  isActive: true,
};

import {useAccess, Pager} from "./AdminWorkspace";
export default function AdminCategoriesTab() {
  const can=useAccess();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest("/categories?includeInactive=true");
      setCategories(res.data || []);
    } catch (err) {
      setError(err.message || "Unable to load categories");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  }

  function openEdit(cat) {
    setEditingId(cat._id);
    setForm({
      name: cat.name || "",
      shortName: cat.shortName || "",
      tagline: cat.tagline || "",
      description: cat.description || "",
      image: cat.image || "",
      startingPrice: Number(cat.startingPrice || 0),
      displayOrder: Number(cat.displayOrder || 0),
      isActive: cat.isActive !== false,
    });
    setFormOpen(true);
  }

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        startingPrice: Number(form.startingPrice),
        displayOrder: Number(form.displayOrder),
      };
      if (editingId) {
        await apiRequest(`/categories/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/categories", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setFormOpen(false);
      await loadCategories();
    } catch (err) {
      setError(err.message || "Failed to save category");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await apiRequest(`/categories/${deleteTarget._id}`, { method: "DELETE" });
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      setError(err.message || "Failed to delete category");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-espresso">Category Management</h2>
          <p className="text-xs text-charcoal">Create, edit, and control storefront category visibility.</p>
        </div>
        <button hidden={!can("category:create")}
          type="button"
          onClick={openCreate}
          className="rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-linen hover:bg-clay"
        >
          + Add Category
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-clay/30 bg-clay-soft px-4 py-3 text-xs text-clay-dark">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-48 animate-pulse rounded-3xl bg-oat" />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="flex flex-col justify-between rounded-3xl border border-sand bg-white p-5 shadow-card"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-espresso">{cat.name}</h3>
                    <p className="text-xs text-charcoal">{cat.tagline}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      cat.isActive !== false
                        ? "bg-sage-soft text-sage-dark"
                        : "bg-oat text-charcoal"
                    }`}
                  >
                    {cat.isActive !== false ? "Visible" : "Hidden"}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-charcoal">{cat.description}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-sand/60 pt-3 text-xs">
                <span className="font-medium text-espresso">{cat.kitCount || 0} kits</span>
                <div className="flex gap-2">
                  <button hidden={!can("category:update")}
                    type="button"
                    onClick={() => openEdit(cat)}
                    className="font-semibold text-espresso hover:text-clay"
                  >
                    Edit
                  </button>
                  <button hidden={!can("category:delete")}
                    type="button"
                    onClick={() => setDeleteTarget(cat)}
                    className="font-semibold text-clay hover:text-clay-dark"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/45 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg space-y-4 rounded-3xl border border-sand bg-white p-6 shadow-elevated"
          >
            <h3 className="font-serif text-xl font-semibold text-espresso">
              {editingId ? "Edit Category" : "New Category"}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-espresso">Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-espresso">Short Name</label>
                <input
                  required
                  value={form.shortName}
                  onChange={(e) => setForm({ ...form, shortName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso">Tagline</label>
              <input
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-espresso">Image URL</label>
                <input
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-espresso">Order</label>
                <input
                  type="number"
                  value={form.displayOrder}
                  onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-sand px-3 py-2 text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-espresso">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              Visible on storefront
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
                {saving ? "Saving..." : "Save Category"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        destructive
        loading={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

"use client";

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/45 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-3xl border border-sand bg-white p-6 shadow-elevated">
        <h3 className="font-serif text-xl font-semibold text-espresso">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-charcoal">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-full border border-sand px-5 py-2 text-xs font-semibold text-espresso hover:bg-oat disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`rounded-full px-5 py-2 text-xs font-semibold text-white disabled:opacity-50 ${
              destructive ? "bg-clay hover:bg-clay-dark" : "bg-espresso hover:bg-clay"
            }`}
          >
            {loading ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

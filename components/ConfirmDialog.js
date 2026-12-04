'use client'

// Shared confirm dialog used in place of the browser's native window.confirm()
// -- that renders as a plain unstyled OS alert ("localhost:3000 says...")
// which breaks the look of the rest of the app. This matches the card/modal
// style already used elsewhere (rounded-xl white panel, btn-danger/btn-primary).
export default function ConfirmDialog({
  open,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  danger = true,
  pending = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onCancel}
    >
      <div
        className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6"
        onClick={(e) => e.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
      >
        <h2 className="text-lg font-bold text-court-navy">{title}</h2>
        <p className="text-sm text-gray-600 mt-2">{message}</p>

        <div className="flex justify-end gap-2 mt-6">
          <button type="button" onClick={onCancel} disabled={pending} className="btn-secondary">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className={danger ? 'btn-danger' : 'btn-primary'}
          >
            {pending ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

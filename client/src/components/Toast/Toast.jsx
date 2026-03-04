function Toast({ toasts = [], onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[80] space-y-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto min-w-64 rounded-xl border px-3 py-2 text-sm shadow-soft ${
            toast.type === 'error'
              ? 'border-red-500/40 bg-red-500/15 text-red-200'
              : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-100'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <p>{toast.message}</p>
            <button className="focus-ring rounded px-1 text-xs" onClick={() => onDismiss(toast.id)}>
              x
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default Toast;

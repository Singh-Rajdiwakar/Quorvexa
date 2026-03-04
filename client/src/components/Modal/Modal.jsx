import { useEscape } from '../../hooks/useEscape';

function Modal({ open, title, children, onClose }) {
  useEscape(onClose, open);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="glass w-full max-w-md rounded-2xl border border-slate-700 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">{title}</h2>
          <button className="focus-ring rounded px-2 py-1 text-xs hover:bg-slate-700" onClick={onClose} aria-label="Close dialog">
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default Modal;

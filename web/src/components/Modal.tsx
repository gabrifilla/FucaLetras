import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className={`w-full ${wide ? "max-w-2xl" : "max-w-lg"} rounded-lg bg-elevated shadow-2xl shadow-black p-6`}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-2xl font-bold">{title}</h2>
          <button type="button" aria-label="Fechar" onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-white hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-bold mb-1 text-muted">{label}</span>
      {children}
    </label>
  );
}

export const inputClass =
  "w-full rounded bg-white/10 px-3 h-10 text-sm outline-none border border-transparent focus:border-white/40 focus:bg-white/[0.15] placeholder:text-subtle";

export function PrimaryButton({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...props} className={`px-8 h-12 rounded-full bg-white text-black font-bold hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 transition ${props.className ?? ""}`}>
      {children}
    </button>
  );
}

export function GhostButton({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...props} className={`px-6 h-12 rounded-full font-bold text-muted hover:text-white hover:scale-105 transition ${props.className ?? ""}`}>
      {children}
    </button>
  );
}

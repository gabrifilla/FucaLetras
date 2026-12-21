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
    <div className="fixed inset-0 z-50 bg-canvas/80 backdrop-blur-sm flex items-center justify-center p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className={`w-full ${wide ? "max-w-2xl" : "max-w-lg"} rounded-2xl bg-elevated border border-line p-6`}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-3xl font-extrabold">{title}</h2>
          <button type="button" aria-label="Fechar" onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-paper hover:bg-highlight">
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
      <span className="block text-xs font-bold mb-1.5 text-muted uppercase tracking-[0.06em]">{label}</span>
      {children}
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl bg-surface px-3 h-11 text-sm text-paper outline-none border border-[#785e70] focus:border-accent placeholder:text-subtle";

export function PrimaryButton({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...props} className={`px-8 h-12 rounded-xl bg-accent text-accent-ink font-bold hover:bg-accent-strong active:translate-y-px disabled:opacity-50 transition ${props.className ?? ""}`}>
      {children}
    </button>
  );
}

export function GhostButton({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...props} className={`px-6 h-12 rounded-xl font-bold text-muted hover:text-paper hover:bg-highlight transition ${props.className ?? ""}`}>
      {children}
    </button>
  );
}

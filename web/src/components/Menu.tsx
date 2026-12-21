import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronRight } from "lucide-react";

interface MenuState {
  x: number;
  y: number;
  content: React.ReactNode;
}

const MenuCtx = createContext<{ open: (e: React.MouseEvent, content: React.ReactNode) => void; close: () => void }>({
  open: () => undefined,
  close: () => undefined,
});

export const useMenu = () => useContext(MenuCtx);

export function MenuProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<MenuState | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });

  const open = (e: React.MouseEvent, content: React.ReactNode) => {
    e.preventDefault();
    e.stopPropagation();
    setState({ x: e.clientX, y: e.clientY, content });
  };
  const close = () => setState(null);

  useLayoutEffect(() => {
    if (!state || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    setPos({
      x: Math.min(state.x, window.innerWidth - r.width - 8),
      y: Math.min(state.y, window.innerHeight - r.height - 8),
    });
  }, [state]);

  useEffect(() => {
    if (!state) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && close();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", close);
    };
  }, [state]);

  return (
    <MenuCtx.Provider value={{ open, close }}>
      {children}
      {state &&
        createPortal(
          <div
            ref={ref}
            role="menu"
            style={{ left: pos.x, top: pos.y }}
            className="fixed z-50 min-w-56 rounded-xl bg-elevated border border-line p-1 shadow-xl shadow-black/40 text-sm"
            onClick={(e) => e.stopPropagation()}
          >
            {state.content}
          </div>,
          document.body,
        )}
    </MenuCtx.Provider>
  );
}

export function MenuItem({ icon: Icon, children, onClick, danger }: { icon?: React.ComponentType<{ className?: string }>; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  const { close } = useMenu();
  return (
    <button
      role="menuitem"
      type="button"
      onClick={() => {
        close();
        onClick();
      }}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-highlight text-left ${danger ? "text-accent" : "text-paper"}`}
    >
      {Icon && <Icon className="w-4 h-4 text-blush" />}
      <span className="flex-1">{children}</span>
    </button>
  );
}

export function SubMenu({ icon: Icon, label, children }: { icon?: React.ComponentType<{ className?: string }>; label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <div className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-highlight text-paper cursor-default">
        {Icon && <Icon className="w-4 h-4 text-blush" />}
        <span className="flex-1">{label}</span>
        <ChevronRight className="w-4 h-4" />
      </div>
      {open && (
        <div className="absolute right-full top-0 mr-1 min-w-48 max-h-72 overflow-y-auto rounded-xl bg-elevated border border-line p-1 shadow-xl shadow-black/40">
          {children}
        </div>
      )}
    </div>
  );
}

export const MenuSeparator = () => <div className="my-1 h-px bg-line" />;

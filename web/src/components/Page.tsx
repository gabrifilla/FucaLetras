import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  /** Cor dominante do topo da página */
  color?: string;
  /** Conteúdo extra mostrado na barra fixa quando o usuário rola */
  stickyTitle?: React.ReactNode;
  topBar?: React.ReactNode;
  children: React.ReactNode;
}

/** Container rolável da área principal, com barra de navegação que ganha cor ao rolar. */
export function Page({ color = "#333", stickyTitle, topBar, children }: Props) {
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(0);

  return (
    <div
      ref={ref}
      onScroll={(e) => setScrolled(Math.min(1, e.currentTarget.scrollTop / 240))}
      className="@container relative h-full overflow-y-auto overflow-x-hidden rounded-lg bg-surface"
    >
      <div className="sticky top-0 z-20 h-16 px-6 flex items-center gap-2" style={{ backgroundColor: `color-mix(in srgb, ${color} ${Math.round(scrolled * 100)}%, transparent)` }}>
        <div className="absolute inset-0 bg-black/40 pointer-events-none" style={{ opacity: scrolled }} />
        <button type="button" aria-label="Voltar" onClick={() => navigate(-1)} className="relative w-8 h-8 rounded-full bg-black/60 flex items-center justify-center hover:bg-black/80">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button type="button" aria-label="Avançar" onClick={() => navigate(1)} className="relative w-8 h-8 rounded-full bg-black/60 flex items-center justify-center hover:bg-black/80">
          <ChevronRight className="w-5 h-5" />
        </button>
        <div className="relative flex-1 min-w-0 flex items-center gap-3 transition-opacity" style={{ opacity: topBar ? 1 : scrolled > 0.95 ? 1 : 0 }}>
          {topBar ?? stickyTitle}
        </div>
      </div>
      <div className="-mt-16">{children}</div>
    </div>
  );
}

interface HeroProps {
  color: string;
  type: string;
  title: string;
  image: React.ReactNode;
  meta: React.ReactNode;
}

export function Hero({ color, type, title, image, meta }: HeroProps) {
  const size = title.length > 40 ? "text-4xl" : title.length > 22 ? "text-5xl" : "text-6xl @4xl:text-7xl";
  return (
    <header className="relative pt-24 pb-6 px-6 flex items-end gap-6" style={{ background: `linear-gradient(to bottom, ${color}, color-mix(in srgb, ${color} 55%, #121212))` }}>
      <div className="w-40 h-40 @2xl:w-48 @2xl:h-48 @4xl:w-56 @4xl:h-56 shrink-0 shadow-[0_8px_40px_rgba(0,0,0,0.5)]">{image}</div>
      <div className="min-w-0 flex flex-col gap-2 pb-1">
        <span className="text-sm font-medium">{type}</span>
        <h1 className={`${size} font-black tracking-tight leading-none line-clamp-2 pb-2`}>{title}</h1>
        <div className="text-sm text-white/80 flex flex-wrap items-center gap-1">{meta}</div>
      </div>
    </header>
  );
}

/** Faixa logo abaixo do hero, com o degradê terminando no fundo. */
export function ActionBar({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <div className="relative">
      <div className="absolute inset-x-0 top-0 h-56 pointer-events-none" style={{ background: `linear-gradient(to bottom, color-mix(in srgb, ${color} 35%, #121212), #121212)` }} />
      <div className="relative px-6 py-6 flex items-center gap-6">{children}</div>
    </div>
  );
}

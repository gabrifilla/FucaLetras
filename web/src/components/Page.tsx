import { useState } from "react";
import { useNavigate } from "react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Eyebrow } from "./PlayButton";

interface Props {
  /** Mantido por compatibilidade: a cor da capa agora só tinge o brilho do topo */
  color?: string;
  /** Conteúdo mostrado na barra fixa quando o usuário rola */
  stickyTitle?: React.ReactNode;
  topBar?: React.ReactNode;
  children: React.ReactNode;
}

/** Container rolável da área principal, com barra de navegação que ganha fundo ao rolar. */
export function Page({ stickyTitle, topBar, children }: Props) {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(0);

  return (
    <div
      onScroll={(e) => setScrolled(Math.min(1, e.currentTarget.scrollTop / 200))}
      className="@container relative h-full overflow-y-auto overflow-x-hidden rounded-2xl bg-surface"
    >
      <div className="sticky top-0 z-20 h-16 px-6 flex items-center gap-2">
        <div className="absolute inset-0 bg-surface/95 backdrop-blur border-b border-line/60 pointer-events-none transition-opacity" style={{ opacity: scrolled }} />
        <button type="button" aria-label="Voltar" onClick={() => navigate(-1)} className="relative w-9 h-9 rounded-[10px] bg-elevated text-muted flex items-center justify-center hover:text-paper hover:bg-highlight">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button type="button" aria-label="Avançar" onClick={() => navigate(1)} className="relative w-9 h-9 rounded-[10px] bg-elevated text-muted flex items-center justify-center hover:text-paper hover:bg-highlight">
          <ChevronRight className="w-5 h-5" />
        </button>
        <div className="relative flex-1 min-w-0 flex items-center gap-3 ml-2 transition-opacity" style={{ opacity: topBar ? 1 : scrolled > 0.95 ? 1 : 0 }}>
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

/** Cabeçalho das coleções: capa + título condensado em caixa-alta, com brilho suave da cor da capa. */
export function Hero({ color, type, title, image, meta }: HeroProps) {
  const size = title.length > 40 ? "text-5xl" : title.length > 22 ? "text-6xl" : "text-7xl @4xl:text-8xl";
  return (
    <header className="relative pt-24 pb-8 px-6">
      <div
        className="absolute inset-x-0 top-0 h-[480px] pointer-events-none"
        style={{ background: `radial-gradient(ellipse 55% 75% at 12% 0%, color-mix(in srgb, ${color} 38%, transparent), transparent 72%)` }}
      />
      <div className="relative flex items-end gap-7">
        <div className="w-40 h-40 @2xl:w-48 @2xl:h-48 @4xl:w-56 @4xl:h-56 shrink-0 rounded-2xl ring-1 ring-white/10 overflow-hidden">{image}</div>
        <div className="min-w-0 flex flex-col gap-3 pb-1">
          <Eyebrow>{type}</Eyebrow>
          <h1 className={`${size} font-display font-extrabold leading-[0.9] line-clamp-2 pb-1`}>{title}</h1>
          <div className="text-sm text-muted flex flex-wrap items-center gap-1">{meta}</div>
        </div>
      </div>
    </header>
  );
}

/** Barra de ações logo abaixo do cabeçalho. */
export function ActionBar({ children }: { color?: string; children: React.ReactNode }) {
  return <div className="relative px-6 pb-6 flex items-center gap-5">{children}</div>;
}

import { Pause, Play } from "lucide-react";

interface Props {
  playing?: boolean;
  onClick: (e: React.MouseEvent) => void;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/** Botão de tocar da identidade FucaLetras: quadrado arredondado rosa, ícone em tinta. */
export function PlayButton({ playing, onClick, size = "md", className = "" }: Props) {
  const dims = { sm: "w-10 h-10 rounded-[10px]", md: "w-12 h-12 rounded-xl", lg: "w-14 h-14 rounded-2xl" }[size];
  const icon = size === "lg" ? "w-6 h-6" : size === "sm" ? "w-4 h-4" : "w-5 h-5";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={playing ? "Pausar" : "Tocar"}
      className={`${dims} shrink-0 bg-accent text-accent-ink flex items-center justify-center hover:bg-accent-strong hover:-translate-y-0.5 active:translate-y-0 transition ${className}`}
    >
      {playing ? <Pause className={icon} fill="currentColor" /> : <Play className={`${icon} ml-0.5`} fill="currentColor" />}
    </button>
  );
}

export function Equalizer({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-end gap-[2px] h-3.5 ${className}`} aria-label="Tocando">
      {[0, 0.2, 0.4, 0.1].map((d, i) => (
        <span key={i} className="eq-bar w-[3px] h-full bg-amber rounded-sm" style={{ animationDelay: `${d}s` }} />
      ))}
    </span>
  );
}

/** Rótulo pequeno em caixa-alta com ponto colorido, como "• Tocando agora". */
export function Eyebrow({ children, tone = "amber", className = "" }: { children: React.ReactNode; tone?: "amber" | "berry" | "muted"; className?: string }) {
  const color = { amber: "text-amber", berry: "text-berry", muted: "text-muted" }[tone];
  const dot = { amber: "bg-amber", berry: "bg-berry", muted: "bg-muted" }[tone];
  return (
    <span className={`inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] ${color} ${className}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {children}
    </span>
  );
}

import { Pause, Play } from "lucide-react";

interface Props {
  playing?: boolean;
  onClick: (e: React.MouseEvent) => void;
  size?: "md" | "lg";
  className?: string;
}

export function PlayButton({ playing, onClick, size = "md", className = "" }: Props) {
  const dims = size === "lg" ? "w-14 h-14" : "w-12 h-12";
  const icon = size === "lg" ? "w-6 h-6" : "w-5 h-5";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={playing ? "Pausar" : "Tocar"}
      className={`${dims} shrink-0 rounded-full bg-accent text-black flex items-center justify-center shadow-xl shadow-black/40 hover:scale-105 hover:bg-[#6ee7a0] active:scale-95 transition ${className}`}
    >
      {playing ? <Pause className={icon} fill="currentColor" /> : <Play className={`${icon} ml-0.5`} fill="currentColor" />}
    </button>
  );
}

export function Equalizer({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-end gap-[2px] h-3.5 ${className}`} aria-label="Tocando">
      {[0, 0.2, 0.4, 0.1].map((d, i) => (
        <span key={i} className="eq-bar w-[3px] h-full bg-accent rounded-sm" style={{ animationDelay: `${d}s` }} />
      ))}
    </span>
  );
}

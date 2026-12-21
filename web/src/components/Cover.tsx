import { Music, User } from "lucide-react";

interface Props {
  src: string | null | undefined;
  alt?: string;
  className?: string;
  rounded?: "md" | "full";
  kind?: "track" | "artist";
}

export function Cover({ src, alt = "", className = "", rounded = "md", kind = "track" }: Props) {
  const r = rounded === "full" ? "rounded-full" : "rounded-[10px]";
  if (src) {
    return <img src={src} alt={alt} loading="lazy" draggable={false} className={`${r} object-cover aspect-square bg-highlight ${className}`} />;
  }
  const Icon = kind === "artist" ? User : Music;
  return (
    <div className={`${r} aspect-square bg-highlight flex items-center justify-center text-blush ${className}`}>
      <Icon className="w-2/5 h-2/5" strokeWidth={1.5} />
    </div>
  );
}

/** Mosaico 2x2 de capas, usado em playlists. */
export function Mosaic({ urls, className = "" }: { urls: string[]; className?: string }) {
  if (urls.length < 4) return <Cover src={urls[0]} className={className} />;
  return (
    <div className={`grid grid-cols-2 overflow-hidden rounded-[10px] aspect-square ${className}`}>
      {urls.slice(0, 4).map((u) => (
        <img key={u} src={u} alt="" className="w-full h-full object-cover" draggable={false} />
      ))}
    </div>
  );
}

/** Capa das Favoritas: degradê rosa → âmbar com coração em tinta. */
export function FavoritesCover({ className = "", iconClass = "w-5 h-5" }: { className?: string; iconClass?: string }) {
  return (
    <div className={`rounded-[10px] bg-gradient-to-br from-accent to-amber flex items-center justify-center text-accent-ink ${className}`}>
      <svg viewBox="0 0 24 24" className={iconClass} fill="currentColor" aria-hidden="true">
        <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.9 4.5c2.1 0 3.6 1.1 5.1 3 1.5-1.9 3-3 5.1-3 3.9 0 6 3.9 4.5 7.3C19.5 16.4 12 21 12 21z" />
      </svg>
    </div>
  );
}

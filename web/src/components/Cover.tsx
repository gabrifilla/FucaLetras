import { Music, User } from "lucide-react";

interface Props {
  src: string | null | undefined;
  alt?: string;
  className?: string;
  rounded?: "md" | "full";
  kind?: "track" | "artist";
}

export function Cover({ src, alt = "", className = "", rounded = "md", kind = "track" }: Props) {
  const r = rounded === "full" ? "rounded-full" : "rounded-md";
  if (src) {
    return <img src={src} alt={alt} loading="lazy" draggable={false} className={`${r} object-cover aspect-square bg-highlight ${className}`} />;
  }
  const Icon = kind === "artist" ? User : Music;
  return (
    <div className={`${r} aspect-square bg-gradient-to-br from-highlight to-elevated flex items-center justify-center text-subtle ${className}`}>
      <Icon className="w-2/5 h-2/5" strokeWidth={1.5} />
    </div>
  );
}

/** Mosaico 2x2 de capas, usado em playlists. */
export function Mosaic({ urls, className = "" }: { urls: string[]; className?: string }) {
  if (urls.length < 4) return <Cover src={urls[0]} className={className} />;
  return (
    <div className={`grid grid-cols-2 overflow-hidden rounded-md aspect-square ${className}`}>
      {urls.slice(0, 4).map((u) => (
        <img key={u} src={u} alt="" className="w-full h-full object-cover" draggable={false} />
      ))}
    </div>
  );
}

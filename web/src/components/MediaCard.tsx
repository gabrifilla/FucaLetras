import { Link } from "react-router";
import { Cover, Mosaic } from "./Cover";
import { PlayButton } from "./PlayButton";

interface Props {
  to: string;
  title: string;
  subtitle: string;
  cover?: string | null;
  covers?: string[];
  round?: boolean;
  playing?: boolean;
  onPlay?: () => void;
}

export function MediaCard({ to, title, subtitle, cover, covers, round, playing, onPlay }: Props) {
  return (
    <Link to={to} className="group relative p-3 rounded-2xl hover:bg-elevated transition-colors flex flex-col gap-3 min-w-0">
      <div className="relative">
        {covers ? (
          <Mosaic urls={covers} className="w-full" />
        ) : (
          <Cover src={cover} rounded={round ? "full" : "md"} kind={round ? "artist" : "track"} className="w-full" />
        )}
        {onPlay && (
          <div
            className={`absolute right-2 bottom-2 transition-all duration-200 ${
              playing ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0"
            }`}
          >
            <PlayButton
              size="sm"
              playing={playing}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onPlay();
              }}
            />
          </div>
        )}
      </div>
      <div className="min-w-0">
        <div className={`font-semibold truncate ${playing ? "text-amber" : ""}`}>{title}</div>
        <div className="text-sm text-muted truncate">{subtitle}</div>
      </div>
    </Link>
  );
}

export function CardGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] -mx-3">{children}</div>;
}

export function Section({ title, to, children }: { title: string; to?: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <div className="flex items-end justify-between mb-3 border-b border-line/60 pb-2">
        <h2 className="font-display text-3xl font-extrabold">{to ? <Link to={to} className="hover:text-amber">{title}</Link> : title}</h2>
        {to && (
          <Link to={to} className="text-sm font-semibold text-muted hover:text-amber">
            Ver tudo
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

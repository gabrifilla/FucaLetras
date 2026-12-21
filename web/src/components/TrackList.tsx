import { Link } from "react-router";
import { Clock3, Ellipsis, Heart, Pause, Play } from "lucide-react";
import type { Track } from "../lib/api";
import { formatTime, relativeDate } from "../lib/format";
import { useToggleLike } from "../lib/queries";
import { currentTrack, usePlayer, type PlayContext } from "../store/player";
import { Cover } from "./Cover";
import { useMenu } from "./Menu";
import { Equalizer } from "./PlayButton";
import { TrackMenu } from "./TrackMenu";

interface Props {
  tracks: Track[];
  context: PlayContext;
  showCover?: boolean;
  showAlbum?: boolean;
  showAdded?: boolean;
  showArtist?: boolean;
  numbered?: "index" | "trackNo";
  playlistId?: string;
}

export function TrackList({ tracks, context, showCover = true, showAlbum = true, showAdded, showArtist = true, numbered = "index", playlistId }: Props) {
  const current = usePlayer(currentTrack);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const sameContext = usePlayer((s) => s.context?.href === context.href);
  const { playTracks, toggle } = usePlayer.getState();
  const menu = useMenu();
  const like = useToggleLike();

  const cols = [
    "2rem",
    "minmax(200px, 4fr)",
    showAlbum ? "minmax(120px, 3fr)" : null,
    showAdded ? "minmax(100px, 2fr)" : null,
    "7.5rem",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="text-sm text-muted" role="grid">
      <div
        className="grid gap-4 px-4 h-9 items-center border-b border-white/10 mb-2"
        style={{ gridTemplateColumns: cols }}
      >
        <span className="text-right">#</span>
        <span>Título</span>
        {showAlbum && <span className="hidden md:block">Álbum</span>}
        {showAdded && <span className="hidden lg:block">Adicionada em</span>}
        <span className="flex justify-end pr-8">
          <Clock3 className="w-4 h-4" />
        </span>
      </div>
      {tracks.map((t, i) => {
        const active = current?.id === t.id && sameContext;
        const activeAny = current?.id === t.id;
        const playingThis = activeAny && isPlaying;
        return (
          <div
            key={`${t.id}-${i}`}
            role="row"
            onDoubleClick={() => playTracks(tracks, i, context)}
            onContextMenu={(e) => menu.open(e, <TrackMenu track={t} playlistId={playlistId} />)}
            className="group grid gap-4 px-4 h-14 items-center rounded-md hover:bg-white/10 focus-within:bg-white/10"
            style={{ gridTemplateColumns: cols }}
          >
            <div className="relative flex justify-end items-center text-base tabular-nums">
              <span className={`group-hover:invisible ${activeAny ? "text-accent" : ""}`}>
                {playingThis ? <Equalizer /> : numbered === "trackNo" ? (t.trackNo ?? i + 1) : i + 1}
              </span>
              <button
                type="button"
                aria-label={playingThis ? "Pausar" : `Tocar ${t.title}`}
                className="absolute right-0 invisible group-hover:visible text-white"
                onClick={() => (active || activeAny ? toggle() : playTracks(tracks, i, context))}
              >
                {playingThis ? <Pause className="w-4 h-4" fill="currentColor" /> : <Play className="w-4 h-4" fill="currentColor" />}
              </button>
            </div>
            <div className="flex items-center gap-3 min-w-0">
              {showCover && <Cover src={t.coverUrl} className="w-10 h-10 rounded shrink-0" />}
              <div className="min-w-0">
                <div className={`truncate text-base ${activeAny ? "text-accent" : "text-white"}`}>{t.title}</div>
                {showArtist && (
                  <Link to={`/artist/${t.artistId}`} className="truncate block hover:underline hover:text-white">
                    {t.artist}
                  </Link>
                )}
              </div>
            </div>
            {showAlbum && (
              <Link to={`/album/${t.albumId}`} className="truncate hover:underline hover:text-white hidden md:block">
                {t.album}
              </Link>
            )}
            {showAdded && <span className="truncate hidden lg:block">{relativeDate(t.addedToPlaylistAt ?? t.addedAt)}</span>}
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                aria-label={t.liked ? "Remover das curtidas" : "Curtir"}
                onClick={() => like.mutate(t)}
                className={`${t.liked ? "text-accent" : "invisible group-hover:visible hover:text-white"} hover:scale-105`}
              >
                <Heart className="w-4 h-4" fill={t.liked ? "currentColor" : "none"} />
              </button>
              <span className="tabular-nums w-10 text-right">{formatTime(t.duration)}</span>
              <button
                type="button"
                aria-label={`Mais opções para ${t.title}`}
                onClick={(e) => menu.open(e, <TrackMenu track={t} playlistId={playlistId} />)}
                className="invisible group-hover:visible hover:text-white"
              >
                <Ellipsis className="w-5 h-5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

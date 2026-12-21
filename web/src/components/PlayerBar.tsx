import { Link, useLocation, useNavigate } from "react-router";
import { Heart, ListMusic, LoaderCircle, MicVocal, MonitorSpeaker, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Volume1, Volume2, VolumeX } from "lucide-react";
import { formatTime } from "../lib/format";
import { useToggleLike } from "../lib/queries";
import { currentTrack, usePlayer } from "../store/player";
import { useUi } from "../store/ui";
import { Cover } from "./Cover";

function IconButton({ label, active, onClick, children, className = "" }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`relative w-8 h-8 flex items-center justify-center transition-colors hover:scale-105 ${active ? "text-accent" : "text-muted hover:text-white"} ${className}`}
    >
      {children}
      {active && <span className="absolute -bottom-0.5 w-1 h-1 rounded-full bg-accent" />}
    </button>
  );
}

export function Slider({ value, max, onChange, label, className = "" }: { value: number; max: number; onChange: (v: number) => void; label: string; className?: string }) {
  const pct = max > 0 ? (Math.min(value, max) / max) * 100 : 0;
  return (
    <input
      type="range"
      aria-label={label}
      min={0}
      max={max || 1}
      step="any"
      value={Math.min(value, max || 1)}
      onChange={(e) => onChange(Number(e.target.value))}
      className={`range w-full ${className}`}
      style={{ "--value": `${pct}%` } as React.CSSProperties}
    />
  );
}

export function PlayerBar() {
  const track = usePlayer(currentTrack);
  const s = usePlayer();
  const ui = useUi();
  const like = useToggleLike();
  const navigate = useNavigate();
  const location = useLocation();
  const onLyrics = location.pathname === "/lyrics";
  const VolumeIcon = s.muted || s.volume === 0 ? VolumeX : s.volume < 0.5 ? Volume1 : Volume2;

  return (
    <footer className="h-[72px] px-2 grid grid-cols-[minmax(180px,1fr)_minmax(320px,2fr)_minmax(180px,1fr)] items-center gap-4">
      <div className="flex items-center gap-3 min-w-0">
        {track && (
          <>
            <button type="button" onClick={() => ui.togglePanel("now-playing")} aria-label="Mostrar tocando agora">
              <Cover src={track.coverUrl} className="w-14 h-14 rounded" />
            </button>
            <div className="min-w-0">
              <Link to={`/album/${track.albumId}`} className="block truncate text-sm hover:underline">
                {track.title}
              </Link>
              <Link to={`/artist/${track.artistId}`} className="block truncate text-xs text-muted hover:underline hover:text-white">
                {track.artist}
              </Link>
            </div>
            <IconButton label={track.liked ? "Remover das curtidas" : "Curtir"} active={false} onClick={() => like.mutate(track)} className={track.liked ? "!text-accent" : ""}>
              <Heart className="w-4 h-4" fill={track.liked ? "currentColor" : "none"} />
            </IconButton>
          </>
        )}
      </div>

      <div className="flex flex-col items-center gap-1 max-w-[722px] w-full justify-self-center">
        <div className="flex items-center gap-4">
          <IconButton label={s.shuffle ? "Desativar aleatório" : "Ativar aleatório"} active={s.shuffle} onClick={s.toggleShuffle}>
            <Shuffle className="w-4 h-4" />
          </IconButton>
          <IconButton label="Anterior" onClick={s.previous}>
            <SkipBack className="w-4 h-4" fill="currentColor" />
          </IconButton>
          <button
            type="button"
            aria-label={s.isPlaying ? "Pausar" : "Tocar"}
            onClick={s.toggle}
            disabled={!track}
            className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 active:scale-95 disabled:opacity-50"
          >
            {s.isLoading && s.isPlaying ? (
              <LoaderCircle className="w-4 h-4 animate-spin" />
            ) : s.isPlaying ? (
              <Pause className="w-4 h-4" fill="currentColor" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" fill="currentColor" />
            )}
          </button>
          <IconButton label="Próxima" onClick={() => s.next()}>
            <SkipForward className="w-4 h-4" fill="currentColor" />
          </IconButton>
          <IconButton label={{ off: "Ativar repetir", all: "Repetir uma", one: "Desativar repetir" }[s.repeat]} active={s.repeat !== "off"} onClick={s.cycleRepeat}>
            {s.repeat === "one" ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
          </IconButton>
        </div>
        <div className="group flex items-center gap-2 w-full text-xs text-muted tabular-nums">
          <span className="w-10 text-right">{formatTime(s.currentTime)}</span>
          <Slider label="Progresso" value={s.currentTime} max={s.duration} onChange={s.seek} />
          <span className="w-10">{formatTime(s.duration)}</span>
        </div>
      </div>

      <div className="flex items-center justify-end gap-1">
        <IconButton label="Letra" active={onLyrics} onClick={() => (onLyrics ? navigate(-1) : navigate("/lyrics"))}>
          <MicVocal className="w-4 h-4" />
        </IconButton>
        <IconButton label="Fila" active={ui.rightPanel === "queue"} onClick={() => ui.togglePanel("queue")}>
          <ListMusic className="w-4 h-4" />
        </IconButton>
        <IconButton label="Tocando agora" active={ui.rightPanel === "now-playing"} onClick={() => ui.togglePanel("now-playing")}>
          <MonitorSpeaker className="w-4 h-4" />
        </IconButton>
        <div className="group flex items-center gap-1 w-32">
          <IconButton label={s.muted ? "Ativar som" : "Sem som"} onClick={s.toggleMute}>
            <VolumeIcon className="w-4 h-4" />
          </IconButton>
          <Slider label="Volume" value={s.muted ? 0 : s.volume} max={1} onChange={s.setVolume} />
        </div>
      </div>
    </footer>
  );
}

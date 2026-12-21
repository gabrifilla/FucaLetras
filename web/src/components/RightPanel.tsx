import { Link, useNavigate } from "react-router";
import { Ellipsis, Play, X } from "lucide-react";
import type { Track } from "../lib/api";
import { formatTime } from "../lib/format";
import { useLyrics } from "../lib/queries";
import { currentTrack, usePlayer } from "../store/player";
import { useUi } from "../store/ui";
import { Cover } from "./Cover";
import { useMenu } from "./Menu";
import { Equalizer, Eyebrow } from "./PlayButton";
import { TrackMenu } from "./TrackMenu";

function PanelHeader({ title }: { title: string }) {
  const close = () => useUi.setState({ rightPanel: null });
  return (
    <div className="flex items-center justify-between px-4 h-14 shrink-0">
      <h2 className="font-display text-xl font-bold truncate">{title}</h2>
      <button type="button" aria-label="Fechar" onClick={close} className="w-8 h-8 rounded-[10px] flex items-center justify-center text-muted hover:text-paper hover:bg-highlight">
        <X className="w-5 h-5" />
      </button>
    </div>
  );
}

function QueueRow({ track, index, active }: { track: Track; index: number; active?: boolean }) {
  const { playAt } = usePlayer.getState();
  const playing = usePlayer((s) => s.isPlaying);
  const menu = useMenu();
  return (
    <div
      onDoubleClick={() => playAt(index)}
      onContextMenu={(e) => menu.open(e, <TrackMenu track={track} />)}
      className="group flex items-center gap-3 p-2 rounded-xl hover:bg-highlight"
    >
      <div className="relative w-12 h-12 shrink-0">
        <Cover src={track.coverUrl} className="w-12 h-12 rounded" />
        <button
          type="button"
          aria-label={`Tocar ${track.title}`}
          onClick={() => (active ? usePlayer.getState().toggle() : playAt(index))}
          className="absolute inset-0 hidden group-hover:flex items-center justify-center bg-black/50 rounded"
        >
          <Play className="w-4 h-4" fill="white" />
        </button>
      </div>
      <div className="min-w-0 flex-1">
        <div className={`truncate ${active ? "text-amber font-semibold" : ""}`}>{track.title}</div>
        <div className="truncate text-sm text-muted">{track.artist}</div>
      </div>
      {active && playing ? <Equalizer /> : <span className="text-xs text-muted tabular-nums">{formatTime(track.duration)}</span>}
    </div>
  );
}

function QueuePanel() {
  const { queue, index, context } = usePlayer();
  const current = queue[index];
  const upcoming = queue.slice(index + 1);
  return (
    <>
      <PanelHeader title="Fila" />
      <div className="flex-1 overflow-y-auto px-2 pb-4">
        {!current && <p className="px-2 text-muted text-sm">Sua fila está vazia. Toque alguma música para começar.</p>}
        {current && (
          <>
            <Eyebrow className="px-2 mb-2">Tocando agora</Eyebrow>
            <QueueRow track={current} index={index} active />
          </>
        )}
        {upcoming.length > 0 && (
          <>
            <h3 className="px-2 mt-6 mb-2 font-display text-lg font-bold">
              A seguir{context && <span className="text-muted font-normal"> de {context.label}</span>}
            </h3>
            {upcoming.map((t, i) => (
              <QueueRow key={`${t.id}-${i}`} track={t} index={index + 1 + i} />
            ))}
          </>
        )}
      </div>
    </>
  );
}

function NowPlayingPanel() {
  const track = usePlayer(currentTrack);
  const next = usePlayer((s) => s.queue[s.index + 1]);
  const context = usePlayer((s) => s.context);
  const { data: lyrics } = useLyrics(track?.id);
  const menu = useMenu();
  const navigate = useNavigate();

  if (!track) {
    return (
      <>
        <PanelHeader title="Tocando agora" />
        <p className="px-4 text-muted text-sm">Nada tocando no momento.</p>
      </>
    );
  }
  const preview = (lyrics?.lines?.map((l) => l.text).join("\n") ?? lyrics?.plain ?? "").split("\n").filter(Boolean).slice(0, 4);

  return (
    <>
      <PanelHeader title={context?.label ?? track.album} />
      <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-4">
        <div className="rounded-2xl bg-paper text-ink p-3">
          <Cover src={track.coverUrl} className="w-full !rounded-xl" />
          <div className="flex items-start gap-2 pt-3 px-1">
            <div className="min-w-0 flex-1">
              <Eyebrow tone="berry">Agora tocando</Eyebrow>
              <Link to={`/album/${track.albumId}`} className="block font-display text-3xl font-extrabold leading-none mt-2 line-clamp-2 hover:text-berry">
                {track.title}
              </Link>
              <Link to={`/artist/${track.artistId}`} className="block text-ink-muted text-sm truncate mt-1 hover:underline hover:text-ink">
                {track.artist}
              </Link>
            </div>
            <button type="button" aria-label="Mais opções" onClick={(e) => menu.open(e, <TrackMenu track={track} />)} className="w-8 h-8 rounded-[10px] flex items-center justify-center text-ink-muted hover:text-ink hover:bg-ink/10">
              <Ellipsis className="w-5 h-5" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate("/lyrics")}
          className="block w-full text-left rounded-2xl p-4 bg-accent text-accent-ink transition-transform hover:-translate-y-0.5"
        >
          <div className="font-display text-lg font-bold mb-2">Letra</div>
          {preview.length ? (
            <div className="font-semibold leading-snug space-y-1">
              {preview.map((l, i) => (
                <p key={i}>{l}</p>
              ))}
            </div>
          ) : (
            <p className="text-accent-ink/80 text-sm">{lyrics ? (lyrics.instrumental ? "Instrumental ♪" : "Ainda não temos a letra. Clique para adicionar.") : "Procurando letra…"}</p>
          )}
          <div className="mt-4 text-sm font-bold underline underline-offset-4">Abrir a letra</div>
        </button>

        <div className="rounded-2xl bg-elevated p-4 space-y-1 text-sm">
          <div className="font-display text-lg font-bold mb-2">Sobre a faixa</div>
          <p className="text-muted">
            Álbum: <span className="text-paper">{track.album}</span>
          </p>
          {track.genre && (
            <p className="text-muted">
              Gênero: <span className="text-paper">{track.genre}</span>
            </p>
          )}
          {track.year && (
            <p className="text-muted">
              Ano: <span className="text-paper">{track.year}</span>
            </p>
          )}
          <p className="text-muted">
            Reproduções: <span className="text-paper">{track.playCount}</span>
          </p>
        </div>

        {next && (
          <div className="rounded-2xl bg-elevated p-4">
            <div className="flex justify-between items-center mb-2">
              <span className="font-display text-lg font-bold">Próxima na fila</span>
              <button type="button" onClick={() => useUi.setState({ rightPanel: "queue" })} className="text-sm text-muted font-semibold hover:underline hover:text-paper">
                Abrir fila
              </button>
            </div>
            <QueueRow track={next} index={usePlayer.getState().index + 1} />
          </div>
        )}
      </div>
    </>
  );
}

export function RightPanel() {
  const panel = useUi((s) => s.rightPanel);
  if (!panel) return null;
  return <aside className="bg-surface rounded-2xl min-h-0 flex flex-col overflow-hidden">{panel === "queue" ? <QueuePanel /> : <NowPlayingPanel />}</aside>;
}

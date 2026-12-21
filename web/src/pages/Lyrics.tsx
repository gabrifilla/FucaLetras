import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { MicVocal, Pencil, RefreshCw } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useDominantColor } from "../lib/color";
import { queryClient, useLyrics } from "../lib/queries";
import { audio, currentTrack, usePlayer } from "../store/player";
import { useUi } from "../store/ui";
import { Page } from "../components/Page";

/** Índice da linha atual, atualizado a cada quadro para a sincronia ficar precisa. */
function useActiveLine(times: number[] | null) {
  const [active, setActive] = useState(-1);
  useEffect(() => {
    if (!times?.length) return;
    let raf = 0;
    const tick = () => {
      const t = audio.currentTime + 0.15;
      let lo = 0, hi = times.length - 1, idx = -1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (times[mid] <= t) {
          idx = mid;
          lo = mid + 1;
        } else hi = mid - 1;
      }
      setActive(idx);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [times]);
  return active;
}

const SOURCE_LABEL = { tag: "Letra embutida no arquivo", online: "Letra fornecida pela LRCLIB", manual: "Letra editada por você", none: "" } as const;

export function LyricsPage() {
  const track = usePlayer(currentTrack);
  const seek = usePlayer((s) => s.seek);
  const color = useDominantColor(track?.coverUrl, "#4b5563");
  const { data, isLoading } = useLyrics(track?.id);
  const editLyrics = useUi((s) => s.editLyrics);
  const lines = data?.lines?.length ? data.lines : null;
  const active = useActiveLine(lines ? lines.map((l) => l.time) : null);
  const container = useRef<HTMLDivElement>(null);
  const userScrolledAt = useRef(0);

  const refetch = useMutation({
    mutationFn: () => api.lyrics(track!.id, true),
    onSuccess: (l) => queryClient.setQueryData(["lyrics", track!.id], l),
  });

  useEffect(() => {
    if (active < 0 || Date.now() - userScrolledAt.current < 3000) return;
    const el = container.current?.querySelector<HTMLElement>(`[data-line="${active}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [active]);

  if (!track) {
    return (
      <Page>
        <div className="pt-32 text-center text-muted">
          <MicVocal className="w-12 h-12 mx-auto mb-4" />
          <p className="text-xl font-bold text-white mb-2">Toque uma música para ver a letra</p>
          <Link to="/" className="hover:underline">
            Ir para o início
          </Link>
        </div>
      </Page>
    );
  }

  const bg = `color-mix(in srgb, ${color} 85%, #000)`;
  const plainLines = (data?.plain ?? "").split("\n");

  return (
    <div className="h-full rounded-lg overflow-hidden" style={{ background: bg }}>
      <Page color={bg}>
        <div
          ref={container}
          onWheel={() => (userScrolledAt.current = Date.now())}
          className="px-10 pt-24 pb-[40vh] max-w-4xl"
          style={{ background: bg }}
        >
          {isLoading && <p className="text-3xl font-bold text-black/50 animate-pulse">Procurando a letra…</p>}

          {!isLoading && data?.instrumental && <p className="text-4xl font-bold">♪ Instrumental ♪</p>}

          {!isLoading && !data?.instrumental && !lines && !data?.plain && (
            <div className="pt-10">
              <p className="text-4xl font-bold mb-3">Ainda não temos a letra desta música</p>
              <p className="text-white/80 mb-6">Você pode escrever ou colar a letra, ou tentar buscar de novo na internet.</p>
              <div className="flex gap-3">
                <button type="button" onClick={() => editLyrics(track)} className="flex items-center gap-2 px-6 h-12 rounded-full bg-white text-black font-bold hover:scale-105 transition">
                  <Pencil className="w-4 h-4" /> Adicionar letra
                </button>
                <button type="button" onClick={() => refetch.mutate()} disabled={refetch.isPending} className="flex items-center gap-2 px-6 h-12 rounded-full border border-white/50 font-bold hover:border-white hover:scale-105 transition">
                  <RefreshCw className={`w-4 h-4 ${refetch.isPending ? "animate-spin" : ""}`} /> Buscar de novo
                </button>
              </div>
            </div>
          )}

          {lines && (
            <div className="space-y-3">
              {lines.map((l, i) => (
                <button
                  key={i}
                  type="button"
                  data-line={i}
                  onClick={() => seek(l.time)}
                  className={`block text-left text-[2rem] leading-tight font-bold tracking-tight transition-colors duration-300 hover:underline decoration-2 ${
                    i === active ? "text-white" : i < active ? "text-white/60" : "text-black/70"
                  } ${l.text ? "" : "h-6"}`}
                >
                  {l.text || "♪"}
                </button>
              ))}
            </div>
          )}

          {!lines && data?.plain && (
            <div className="space-y-3">
              <p className="text-sm font-semibold text-white/70 mb-6">Esta letra não está sincronizada com a música.</p>
              {plainLines.map((l, i) => (
                <p key={i} className={`text-[2rem] leading-tight font-bold tracking-tight ${l.trim() ? "" : "h-4"}`}>
                  {l}
                </p>
              ))}
            </div>
          )}

          {data && data.source !== "none" && (
            <div className="mt-16 flex items-center gap-4 text-sm font-semibold text-white/80">
              <span>{SOURCE_LABEL[data.source]}</span>
              <button type="button" onClick={() => editLyrics(track)} className="flex items-center gap-1.5 hover:text-white hover:underline">
                <Pencil className="w-4 h-4" /> Editar
              </button>
            </div>
          )}
        </div>
      </Page>
    </div>
  );
}

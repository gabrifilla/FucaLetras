import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { MicVocal, Pencil, RefreshCw } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { api } from "../lib/api";
import { queryClient, useLyrics } from "../lib/queries";
import { audio, currentTrack, usePlayer } from "../store/player";
import { useUi } from "../store/ui";
import { Page } from "../components/Page";
import { Cover } from "../components/Cover";
import { Eyebrow } from "../components/PlayButton";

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
          <p className="font-display text-3xl font-extrabold text-paper mb-2">Dá o play para ver a letra</p>
          <Link to="/" className="hover:underline">
            Ir para o início
          </Link>
        </div>
      </Page>
    );
  }

  const plainLines = (data?.plain ?? "").split("\n");

  return (
    <Page>
      <div className="px-6 pt-20 pb-6">
        <div className="rounded-3xl bg-paper text-ink overflow-hidden">
          <div className="flex items-center gap-4 px-8 pt-7 pb-5 border-b border-ink/10">
            <Cover src={track.coverUrl} className="w-14 h-14 !rounded-xl" />
            <div className="min-w-0 flex-1">
              <Eyebrow tone="berry">Agora tocando</Eyebrow>
              <div className="font-display text-2xl font-extrabold leading-tight truncate">{track.title}</div>
              <div className="text-sm text-ink-muted truncate">{track.artist}</div>
            </div>
            <button
              type="button"
              onClick={() => editLyrics(track)}
              className="flex items-center gap-2 px-4 h-10 rounded-xl text-sm font-bold text-ink-muted hover:text-ink hover:bg-ink/10"
            >
              <Pencil className="w-4 h-4" /> Editar letra
            </button>
          </div>

          <div ref={container} onWheel={() => (userScrolledAt.current = Date.now())} className="px-8 pt-8 pb-[30vh]">
            {isLoading && <p className="font-display text-4xl font-bold text-ink/30 animate-pulse">Procurando a letra…</p>}

            {!isLoading && data?.instrumental && <p className="font-display text-5xl font-extrabold">♪ Instrumental ♪</p>}

            {!isLoading && !data?.instrumental && !lines && !data?.plain && (
              <div className="py-6 max-w-xl">
                <p className="font-display text-5xl font-extrabold leading-none mb-4">Essa ainda está sem letra</p>
                <p className="text-ink-muted mb-6">Escreva ou cole a letra, ou tente buscar de novo na internet.</p>
                <div className="flex gap-3">
                  <button type="button" onClick={() => editLyrics(track)} className="flex items-center gap-2 px-6 h-12 rounded-xl bg-accent text-accent-ink font-bold hover:bg-accent-strong transition">
                    <Pencil className="w-4 h-4" /> Adicionar letra
                  </button>
                  <button type="button" onClick={() => refetch.mutate()} disabled={refetch.isPending} className="flex items-center gap-2 px-6 h-12 rounded-xl border border-ink/25 font-bold hover:bg-ink/5 transition">
                    <RefreshCw className={`w-4 h-4 ${refetch.isPending ? "animate-spin" : ""}`} /> Buscar de novo
                  </button>
                </div>
              </div>
            )}

            {lines && (
              <div className="space-y-2">
                {lines.map((l, i) => (
                  <button
                    key={i}
                    type="button"
                    data-line={i}
                    onClick={() => seek(l.time)}
                    className={`block text-left font-display uppercase text-[2.6rem] leading-[1.05] font-extrabold transition-all duration-300 origin-left ${
                      i === active ? "text-berry scale-[1.02]" : i < active ? "text-ink/45 hover:text-ink/70" : "text-ink/80 hover:text-ink"
                    } ${l.text ? "" : "h-6"}`}
                  >
                    {l.text || "♪"}
                  </button>
                ))}
              </div>
            )}

            {!lines && data?.plain && (
              <div className="space-y-2">
                <p className="text-sm font-semibold text-ink-muted mb-6">Esta letra não está sincronizada com a música.</p>
                {plainLines.map((l, i) => (
                  <p key={i} className={`font-display uppercase text-[2.2rem] leading-[1.05] font-extrabold ${l.trim() ? "" : "h-4"}`}>
                    {l}
                  </p>
                ))}
              </div>
            )}

            {data && data.source !== "none" && <p className="mt-16 text-sm font-semibold text-ink-muted">{SOURCE_LABEL[data.source]}</p>}
          </div>
        </div>
      </div>
    </Page>
  );
}

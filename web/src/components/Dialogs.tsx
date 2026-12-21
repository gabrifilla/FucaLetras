import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { api, type Track } from "../lib/api";
import { queryClient, refreshLibrary, useLyrics } from "../lib/queries";
import { usePlayer } from "../store/player";
import { useUi } from "../store/ui";
import { Cover } from "./Cover";
import { Field, GhostButton, inputClass, Modal, PrimaryButton } from "./Modal";

function EditTrackDialog({ track }: { track: Track }) {
  const { editTrack, toast } = useUi();
  const [form, setForm] = useState({
    title: track.title,
    artist: track.artist,
    album: track.album,
    albumArtist: track.albumArtist,
    genre: track.genre ?? "",
    year: track.year ? String(track.year) : "",
    trackNo: track.trackNo ? String(track.trackNo) : "",
  });
  const save = useMutation({
    mutationFn: () =>
      api.updateTrack(track.id, {
        title: form.title,
        artist: form.artist,
        album: form.album,
        albumArtist: form.albumArtist,
        genre: form.genre.trim() || null,
        year: form.year ? Number(form.year) : null,
        trackNo: form.trackNo ? Number(form.trackNo) : null,
      }),
    onSuccess: (t) => {
      usePlayer.getState().patchTrack(t);
      refreshLibrary();
      toast("Informações atualizadas");
      editTrack(null);
    },
    onError: (e) => toast((e as Error).message),
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <Modal title="Editar informações" onClose={() => editTrack(null)}>
      <form
        className="flex gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <Cover src={track.coverUrl} className="w-36 h-36 shrink-0 shadow-xl" />
        <div className="flex-1 space-y-3">
          <Field label="Título">
            <input className={inputClass} value={form.title} onChange={set("title")} required autoFocus />
          </Field>
          <Field label="Artista">
            <input className={inputClass} value={form.artist} onChange={set("artist")} required />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Álbum">
              <input className={inputClass} value={form.album} onChange={set("album")} required />
            </Field>
            <Field label="Artista do álbum">
              <input className={inputClass} value={form.albumArtist} onChange={set("albumArtist")} required />
            </Field>
          </div>
          <div className="grid grid-cols-[1fr_5rem_5rem] gap-3">
            <Field label="Gênero">
              <input className={inputClass} value={form.genre} onChange={set("genre")} />
            </Field>
            <Field label="Ano">
              <input className={inputClass} value={form.year} onChange={set("year")} inputMode="numeric" pattern="\d{0,4}" />
            </Field>
            <Field label="Faixa">
              <input className={inputClass} value={form.trackNo} onChange={set("trackNo")} inputMode="numeric" pattern="\d{0,4}" />
            </Field>
          </div>
          <p className="text-xs text-subtle">As alterações ficam salvas no FucaLetras e não modificam o arquivo original.</p>
          <div className="flex justify-end pt-2">
            <PrimaryButton type="submit" disabled={save.isPending}>
              Salvar
            </PrimaryButton>
          </div>
        </div>
      </form>
    </Modal>
  );
}

function EditLyricsDialog({ track }: { track: Track }) {
  const { editLyrics, toast } = useUi();
  const { data, isLoading } = useLyrics(track.id);
  const [text, setText] = useState("");
  useEffect(() => {
    if (data) setText(data.synced ?? data.plain ?? "");
  }, [data]);

  const done = (msg: string) => {
    queryClient.invalidateQueries({ queryKey: ["lyrics", track.id] });
    toast(msg);
  };
  const save = useMutation({
    mutationFn: () => api.saveLyrics(track.id, text),
    onSuccess: () => {
      done("Letra salva");
      editLyrics(null);
    },
    onError: (e) => toast((e as Error).message),
  });
  const refetch = useMutation({
    mutationFn: async () => {
      await api.deleteLyrics(track.id);
      return api.lyrics(track.id, true);
    },
    onSuccess: (l) => {
      setText(l.synced ?? l.plain ?? "");
      done(l.source === "none" ? "Nenhuma letra encontrada online" : "Letra encontrada online");
    },
  });

  return (
    <Modal title="Editar letra" onClose={() => editLyrics(null)} wide>
      <p className="text-sm text-muted mb-3">
        {track.title} • {track.artist}. Cole a letra em texto simples ou no formato LRC (<code className="text-amber">[00:12.30] verso</code>) para ela rolar sincronizada com a música.
      </p>
      <textarea
        className={`${inputClass} h-80 py-3 font-mono leading-relaxed resize-none`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={isLoading ? "Carregando…" : "Escreva ou cole a letra aqui"}
        autoFocus
      />
      <div className="flex items-center justify-between pt-4">
        <button
          type="button"
          onClick={() => refetch.mutate()}
          disabled={refetch.isPending}
          className="flex items-center gap-2 text-sm font-semibold text-muted hover:text-paper disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${refetch.isPending ? "animate-spin" : ""}`} />
          Buscar de novo na internet
        </button>
        <div className="flex gap-2">
          <GhostButton type="button" onClick={() => editLyrics(null)}>
            Cancelar
          </GhostButton>
          <PrimaryButton type="button" onClick={() => save.mutate()} disabled={!text.trim() || save.isPending}>
            Salvar
          </PrimaryButton>
        </div>
      </div>
    </Modal>
  );
}

export function Dialogs() {
  const { editingTrack, editingLyrics } = useUi();
  return (
    <>
      {editingTrack && <EditTrackDialog key={editingTrack.id} track={editingTrack} />}
      {editingLyrics && <EditLyricsDialog key={editingLyrics.id} track={editingLyrics} />}
    </>
  );
}

export function Toasts() {
  const toasts = useUi((s) => s.toasts);
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div key={t.id} role="status" className="px-4 py-2.5 rounded-xl bg-paper text-ink text-sm font-semibold shadow-lg shadow-black/30 animate-[fadein_.2s_ease-out] flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-berry" />
          {t.message}
        </div>
      ))}
    </div>
  );
}

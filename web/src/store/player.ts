import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api, streamUrl, type Track } from "../lib/api";
import { useUi } from "./ui";

export type RepeatMode = "off" | "all" | "one";

export interface PlayContext {
  /** Nome exibido, ex.: "Favoritas" */
  label: string;
  /** Rota de onde a fila veio, ex.: "/album/abc" */
  href: string;
}

interface PlayerState {
  queue: Track[];
  /** Ordem original da fila (para desfazer o modo aleatório) */
  original: Track[];
  index: number;
  context: PlayContext | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;

  playTracks: (tracks: Track[], startIndex?: number, context?: PlayContext | null) => void;
  playAt: (index: number) => void;
  toggle: () => void;
  next: (auto?: boolean) => void;
  previous: () => void;
  seek: (time: number) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (track: Track) => void;
  playNext: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  patchTrack: (track: Track) => void;
}

export const audio = new Audio();
audio.preload = "auto";

function shuffled<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

let countedFor: string | null = null;

export const usePlayer = create<PlayerState>()(
  persist(
    (set, get) => {
      const load = (index: number, autoplay = true) => {
        const track = get().queue[index];
        if (!track) return;
        set({ index, currentTime: 0, duration: track.duration, isLoading: true });
        audio.src = streamUrl(track.id);
        countedFor = null;
        if (autoplay) audio.play().catch(() => set({ isPlaying: false }));
      };

      return {
        queue: [],
        original: [],
        index: 0,
        context: null,
        isPlaying: false,
        isLoading: false,
        currentTime: 0,
        duration: 0,
        volume: 0.8,
        muted: false,
        shuffle: false,
        repeat: "off",

        playTracks: (tracks, startIndex = 0, context = null) => {
          if (!tracks.length) return;
          const start = tracks[startIndex] ?? tracks[0];
          let queue = tracks;
          let index = startIndex;
          if (get().shuffle) {
            queue = [start, ...shuffled(tracks.filter((t) => t.id !== start.id))];
            index = 0;
          }
          set({ queue, original: tracks, context });
          load(index);
        },

        playAt: (index) => load(index),

        toggle: () => {
          const { queue, index } = get();
          if (!queue.length) return;
          if (!audio.src) return load(index);
          if (audio.paused) audio.play().catch(() => undefined);
          else audio.pause();
        },

        next: (auto = false) => {
          const { queue, index, repeat } = get();
          if (!queue.length) return;
          if (auto && repeat === "one") {
            audio.currentTime = 0;
            audio.play().catch(() => undefined);
            return;
          }
          if (index + 1 < queue.length) return load(index + 1);
          if (repeat === "all" || !auto) return load(0, auto ? true : !audio.paused);
          audio.pause();
          audio.currentTime = 0;
        },

        previous: () => {
          const { index, queue } = get();
          if (audio.currentTime > 3 || index === 0) {
            audio.currentTime = 0;
            return;
          }
          if (queue.length) load(index - 1);
        },

        seek: (time) => {
          audio.currentTime = time;
          set({ currentTime: time });
        },

        setVolume: (volume) => {
          audio.volume = volume;
          set({ volume, muted: volume === 0 });
        },

        toggleMute: () => {
          const muted = !get().muted;
          audio.muted = muted;
          set({ muted });
        },

        toggleShuffle: () => {
          const { shuffle, queue, original, index } = get();
          const current = queue[index];
          if (!current) return set({ shuffle: !shuffle });
          if (!shuffle) {
            const rest = queue.filter((_, i) => i !== index);
            set({ shuffle: true, original: queue, queue: [current, ...shuffled(rest)], index: 0 });
          } else {
            const base = original.length ? original : queue;
            const extras = queue.filter((t) => !base.some((b) => b.id === t.id));
            const restored = [...base, ...extras];
            set({ shuffle: false, queue: restored, index: Math.max(0, restored.findIndex((t) => t.id === current.id)) });
          }
        },

        cycleRepeat: () => {
          const order: RepeatMode[] = ["off", "all", "one"];
          set({ repeat: order[(order.indexOf(get().repeat) + 1) % order.length] });
        },

        addToQueue: (track) => {
          const { queue } = get();
          if (!queue.length) return get().playTracks([track]);
          set({ queue: [...queue, track], original: [...get().original, track] });
        },

        playNext: (track) => {
          const { queue, index } = get();
          if (!queue.length) return get().playTracks([track]);
          const q = [...queue];
          q.splice(index + 1, 0, track);
          set({ queue: q });
        },

        removeFromQueue: (i) => {
          const { queue, index } = get();
          if (i === index) return;
          set({ queue: queue.filter((_, k) => k !== i), index: i < index ? index - 1 : index });
        },

        patchTrack: (track) => {
          const upd = (list: Track[]) => list.map((t) => (t.id === track.id ? { ...t, ...track } : t));
          set({ queue: upd(get().queue), original: upd(get().original) });
        },
      };
    },
    {
      name: "fucaletras-player",
      partialize: (s) => ({
        queue: s.queue,
        original: s.original,
        index: s.index,
        context: s.context,
        volume: s.volume,
        shuffle: s.shuffle,
        repeat: s.repeat,
        currentTime: s.currentTime,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        audio.volume = state.volume;
        const t = state.queue[state.index];
        if (t) {
          audio.src = streamUrl(t.id);
          const resume = state.currentTime;
          audio.addEventListener("loadedmetadata", () => (audio.currentTime = resume), { once: true });
          state.duration = t.duration;
        }
      },
    },
  ),
);

export const currentTrack = (s: PlayerState) => s.queue[s.index] as Track | undefined;

// Liga os eventos do <audio> ao estado
audio.addEventListener("play", () => usePlayer.setState({ isPlaying: true }));
audio.addEventListener("pause", () => usePlayer.setState({ isPlaying: false }));
audio.addEventListener("waiting", () => usePlayer.setState({ isLoading: true }));
audio.addEventListener("canplay", () => usePlayer.setState({ isLoading: false }));
audio.addEventListener("loadedmetadata", () => usePlayer.setState({ duration: audio.duration }));
audio.addEventListener("ended", () => usePlayer.getState().next(true));
audio.addEventListener("error", () => {
  usePlayer.setState({ isLoading: false, isPlaying: false });
  const t = currentTrack(usePlayer.getState());
  if (t && audio.src) useUi.getState().toast(`Não consegui tocar "${t.title}". O arquivo sumiu ou o navegador não suporta esse formato.`);
});
audio.addEventListener("timeupdate", () => {
  usePlayer.setState({ currentTime: audio.currentTime });
  // Conta uma reprodução depois de 30 segundos ouvidos
  const track = currentTrack(usePlayer.getState());
  if (track && countedFor !== track.id && audio.currentTime > 30) {
    countedFor = track.id;
    api.played(track.id).catch(() => undefined);
  }
});

// Controles de mídia do sistema (teclado, fones, tela de bloqueio)
if ("mediaSession" in navigator) {
  const ms = navigator.mediaSession;
  ms.setActionHandler("play", () => usePlayer.getState().toggle());
  ms.setActionHandler("pause", () => usePlayer.getState().toggle());
  ms.setActionHandler("nexttrack", () => usePlayer.getState().next());
  ms.setActionHandler("previoustrack", () => usePlayer.getState().previous());
  ms.setActionHandler("seekto", (d) => d.seekTime !== undefined && usePlayer.getState().seek(d.seekTime));
  usePlayer.subscribe((s, prev) => {
    const t = currentTrack(s);
    if (!t || t === currentTrack(prev)) return;
    ms.metadata = new MediaMetadata({
      title: t.title,
      artist: t.artist,
      album: t.album,
      artwork: t.coverUrl ? [{ src: new URL(t.coverUrl, location.origin).href, sizes: "512x512" }] : [],
    });
  });
}

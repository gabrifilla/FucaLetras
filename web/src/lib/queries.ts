import { QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Track } from "./api";
import { usePlayer } from "../store/player";
import { useUi } from "../store/ui";

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 } },
});

export const useLibrary = () => useQuery({ queryKey: ["library"], queryFn: api.library });
export const useTracks = (sort = "title") => useQuery({ queryKey: ["tracks", sort], queryFn: () => api.tracks({ sort }) });
export const useLiked = () => useQuery({ queryKey: ["tracks", "liked"], queryFn: () => api.tracks({ liked: true, sort: "recent" }) });
export const useAlbums = () => useQuery({ queryKey: ["albums"], queryFn: api.albums });
export const useAlbum = (id: string) => useQuery({ queryKey: ["album", id], queryFn: () => api.album(id) });
export const useArtists = () => useQuery({ queryKey: ["artists"], queryFn: api.artists });
export const useArtist = (id: string) => useQuery({ queryKey: ["artist", id], queryFn: () => api.artist(id) });
export const usePlaylists = () => useQuery({ queryKey: ["playlists"], queryFn: api.playlists });
export const usePlaylist = (id: string) => useQuery({ queryKey: ["playlist", id], queryFn: () => api.playlist(id) });
export const useSearch = (q: string) =>
  useQuery({ queryKey: ["search", q], queryFn: () => api.search(q), enabled: q.trim().length > 0, placeholderData: (p) => p });
export const useLyrics = (id: string | undefined) =>
  useQuery({ queryKey: ["lyrics", id], queryFn: () => api.lyrics(id!), enabled: !!id, staleTime: Infinity });

/** Invalida tudo que mostra músicas, depois de uma edição. */
export function refreshLibrary() {
  for (const key of ["tracks", "albums", "album", "artists", "artist", "playlists", "playlist", "search", "library"]) {
    queryClient.invalidateQueries({ queryKey: [key] });
  }
}

export function useToggleLike() {
  const toast = useUi((s) => s.toast);
  return useMutation({
    mutationFn: (t: Track) => api.like(t.id, !t.liked),
    onSuccess: (t) => {
      usePlayer.getState().patchTrack(t);
      toast(t.liked ? "Adicionada às Músicas Curtidas" : "Removida das Músicas Curtidas");
      refreshLibrary();
    },
  });
}

export function useAddToPlaylist() {
  const toast = useUi((s) => s.toast);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ playlistId, track }: { playlistId: string; track: Track; name: string }) => api.addToPlaylist(playlistId, track.id),
    onSuccess: (r, v) => {
      toast(r.added ? `Adicionada a ${v.name}` : `Já está em ${v.name}`);
      qc.invalidateQueries({ queryKey: ["playlists"] });
      qc.invalidateQueries({ queryKey: ["playlist", v.playlistId] });
    },
  });
}

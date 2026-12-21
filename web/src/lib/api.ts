export interface Track {
  id: string;
  title: string;
  artist: string;
  artistId: string;
  album: string;
  albumId: string;
  albumArtist: string;
  genre: string | null;
  year: number | null;
  trackNo: number | null;
  duration: number;
  coverUrl: string | null;
  liked: boolean;
  playCount: number;
  lastPlayedAt: number | null;
  addedAt: number;
  path: string;
  addedToPlaylistAt?: number;
}

export interface AlbumSummary {
  id: string;
  name: string;
  artist: string;
  artistId: string;
  year: number | null;
  trackCount: number;
  addedAt: number;
  coverUrl: string | null;
}

export interface Album {
  id: string;
  name: string;
  artist: string;
  artistId: string;
  year: number | null;
  coverUrl: string | null;
  tracks: Track[];
}

export interface ArtistSummary {
  id: string;
  name: string;
  trackCount: number;
  coverUrl: string | null;
}

export interface Artist {
  id: string;
  name: string;
  coverUrl: string | null;
  tracks: Track[];
  albums: { id: string; name: string; year: number | null; coverUrl: string | null }[];
}

export interface PlaylistSummary {
  id: string;
  name: string;
  description: string | null;
  trackCount: number;
  coverUrls: string[];
  createdAt: number;
  updatedAt: number;
}

export interface Playlist extends PlaylistSummary {
  tracks: Track[];
}

export interface LyricLine {
  time: number;
  text: string;
}

export interface Lyrics {
  trackId: string;
  source: "tag" | "online" | "manual" | "none";
  plain: string | null;
  synced: string | null;
  lines: LyricLine[] | null;
  instrumental: boolean;
}

export interface LibraryStats {
  musicDir: string;
  musicDirExists: boolean;
  lyricsOnline: boolean;
  tracks: number;
  artists: number;
  albums: number;
  duration: number;
}

export interface ScanResult {
  added: number;
  updated: number;
  removed: number;
  total: number;
  errors: { file: string; message: string }[];
}

export interface SearchResult {
  tracks: Track[];
  albums: { id: string; name: string; artist: string; coverUrl: string | null }[];
  artists: { id: string; name: string; coverUrl: string | null }[];
}

async function request<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(url, {
    ...rest,
    headers: json !== undefined ? { "Content-Type": "application/json", ...rest.headers } : rest.headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error ?? `Erro ${res.status}`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const api = {
  library: () => request<LibraryStats>("/api/library"),
  scan: () => request<ScanResult>("/api/library/scan", { method: "POST" }),
  tracks: (params: { sort?: string; liked?: boolean; limit?: number } = {}) => {
    const q = new URLSearchParams();
    if (params.sort) q.set("sort", params.sort);
    if (params.liked) q.set("liked", "1");
    if (params.limit) q.set("limit", String(params.limit));
    return request<Track[]>(`/api/tracks?${q}`);
  },
  updateTrack: (id: string, data: Partial<Pick<Track, "title" | "artist" | "album" | "albumArtist" | "genre" | "year" | "trackNo">>) =>
    request<Track>(`/api/tracks/${id}`, { method: "PATCH", json: data }),
  like: (id: string, liked: boolean) => request<Track>(`/api/tracks/${id}/like`, { method: "PUT", json: { liked } }),
  played: (id: string) => request<Track>(`/api/tracks/${id}/played`, { method: "POST" }),
  lyrics: (id: string, refresh = false) => request<Lyrics>(`/api/tracks/${id}/lyrics${refresh ? "?refresh=1" : ""}`),
  saveLyrics: (id: string, text: string) => request<Lyrics>(`/api/tracks/${id}/lyrics`, { method: "PUT", json: { text } }),
  deleteLyrics: (id: string) => request<void>(`/api/tracks/${id}/lyrics`, { method: "DELETE" }),
  albums: () => request<AlbumSummary[]>("/api/albums"),
  album: (id: string) => request<Album>(`/api/albums/${id}`),
  artists: () => request<ArtistSummary[]>("/api/artists"),
  artist: (id: string) => request<Artist>(`/api/artists/${id}`),
  search: (q: string) => request<SearchResult>(`/api/search?q=${encodeURIComponent(q)}`),
  playlists: () => request<PlaylistSummary[]>("/api/playlists"),
  playlist: (id: string) => request<Playlist>(`/api/playlists/${id}`),
  createPlaylist: (name: string) => request<PlaylistSummary>("/api/playlists", { method: "POST", json: { name } }),
  updatePlaylist: (id: string, data: { name?: string; description?: string | null }) =>
    request<PlaylistSummary>(`/api/playlists/${id}`, { method: "PATCH", json: data }),
  deletePlaylist: (id: string) => request<void>(`/api/playlists/${id}`, { method: "DELETE" }),
  addToPlaylist: (id: string, trackId: string) =>
    request<{ added: boolean }>(`/api/playlists/${id}/tracks`, { method: "POST", json: { trackId } }),
  removeFromPlaylist: (id: string, trackId: string) =>
    request<void>(`/api/playlists/${id}/tracks/${trackId}`, { method: "DELETE" }),
};

export const streamUrl = (id: string) => `/api/tracks/${id}/stream`;

/**
 * Busca letras na LRCLIB (https://lrclib.net), uma base aberta e gratuita
 * de letras sincronizadas. Substitui o antigo banco "FucaLetrasWeb".
 */
export interface OnlineLyrics {
  plain: string | null;
  synced: string | null;
  instrumental: boolean;
}

interface LrclibRecord {
  trackName: string;
  artistName: string;
  albumName?: string;
  duration?: number;
  instrumental: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
}

const BASE = "https://lrclib.net/api";
const HEADERS = { "User-Agent": "FucaLetras/2.0" };

async function getJson<T>(url: string, signal: AbortSignal): Promise<T | null> {
  const res = await fetch(url, { headers: HEADERS, signal });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`LRCLIB respondeu ${res.status}`);
  return (await res.json()) as T;
}

export async function fetchOnlineLyrics(
  q: { title: string; artist: string; album?: string; duration?: number },
  timeoutMs = 8000,
): Promise<OnlineLyrics | null> {
  const signal = AbortSignal.timeout(timeoutMs);
  const params = new URLSearchParams({ track_name: q.title, artist_name: q.artist });
  if (q.album) params.set("album_name", q.album);
  if (q.duration) params.set("duration", String(Math.round(q.duration)));

  let rec = await getJson<LrclibRecord>(`${BASE}/get?${params}`, signal);
  if (!rec) {
    const search = new URLSearchParams({ track_name: q.title, artist_name: q.artist });
    const list = await getJson<LrclibRecord[]>(`${BASE}/search?${search}`, signal);
    rec =
      list?.find((r) => r.syncedLyrics) ?? list?.find((r) => r.plainLyrics) ?? list?.[0] ?? null;
  }
  if (!rec) return null;
  return {
    plain: rec.plainLyrics,
    synced: rec.syncedLyrics,
    instrumental: rec.instrumental,
  };
}

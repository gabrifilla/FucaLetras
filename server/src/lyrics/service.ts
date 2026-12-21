import { eq } from "drizzle-orm";
import type { DB } from "../db/index.js";
import { lyrics, type Track } from "../db/schema.js";
import { fetchOnlineLyrics } from "./online.js";
import { looksLikeLrc, lrcToPlain, parseLrc, type LyricLine } from "./lrc.js";

/** Depois de uma busca online sem resultado, só tenta de novo após esse tempo. */
const RETRY_NOT_FOUND_MS = 24 * 60 * 60 * 1000;

export interface LyricsResponse {
  trackId: string;
  source: "tag" | "online" | "manual" | "none";
  plain: string | null;
  synced: string | null;
  lines: LyricLine[] | null;
  instrumental: boolean;
}

function toResponse(row: typeof lyrics.$inferSelect): LyricsResponse {
  return {
    trackId: row.trackId,
    source: row.source,
    plain: row.plain,
    synced: row.synced,
    lines: row.synced ? parseLrc(row.synced) : null,
    instrumental: row.instrumental,
  };
}

export async function getLyrics(
  db: DB,
  track: Track,
  opts: { online: boolean; refresh?: boolean },
): Promise<LyricsResponse> {
  const row = db.select().from(lyrics).where(eq(lyrics.trackId, track.id)).get();
  const stale = row?.source === "none" && Date.now() - row.updatedAt > RETRY_NOT_FOUND_MS;
  const canRefresh = opts.refresh && row?.source !== "manual";

  if (row && !stale && !canRefresh) return toResponse(row);
  if (!opts.online) {
    return row
      ? toResponse(row)
      : { trackId: track.id, source: "none", plain: null, synced: null, lines: null, instrumental: false };
  }

  let found = null;
  try {
    found = await fetchOnlineLyrics({
      title: track.title,
      artist: track.artist,
      album: track.album === "Singles" ? undefined : track.album,
      duration: track.duration || undefined,
    });
  } catch (err) {
    console.warn(`[letras] falha ao buscar "${track.title}":`, (err as Error).message);
    if (row) return toResponse(row);
    return { trackId: track.id, source: "none", plain: null, synced: null, lines: null, instrumental: false };
  }

  const values = found
    ? { plain: found.plain, synced: found.synced, instrumental: found.instrumental, source: "online" as const }
    : { plain: null, synced: null, instrumental: false, source: "none" as const };
  const saved = db
    .insert(lyrics)
    .values({ trackId: track.id, ...values, updatedAt: Date.now() })
    .onConflictDoUpdate({ target: lyrics.trackId, set: { ...values, updatedAt: Date.now() } })
    .returning()
    .get();
  return toResponse(saved);
}

/** Salva uma letra escrita/colada pelo usuário. Aceita texto simples ou LRC. */
export function saveManualLyrics(db: DB, trackId: string, text: string): LyricsResponse {
  const isLrc = looksLikeLrc(text);
  const values = {
    plain: isLrc ? lrcToPlain(text) : text.trim(),
    synced: isLrc ? text.trim() : null,
    instrumental: false,
    source: "manual" as const,
    updatedAt: Date.now(),
  };
  const saved = db
    .insert(lyrics)
    .values({ trackId, ...values })
    .onConflictDoUpdate({ target: lyrics.trackId, set: values })
    .returning()
    .get();
  return toResponse(saved);
}

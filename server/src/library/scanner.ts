import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { parseFile, type IAudioMetadata } from "music-metadata";
import { eq, notInArray } from "drizzle-orm";
import type { DB } from "../db/index.js";
import { lyrics, tracks } from "../db/schema.js";
import { guessFromFilename } from "./filename.js";
import { looksLikeLrc, lrcToPlain } from "../lyrics/lrc.js";

export const AUDIO_EXTENSIONS = new Set([".mp3", ".flac", ".m4a", ".aac", ".ogg", ".opus", ".wav", ".webm"]);

export function trackIdFor(relPath: string) {
  return crypto.createHash("sha1").update(relPath.normalize("NFC")).digest("hex").slice(0, 16);
}

async function* walk(dir: string): AsyncGenerator<string> {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (e.name.startsWith(".")) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(full);
    else if (AUDIO_EXTENSIONS.has(path.extname(e.name).toLowerCase())) yield full;
  }
}

async function saveCover(meta: IAudioMetadata, coversDir: string): Promise<string | null> {
  const pic = meta.common.picture?.[0];
  if (!pic) return null;
  const ext = pic.format.includes("png") ? "png" : "jpg";
  const name = `${crypto.createHash("sha1").update(pic.data).digest("hex").slice(0, 20)}.${ext}`;
  const target = path.join(coversDir, name);
  try {
    await fs.access(target);
  } catch {
    await fs.writeFile(target, pic.data);
  }
  return name;
}

function embeddedLyrics(meta: IAudioMetadata): { plain: string | null; synced: string | null } | null {
  const entries = meta.common.lyrics ?? [];
  for (const entry of entries) {
    // music-metadata >= 10 devolve objetos { text, syncText }
    const e = entry as unknown as { text?: string; syncText?: { text: string; timestamp?: number }[] } | string;
    if (typeof e === "string") {
      if (!e.trim()) continue;
      return looksLikeLrc(e) ? { plain: lrcToPlain(e), synced: e } : { plain: e, synced: null };
    }
    if (e.syncText?.length) {
      const synced = e.syncText
        .filter((s) => s.timestamp !== undefined)
        .map((s) => {
          const t = (s.timestamp ?? 0) / 1000;
          const mm = String(Math.floor(t / 60)).padStart(2, "0");
          const ss = (t % 60).toFixed(2).padStart(5, "0");
          return `[${mm}:${ss}] ${s.text}`;
        })
        .join("\n");
      return { plain: e.syncText.map((s) => s.text).join("\n"), synced: synced || null };
    }
    if (e.text?.trim()) {
      return looksLikeLrc(e.text) ? { plain: lrcToPlain(e.text), synced: e.text } : { plain: e.text, synced: null };
    }
  }
  return null;
}

export interface ScanResult {
  added: number;
  updated: number;
  removed: number;
  total: number;
  errors: { file: string; message: string }[];
}

export async function scanLibrary(db: DB, musicDir: string, coversDir: string): Promise<ScanResult> {
  const result: ScanResult = { added: 0, updated: 0, removed: 0, total: 0, errors: [] };
  const seen: string[] = [];
  const now = Date.now();

  for await (const file of walk(musicDir)) {
    const rel = path.relative(musicDir, file).split(path.sep).join("/");
    const id = trackIdFor(rel);
    seen.push(id);
    try {
      const stat = await fs.stat(file);
      const mtime = Math.floor(stat.mtimeMs);
      const existing = db.select().from(tracks).where(eq(tracks.id, id)).get();
      if (existing && existing.fileMtime === mtime) continue;

      const meta = await parseFile(file, { duration: true });
      const guess = guessFromFilename(file);
      const c = meta.common;
      const artist = c.artist ?? c.artists?.[0] ?? guess.artist ?? "Artista desconhecido";
      const values = {
        title: c.title?.trim() || guess.title,
        artist,
        album: c.album?.trim() || "Singles",
        albumArtist: c.albumArtist?.trim() || artist,
        genre: c.genres?.[0] ?? null,
        year: c.year ?? null,
        trackNo: c.trackNumber ?? guess.trackNo ?? null,
      };
      const technical = {
        duration: meta.format.duration ?? 0,
        cover: await saveCover(meta, coversDir),
        fileMtime: mtime,
      };

      if (existing) {
        // Edições feitas pelo usuário no app têm prioridade sobre as tags do arquivo
        db.update(tracks)
          .set(existing.edited ? technical : { ...values, ...technical })
          .where(eq(tracks.id, id))
          .run();
        result.updated++;
      } else {
        db.insert(tracks).values({ id, path: rel, ...values, ...technical, addedAt: now }).run();
        result.added++;
      }

      const emb = embeddedLyrics(meta);
      if (emb) {
        const current = db.select().from(lyrics).where(eq(lyrics.trackId, id)).get();
        if (!current || current.source === "tag" || current.source === "none") {
          db.insert(lyrics)
            .values({ trackId: id, ...emb, source: "tag", updatedAt: now })
            .onConflictDoUpdate({ target: lyrics.trackId, set: { ...emb, source: "tag", updatedAt: now } })
            .run();
        }
      }
    } catch (err) {
      result.errors.push({ file: rel, message: (err as Error).message });
    }
  }

  const gone = seen.length
    ? db.delete(tracks).where(notInArray(tracks.id, seen)).run()
    : db.delete(tracks).run();
  result.removed = gone.changes;
  result.total = seen.length - result.errors.length;
  return result;
}

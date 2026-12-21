import { Hono } from "hono";
import { z } from "zod";
import { and, asc, desc, eq, like, or, sql } from "drizzle-orm";
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import type { AppContext } from "../app.js";
import { tracks } from "../db/schema.js";
import { scanLibrary } from "../library/scanner.js";
import { getLyrics, saveManualLyrics } from "../lyrics/service.js";
import { lyrics } from "../db/schema.js";
import { decodeKey, encodeKey, trackDto } from "./util.js";

const MIME: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".flac": "audio/flac",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".opus": "audio/ogg",
  ".wav": "audio/wav",
  ".webm": "audio/webm",
};

const trackPatch = z.object({
  title: z.string().trim().min(1).max(300).optional(),
  artist: z.string().trim().min(1).max(300).optional(),
  album: z.string().trim().min(1).max(300).optional(),
  albumArtist: z.string().trim().min(1).max(300).optional(),
  genre: z.string().trim().max(100).nullable().optional(),
  year: z.number().int().min(0).max(3000).nullable().optional(),
  trackNo: z.number().int().min(0).max(9999).nullable().optional(),
});

export function libraryRoutes(ctx: AppContext) {
  const { db, config } = ctx;
  const app = new Hono();
  const coversDir = path.join(config.dataDir, "covers");

  const findTrack = (id: string) => db.select().from(tracks).where(eq(tracks.id, id)).get();

  app.get("/library", (c) => {
    const s = db
      .select({
        tracks: sql<number>`count(*)`,
        artists: sql<number>`count(distinct ${tracks.artist})`,
        albums: sql<number>`count(distinct ${tracks.album} || char(0) || ${tracks.albumArtist})`,
        duration: sql<number>`coalesce(sum(${tracks.duration}), 0)`,
      })
      .from(tracks)
      .get();
    return c.json({ musicDir: config.musicDir, lyricsOnline: config.lyricsOnline, ...s });
  });

  app.post("/library/scan", async (c) => {
    const result = await scanLibrary(db, config.musicDir, coversDir);
    return c.json(result);
  });

  app.get("/tracks", (c) => {
    const sort = c.req.query("sort") ?? "title";
    const order = {
      title: [asc(tracks.title)],
      artist: [asc(tracks.artist), asc(tracks.album), asc(tracks.trackNo)],
      album: [asc(tracks.album), asc(tracks.trackNo)],
      recent: [desc(tracks.addedAt), asc(tracks.title)],
      played: [desc(tracks.lastPlayedAt)],
      popular: [desc(tracks.playCount), asc(tracks.title)],
    }[sort] ?? [asc(tracks.title)];
    const where = c.req.query("liked") ? eq(tracks.liked, true) : undefined;
    const filter = sort === "played" ? sql`${tracks.lastPlayedAt} is not null` : undefined;
    const limit = Number(c.req.query("limit") ?? 5000);
    const rows = db
      .select()
      .from(tracks)
      .where(and(where, filter))
      .orderBy(...order)
      .limit(limit)
      .all();
    return c.json(rows.map(trackDto));
  });

  app.get("/tracks/:id", (c) => {
    const t = findTrack(c.req.param("id"));
    return t ? c.json(trackDto(t)) : c.json({ error: "Música não encontrada" }, 404);
  });

  app.patch("/tracks/:id", async (c) => {
    const parsed = trackPatch.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "Dados inválidos", issues: parsed.error.issues }, 400);
    const updated = db
      .update(tracks)
      .set({ ...parsed.data, edited: true })
      .where(eq(tracks.id, c.req.param("id")))
      .returning()
      .get();
    return updated ? c.json(trackDto(updated)) : c.json({ error: "Música não encontrada" }, 404);
  });

  app.put("/tracks/:id/like", async (c) => {
    const body = (await c.req.json().catch(() => ({}))) as { liked?: boolean };
    const updated = db
      .update(tracks)
      .set({ liked: body.liked !== false })
      .where(eq(tracks.id, c.req.param("id")))
      .returning()
      .get();
    return updated ? c.json(trackDto(updated)) : c.json({ error: "Música não encontrada" }, 404);
  });

  app.post("/tracks/:id/played", (c) => {
    const updated = db
      .update(tracks)
      .set({ playCount: sql`${tracks.playCount} + 1`, lastPlayedAt: Date.now() })
      .where(eq(tracks.id, c.req.param("id")))
      .returning()
      .get();
    return updated ? c.json(trackDto(updated)) : c.json({ error: "Música não encontrada" }, 404);
  });

  app.get("/tracks/:id/stream", (c) => {
    const t = findTrack(c.req.param("id"));
    if (!t) return c.json({ error: "Música não encontrada" }, 404);
    const file = path.resolve(config.musicDir, t.path);
    if (!file.startsWith(path.resolve(config.musicDir) + path.sep) || !fs.existsSync(file)) {
      return c.json({ error: "Arquivo não encontrado" }, 404);
    }
    const size = fs.statSync(file).size;
    const type = MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream";
    const range = c.req.header("range")?.match(/bytes=(\d*)-(\d*)/);
    const headers: Record<string, string> = { "Content-Type": type, "Accept-Ranges": "bytes" };

    if (range) {
      const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      if (start >= size || start > end) {
        return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
      }
      const body = Readable.toWeb(fs.createReadStream(file, { start, end })) as ReadableStream;
      return new Response(body, {
        status: 206,
        headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
      });
    }
    const body = Readable.toWeb(fs.createReadStream(file)) as ReadableStream;
    return new Response(body, { headers: { ...headers, "Content-Length": String(size) } });
  });

  app.get("/covers/:name", (c) => {
    const name = c.req.param("name");
    if (!/^[a-f0-9]{20}\.(jpg|png)$/.test(name)) return c.notFound();
    const file = path.join(coversDir, name);
    if (!fs.existsSync(file)) return c.notFound();
    return new Response(fs.readFileSync(file), {
      headers: {
        "Content-Type": name.endsWith("png") ? "image/png" : "image/jpeg",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  });

  app.get("/tracks/:id/lyrics", async (c) => {
    const t = findTrack(c.req.param("id"));
    if (!t) return c.json({ error: "Música não encontrada" }, 404);
    return c.json(await getLyrics(db, t, { online: config.lyricsOnline, refresh: c.req.query("refresh") === "1" }));
  });

  app.put("/tracks/:id/lyrics", async (c) => {
    const t = findTrack(c.req.param("id"));
    if (!t) return c.json({ error: "Música não encontrada" }, 404);
    const body = (await c.req.json().catch(() => ({}))) as { text?: string };
    if (typeof body.text !== "string" || !body.text.trim()) return c.json({ error: "Letra vazia" }, 400);
    return c.json(saveManualLyrics(db, t.id, body.text));
  });

  app.delete("/tracks/:id/lyrics", (c) => {
    db.delete(lyrics).where(eq(lyrics.trackId, c.req.param("id"))).run();
    return c.body(null, 204);
  });

  app.get("/albums", (c) => {
    const rows = db
      .select({
        name: tracks.album,
        artist: tracks.albumArtist,
        cover: sql<string | null>`max(${tracks.cover})`,
        year: sql<number | null>`max(${tracks.year})`,
        trackCount: sql<number>`count(*)`,
        addedAt: sql<number>`max(${tracks.addedAt})`,
      })
      .from(tracks)
      .groupBy(tracks.album, tracks.albumArtist)
      .orderBy(asc(tracks.album))
      .all();
    return c.json(
      rows.map((r) => ({
        id: encodeKey(r.name, r.artist),
        name: r.name,
        artist: r.artist,
        artistId: encodeKey(r.artist),
        year: r.year,
        trackCount: r.trackCount,
        addedAt: r.addedAt,
        coverUrl: r.cover ? `/api/covers/${r.cover}` : null,
      })),
    );
  });

  app.get("/albums/:id", (c) => {
    const [name, artist] = decodeKey(c.req.param("id"));
    const rows = db
      .select()
      .from(tracks)
      .where(and(eq(tracks.album, name ?? ""), eq(tracks.albumArtist, artist ?? "")))
      .orderBy(asc(tracks.trackNo), asc(tracks.title))
      .all();
    if (!rows.length) return c.json({ error: "Álbum não encontrado" }, 404);
    const cover = rows.find((r) => r.cover)?.cover;
    return c.json({
      id: c.req.param("id"),
      name,
      artist,
      artistId: encodeKey(artist),
      year: rows.find((r) => r.year)?.year ?? null,
      coverUrl: cover ? `/api/covers/${cover}` : null,
      tracks: rows.map(trackDto),
    });
  });

  app.get("/artists", (c) => {
    const rows = db
      .select({
        name: tracks.artist,
        cover: sql<string | null>`max(${tracks.cover})`,
        trackCount: sql<number>`count(*)`,
      })
      .from(tracks)
      .groupBy(tracks.artist)
      .orderBy(asc(tracks.artist))
      .all();
    return c.json(
      rows.map((r) => ({
        id: encodeKey(r.name),
        name: r.name,
        trackCount: r.trackCount,
        coverUrl: r.cover ? `/api/covers/${r.cover}` : null,
      })),
    );
  });

  app.get("/artists/:id", (c) => {
    const [name] = decodeKey(c.req.param("id"));
    const rows = db
      .select()
      .from(tracks)
      .where(or(eq(tracks.artist, name ?? ""), eq(tracks.albumArtist, name ?? "")))
      .orderBy(desc(tracks.playCount), asc(tracks.album), asc(tracks.trackNo))
      .all();
    if (!rows.length) return c.json({ error: "Artista não encontrado" }, 404);
    const albums = new Map<string, { id: string; name: string; year: number | null; coverUrl: string | null }>();
    for (const r of rows) {
      const id = encodeKey(r.album, r.albumArtist);
      if (!albums.has(id)) {
        albums.set(id, { id, name: r.album, year: r.year, coverUrl: r.cover ? `/api/covers/${r.cover}` : null });
      }
    }
    const cover = rows.find((r) => r.cover)?.cover;
    return c.json({
      id: c.req.param("id"),
      name,
      coverUrl: cover ? `/api/covers/${cover}` : null,
      tracks: rows.map(trackDto),
      albums: [...albums.values()],
    });
  });

  app.get("/search", (c) => {
    const q = (c.req.query("q") ?? "").trim();
    if (!q) return c.json({ tracks: [], albums: [], artists: [] });
    const pattern = `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
    const esc = (col: Parameters<typeof like>[0]) => sql`${col} like ${pattern} escape '\\'`;
    const found = db
      .select()
      .from(tracks)
      .where(or(esc(tracks.title), esc(tracks.artist), esc(tracks.album), esc(tracks.genre)))
      .orderBy(desc(tracks.playCount), asc(tracks.title))
      .limit(50)
      .all();
    const ql = q.toLowerCase();
    const albums = new Map<string, { id: string; name: string; artist: string; coverUrl: string | null }>();
    const artists = new Map<string, { id: string; name: string; coverUrl: string | null }>();
    for (const t of found) {
      if (t.album.toLowerCase().includes(ql)) {
        const id = encodeKey(t.album, t.albumArtist);
        if (!albums.has(id)) albums.set(id, { id, name: t.album, artist: t.albumArtist, coverUrl: t.cover ? `/api/covers/${t.cover}` : null });
      }
      if (t.artist.toLowerCase().includes(ql)) {
        const id = encodeKey(t.artist);
        if (!artists.has(id)) artists.set(id, { id, name: t.artist, coverUrl: t.cover ? `/api/covers/${t.cover}` : null });
      }
    }
    return c.json({ tracks: found.map(trackDto), albums: [...albums.values()], artists: [...artists.values()] });
  });

  return app;
}

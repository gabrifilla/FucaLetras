import { Hono } from "hono";
import { z } from "zod";
import crypto from "node:crypto";
import { and, asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import type { AppContext } from "../app.js";
import { playlists, playlistTracks, tracks } from "../db/schema.js";
import { trackDto } from "./util.js";

const playlistBody = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).nullable().optional(),
});

export function playlistRoutes(ctx: AppContext) {
  const { db } = ctx;
  const app = new Hono();

  const summary = () =>
    db
      .select({
        id: playlists.id,
        name: playlists.name,
        description: playlists.description,
        createdAt: playlists.createdAt,
        updatedAt: playlists.updatedAt,
        trackCount: sql<number>`(select count(*) from playlist_tracks pt where pt.playlist_id = ${playlists.id})`,
      })
      .from(playlists);

  const withCovers = <T extends { id: string }>(p: T) => {
    const rows = db
      .select({ cover: tracks.cover })
      .from(playlistTracks)
      .innerJoin(tracks, eq(tracks.id, playlistTracks.trackId))
      .where(and(eq(playlistTracks.playlistId, p.id), isNotNull(tracks.cover)))
      .orderBy(asc(playlistTracks.position))
      .all();
    const covers = [...new Set(rows.map((r) => r.cover))].slice(0, 4);
    return { ...p, coverUrls: covers.map((c) => `/api/covers/${c}`) };
  };

  app.get("/", (c) => c.json(summary().orderBy(desc(playlists.updatedAt)).all().map(withCovers)));

  app.post("/", async (c) => {
    const parsed = playlistBody.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "Nome inválido" }, 400);
    const now = Date.now();
    const created = db
      .insert(playlists)
      .values({ id: crypto.randomUUID(), name: parsed.data.name, description: parsed.data.description ?? null, createdAt: now, updatedAt: now })
      .returning()
      .get();
    return c.json(created, 201);
  });

  app.get("/:id", (c) => {
    const p = summary().where(eq(playlists.id, c.req.param("id"))).get();
    if (!p) return c.json({ error: "Playlist não encontrada" }, 404);
    const rows = db
      .select({ track: tracks, addedAt: playlistTracks.addedAt })
      .from(playlistTracks)
      .innerJoin(tracks, eq(tracks.id, playlistTracks.trackId))
      .where(eq(playlistTracks.playlistId, p.id))
      .orderBy(asc(playlistTracks.position))
      .all();
    return c.json({ ...withCovers(p), tracks: rows.map((r) => ({ ...trackDto(r.track), addedToPlaylistAt: r.addedAt })) });
  });

  app.patch("/:id", async (c) => {
    const parsed = playlistBody.partial().safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "Dados inválidos" }, 400);
    const updated = db
      .update(playlists)
      .set({ ...parsed.data, updatedAt: Date.now() })
      .where(eq(playlists.id, c.req.param("id")))
      .returning()
      .get();
    return updated ? c.json(updated) : c.json({ error: "Playlist não encontrada" }, 404);
  });

  app.delete("/:id", (c) => {
    db.delete(playlists).where(eq(playlists.id, c.req.param("id"))).run();
    return c.body(null, 204);
  });

  app.post("/:id/tracks", async (c) => {
    const id = c.req.param("id");
    const body = (await c.req.json().catch(() => ({}))) as { trackId?: string };
    if (!body.trackId) return c.json({ error: "trackId obrigatório" }, 400);
    const exists = db.select({ id: playlists.id }).from(playlists).where(eq(playlists.id, id)).get();
    if (!exists) return c.json({ error: "Playlist não encontrada" }, 404);
    const max = db
      .select({ m: sql<number>`coalesce(max(${playlistTracks.position}), -1)` })
      .from(playlistTracks)
      .where(eq(playlistTracks.playlistId, id))
      .get();
    const inserted = db
      .insert(playlistTracks)
      .values({ playlistId: id, trackId: body.trackId, position: (max?.m ?? -1) + 1, addedAt: Date.now() })
      .onConflictDoNothing()
      .run();
    db.update(playlists).set({ updatedAt: Date.now() }).where(eq(playlists.id, id)).run();
    return c.json({ added: inserted.changes > 0 });
  });

  app.delete("/:id/tracks/:trackId", (c) => {
    db.delete(playlistTracks)
      .where(and(eq(playlistTracks.playlistId, c.req.param("id")), eq(playlistTracks.trackId, c.req.param("trackId"))))
      .run();
    return c.body(null, 204);
  });

  return app;
}

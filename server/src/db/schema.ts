import { sqliteTable, text, integer, real, primaryKey } from "drizzle-orm/sqlite-core";

export const tracks = sqliteTable("tracks", {
  id: text("id").primaryKey(),
  path: text("path").notNull().unique(),
  title: text("title").notNull(),
  artist: text("artist").notNull(),
  album: text("album").notNull(),
  albumArtist: text("album_artist").notNull(),
  genre: text("genre"),
  year: integer("year"),
  trackNo: integer("track_no"),
  duration: real("duration").notNull().default(0),
  cover: text("cover"),
  fileMtime: integer("file_mtime").notNull(),
  edited: integer("edited", { mode: "boolean" }).notNull().default(false),
  liked: integer("liked", { mode: "boolean" }).notNull().default(false),
  playCount: integer("play_count").notNull().default(0),
  lastPlayedAt: integer("last_played_at"),
  addedAt: integer("added_at").notNull(),
});

export const lyrics = sqliteTable("lyrics", {
  trackId: text("track_id")
    .primaryKey()
    .references(() => tracks.id, { onDelete: "cascade" }),
  plain: text("plain"),
  synced: text("synced"),
  instrumental: integer("instrumental", { mode: "boolean" }).notNull().default(false),
  source: text("source", { enum: ["tag", "online", "manual", "none"] }).notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const playlists = sqliteTable("playlists", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const playlistTracks = sqliteTable(
  "playlist_tracks",
  {
    playlistId: text("playlist_id")
      .notNull()
      .references(() => playlists.id, { onDelete: "cascade" }),
    trackId: text("track_id")
      .notNull()
      .references(() => tracks.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    addedAt: integer("added_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.playlistId, t.trackId] })],
);

export type Track = typeof tracks.$inferSelect;
export type Lyrics = typeof lyrics.$inferSelect;
export type Playlist = typeof playlists.$inferSelect;

import type { Track } from "../db/schema.js";

export const encodeKey = (...parts: string[]) => Buffer.from(parts.join("\u0000")).toString("base64url");
export const decodeKey = (key: string) => Buffer.from(key, "base64url").toString().split("\u0000");

export function trackDto(t: Track) {
  return {
    id: t.id,
    title: t.title,
    artist: t.artist,
    artistId: encodeKey(t.artist),
    album: t.album,
    albumId: encodeKey(t.album, t.albumArtist),
    albumArtist: t.albumArtist,
    genre: t.genre,
    year: t.year,
    trackNo: t.trackNo,
    duration: t.duration,
    coverUrl: t.cover ? `/api/covers/${t.cover}` : null,
    liked: t.liked,
    playCount: t.playCount,
    lastPlayedAt: t.lastPlayedAt,
    addedAt: t.addedAt,
    path: t.path,
  };
}

export type TrackDto = ReturnType<typeof trackDto>;

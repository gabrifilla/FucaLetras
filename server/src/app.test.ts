import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { openDb } from "./db/index.js";
import { createScanner } from "./library/watcher.js";

const sample = path.resolve(import.meta.dirname, "../../music/04 - This Is War.mp3");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fucaletras-"));
const musicDir = path.join(tmp, "music");
fs.mkdirSync(path.join(musicDir, "sub"), { recursive: true });
fs.copyFileSync(sample, path.join(musicDir, "sub", "war.mp3"));

const config = loadConfig({ musicDir, dataDir: path.join(tmp, "data"), lyricsOnline: true, webDist: path.join(tmp, "nope") });
const db = openDb(":memory:");
const app = createApp({ db, config, scan: createScanner(db, musicDir, path.join(config.dataDir, "covers")) });
const req = (url: string, init?: RequestInit) => app.request(url, init);
const json = (body: unknown, method = "POST") => ({ method, body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });

let trackId = "";

beforeAll(async () => {
  const scan = await (await req("/api/library/scan", { method: "POST" })).json();
  expect(scan).toMatchObject({ added: 1, total: 1, errors: [] });
  const list = await (await req("/api/tracks")).json();
  trackId = list[0].id;
});

afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

describe("API", () => {
  it("lê as tags e a capa do arquivo", async () => {
    const t = await (await req(`/api/tracks/${trackId}`)).json();
    expect(t).toMatchObject({ title: "This Is War", artist: "30 Seconds to Mars", album: "This Is War", year: 2009 });
    expect(t.coverUrl).toMatch(/^\/api\/covers\//);
    expect((await req(t.coverUrl)).headers.get("content-type")).toBe("image/jpeg");
  });

  it("faz streaming com Range", async () => {
    const res = await req(`/api/tracks/${trackId}/stream`, { headers: { Range: "bytes=0-99" } });
    expect(res.status).toBe(206);
    expect(res.headers.get("content-range")).toMatch(/^bytes 0-99\//);
    expect((await res.arrayBuffer()).byteLength).toBe(100);
  });

  it("edita informações e mantém após novo scan", async () => {
    await req(`/api/tracks/${trackId}`, json({ title: "Isto é Guerra" }, "PATCH"));
    fs.utimesSync(path.join(musicDir, "sub", "war.mp3"), new Date(), new Date(Date.now() + 5000));
    await req("/api/library/scan", { method: "POST" });
    const t = await (await req(`/api/tracks/${trackId}`)).json();
    expect(t.title).toBe("Isto é Guerra");
  });

  it("busca letra online, guarda no banco e aceita edição manual", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ trackName: "x", artistName: "y", instrumental: false, plainLyrics: "a\nb", syncedLyrics: "[00:01.00] a\n[00:03.00] b" })),
    );
    const l = await (await req(`/api/tracks/${trackId}/lyrics`)).json();
    expect(l.source).toBe("online");
    expect(l.lines).toEqual([{ time: 1, text: "a" }, { time: 3, text: "b" }]);
    await req(`/api/tracks/${trackId}/lyrics`);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    fetchMock.mockRestore();

    const m = await (await req(`/api/tracks/${trackId}/lyrics`, json({ text: "minha letra" }, "PUT"))).json();
    expect(m).toMatchObject({ source: "manual", plain: "minha letra", synced: null });
  });

  it("curte, cria playlist e pesquisa", async () => {
    await req(`/api/tracks/${trackId}/like`, json({ liked: true }, "PUT"));
    expect(await (await req("/api/tracks?liked=1")).json()).toHaveLength(1);

    const p = await (await req("/api/playlists", json({ name: "Rock" }))).json();
    await req(`/api/playlists/${p.id}/tracks`, json({ trackId }));
    const full = await (await req(`/api/playlists/${p.id}`)).json();
    expect(full.tracks).toHaveLength(1);
    expect(full.trackCount).toBe(1);
    expect(full.coverUrls).toHaveLength(1);

    const s = await (await req("/api/search?q=seconds")).json();
    expect(s.artists[0].name).toBe("30 Seconds to Mars");
    const artist = await (await req(`/api/artists/${s.artists[0].id}`)).json();
    expect(artist.albums[0].name).toBe("This Is War");
  });

  it("remove músicas que saíram da pasta", async () => {
    fs.rmSync(path.join(musicDir, "sub", "war.mp3"));
    const scan = await (await req("/api/library/scan", { method: "POST" })).json();
    expect(scan.removed).toBe(1);
  });
});

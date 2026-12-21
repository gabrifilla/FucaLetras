import path from "node:path";
import fs from "node:fs";

const root = path.resolve(import.meta.dirname, "../..");

function resolveFromRoot(value: string | undefined, fallback: string) {
  const v = value && value.trim() !== "" ? value : fallback;
  return path.isAbsolute(v) ? v : path.resolve(root, v);
}

export interface Config {
  musicDir: string;
  dataDir: string;
  port: number;
  lyricsOnline: boolean;
  webDist: string;
}

export function loadConfig(overrides: Partial<Config> = {}): Config {
  const config: Config = {
    musicDir: resolveFromRoot(process.env.MUSIC_DIR, "music"),
    dataDir: resolveFromRoot(process.env.DATA_DIR, "data"),
    port: Number(process.env.PORT ?? 4321),
    lyricsOnline: (process.env.LYRICS_ONLINE ?? "true") !== "false",
    webDist: path.resolve(root, "web/dist"),
    ...overrides,
  };
  fs.mkdirSync(config.dataDir, { recursive: true });
  fs.mkdirSync(path.join(config.dataDir, "covers"), { recursive: true });
  return config;
}

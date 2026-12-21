import path from "node:path";
import fs from "node:fs";

const root = path.resolve(import.meta.dirname, "../..");

// Carrega o .env da raiz do projeto (MUSIC_DIR, PORT...). Variáveis já definidas no sistema têm prioridade.
const envFile = path.join(root, ".env");
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

function resolveFromRoot(value: string | undefined, fallback: string) {
  // Aceita aspas e "~" no caminho, comuns quando se cola um caminho do Windows Explorer
  let v = value?.trim().replace(/^["']|["']$/g, "") || fallback;
  if (v.startsWith("~")) v = path.join(process.env.USERPROFILE ?? process.env.HOME ?? "", v.slice(1));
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

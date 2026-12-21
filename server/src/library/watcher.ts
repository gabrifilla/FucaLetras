import fs from "node:fs";
import path from "node:path";
import type { DB } from "../db/index.js";
import { AUDIO_EXTENSIONS, scanLibrary, type ScanResult } from "./scanner.js";

/** Garante que só uma varredura rode por vez; pedidos durante uma varredura reaproveitam a próxima. */
export function createScanner(db: DB, musicDir: string, coversDir: string) {
  let running: Promise<ScanResult> | null = null;
  let again = false;

  const scan = (): Promise<ScanResult> => {
    if (running) {
      again = true;
      return running;
    }
    running = scanLibrary(db, musicDir, coversDir).finally(() => {
      running = null;
      if (again) {
        again = false;
        void scan();
      }
    });
    return running;
  };
  return scan;
}

/** Observa a pasta de músicas e escaneia sozinho quando arquivos de áudio são adicionados, trocados ou removidos. */
export function watchLibrary(musicDir: string, scan: () => Promise<ScanResult>, onResult: (r: ScanResult) => void) {
  if (!fs.existsSync(musicDir)) return null;
  let timer: NodeJS.Timeout | undefined;
  try {
    const watcher = fs.watch(musicDir, { recursive: true }, (_event, file) => {
      if (file && !AUDIO_EXTENSIONS.has(path.extname(String(file)).toLowerCase()) && path.extname(String(file)) !== "") return;
      clearTimeout(timer);
      timer = setTimeout(() => scan().then(onResult).catch(() => undefined), 1500);
    });
    watcher.on("error", () => watcher.close());
    return watcher;
  } catch {
    return null;
  }
}

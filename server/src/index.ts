import fs from "node:fs";
import path from "node:path";
import { serve } from "@hono/node-server";
import { loadConfig } from "./config.js";
import { openDb } from "./db/index.js";
import { createApp } from "./app.js";
import type { ScanResult } from "./library/scanner.js";
import { createScanner, watchLibrary } from "./library/watcher.js";

const config = loadConfig();
const db = openDb(path.join(config.dataDir, "fucaletras.db"));
const scan = createScanner(db, config.musicDir, path.join(config.dataDir, "covers"));
const app = createApp({ db, config, scan }, { log: true });

const report = (r: ScanResult) => {
  console.log(`   Biblioteca: ${r.total} músicas (${r.added} novas, ${r.updated} atualizadas, ${r.removed} removidas)`);
  for (const e of r.errors) console.warn(`   ⚠ Não consegui ler ${e.file}: ${e.message}`);
};

serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`🎵 FucaLetras rodando em http://localhost:${info.port}`);
  console.log(`   Pasta de músicas: ${config.musicDir}`);
  if (!fs.existsSync(config.musicDir)) {
    console.warn(`   ⚠ Essa pasta não existe. Confira MUSIC_DIR no arquivo .env (na raiz do projeto).`);
  }
});

scan()
  .then((r) => {
    report(r);
    if (watchLibrary(config.musicDir, scan, report)) console.log("   Observando a pasta: músicas novas entram sozinhas na biblioteca.");
  })
  .catch((err) => console.error("Falha ao escanear a biblioteca:", err));

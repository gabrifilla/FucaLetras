import path from "node:path";
import { serve } from "@hono/node-server";
import { loadConfig } from "./config.js";
import { openDb } from "./db/index.js";
import { createApp } from "./app.js";
import { scanLibrary } from "./library/scanner.js";

const config = loadConfig();
const db = openDb(path.join(config.dataDir, "fucaletras.db"));
const app = createApp({ db, config }, { log: true });

serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`🎵 FucaLetras rodando em http://localhost:${info.port}`);
  console.log(`   Pasta de músicas: ${config.musicDir}`);
});

scanLibrary(db, config.musicDir, path.join(config.dataDir, "covers"))
  .then((r) => {
    console.log(`   Biblioteca: ${r.total} músicas (${r.added} novas, ${r.updated} atualizadas, ${r.removed} removidas)`);
    for (const e of r.errors) console.warn(`   ⚠ ${e.file}: ${e.message}`);
  })
  .catch((err) => console.error("Falha ao escanear a biblioteca:", err));

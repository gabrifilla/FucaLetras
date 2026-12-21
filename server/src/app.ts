import { Hono } from "hono";
import { logger } from "hono/logger";
import { serveStatic } from "@hono/node-server/serve-static";
import fs from "node:fs";
import path from "node:path";
import type { Config } from "./config.js";
import type { DB } from "./db/index.js";
import { libraryRoutes } from "./routes/library.js";
import type { ScanResult } from "./library/scanner.js";
import { playlistRoutes } from "./routes/playlists.js";

export interface AppContext {
  db: DB;
  config: Config;
  /** Escaneia a pasta de músicas (uma varredura por vez) */
  scan: () => Promise<ScanResult>;
}

export function createApp(ctx: AppContext, opts: { log?: boolean } = {}) {
  const app = new Hono();
  if (opts.log) app.use("/api/*", logger());

  app.get("/api/health", (c) => c.json({ ok: true }));
  app.route("/api", libraryRoutes(ctx));
  app.route("/api/playlists", playlistRoutes(ctx));
  app.notFound((c) => (c.req.path.startsWith("/api/") ? c.json({ error: "Rota não encontrada" }, 404) : c.text("Not found", 404)));
  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: err.message }, 500);
  });

  // Em produção a API também entrega o frontend já compilado
  const dist = ctx.config.webDist;
  if (fs.existsSync(path.join(dist, "index.html"))) {
    app.use("/*", serveStatic({ root: dist }));
    const index = fs.readFileSync(path.join(dist, "index.html"), "utf8");
    app.get("*", (c) => c.html(index));
  }

  return app;
}

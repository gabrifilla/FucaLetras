import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { loadConfig } from "./config.js";

const saved = { ...process.env };
afterEach(() => {
  process.env = { ...saved };
});

describe("loadConfig", () => {
  it("aceita caminho com aspas, como o copiado do Explorer do Windows", () => {
    const dir = path.join(os.tmpdir(), "Minhas Músicas");
    process.env.MUSIC_DIR = `"${dir}"`;
    process.env.DATA_DIR = path.join(os.tmpdir(), "fl-config-test");
    expect(loadConfig().musicDir).toBe(dir);
  });

  it("resolve caminho relativo a partir da raiz do projeto", () => {
    process.env.MUSIC_DIR = "music";
    process.env.DATA_DIR = path.join(os.tmpdir(), "fl-config-test");
    expect(loadConfig().musicDir).toBe(path.resolve(import.meta.dirname, "../../music"));
  });
});

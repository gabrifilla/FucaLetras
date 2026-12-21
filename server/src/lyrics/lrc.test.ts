import { describe, expect, it } from "vitest";
import { looksLikeLrc, lrcToPlain, parseLrc } from "./lrc.js";

describe("parseLrc", () => {
  it("lê marcações de tempo, ordena e aplica offset", () => {
    const lrc = "[ar: Teste]\n[offset:+500]\n[00:12.50] segunda\n[00:02.00][00:20.1] refrão\n[01:00] fim";
    expect(parseLrc(lrc)).toEqual([
      { time: 1.5, text: "refrão" },
      { time: 12, text: "segunda" },
      { time: 19.6, text: "refrão" },
      { time: 59.5, text: "fim" },
    ]);
  });

  it("gera texto simples e detecta LRC", () => {
    expect(lrcToPlain("[00:01.00] a\n[00:02.00] b")).toBe("a\nb");
    expect(looksLikeLrc("[00:01.00] a")).toBe(true);
    expect(looksLikeLrc("só texto")).toBe(false);
  });
});

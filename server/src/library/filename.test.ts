import { describe, expect, it } from "vitest";
import { guessFromFilename } from "./filename.js";

describe("guessFromFilename", () => {
  it("separa artista e título", () => {
    expect(guessFromFilename("/m/Our Last Night - Sunrise.mp3")).toEqual({ artist: "Our Last Night", title: "Sunrise", trackNo: undefined });
  });
  it("entende número da faixa", () => {
    expect(guessFromFilename("03 - Kings and Queens.mp3")).toEqual({ title: "Kings and Queens", trackNo: 3 });
  });
});

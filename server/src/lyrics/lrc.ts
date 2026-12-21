export interface LyricLine {
  /** Início da linha, em segundos */
  time: number;
  text: string;
}

const TIME_TAG = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;

/** Converte um texto LRC ("[01:23.45] verso") em linhas ordenadas por tempo. */
export function parseLrc(lrc: string): LyricLine[] {
  const lines: LyricLine[] = [];
  let offset = 0;
  for (const raw of lrc.split(/\r?\n/)) {
    const off = raw.match(/^\[offset:\s*([+-]?\d+)\]/i);
    if (off) {
      offset = Number(off[1]) / 1000;
      continue;
    }
    const tags = [...raw.matchAll(TIME_TAG)];
    if (tags.length === 0) continue;
    const text = raw.replace(TIME_TAG, "").trim();
    for (const m of tags) {
      const frac = m[3] ? Number(m[3]) / 10 ** m[3].length : 0;
      const time = Number(m[1]) * 60 + Number(m[2]) + frac;
      lines.push({ time: Math.max(0, time - offset), text });
    }
  }
  return lines.sort((a, b) => a.time - b.time);
}

/** Remove marcações de tempo, gerando a letra simples. */
export function lrcToPlain(lrc: string): string {
  return parseLrc(lrc)
    .map((l) => l.text)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function looksLikeLrc(text: string): boolean {
  return /^\s*\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\]/m.test(text);
}

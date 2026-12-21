import { useEffect, useState } from "react";

const cache = new Map<string, string>();
const FALLBACK = "#535353";

/** Extrai uma cor dominante e "vibrante" da capa para pintar os gradientes. */
export async function dominantColor(url: string): Promise<string> {
  if (cache.has(url)) return cache.get(url)!;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = url;
  await img.decode();
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  let best = { score: -1, r: 83, g: 83, b: 83 };
  const buckets = new Map<string, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const key = `${r >> 5}-${g >> 5}-${b >> 5}`;
    const bucket = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    bucket.n++;
    bucket.r += r;
    bucket.g += g;
    bucket.b += b;
    buckets.set(key, bucket);
  }
  for (const bk of buckets.values()) {
    const r = bk.r / bk.n, g = bk.g / bk.n, b = bk.b / bk.n;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    const light = (max + min) / 510;
    const score = bk.n * (0.3 + sat) * (light > 0.12 && light < 0.85 ? 1 : 0.2);
    if (score > best.score) best = { score, r, g, b };
  }
  // Escurece um pouco para manter o texto branco legível
  const k = Math.min(1, 170 / Math.max(best.r, best.g, best.b, 1));
  const color = `rgb(${Math.round(best.r * k)}, ${Math.round(best.g * k)}, ${Math.round(best.b * k)})`;
  cache.set(url, color);
  return color;
}

export function useDominantColor(url: string | null | undefined, fallback = FALLBACK) {
  const [color, setColor] = useState(fallback);
  useEffect(() => {
    let alive = true;
    if (!url) {
      setColor(fallback);
      return;
    }
    dominantColor(url)
      .then((c) => alive && setColor(c))
      .catch(() => alive && setColor(fallback));
    return () => {
      alive = false;
    };
  }, [url, fallback]);
  return color;
}

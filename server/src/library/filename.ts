import path from "node:path";

/**
 * Deduz artista e título a partir do nome do arquivo quando o MP3 não tem tags.
 * Ex.: "Engenheiros do Hawaii - Infinita Highway (Acustico MTV).mp3"
 *      "03 - Kings and Queens.mp3"
 */
export function guessFromFilename(file: string): { artist?: string; title: string; trackNo?: number } {
  let name = path.basename(file, path.extname(file)).replace(/_/g, " ").trim();
  let trackNo: number | undefined;
  const num = name.match(/^(\d{1,3})\s*[-.)]\s*/);
  if (num) {
    trackNo = Number(num[1]);
    name = name.slice(num[0].length);
  }
  const parts = name.split(/\s+-\s+/);
  if (parts.length >= 2) {
    return { artist: parts[0].trim(), title: parts.slice(1).join(" - ").trim(), trackNo };
  }
  return { title: name, trackNo };
}

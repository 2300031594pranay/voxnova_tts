export const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;

export const clampSeek = (value: number) => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
export const formatAudioTime = (seconds: number) => {
  const value = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  return `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, "0")}`;
};

export async function loadAudioAsset(src: string, signal: AbortSignal) {
  const response = await fetch(src, { signal });
  if (!response.ok) throw new Error(`Audio could not be loaded (${response.status}).`);
  const blob = await response.blob();
  const bytes = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  const riff = String.fromCharCode(...bytes.slice(0, 4));
  const wave = String.fromCharCode(...bytes.slice(8, 12));
  const format = detectAudioFormat(blob.type, riff, wave);
  return { blob, format };
}

export function detectAudioFormat(mime: string, header = "", kind = "") {
  if (/wav|wave/i.test(mime) || (header === "RIFF" && kind === "WAVE")) return "WAV";
  if (/mpeg|mp3/i.test(mime) || header.startsWith("ID3")) return "MP3";
  return "Audio";
}
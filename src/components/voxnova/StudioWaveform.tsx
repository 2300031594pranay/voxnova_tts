import { useEffect, useRef, type RefObject } from "react";
import type WaveSurfer from "wavesurfer.js";
import { clampSeek, loadAudioAsset } from "@/lib/audio-player";

export function StudioWaveform({ src, audioRef, progress, onReady, onError }: {
  src: string;
  audioRef: RefObject<HTMLAudioElement | null>;
  progress: number;
  onReady: (duration: number, blob: Blob, format: string) => void;
  onError: (message: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onReady, onError });
  callbacks.current = { onReady, onError };

  useEffect(() => {
    const element = container.current;
    const audio = audioRef.current;
    if (!element || !audio) return;
    // The previous WaveSurfer owns its Blob URL and revokes it on destroy.
    // Clear it before the next instance can auto-load that now-invalid URL.
    audio.removeAttribute("src");
    audio.load();
    let wave: WaveSurfer | undefined;
    const abort = new AbortController();
    const initialize = async () => {
      try {
        const [{ default: WaveSurfer }, asset] = await Promise.all([
          import("wavesurfer.js"), loadAudioAsset(src, abort.signal),
        ]);
        if (abort.signal.aborted) return;
        const css = getComputedStyle(element);
        const gradient = document.createElement("canvas").getContext("2d")?.createLinearGradient(0, 0, Math.max(element.clientWidth, 1), 0);
        gradient?.addColorStop(0, css.getPropertyValue("--primary").trim());
        gradient?.addColorStop(0.5, css.getPropertyValue("--primary-glow").trim());
        gradient?.addColorStop(1, css.getPropertyValue("--cyan").trim());
        wave = WaveSurfer.create({ container: element, media: audio, height: 144,
          waveColor: css.getPropertyValue("--player-wave-muted").trim(),
          progressColor: gradient ?? css.getPropertyValue("--primary").trim(),
          cursorColor: css.getPropertyValue("--cyan").trim(), cursorWidth: 2,
          barWidth: 3, barGap: 3, barRadius: 2, normalize: true,
          dragToSeek: { debounceTime: 0 }, hideScrollbar: true,
        });
        wave.on("error", (error) => { if (!abort.signal.aborted) callbacks.current.onError(error.message); });
        await wave.loadBlob(asset.blob);
        if (!abort.signal.aborted) callbacks.current.onReady(wave.getDuration(), asset.blob, asset.format);
      } catch (error) {
        if (!abort.signal.aborted) callbacks.current.onError(error instanceof Error ? error.message : "Audio could not be loaded.");
      }
    };
    void initialize();
    return () => { abort.abort(); audio.pause(); wave?.destroy(); audio.removeAttribute("src"); audio.load(); };
  }, [src, audioRef]);

  return <div ref={container} className="studio-waveform" role="slider" aria-label="Seek audio"
    aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} tabIndex={0}
    onKeyDown={(event) => {
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(audio.duration)) return;
      let next: number | undefined;
      if (event.key === "ArrowRight") next = progress + 0.05;
      if (event.key === "ArrowLeft") next = progress - 0.05;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = 1;
      if (next !== undefined) { event.preventDefault(); audio.currentTime = clampSeek(next) * audio.duration; }
    }} />;
}
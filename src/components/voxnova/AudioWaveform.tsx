import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// Waveform computed from the real audio samples (Web Audio decoding),
// not a decorative animation. Click/drag to seek.
export function AudioWaveform({
  src,
  progress,
  onSeek,
  className,
  bars = 56,
}: {
  src: string;
  progress: number; // 0..1
  onSeek?: (ratio: number) => void;
  className?: string;
  bars?: number;
}) {
  const [peaks, setPeaks] = useState<number[] | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setPeaks(null);
    (async () => {
      try {
        const res = await fetch(src);
        const buf = await res.arrayBuffer();
        const ctx = new AudioContext();
        const audio = await ctx.decodeAudioData(buf);
        const data = audio.getChannelData(0);
        const block = Math.floor(data.length / bars) || 1;
        const next: number[] = [];
        for (let i = 0; i < bars; i++) {
          let max = 0;
          const start = i * block;
          for (let j = 0; j < block; j += 16) {
            const v = Math.abs(data[start + j] ?? 0);
            if (v > max) max = v;
          }
          next.push(Math.max(0.08, max));
        }
        void ctx.close();
        if (!cancelled) setPeaks(next);
      } catch {
        if (!cancelled) setPeaks(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [src, bars]);

  const seekFromEvent = (e: React.PointerEvent) => {
    if (!onSeek || !trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    onSeek(ratio);
  };

  return (
    <div
      ref={trackRef}
      role={onSeek ? "slider" : undefined}
      aria-label={onSeek ? "Seek audio" : undefined}
      aria-valuenow={onSeek ? Math.round(progress * 100) : undefined}
      aria-valuemin={onSeek ? 0 : undefined}
      aria-valuemax={onSeek ? 100 : undefined}
      tabIndex={onSeek ? 0 : undefined}
      onPointerDown={(e) => {
        if (!onSeek) return;
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        seekFromEvent(e);
      }}
      onPointerMove={(e) => {
        if (onSeek && e.buttons === 1) seekFromEvent(e);
      }}
      onKeyDown={(e) => {
        if (!onSeek) return;
        if (e.key === "ArrowRight") onSeek(Math.min(1, progress + 0.05));
        if (e.key === "ArrowLeft") onSeek(Math.max(0, progress - 0.05));
      }}
      className={cn("flex h-16 items-center gap-[3px]", onSeek && "cursor-pointer", className)}
    >
      {(peaks ?? Array.from({ length: bars }, () => 0.2)).map((p, i) => {
        const played = i / bars <= progress;
        return (
          <span
            key={i}
            className={cn(
              "w-full min-w-[2px] flex-1 rounded-full transition-colors",
              peaks ? (played ? "bg-primary" : "bg-muted-foreground/30") : "animate-pulse-soft bg-muted-foreground/20",
            )}
            style={{ height: `${Math.round(p * 100)}%` }}
          />
        );
      })}
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { Download, Pause, Play, RefreshCw, Volume2 } from "lucide-react";
import { Btn } from "./ui";
import { Waveform } from "./Waveform";

const fmt = (s: number) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

export function AudioPlayer({ src, onRegenerate }: { src: string | null; onRegenerate?: () => void }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [d, setD] = useState(0);
  const [vol, setVol] = useState(0.9);

  useEffect(() => { setPlaying(false); setT(0); }, [src]);
  useEffect(() => { if (ref.current) ref.current.volume = vol; }, [vol]);

  const toggle = () => {
    const a = ref.current; if (!a || !src) return;
    if (a.paused) a.play(); else a.pause();
  };

  return (
    <div>
      {src && (
        <audio
          ref={ref} src={src}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setD(e.currentTarget.duration)}
        />
      )}
      <Waveform active={playing} className="mb-4" />
      {!src && <p className="mb-4 text-center text-sm text-muted-foreground">No audio generated yet.</p>}
      <div className="flex items-center gap-3">
        <button
          onClick={toggle} disabled={!src} aria-label={playing ? "Pause" : "Play"}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-primary text-primary-foreground shadow-glow disabled:opacity-50"
        >
          {playing ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
        </button>
        <span className="w-10 text-xs tabular-nums text-muted-foreground">{fmt(t)}</span>
        <input
          type="range" min={0} max={d || 0} step={0.1} value={t} disabled={!src} aria-label="Playback progress"
          onChange={(e) => { if (ref.current) ref.current.currentTime = +e.target.value; }}
          className="flex-1 accent-primary"
        />
        <span className="w-10 text-xs tabular-nums text-muted-foreground">{fmt(d)}</span>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <Volume2 className="h-4 w-4" />
          <input type="range" min={0} max={1} step={0.05} value={vol} onChange={(e) => setVol(+e.target.value)} aria-label="Volume" className="w-28 accent-primary" />
        </label>
        <div className="flex gap-2">
          <Btn onClick={onRegenerate} disabled={!src}><RefreshCw className="h-4 w-4" />Regenerate</Btn>
          <a
            href={src ?? undefined} download="voxnova-speech.mp3" aria-disabled={!src}
            className={`inline-flex items-center gap-2 rounded-xl border bg-card px-4 py-2 text-sm font-semibold hover:bg-secondary ${!src ? "pointer-events-none opacity-50" : ""}`}
          >
            <Download className="h-4 w-4" />Download
          </a>
        </div>
      </div>
    </div>
  );
}

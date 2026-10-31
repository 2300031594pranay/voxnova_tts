import { useEffect, useRef, useState } from "react";
import { Download, Link2, Loader2, Pause, Play, RefreshCw, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Btn } from "./ui";
import { Waveform } from "./Waveform";
import { AudioWaveform } from "@/components/voxnova/AudioWaveform";
import { LiveAudioSignal } from "@/components/voxnova/LiveAudioSignal";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";

const fmt = (s: number) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");
const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export function AudioPlayer({ src, onRegenerate, busy }: { src: string | null; onRegenerate?: () => void; busy?: boolean }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [d, setD] = useState(0);
  const [vol, setVol] = useState(0.9);
  const [speed, setSpeed] = useState(1);

  useEffect(() => { setPlaying(false); setT(0); }, [src]);
  useEffect(() => { if (ref.current) ref.current.volume = vol; }, [vol]);
  useEffect(() => { if (ref.current) ref.current.playbackRate = speed; }, [speed, src]);

  const toggle = () => {
    const a = ref.current; if (!a || !src) return;
    if (a.paused) a.play(); else a.pause();
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {src && (
        <audio
          ref={ref} src={src} crossOrigin="anonymous"
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setD(e.currentTarget.duration)}
        />
      )}
      {src && <LiveAudioSignal audioRef={ref} active={playing} className="live-playback-signal mb-3 h-10" />}
      {src ? (
        <AudioWaveform
          src={src}
          progress={d ? t / d : 0}
          onSeek={(ratio) => { if (ref.current && d) ref.current.currentTime = ratio * d; }}
          className="mb-4"
        />
      ) : (
        <Waveform active className="mb-4" />
      )}
      {!src && !busy && <p className="mb-4 text-center text-sm text-muted-foreground">No audio generated yet.</p>}
      {busy && (
        <p className="mb-4 flex items-center justify-center gap-2 text-center text-sm text-muted-foreground" role="status">
          <Loader2 className="h-4 w-4 animate-spin" />Working on it...
        </p>
      )}
      <div className="flex items-center gap-3">
        <Button
          onClick={toggle} disabled={!src} aria-label={playing ? "Pause" : "Play"}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-primary text-primary-foreground shadow-glow disabled:opacity-50"
        >
          {playing ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
        </Button>
        <span className="w-10 text-xs tabular-nums text-muted-foreground">{fmt(t)}</span>
        <input
          type="range" min={0} max={d || 0} step={0.1} value={t} disabled={!src} aria-label="Playback progress"
          onChange={(e) => { if (ref.current) ref.current.currentTime = +e.target.value; }}
          className="flex-1 accent-primary"
        />
        <span className="w-10 text-xs tabular-nums text-muted-foreground">{fmt(d)}</span>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <Volume2 className="h-4 w-4" />
          <input type="range" min={0} max={1} step={0.05} value={vol} onChange={(e) => setVol(+e.target.value)} aria-label="Volume" className="w-24 accent-primary" />
        </label>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Speed
          <select
            value={speed} onChange={(e) => setSpeed(+e.target.value)} disabled={!src} aria-label="Playback speed"
            className="rounded-lg border bg-background/70 px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
          >
            {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
          </select>
        </label>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <Btn onClick={onRegenerate} disabled={!src || busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}Regenerate
        </Btn>
        <Btn
          disabled={!src}
          onClick={async () => {
            if (!src) return;
            try {
              await navigator.clipboard.writeText(src);
              toast.success("Audio link copied.");
            } catch {
              toast.error("Couldn't copy the audio link.");
            }
          }}
        >
          <Link2 className="h-4 w-4" />Copy link
        </Btn>
        <a
          href={src ?? undefined} download="voxnova-speech.mp3" aria-disabled={!src}
          className={`inline-flex items-center gap-2 rounded-xl border bg-card px-4 py-2 text-sm font-semibold hover:bg-secondary ${!src ? "pointer-events-none opacity-50" : ""}`}
        >
          <Download className="h-4 w-4" />Download MP3
        </a>
      </div>
    </motion.div>
  );
}

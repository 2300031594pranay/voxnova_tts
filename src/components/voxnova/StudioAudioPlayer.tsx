import { useEffect, useRef, useState } from "react";
import { AudioLines, Check, Download, Languages, Link2, Loader2, Mic2, Pause, Play, RefreshCw, Smile, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { LiveAudioSignal } from "./LiveAudioSignal";
import { StudioWaveform } from "./StudioWaveform";
import { useQuietMotion } from "./MotionSystem";
import { formatAudioTime as fmt, PLAYBACK_SPEEDS } from "@/lib/audio-player";
import type { Stage } from "./StageProgress";

export function StudioAudioPlayer({ src, stage, language, emotion, voice, onRegenerate }: {
  src: string | null; stage: Stage | ""; language?: string | undefined; emotion?: string | undefined; voice?: string | undefined; onRegenerate: () => void;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const quiet = useQuietMotion();
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.9);
  const [speed, setSpeed] = useState(1);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [asset, setAsset] = useState<{ blob: Blob; format: string } | null>(null);
  const busy = Boolean(stage && stage !== "done");
  useEffect(() => {
    setPlaying(false); setEnded(false); setTime(0); setDuration(0); setReady(false); setError(""); setAsset(null);
  }, [src]);
  useEffect(() => { if (audioRef.current) audioRef.current.volume = volume; }, [volume, src]);
  useEffect(() => { if (audioRef.current) audioRef.current.playbackRate = speed; }, [speed, src]);
  useEffect(() => { if (busy) audioRef.current?.pause(); }, [busy]);

  const status = error ? "Audio unavailable" : busy ? (stage === "speaking" ? "Generating your voice..." : "Analyzing your text...")
    : src && !ready ? "Loading audio..." : playing ? "Playing" : ended ? "Playback complete" : time > 0 ? "Paused" : ready ? "Speech generated successfully" : "Awaiting speech";
  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio || !ready) return;
    if (!audio.paused) { audio.pause(); return; }
    try { await audio.play(); setError(""); } catch { setError("Playback couldn't start. Please try again."); }
  };
  const download = () => {
    if (!asset) return;
    const url = URL.createObjectURL(asset.blob);
    const link = document.createElement("a");
    link.href = url; link.download = `voxnova-speech.${asset.format === "WAV" ? "wav" : asset.format === "MP3" ? "mp3" : "audio"}`;
    link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return <motion.section aria-label="Audio Output" className="studio-player" data-state={busy ? "generating" : playing ? "playing" : ended ? "completed" : time > 0 ? "paused" : ready ? "ready" : "idle"}
    initial={quiet ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
    <header className="flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-base font-semibold"><AudioLines className="h-5 w-5 text-cyan" />Audio Output</h2>
      <span className="player-caption">VOXNOVA / AUDIO</span>
    </header>
    <div className="player-status" role="status" aria-live="polite">
      {busy || (src && !ready && !error) ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : ready && !playing ? <Check className="h-3.5 w-3.5" /> : <span className="player-status-dot" />}
      {status}
    </div>
    <audio key={src ?? "empty"} ref={audioRef} crossOrigin="anonymous" preload="metadata"
      onPlay={() => { setPlaying(true); setEnded(false); }} onPause={() => setPlaying(false)}
      onEnded={() => { setPlaying(false); setEnded(true); }}
      onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
      onError={() => { setPlaying(false); setError("This audio couldn't be played. Please regenerate it."); }} />
    <div className="player-visual">
      {src && <div className={busy ? "invisible" : ""}>
        <StudioWaveform src={src} audioRef={audioRef} progress={duration ? time / duration : 0}
          onReady={(seconds, blob, format) => { setDuration(seconds); setAsset({ blob, format }); setReady(true); }}
          onError={(message) => { setReady(false); setError(message); }} />
      </div>}
      {(!src || !ready || busy) && <div className="player-awaiting">
        <AudioLines className={busy ? "h-14 w-14 animate-pulse-soft" : "h-14 w-14"} />
        <span>{busy ? "PROCESSING" : src ? "DECODING AUDIO" : "NO AUDIO YET"}</span>
      </div>}
      <div className="player-frequency"><LiveAudioSignal key={src ?? "empty"} audioRef={audioRef} active={playing && !busy} disposeOnUnmount className="h-7 w-full" /></div>
    </div>
    <div className="flex items-center justify-between text-xs tabular-nums text-muted-foreground"><span>{fmt(time)}</span><span>{duration ? fmt(duration) : "—:—"}</span></div>
    <div className="player-controls">
      <Button size="icon" aria-label={playing ? "Pause" : "Play"} title={playing ? "Pause" : "Play"} disabled={!ready || busy} onClick={toggle} className="player-play">
        {playing ? <Pause /> : <Play />}
      </Button>
      <label className="min-w-0 text-xs text-muted-foreground">Speed
        <select aria-label="Playback speed" value={speed} disabled={!ready || busy} onChange={(event) => setSpeed(Number(event.target.value))} className="player-speed">
          {PLAYBACK_SPEEDS.map((value) => <option key={value} value={value}>{value}×</option>)}
        </select>
      </label>
      <label className="player-volume"><Volume2 className="h-4 w-4 shrink-0" /><input aria-label="Volume" type="range" min={0} max={1} step={0.05} value={volume} onChange={(event) => setVolume(Number(event.target.value))} className="min-w-0 w-full accent-cyan" /></label>
    </div>
    <div className="player-metadata">
      <span><Languages />{language ?? "Language —"}</span><span><Smile />{emotion ?? "Emotion —"}</span>
      <span><Mic2 />{voice ?? "Voice —"}</span><span><AudioLines />{asset?.format ?? "Format —"}{duration > 0 ? ` · ${fmt(duration)}` : ""}</span>
    </div>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    <footer className="mt-5 flex items-center justify-between gap-2 border-t pt-4">
      <Button variant="ghost" size="sm" onClick={onRegenerate} disabled={!src || busy} className="text-muted-foreground"><RefreshCw />Regenerate</Button>
      <Button variant="ghost" size="icon" aria-label="Copy audio link" title="Copy audio link" disabled={!src || busy} onClick={async () => {
        if (!src) return;
        try { await navigator.clipboard.writeText(src); toast.success("Audio link copied."); }
        catch { toast.error("Couldn't copy the audio link."); }
      }}><Link2 /></Button>
      <Button variant="outline" size="sm" onClick={download} disabled={!asset || busy}><Download />Download{asset && asset.format !== "Audio" ? ` ${asset.format}` : ""}</Button>
    </footer>
  </motion.section>;
}
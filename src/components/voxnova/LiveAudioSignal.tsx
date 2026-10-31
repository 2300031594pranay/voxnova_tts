import { useEffect, useRef, useState, type RefObject } from "react";
import { useQuietMotion } from "./MotionSystem";

const audioGraphs = new WeakMap<HTMLMediaElement, { context: AudioContext; analyser: AnalyserNode }>();

export function LiveAudioSignal({ audioRef, stream, active, className, disposeOnUnmount = false }: { audioRef?: RefObject<HTMLAudioElement | null>; stream?: MediaStream | null; active: boolean; className?: string; disposeOnUnmount?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useQuietMotion();
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const audio = audioRef?.current;
    return () => {
      if (!disposeOnUnmount || !audio) return;
      const graph = audioGraphs.get(audio);
      if (graph) { void graph.context.close(); audioGraphs.delete(audio); }
    };
  }, [audioRef, disposeOnUnmount]);
  useEffect(() => {
    const canvas = canvasRef.current;
    const paint = canvas?.getContext("2d");
    if (!canvas || !paint || !active || reduced) return;
    let frame = 0;
    let context: AudioContext | undefined;
    let source: MediaStreamAudioSourceNode | undefined;
    let analyser: AnalyserNode;
    let cancelled = false;
    const start = async () => {
      try {
        if (stream) {
          context = new AudioContext();
          analyser = context.createAnalyser();
          source = context.createMediaStreamSource(stream); source.connect(analyser);
        } else {
          const audio = audioRef?.current;
          if (!audio) return;
          let graph = audioGraphs.get(audio);
          if (!graph) {
            const sharedContext = new AudioContext();
            const sharedAnalyser = sharedContext.createAnalyser();
            sharedContext.createMediaElementSource(audio).connect(sharedAnalyser);
            sharedAnalyser.connect(sharedContext.destination);
            graph = { context: sharedContext, analyser: sharedAnalyser }; audioGraphs.set(audio, graph);
          }
          analyser = graph.analyser;
          await graph.context.resume();
        }
        analyser.fftSize = 128;
        setUnavailable(false);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const draw = () => {
          if (cancelled) return;
          const rect = canvas.getBoundingClientRect();
          const dpr = Math.min(devicePixelRatio, 2);
          if (canvas.width !== Math.round(rect.width * dpr)) { canvas.width = rect.width * dpr; canvas.height = rect.height * dpr; }
          paint.setTransform(dpr, 0, 0, dpr, 0, 0);
          paint.clearRect(0, 0, rect.width, rect.height);
          analyser.getByteFrequencyData(data);
          const styles = getComputedStyle(canvas);
          const gradient = paint.createLinearGradient(0, 0, rect.width, 0);
          gradient.addColorStop(0, styles.getPropertyValue("--primary").trim()); gradient.addColorStop(1, styles.getPropertyValue("--cyan").trim());
          paint.fillStyle = gradient;
          const step = rect.width / 32;
          for (let i = 0; i < 32; i++) {
            const height = Math.max(2, (data[i] ?? 0) / 255 * rect.height);
            paint.fillRect(i * step, (rect.height - height) / 2, Math.max(2, step - 3), height);
          }
          frame = requestAnimationFrame(draw);
        };
        draw();
      } catch { if (!cancelled) setUnavailable(true); }
    };
    void start();
    return () => { cancelled = true; cancelAnimationFrame(frame); source?.disconnect(); if (context) void context.close(); paint.clearRect(0, 0, canvas.width, canvas.height); };
  }, [audioRef, stream, active, reduced]);
  return <div className={className} role="img" aria-label={active ? "Live audio frequency visualization" : "Audio paused"}><canvas ref={canvasRef} className="h-full w-full" aria-hidden />{unavailable && <span className="sr-only">Live visualization unavailable</span>}</div>;
}
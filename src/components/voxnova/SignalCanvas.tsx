import { useEffect, useRef } from "react";
import { useQuietMotion } from "./MotionSystem";

// Decorative brand signal only; real audio uses LiveAudioSignal.
export function SignalCanvas({ className, intro = false }: { className?: string; intro?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useQuietMotion();
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    let width = 0;
    let height = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width; height = rect.height;
      const dpr = Math.min(window.devicePixelRatio, 2);
      canvas.width = width * dpr; canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas); resize();
    let last = 0;
    const draw = (time: number) => {
      if (time - last < 32 && !reduced) { frame = requestAnimationFrame(draw); return; }
      last = time;
      const t = reduced ? 0 : time / 1000;
      const styles = getComputedStyle(canvas);
      const violet = styles.getPropertyValue("--primary").trim();
      const cyan = styles.getPropertyValue("--cyan").trim();
      ctx.clearRect(0, 0, width, height);
      for (let band = 0; band < 5; band++) {
        ctx.beginPath();
        for (let x = 0; x <= width; x += 3) {
          const p = x / width;
          const envelope = Math.sin(p * Math.PI) ** 2;
          const y = height / 2 + Math.sin(p * 24 - t * 2.2 + band * 0.45) * envelope * height * (0.17 + band * 0.025) * Math.cos(p * 6 + t * 0.4);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = band % 2 ? cyan : violet;
        ctx.globalAlpha = band === 2 ? 0.9 : 0.23;
        ctx.lineWidth = band === 2 ? 2 : 1;
        ctx.stroke();
      }
      for (let i = 0; i < (intro ? 24 : 16); i++) {
        const x = ((i * 0.618 + t * 0.008) % 1) * width;
        const y = height * (0.12 + ((i * 0.381) % 0.76)) + Math.sin(t + i) * 9;
        ctx.globalAlpha = 0.2 + (Math.sin(t * 0.7 + i) + 1) * 0.2;
        ctx.fillStyle = i % 3 ? violet : cyan;
        ctx.beginPath(); ctx.arc(x, y, i % 3 === 0 ? 1.8 : 1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!reduced) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [reduced, intro]);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
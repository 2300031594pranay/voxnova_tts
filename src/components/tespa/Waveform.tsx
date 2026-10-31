import { cn } from "@/lib/utils";

export function Waveform({ bars = 40, active = true, className }: { bars?: number; active?: boolean; className?: string }) {
  return (
    <div className={cn("flex h-24 items-center justify-center gap-1", className)} aria-hidden>
      {Array.from({ length: bars }).map((_, i) => {
        // Rounded to 1 decimal so SSR and client markup match exactly.
        const h = Math.round((30 + Math.abs(Math.sin(i * 0.55)) * 70) * 10) / 10;
        return (
          <span
            key={i}
            className={cn("w-1.5 rounded-full bg-gradient-primary", active && "animate-wave")}
            style={{ height: `${h}%`, animationDelay: `${(i % 10) * 0.09}s`, opacity: active ? 1 : 0.35 }}
          />
        );
      })}
    </div>
  );
}

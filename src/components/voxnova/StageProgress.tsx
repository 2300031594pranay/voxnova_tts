import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Waveform } from "@/components/tespa/Waveform";

export type Stage = "detecting" | "translating" | "analyzing" | "voice" | "speaking" | "processing" | "done";

const STAGES: { id: Stage; label: string }[] = [
  { id: "detecting", label: "Detecting language" },
  { id: "translating", label: "Translating text" },
  { id: "analyzing", label: "Analyzing emotion" },
  { id: "voice", label: "Preparing voice" },
  { id: "speaking", label: "Generating speech" },
  { id: "processing", label: "Processing audio" },
];

// Indeterminate, stage-based loading. No fabricated percentages: the backend
// only tells us which operation is running, so that is all we show.
export function StageProgress({ stage, className }: { stage: Stage | ""; className?: string }) {
  if (!stage) return null;
  const currentIdx = STAGES.findIndex((s) => s.id === stage);
  const done = stage === "done";

  return (
    <div role="status" aria-live="polite" className={cn("rounded-2xl border bg-card/60 p-4", className)}>
      <div className="flex items-center gap-3">
        <Waveform bars={14} active={!done} className="h-8 w-24 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {done ? "Completed successfully" : `${STAGES[currentIdx]?.label ?? "Working"}...`}
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
            <div
              className={cn(
                "h-full rounded-full bg-gradient-primary",
                done ? "w-full" : "animate-pulse-soft w-1/3",
              )}
            />
          </div>
        </div>
      </div>
      <ol className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
        {STAGES.map((s, i) => {
          const state = done || i < currentIdx ? "done" : i === currentIdx ? "active" : "todo";
          return (
            <li
              key={s.id}
              className={cn(
                "flex items-center gap-1.5 text-xs",
                state === "done" && "text-success",
                state === "active" && "font-semibold text-primary",
                state === "todo" && "text-muted-foreground",
              )}
            >
              {state === "done" ? (
                <Check className="h-3 w-3" />
              ) : state === "active" ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <span className="h-3 w-3 rounded-full border" />
              )}
              {s.label}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

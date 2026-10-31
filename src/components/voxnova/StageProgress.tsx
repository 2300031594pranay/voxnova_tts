import { Check, AudioLines } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { Waveform } from "@/components/tespa/Waveform";

export type Stage = "detecting" | "translating" | "analyzing" | "voice" | "speaking" | "processing" | "done";

// Detection, translation, and emotion come from one bundled operation (or
// parallel FastAPI requests). Never pretend they complete sequentially.
const GROUPS = [
  { ids: ["detecting", "translating", "analyzing"], label: "Detecting language · Translating text · Analyzing emotion" },
  { ids: ["voice", "speaking", "processing"], label: "Preparing voice · Generating speech" },
  { ids: ["done"], label: "Audio Ready" },
];

export function StageProgress({ stage, className }: { stage: Stage | ""; className?: string }) {
  if (!stage) return null;
  const current = GROUPS.findIndex((group) => group.ids.includes(stage));
  return <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} role="status" aria-live="polite" className={cn("stage-timeline border-t pt-4", className)}>
    <ol className="space-y-3">
      {GROUPS.map((group, i) => <li key={group.label} className={cn("relative flex items-center gap-3 text-xs", i < current || stage === "done" ? "text-success" : i === current ? "text-primary" : "text-muted-foreground")}>
        <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full border", i === current && "shadow-glow")}>
          {i < current || stage === "done" ? <Check className="h-3.5 w-3.5" /> : i === current ? <Waveform bars={4} className="h-3 w-3" /> : <AudioLines className="h-3 w-3" />}
        </span>
        <span>{group.label}</span>
      </li>)}
    </ol>
  </motion.div>;
}
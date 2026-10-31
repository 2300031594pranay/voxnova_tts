import { Brain } from "lucide-react";
import { Panel, Stat } from "./ui";
import type { Analysis } from "@/lib/speech.functions";
import { motion } from "motion/react";
import { emotionMotion } from "@/lib/emotion-motion";

export function EmotionPanel({ analysis, targetLang }: { analysis: Analysis | null; targetLang: string }) {
  const pct = analysis ? Math.round(analysis.emotionConfidence * 100) : 0;
  return (
    <Panel title="Emotion Intelligence" icon={<Brain className="h-4 w-4" />}>
      <div className="grid grid-cols-2 gap-3">
        <Stat
          label="Detected language"
          value={analysis ? `${analysis.detectedLanguage} (${Math.round(analysis.languageConfidence * 100)}%)` : "—"}
        />
        <Stat label="Output language" value={targetLang} />
        <Stat label="Detected emotion" value={analysis?.emotion ?? "—"} />
        <Stat label="Emotion category" value={analysis?.emotionCategory ?? "—"} />
      </div>
      {analysis ? (
        <>
          <div className="emotion-signal mt-4" data-emotion={emotionMotion(analysis.emotion)} aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => <span key={i} style={{ animationDelay: `${i * 0.055}s`, height: `${20 + Math.abs(Math.sin(i * 0.65)) * 70}%` }} />)}
          </div>
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs text-muted-foreground">
              <span>Emotion confidence</span>
              <span aria-live="polite">{pct}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Emotion confidence">
              <motion.div className="h-2 rounded-full bg-gradient-primary" initial={{ width: 0 }} animate={{ width: `${pct}%` }} />
            </div>
          </div>
          <div className="mt-4">
            <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Prosody for speech</div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(analysis.prosody).map(([k, v]) => (
                <span key={k} className="rounded-full border bg-background/60 px-2.5 py-1 text-xs">
                  <span className="font-semibold capitalize">{k}:</span> {v}
                </span>
              ))}
            </div>
          </div>
        </>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">Generate speech to see the emotion analysis.</p>
      )}
    </Panel>
  );
}

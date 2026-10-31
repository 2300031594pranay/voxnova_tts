import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Brain, Languages, Pencil, RefreshCw, Sparkles, Volume2, X, FileText } from "lucide-react";
import { SiteHeader } from "@/components/tespa/SiteHeader";
import { Waveform } from "@/components/tespa/Waveform";
import { AudioPlayer } from "@/components/tespa/AudioPlayer";
import { VoicePanel } from "@/components/tespa/VoicePanel";
import { Btn, Panel, Stat } from "@/components/tespa/ui";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VOXNOVA — Next-Generation Intelligent Speech System" },
      { name: "description", content: "VOXNOVA, the Voice Experience and Language Intelligence Assistant, transforms text into expressive multilingual speech in English, Telugu and Hindi." },
      { property: "og:title", content: "VOXNOVA — Give Your Words a Voice" },
      { property: "og:description", content: "AI-powered expressive multilingual text-to-speech for enhanced digital accessibility." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const LANGS = ["English", "Telugu", "Hindi"] as const;
const MAX = 5000;

function Index() {
  const [text, setText] = useState("");
  const [lang, setLang] = useState<(typeof LANGS)[number]>("English");
  const [translation, setTranslation] = useState("");
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");
  const [audio] = useState<string | null>(null);

  const generate = () =>
    setNotice("The speech engine isn't connected yet. Language detection, translation, emotion analysis and voice generation will be switched on in the next step.");

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <section className="grid items-center gap-8 py-12 sm:py-16 lg:grid-cols-2">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" /> English · తెలుగు · हिन्दी
            </span>
            <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
              Give Your Words <span className="text-gradient">a Voice</span>
            </h1>
            <p className="mt-4 max-w-lg text-lg text-muted-foreground">
              VOXNOVA — Voice Experience and Language Intelligence Assistant. A Next-Generation Intelligent Speech System that transforms text into expressive multilingual speech with intelligent translation and personalized voices.
            </p>
          </div>
          <div className="glass-card animate-rise p-8">
            <Waveform bars={36} className="h-40" />
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            <Panel title="Text-to-Speech Workspace" icon={<FileText className="h-4 w-4" />}>
              <label htmlFor="tts-input" className="sr-only">Text input</label>
              <textarea
                id="tts-input" value={text} maxLength={MAX} rows={8}
                onChange={(e) => setText(e.target.value)}
                placeholder="Enter or paste your text here..."
                className="w-full resize-y rounded-xl border bg-background/70 p-4 text-base outline-none transition focus:ring-2 focus:ring-ring"
              />
              <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                <span aria-live="polite">{text.length} / {MAX} characters</span>
                <Btn variant="ghost" className="px-2 py-1" onClick={() => setText("")} disabled={!text}><X className="h-3.5 w-3.5" />Clear</Btn>
              </div>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                <label className="flex-1 text-sm font-medium">
                  Output Language
                  <select
                    value={lang} onChange={(e) => setLang(e.target.value as typeof lang)}
                    className="mt-1.5 w-full rounded-xl border bg-background/70 px-3 py-2.5 outline-none focus:ring-2 focus:ring-ring"
                  >
                    {LANGS.map((l) => <option key={l}>{l}</option>)}
                  </select>
                </label>
                <Btn variant="primary" className="py-3 sm:px-6" disabled={!text.trim()} onClick={generate}>
                  <Volume2 className="h-4 w-4" />Generate Speech
                </Btn>
              </div>
              {notice && <p role="status" className="mt-4 rounded-xl bg-accent/60 p-3 text-sm text-accent-foreground">{notice}</p>}
            </Panel>

            <Panel title="Translation Preview" icon={<Languages className="h-4 w-4" />}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Original</div>
                  <div className="min-h-24 whitespace-pre-wrap rounded-xl border bg-background/60 p-3 text-sm">{text || <span className="text-muted-foreground">Your text appears here.</span>}</div>
                </div>
                <div>
                  <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Translated ({lang})</div>
                  {editing ? (
                    <textarea value={translation} onChange={(e) => setTranslation(e.target.value)} aria-label="Edit translation"
                      className="min-h-24 w-full rounded-xl border bg-background/70 p-3 text-sm outline-none focus:ring-2 focus:ring-ring" />
                  ) : (
                    <div className="min-h-24 whitespace-pre-wrap rounded-xl border bg-background/60 p-3 text-sm">{translation || <span className="text-muted-foreground">Translation will appear here.</span>}</div>
                  )}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Btn onClick={() => setEditing((e) => !e)} disabled={!translation && !editing}><Pencil className="h-4 w-4" />{editing ? "Done editing" : "Edit Translation"}</Btn>
                <Btn disabled={!text.trim()} onClick={generate}><RefreshCw className="h-4 w-4" />Regenerate Translation</Btn>
              </div>
            </Panel>
          </div>

          <div className="space-y-6 lg:col-span-2">
            <Panel title="Analysis" icon={<Brain className="h-4 w-4" />}>
              <div className="grid grid-cols-2 gap-3">
                <Stat label="Detected input language" value="—" />
                <Stat label="Output language" value={lang} />
                <Stat label="Detected emotion" value="—" />
                <Stat label="Emotion confidence" value="—" />
                <Stat label="Language confidence" value="—" />
              </div>
            </Panel>
            <Panel title="Audio Output" icon={<Volume2 className="h-4 w-4" />}>
              <AudioPlayer src={audio} onRegenerate={generate} />
            </Panel>
            <VoicePanel />
          </div>
        </div>
      </main>
    </div>
  );
}

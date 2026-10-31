import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Copy, Check, Languages, Loader2, Pencil, RefreshCw, Sparkles, Volume2, X, FileText, Upload } from "lucide-react";
import { SiteHeader } from "@/components/tespa/SiteHeader";
import { Waveform } from "@/components/tespa/Waveform";
import { AudioPlayer } from "@/components/tespa/AudioPlayer";
import { VoicePanel } from "@/components/tespa/VoicePanel";
import { EmotionPanel } from "@/components/tespa/EmotionPanel";
import { Btn, Panel } from "@/components/tespa/ui";
import { analyzeText, synthesizeSpeech, type Analysis } from "@/lib/speech.functions";
import { analyze, synthesize } from "@/lib/speech-service";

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
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [translation, setTranslation] = useState("");
  const [editing, setEditing] = useState(false);
  const [audio, setAudio] = useState<string | null>(null);
  const [stage, setStage] = useState<"" | "analyzing" | "speaking">("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const analyzeFn = useServerFn(analyzeText);
  const synthFn = useServerFn(synthesizeSpeech);

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const busy = stage !== "";

  const handleFile = async (f: File) => {
    setError("");
    try {
      const name = f.name.toLowerCase();
      let content = "";
      if (name.endsWith(".docx")) {
        const { extractRawText } = await import("mammoth/mammoth.browser");
        content = (await extractRawText({ arrayBuffer: await f.arrayBuffer() })).value;
      } else if (name.endsWith(".txt") || f.type.startsWith("text/")) {
        content = await f.text();
      } else {
        setError("Only .txt and .docx files are supported.");
        return;
      }
      content = content.trim();
      if (!content) {
        setError("That file didn't contain any readable text.");
        return;
      }
      setText(content.slice(0, MAX));
      if (content.length > MAX) setError(`The file was longer than ${MAX} characters; the extra text was removed.`);
    } catch {
      setError("Couldn't read that file. Please try a different one.");
    }
  };

  const runAnalysis = async (): Promise<Analysis | null> => {
    const trimmed = text.trim();
    if (!trimmed) {
      setError("Please enter some text first.");
      return null;
    }
    setError("");
    setStage("analyzing");
    try {
      const a = await analyze(trimmed, lang, analyzeFn);
      setAnalysis(a);
      setTranslation(a.translation);
      setEditing(false);
      return a;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed. Please try again.");
      return null;
    } finally {
      setStage("");
    }
  };

  const generate = async () => {
    const a = await runAnalysis();
    if (!a) return;
    const speakText = a.translation.trim() || text.trim();
    setStage("speaking");
    try {
      const url = await synthesize(speakText, undefined, synthFn);
      setAudio(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Speech generation failed. Please try again.");
    } finally {
      setStage("");
    }
  };

  const copyTranslation = async () => {
    if (!translation) return;
    await navigator.clipboard.writeText(translation);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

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
                placeholder="Enter or paste your text here... (English, Telugu, Hindi, or mixed)"
                className="w-full resize-y rounded-xl border bg-background/70 p-4 text-base outline-none transition focus:ring-2 focus:ring-ring"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span aria-live="polite">{words} words · {text.length} / {MAX} characters</span>
                <div className="flex gap-1">
                  <input
                    ref={fileRef} type="file" accept=".txt,.docx,text/plain" className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleFile(f); e.target.value = ""; }}
                  />
                  <Btn variant="ghost" className="px-2 py-1" onClick={() => fileRef.current?.click()} disabled={busy}>
                    <Upload className="h-3.5 w-3.5" />Upload .txt / .docx
                  </Btn>
                  <Btn variant="ghost" className="px-2 py-1" onClick={() => setText("")} disabled={!text || busy}>
                    <X className="h-3.5 w-3.5" />Clear
                  </Btn>
                </div>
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
                <Btn variant="primary" className="py-3 sm:px-6" disabled={!text.trim() || busy} onClick={generate}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}
                  {stage === "analyzing" ? "Analyzing..." : stage === "speaking" ? "Generating speech..." : "Generate Speech"}
                </Btn>
              </div>
              {error && <p role="alert" className="mt-4 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
            </Panel>

            <Panel title="Translation Preview" icon={<Languages className="h-4 w-4" />}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Original{analysis ? ` (${analysis.detectedLanguage})` : ""}
                  </div>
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
                <Btn onClick={() => setEditing((e) => !e)} disabled={(!translation && !editing) || busy}><Pencil className="h-4 w-4" />{editing ? "Done editing" : "Edit Translation"}</Btn>
                <Btn onClick={copyTranslation} disabled={!translation || busy}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? "Copied" : "Copy"}
                </Btn>
                <Btn disabled={!text.trim() || busy} onClick={runAnalysis}>
                  {stage === "analyzing" ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}Regenerate Translation
                </Btn>
              </div>
            </Panel>
          </div>

          <div className="space-y-6 lg:col-span-2">
            <EmotionPanel analysis={analysis} targetLang={lang} />
            <Panel title="Audio Output" icon={<Volume2 className="h-4 w-4" />}>
              <AudioPlayer src={audio} onRegenerate={generate} busy={busy} />
            </Panel>
            <VoicePanel />
          </div>
        </div>
      </main>
    </div>
  );
}

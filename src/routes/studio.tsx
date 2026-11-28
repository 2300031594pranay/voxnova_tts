import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Copy, Check, Languages, Loader2, Pencil, RefreshCw, Sparkles, Volume2, X, FileText, Upload, ClipboardPaste } from "lucide-react";
import { StudioAudioPlayer } from "@/components/voxnova/StudioAudioPlayer";
import { isBackendConfigured } from "@/lib/api";
import { VoicePanel } from "@/components/tespa/VoicePanel";
import { EmotionPanel } from "@/components/tespa/EmotionPanel";
import { Btn, Panel } from "@/components/tespa/ui";
import { ShimmerButton } from "@/components/voxnova/ShimmerButton";
import { StageProgress, type Stage } from "@/components/voxnova/StageProgress";
import { analyzeText, synthesizeSpeech, type Analysis } from "@/lib/speech.functions";
import { analyze, synthesize } from "@/lib/speech-service";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { Waveform } from "@/components/tespa/Waveform";
import { getVoiceChoice } from "@/lib/theme";

export const Route = createFileRoute("/studio")({
  head: () => ({
    meta: [
      { title: "Speech Studio — VOXNOVA" },
      { name: "description", content: "Transform text into expressive multilingual speech with intelligent translation, emotion analysis and personalized voices." },
      { property: "og:title", content: "VOXNOVA Speech Studio" },
      { property: "og:description", content: "Expressive multilingual text-to-speech in English, Telugu and Hindi." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Studio,
});

const LANGS = ["English", "Telugu", "Hindi"] as const;
const MAX = 5000;

function Studio() {
  const [text, setText] = useState("");
  const [lang, setLang] = useState<(typeof LANGS)[number]>("English");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [translation, setTranslation] = useState("");
  const [editing, setEditing] = useState(false);
  const [audio, setAudio] = useState<string | null>(null);
  const [audioMetadata, setAudioMetadata] = useState<{ language: string; emotion: string; voice: string } | null>(null);
  const [stage, setStage] = useState<Stage | "">("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const audioUrlRef = useRef<string | null>(null);
  const analyzeFn = useServerFn(analyzeText);
  const synthFn = useServerFn(synthesizeSpeech);

  useEffect(() => () => {
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
  }, []);

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const busy = stage !== "" && stage !== "done";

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
      toast.success(`Loaded ${f.name}`);
      if (content.length > MAX) setError(`The file was longer than ${MAX} characters; the extra text was removed.`);
    } catch {
      setError("Couldn't read that file. Please try a different one.");
    }
  };

  const pasteFromClipboard = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip.trim()) {
        toast.error("Clipboard is empty.");
        return;
      }
      setText(clip.trim().slice(0, MAX));
    } catch {
      toast.error("Couldn't read the clipboard. Paste with Ctrl+V instead.");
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
      const voiceChoice = getVoiceChoice();
      const voiceId = voiceChoice.mode === "personal" ? voiceChoice.voiceId : "default";
      const voiceName = voiceChoice.mode === "personal" ? voiceChoice.name : "Default AI Voice";
      const url = await synthesize(speakText, voiceId, synthFn, text.trim(), lang, a.emotion, voiceName);
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = url;
      setAudio(url);
      setAudioMetadata({ language: lang, emotion: a.emotion, voice: isBackendConfigured() ? "Backend default" : "Sarah" });
      setStage("done");
      toast.success("Speech generated successfully.");
      setTimeout(() => setStage((s) => (s === "done" ? "" : s)), 2500);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Speech generation failed. Please try again.");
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
    <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <section className="flex flex-wrap items-end justify-between gap-4 py-10">
        <div className="animate-rise">
          <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" /> English · తెలుగు · हिन्दी
          </span>
          <h1 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl">
            Speech <span className="text-gradient">Studio</span>
          </h1>
          <p className="mt-2 max-w-lg text-muted-foreground">
            Write or upload text, and VOXNOVA translates it, reads its emotion and speaks it aloud.
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Panel title="Text-to-Speech Workspace" icon={<FileText className="h-4 w-4" />}>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) void handleFile(f);
              }}
              className={cn("rounded-xl transition", dragging && "ring-2 ring-primary ring-offset-2 ring-offset-background")}
            >
              <label htmlFor="tts-input" className="sr-only">Text input</label>
              <textarea
                id="tts-input" value={text} maxLength={MAX} rows={8}
                onChange={(e) => setText(e.target.value)}
                placeholder="Enter or paste your text here, or drop a .txt / .docx file... (English, Telugu, Hindi, or mixed)"
                className="w-full resize-y rounded-xl border bg-background/70 p-4 text-base outline-none transition focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span aria-live="polite">{words} words · {text.length} / {MAX} characters</span>
              <div className="flex flex-wrap gap-1">
                <input
                  ref={fileRef} type="file" accept=".txt,.docx,text/plain" className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleFile(f); e.target.value = ""; }}
                />
                <Btn variant="ghost" className="px-2 py-1" onClick={() => fileRef.current?.click()} disabled={busy}>
                  <Upload className="h-3.5 w-3.5" />Upload .txt / .docx
                </Btn>
                <Btn variant="ghost" className="px-2 py-1" onClick={pasteFromClipboard} disabled={busy}>
                  <ClipboardPaste className="h-3.5 w-3.5" />Paste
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
              <ShimmerButton disabled={!text.trim() || busy} onClick={generate} aria-label="Generate speech">
                {busy ? <Waveform bars={5} className="h-5 w-5" /> : stage === "done" ? <Check className="h-4 w-4 animate-rise" /> : <Volume2 className="h-4 w-4" />}
                {stage === "speaking" ? "Generating speech..." : stage === "done" ? "Audio Ready" : stage ? "Analyzing..." : "Generate Speech"}
              </ShimmerButton>
            </div>
            {stage && <StageProgress stage={stage} className="mt-4" />}
            {error && <p role="alert" className="mt-4 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          </Panel>

          <Panel title="Translation Preview" icon={<Languages className="h-4 w-4" />}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Original
                  {analysis && <span className="rounded-full bg-secondary px-2 py-0.5 normal-case text-secondary-foreground">{analysis.detectedLanguage}</span>}
                </div>
                <div className="min-h-24 whitespace-pre-wrap rounded-xl border bg-background/60 p-3 text-sm">{text || <span className="text-muted-foreground">Your text appears here.</span>}</div>
              </div>
              <div>
                <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Translated
                  <motion.span key={lang} initial={{ opacity: 0.5 }} animate={{ opacity: 1 }} className="rounded-full bg-primary/15 px-2 py-0.5 normal-case text-primary">{lang}</motion.span>
                </div>
                {editing ? (
                  <textarea value={translation} onChange={(e) => setTranslation(e.target.value)} aria-label="Edit translation"
                    className="min-h-24 w-full rounded-xl border bg-background/70 p-3 text-sm outline-none focus:ring-2 focus:ring-ring" />
                ) : (
                  <motion.div key={translation} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-24 whitespace-pre-wrap rounded-xl border bg-background/60 p-3 text-sm">{translation || <span className="text-muted-foreground">Translation will appear here.</span>}</motion.div>
                )}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Btn onClick={() => setEditing((e) => !e)} disabled={(!translation && !editing) || busy}><Pencil className="h-4 w-4" />{editing ? "Done editing" : "Edit Translation"}</Btn>
              <Btn onClick={copyTranslation} disabled={!translation || busy}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? "Copied" : "Copy"}
              </Btn>
              <Btn disabled={!text.trim() || busy} onClick={runAnalysis}>
                {busy && stage !== "speaking" ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}Regenerate Translation
              </Btn>
            </div>
          </Panel>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <EmotionPanel analysis={analysis} targetLang={lang} />
          <StudioAudioPlayer src={audio} stage={stage} language={audioMetadata?.language} emotion={audioMetadata?.emotion} voice={audioMetadata?.voice} onRegenerate={generate} />
          <VoicePanel />
        </div>
      </div>
    </div>
  );
}

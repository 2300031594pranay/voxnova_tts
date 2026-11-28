import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Download, FileText, Loader2, Pause, Play, Upload, X } from "lucide-react";
import { Btn, Panel } from "@/components/tespa/ui";
import { EmptyState } from "@/components/voxnova/EmptyState";
import { synthesizeSpeech } from "@/lib/speech.functions";
import { synthesize } from "@/lib/speech-service";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/documents")({
  head: () => ({
    meta: [
      { title: "Document Reading — VOXNOVA" },
      { name: "description", content: "Upload TXT or DOCX documents and listen to them read aloud, paragraph by paragraph." },
      { property: "og:title", content: "Document Reading — VOXNOVA" },
      { property: "og:description", content: "Long-document listening with paragraph navigation and audio download." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Documents,
});

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n{2,}|\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function Documents() {
  const [docName, setDocName] = useState("");
  const [paragraphs, setParagraphs] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [audio, setAudio] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const synthFn = useServerFn(synthesizeSpeech);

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
      const paras = splitParagraphs(content);
      if (!paras.length) {
        setError("That file didn't contain any readable text.");
        return;
      }
      setDocName(f.name);
      setParagraphs(paras);
      setIndex(0);
      setAudio({});
      setPlaying(false);
      toast.success(`Loaded ${f.name} — ${paras.length} paragraph${paras.length === 1 ? "" : "s"}.`);
    } catch {
      setError("Couldn't read that file. Please try a different one.");
    }
  };

  const ensureAudio = async (i: number): Promise<string | null> => {
    if (audio[i]) return audio[i];
    setLoading(true);
    setError("");
    try {
      const url = await synthesize(paragraphs[i] ?? "", undefined, synthFn, undefined, "English");
      setAudio((prev) => ({ ...prev, [i]: url }));
      return url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't generate audio for this paragraph.");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const play = async (i: number) => {
    const url = await ensureAudio(i);
    if (!url || !audioRef.current) return;
    if (audioRef.current.src !== url) audioRef.current.src = url;
    await audioRef.current.play();
  };

  const togglePlay = () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      a.pause();
    } else {
      void play(index);
    }
  };

  const goTo = async (i: number) => {
    const clamped = Math.min(paragraphs.length - 1, Math.max(0, i));
    setIndex(clamped);
    if (playing) await play(clamped);
  };

  const clear = () => {
    audioRef.current?.pause();
    setDocName("");
    setParagraphs([]);
    setAudio({});
    setIndex(0);
    setPlaying(false);
  };

  const current = paragraphs[index];
  const progress = paragraphs.length ? ((index + 1) / paragraphs.length) * 100 : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 pb-20 sm:px-6">
      <header className="py-10">
        <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-primary">
          <FileText className="h-3.5 w-3.5" /> Long-form listening
        </span>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Document <span className="text-gradient">Reading</span></h1>
        <p className="mt-2 max-w-lg text-muted-foreground">
          Upload a TXT or DOCX document and listen to it paragraph by paragraph, with full navigation and download.
        </p>
      </header>

      <audio
        ref={audioRef}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          if (index < paragraphs.length - 1) void goTo(index + 1).then(() => play(index + 1));
        }}
      />

      {!paragraphs.length ? (
        <EmptyState
          icon={<Upload className="h-5 w-5" />}
          title="Upload a document to begin"
          description="TXT and DOCX files are supported. The document is split into paragraphs so you can move through it at your own pace."
          action={
            <>
              <input
                ref={fileRef} type="file" accept=".txt,.docx,text/plain" className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleFile(f); e.target.value = ""; }}
              />
              <Btn variant="primary" onClick={() => fileRef.current?.click()}>
                <Upload className="h-4 w-4" /> Choose .txt or .docx
              </Btn>
            </>
          }
        />
      ) : (
        <div className="space-y-6">
          <Panel
            title={docName}
            icon={<FileText className="h-4 w-4" />}
            action={
              <Btn variant="ghost" className="px-2 py-1" onClick={clear}>
                <X className="h-3.5 w-3.5" /> Close document
              </Btn>
            }
          >
            <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
              <span aria-live="polite">Paragraph {index + 1} of {paragraphs.length}</span>
              <span>{Math.round(progress)}% through</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label="Reading progress">
              <div className="h-full rounded-full bg-gradient-primary transition-all" style={{ width: `${progress}%` }} />
            </div>

            <p className="mt-5 min-h-28 whitespace-pre-wrap rounded-xl border bg-background/60 p-4 text-base leading-relaxed">
              {current}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Btn onClick={() => void goTo(index - 1)} disabled={index === 0 || loading}>
                <ArrowLeft className="h-4 w-4" /> Previous
              </Btn>
              <Btn variant="primary" onClick={togglePlay} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {loading ? "Preparing audio..." : playing ? "Pause" : audio[index] ? "Resume" : "Read aloud"}
              </Btn>
              <Btn onClick={() => void goTo(index + 1)} disabled={index >= paragraphs.length - 1 || loading}>
                Next <ArrowRight className="h-4 w-4" />
              </Btn>
              {audio[index] && (
                <a
                  href={audio[index]} download={`voxnova-${docName.replace(/\.[^.]+$/, "")}-p${index + 1}.mp3`}
                  className="inline-flex items-center gap-2 rounded-xl border bg-card px-4 py-2 text-sm font-semibold hover:bg-secondary"
                >
                  <Download className="h-4 w-4" /> Download MP3
                </a>
              )}
            </div>
            {error && <p role="alert" className="mt-4 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          </Panel>

          <Panel title="All paragraphs" icon={<FileText className="h-4 w-4" />}>
            <ol className="space-y-2">
              {paragraphs.map((p, i) => (
                <li key={i}>
                  <button
                    onClick={() => void goTo(i)}
                    className={cn(
                      "w-full rounded-xl border p-3 text-left text-sm transition hover:bg-secondary",
                      i === index && "border-primary bg-secondary",
                    )}
                    aria-current={i === index}
                  >
                    <span className="mr-2 font-semibold text-primary">{i + 1}.</span>
                    <span className="text-muted-foreground">{p.length > 120 ? `${p.slice(0, 120)}…` : p}</span>
                  </button>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      )}
    </div>
  );
}

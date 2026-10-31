import { useEffect, useRef, useState } from "react";
import { Mic, Square, Upload, Trash2, UserRound, ShieldCheck } from "lucide-react";
import { Btn, Panel } from "./ui";
import { cn } from "@/lib/utils";
import { api, isBackendConfigured } from "@/lib/api";
import { getVoiceChoice, setVoiceChoice } from "@/lib/theme";

export function VoicePanel() {
  const [mode, setMode] = useState<"default" | "personal">("default");
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null);
  const [voiceName, setVoiceName] = useState("");
  const [recording, setRecording] = useState(false);
  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState("");
  const [status, setStatus] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<MediaRecorder | null>(null);

  // Restore the saved choice so Studio, Voices and Dashboard stay in sync.
  useEffect(() => {
    const saved = getVoiceChoice();
    setMode(saved.mode);
    if (saved.name) setVoiceName(saved.name);
  }, []);

  useEffect(() => {
    setVoiceChoice(voiceName ? { mode, name: voiceName } : { mode });
  }, [mode, voiceName]);

  // Send the voice sample to the FastAPI backend when one is connected.
  const syncVoice = async (kind: "upload" | "record", blob: Blob, name: string) => {
    if (!isBackendConfigured()) return;
    setStatus("Saving voice to the backend...");
    try {
      if (kind === "upload") {
        await api.uploadVoice(blob instanceof File ? blob : new File([blob], name));
      } else {
        await api.recordVoice(blob, "recording.webm");
      }
      setStatus("Voice saved to the backend.");
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Couldn't save the voice to the backend.");
    }
  };

  const setVoice = (blob: Blob, name: string) => {
    if (voiceUrl) URL.revokeObjectURL(voiceUrl);
    setVoiceUrl(URL.createObjectURL(blob));
    setVoiceName(name);
  };

  const startRec = async () => {
    setErr("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: rec.mimeType });
        setVoice(blob, "Recorded voice");
        void syncVoice("record", blob, "recording.webm");
      };
      rec.start(); recRef.current = rec; setRecording(true);
    } catch {
      setErr("Microphone access was denied or is unavailable.");
    }
  };
  const stopRec = () => { recRef.current?.stop(); setRecording(false); };
  const remove = () => { if (voiceUrl) URL.revokeObjectURL(voiceUrl); setVoiceUrl(null); setVoiceName(""); setConsent(false); setMode("default"); };

  const personalActive = mode === "personal" && !!voiceUrl && consent;

  return (
    <Panel
      title="Favorite Voice" icon={<UserRound className="h-4 w-4" />}
      action={
        <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", personalActive ? "bg-success/15 text-success" : "bg-secondary text-muted-foreground")}>
          {personalActive ? "Personal voice active" : "Default voice active"}
        </span>
      }
    >
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Voice choice">
        {(["default", "personal"] as const).map((m) => (
          <button
            key={m} role="radio" aria-checked={mode === m} onClick={() => setMode(m)}
            className={cn("rounded-xl border p-3 text-left text-sm transition-all", mode === m ? "border-primary bg-secondary shadow-glow" : "bg-background/60 hover:bg-secondary")}
          >
            <div className="font-semibold">{m === "default" ? "Default voice" : "My voice"}</div>
            <div className="text-xs text-muted-foreground">{m === "default" ? "Natural studio voice" : "Upload or record a sample"}</div>
          </button>
        ))}
      </div>

      {mode === "personal" && (
        <div className="mt-4 space-y-3">
          <input ref={fileRef} type="file" accept="audio/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setVoice(f, f.name); void syncVoice("upload", f, f.name); } e.target.value = ""; }} />
          <div className="flex flex-wrap gap-2">
            <Btn onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" />{voiceUrl ? "Replace voice" : "Upload my voice"}</Btn>
            {recording
              ? <Btn variant="danger" onClick={stopRec}><Square className="h-4 w-4" />Stop recording</Btn>
              : <Btn onClick={startRec}><Mic className="h-4 w-4" />Record my voice</Btn>}
            {voiceUrl && <Btn variant="danger" onClick={remove}><Trash2 className="h-4 w-4" />Remove</Btn>}
          </div>
          {err && <p className="text-sm text-destructive">{err}</p>}
          {status && <p role="status" className="text-sm text-muted-foreground">{status}</p>}
          {voiceUrl && (
            <div className="rounded-xl border bg-background/60 p-3">
              <div className="mb-2 text-xs text-muted-foreground">Preview: {voiceName}</div>
              <audio controls src={voiceUrl} className="w-full" />
            </div>
          )}
          <label className="flex items-start gap-2 rounded-xl bg-accent/60 p-3 text-xs text-accent-foreground">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-primary" />
            <span className="flex gap-1.5">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              I confirm this is my own voice or I have explicit permission from the speaker to use it for speech generation.
            </span>
          </label>
        </div>
      )}
    </Panel>
  );
}

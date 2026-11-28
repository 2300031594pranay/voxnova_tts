import { useEffect, useRef, useState } from "react";
import { Mic, Square, Upload, Trash2, UserRound, ShieldCheck, X } from "lucide-react";
import { Btn, Panel } from "./ui";
import { cn } from "@/lib/utils";
import { api, isBackendConfigured } from "@/lib/api";
import { getVoiceChoice, setVoiceChoice } from "@/lib/theme";
import { LiveAudioSignal } from "@/components/voxnova/LiveAudioSignal";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";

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
  const streamRef = useRef<MediaStream | null>(null);
  const cancelledRef = useRef(false);
  const startedRef = useRef(0);
  const [seconds, setSeconds] = useState(0);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [voices, setVoices] = useState<import("@/lib/api").VoiceInfo[]>([]);
  const [activeVoiceId, setActiveVoiceId] = useState("default");
  const [pendingRecording, setPendingRecording] = useState<Blob | null>(null);
  const [uploading, setUploading] = useState(false);

  const refreshVoices = async () => {
    if (!isBackendConfigured()) return;
    try {
      const available = await api.listVoices();
      setVoices(available);
      const choice = getVoiceChoice();
      if (choice.voiceId && choice.voiceId !== "default" && !available.some((voice) => voice.voice_id === choice.voiceId)) {
        setMode("default");
        setVoiceChoice({ mode: "default" });
        setActiveVoiceId("default");
        setStatus("The saved voice was unavailable. Default AI Voice is active.");
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't load saved voices.");
    }
  };

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => setSeconds(Math.floor((performance.now() - startedRef.current) / 1000)), 250);
    return () => clearInterval(timer);
  }, [recording]);
  useEffect(() => () => {
    cancelledRef.current = true;
    if (recRef.current?.state === "recording") recRef.current.stop();
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  // Restore the saved choice so Studio, Voices and Dashboard stay in sync.
  useEffect(() => {
    const saved = getVoiceChoice();
    setMode(saved.mode);
    if (saved.name) setVoiceName(saved.name);
    setActiveVoiceId(saved.voiceId ?? "default");
    void refreshVoices();
  }, []);

  useEffect(() => {
    setVoiceChoice({
      mode,
      name: voiceName || undefined,
      voiceId: mode === "default" ? "default" : activeVoiceId,
    });
  }, [mode, voiceName, activeVoiceId]);

  // Send the voice sample to the FastAPI backend when one is connected.
  const syncVoice = async (kind: "upload" | "record", blob: Blob, name: string) => {
    if (!isBackendConfigured()) return;
    setStatus("Saving voice to the backend...");
    try {
      const saved = kind === "upload"
        ? await api.uploadVoice(blob instanceof File ? blob : new File([blob], name, { type: "audio/wav" }))
        : await api.recordVoice(blob, blob.type.includes("wav") ? "recording.wav" : "recording.webm");
      setActiveVoiceId(saved.voice_id);
      setVoiceName(saved.name);
      await refreshVoices();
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
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setErr("Voice recording is not supported by this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setStream(stream);
      cancelledRef.current = false;
      startedRef.current = performance.now();
      setSeconds(0);
      const preferredType = ["audio/wav", "audio/webm;codecs=opus", "audio/webm"].find((type) => MediaRecorder.isTypeSupported(type));
      const rec = new MediaRecorder(stream, preferredType ? { mimeType: preferredType } : undefined);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setStream(null);
        if (cancelledRef.current) return;
        const blob = new Blob(chunks, { type: rec.mimeType });
        setVoice(blob, "Recorded voice");
        setPendingRecording(blob);
      };
      rec.start(); recRef.current = rec; setRecording(true);
    } catch {
      setErr("Microphone access was denied or is unavailable.");
    }
  };
  const stopRec = () => { if (recRef.current?.state === "recording") recRef.current.stop(); setRecording(false); };
  const cancelRec = () => { cancelledRef.current = true; stopRec(); };
  const remove = () => { if (voiceUrl) URL.revokeObjectURL(voiceUrl); setVoiceUrl(null); setVoiceName(""); setPendingRecording(null); setConsent(false); setMode("default"); setActiveVoiceId("default"); };
  const saveRecording = () => {
    if (!pendingRecording) return;
    void syncVoice("record", pendingRecording, "Recorded voice");
  };
  const selectVoice = (voiceId: string, name: string) => {
    setMode("personal");
    setActiveVoiceId(voiceId);
    setVoiceName(name);
    setConsent(true);
    setStatus(`${name} selected.`);
  };
  const deleteVoice = async (voiceId: string) => {
    if (!isBackendConfigured()) return;
    try {
      await api.deleteVoice(voiceId);
      if (activeVoiceId === voiceId) remove();
      await refreshVoices();
      setStatus("Custom voice deleted.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't delete the custom voice.");
    }
  };

  const personalActive = mode === "personal" && !!voiceUrl && consent;

  return (
    <Panel
      title="Favorite Voice" icon={<UserRound className="h-4 w-4" />}
      action={
        <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", personalActive ? "bg-success/15 text-success" : "bg-secondary text-muted-foreground")}>
          {personalActive ? `${voiceName || "Personal voice"} active` : "Default AI Voice active"}
        </span>
      }
    >
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Voice choice">
        {(["default", "personal"] as const).map((m) => (
          <Button variant="ghost" disabled={recording}
            key={m} role="radio" aria-checked={mode === m} onClick={() => setMode(m)}
            className={cn("block h-auto whitespace-normal rounded-xl border p-3 text-left text-sm transition-all", mode === m ? "border-primary bg-secondary shadow-glow" : "bg-background/60 hover:bg-secondary")}
          >
            <div className="font-semibold">{m === "default" ? "Default voice" : "My voice"}</div>
            <div className="text-xs text-muted-foreground">{m === "default" ? "Default AI Voice • XTTS reference" : "Upload or record a sample"}</div>
          </Button>
        ))}
      </div>

      {mode === "personal" && (
        <div className="mt-4 space-y-3">
          <input ref={fileRef} type="file" accept=".wav,audio/wav" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setUploading(true); setErr(""); setVoice(f, f.name); void syncVoice("upload", f, f.name).finally(() => setUploading(false)); } e.target.value = ""; }} />
          <div className="flex flex-wrap gap-2">
            <Btn disabled={recording} onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" />{voiceUrl ? "Replace voice" : "Upload my voice"}</Btn>
            {recording
              ? <Btn variant="danger" onClick={stopRec}><Square className="h-4 w-4" />Stop recording</Btn>
              : <Btn onClick={startRec}><Mic className="h-4 w-4" />Record my voice</Btn>}
            {recording && <Btn onClick={cancelRec}><X className="h-4 w-4" />Cancel</Btn>}
            {voiceUrl && <Btn disabled={recording} variant="danger" onClick={remove}><Trash2 className="h-4 w-4" />Remove</Btn>}
          </div>
          {pendingRecording && !recording && (
            <div className="flex gap-2">
              <Btn disabled={uploading} onClick={saveRecording}>Save recording</Btn>
              <Btn variant="danger" onClick={() => { setPendingRecording(null); setVoiceUrl(null); }}>Discard</Btn>
            </div>
          )}
          {uploading && <p role="status" className="text-sm text-muted-foreground">Uploading and validating voice…</p>}
          <AnimatePresence>{recording && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="recording-state border-y py-3">
            <div role="status" className="flex items-center gap-2 text-sm text-destructive"><Mic className="h-4 w-4 animate-pulse-soft" /><span>Recording</span><span className="ml-auto tabular-nums">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span></div>
            <LiveAudioSignal stream={stream} active={recording} className="mt-2 h-12" />
          </motion.div>}</AnimatePresence>
          {err && <p className="text-sm text-destructive">{err}</p>}
          {status && <p role="status" className="text-sm text-muted-foreground">{status}</p>}
          {voiceUrl && (
            <motion.div key={voiceUrl} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border bg-background/60 p-3">
              <div className="mb-2 text-xs text-muted-foreground">Preview: {voiceName}</div>
              <audio controls src={voiceUrl} className="w-full" />
            </motion.div>
          )}
          {voices.some((voice) => voice.voice_type === "custom") && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-muted-foreground">Saved voices</div>
              {voices.filter((voice) => voice.voice_type === "custom").map((voice) => (
                <div key={voice.voice_id} className="flex items-center gap-2 rounded-xl border bg-background/60 p-2">
                  <button type="button" className="min-w-0 flex-1 text-left text-sm" onClick={() => selectVoice(voice.voice_id, voice.name)}>
                    <span className="block truncate font-medium">{voice.name}</span>
                    <span className="text-xs text-muted-foreground">{activeVoiceId === voice.voice_id ? "Selected" : "Select voice"}</span>
                  </button>
                  <Btn variant="danger" onClick={() => void deleteVoice(voice.voice_id)}><Trash2 className="h-4 w-4" /></Btn>
                </div>
              ))}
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

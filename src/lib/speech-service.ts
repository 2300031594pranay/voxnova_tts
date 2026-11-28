// High-level speech operations used by the UI.
// When VITE_API_BASE_URL is set, calls go to the FastAPI backend (src/lib/api.ts).
// Otherwise they fall back to the app's built-in engine (Lovable AI + ElevenLabs),
// so the frontend stays fully runnable before the backend is connected.

import { api, isBackendConfigured } from "./api";
import type { Analysis } from "./speech.functions";

type TargetLang = "English" | "Telugu" | "Hindi";
type AnalyzeFn = (args: { data: { text: string; targetLang: TargetLang } }) => Promise<Analysis>;
type SynthFn = (args: { data: { text: string; voiceId?: string | undefined } }) => Promise<{ audioBase64: string; mimeType: string }>;

export async function analyze(text: string, targetLang: TargetLang, fallback: AnalyzeFn): Promise<Analysis> {
  if (isBackendConfigured()) {
    const [det, tra, emo] = await Promise.all([
      api.detectLanguage(text),
      api.translate(text, targetLang),
      api.analyzeEmotion(text),
    ]);
    return {
      detectedLanguage: det.language,
      languageConfidence: det.confidence,
      translation: tra.translation,
      emotion: emo.emotion,
      emotionConfidence: emo.confidence,
      emotionCategory: emo.category,
      prosody: {
        rate: emo.prosody?.rate ?? "medium",
        pitch: emo.prosody?.pitch ?? "medium",
        tone: emo.prosody?.tone ?? "neutral",
        pauses: emo.prosody?.pauses ?? "natural",
      },
    };
  }
  return fallback({ data: { text, targetLang } });
}

// Returns a playable audio URL (blob URL from the backend, data URI from the built-in engine).
export async function synthesize(
  text: string,
  voiceId: string | undefined,
  fallback: SynthFn,
  sourceText: string | undefined,
  targetLang: TargetLang,
  emotion?: string,
  voiceName?: string,
): Promise<string> {
  if (isBackendConfigured()) {
    const blob = await api.generateSpeech(text, voiceId, sourceText, targetLang, emotion, voiceName);
    if (typeof window !== "undefined") window.dispatchEvent(new Event("voxnova:history-updated"));
    return URL.createObjectURL(blob);
  }
  const s = await fallback({ data: { text, voiceId } });
  return `data:${s.mimeType};base64,${s.audioBase64}`;
}

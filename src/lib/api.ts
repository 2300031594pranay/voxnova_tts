// Centralized client for the VOXNOVA FastAPI backend.
// Every backend HTTP call lives here — UI components never call fetch() directly.
// The backend URL comes from VITE_API_BASE_URL (see .env.example).

const BASE = (import.meta.env["VITE_API_BASE_URL"] ?? "").replace(/\/+$/, "");

export function isBackendConfigured(): boolean {
  return BASE.length > 0;
}

function requireBase(): string {
  if (!BASE) {
    throw new Error("Backend is not connected. Set VITE_API_BASE_URL in your .env file.");
  }
  return BASE;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${requireBase()}${path}`, init);
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    throw new Error(`Backend request failed (${res.status})${detail ? `: ${detail}` : ""}`);
  }
  return (await res.json()) as T;
}

const jsonHeaders = { "Content-Type": "application/json" };

// ---- Types matching the proposed FastAPI contract ----

export interface DetectLanguageResult {
  language: string;
  confidence: number;
}

export interface TranslateResult {
  translation: string;
  source_language?: string;
  target_language?: string;
}

export interface EmotionResult {
  emotion: string;
  confidence: number;
  category: string;
  prosody?: { rate?: string; pitch?: string; tone?: string; pauses?: string };
}

export interface VoiceInfo {
  voice_id: string;
  name: string;
  created_at?: string;
}

export interface HistoryItem {
  generation_id: string;
  text: string;
  translation: string;
  language: string;
  emotion: string;
  voice: string;
  created_at: string;
  audio_url?: string;
}

export interface HealthResult {
  status: string;
}

export const api = {
  // GET /api/health
  health: () => requestJson<HealthResult>("/api/health"),

  // POST /api/language/detect
  detectLanguage: (text: string) =>
    requestJson<DetectLanguageResult>("/api/language/detect", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ text }),
    }),

  // POST /api/translate
  translate: (text: string, targetLanguage: string) =>
    requestJson<TranslateResult>("/api/translate", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ text, target_language: targetLanguage }),
    }),

  // POST /api/emotion/analyze
  analyzeEmotion: (text: string) =>
    requestJson<EmotionResult>("/api/emotion/analyze", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ text }),
    }),

  // POST /api/speech/generate — returns raw audio bytes for playback and download.
  generateSpeech: async (text: string, voiceId?: string): Promise<Blob> => {
    const res = await fetch(`${requireBase()}/api/speech/generate`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ text, voice_id: voiceId }),
    });
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      throw new Error(`Speech generation failed (${res.status})${detail ? `: ${detail}` : ""}`);
    }
    return res.blob();
  },

  // POST /api/voice/upload — multipart/form-data
  uploadVoice: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return requestJson<VoiceInfo>("/api/voice/upload", { method: "POST", body: fd });
  },

  // POST /api/voice/record — multipart/form-data
  recordVoice: (blob: Blob, filename = "recording.webm") => {
    const fd = new FormData();
    fd.append("file", blob, filename);
    return requestJson<VoiceInfo>("/api/voice/record", { method: "POST", body: fd });
  },

  // GET /api/voice
  listVoices: () => requestJson<VoiceInfo[]>("/api/voice"),

  // DELETE /api/voice/{voice_id}
  deleteVoice: (voiceId: string) =>
    requestJson<{ deleted: boolean }>(`/api/voice/${encodeURIComponent(voiceId)}`, { method: "DELETE" }),

  // GET /api/history
  getHistory: () => requestJson<HistoryItem[]>("/api/history"),

  // DELETE /api/history/{generation_id}
  deleteHistory: (generationId: string) =>
    requestJson<{ deleted: boolean }>(`/api/history/${encodeURIComponent(generationId)}`, { method: "DELETE" }),
};

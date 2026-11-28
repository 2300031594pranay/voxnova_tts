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
  voice_type?: "built_in" | "custom";
  created_at?: string;
  preview_url?: string;
}

export interface HistoryItem {
  id: number;
  input_text: string;
  language: string;
  translated_text: string | null;
  emotion: string | null;
  voice: string;
  audio_path: string | null;
  created_at: string;
  audio_url: string | null;
}

export interface HistoryCreate {
  input_text: string;
  language: string;
  translated_text?: string | null;
  emotion?: string | null;
  voice: string;
  audio_path?: string | null;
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
  generateSpeech: async (
    text: string,
    voiceId?: string,
    sourceText?: string,
    targetLanguage?: string,
    emotion?: string,
    voiceName?: string,
  ): Promise<Blob> => {
    let res: Response;
    try {
      res = await fetch(`${requireBase()}/api/speech/generate`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({
          text,
          voice_id: voiceId,
          voice_name: voiceName,
          emotion,
          source_text: sourceText,
          target_language: targetLanguage,
        }),
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(`Unable to reach the FastAPI speech service: ${detail}`);
    }
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      throw new Error(`Speech generation failed (${res.status})${detail ? `: ${detail}` : ""}`);
    }
    const blob = await res.blob();
    return blob.type ? blob : blob.slice(0, blob.size, "audio/wav");
  },

  // POST /api/voice/upload — multipart/form-data
  uploadVoice: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("name", file.name.replace(/\.[^.]+$/, ""));
    return requestJson<VoiceInfo>("/api/voices/upload", { method: "POST", body: fd });
  },

  // POST /api/voice/record — multipart/form-data
  recordVoice: (blob: Blob, filename = "recording.webm") => {
    const fd = new FormData();
    fd.append("file", blob, filename);
    return requestJson<VoiceInfo>("/api/voices/record", { method: "POST", body: fd });
  },

  // GET /api/voice
  listVoices: () => requestJson<VoiceInfo[]>("/api/voices"),

  // DELETE /api/voice/{voice_id}
  deleteVoice: (voiceId: string) =>
    requestJson<{ deleted: boolean }>(`/api/voices/${encodeURIComponent(voiceId)}`, { method: "DELETE" }),

  // GET /api/history
  getHistory: () => requestJson<HistoryItem[]>("/api/history"),

  // POST /api/history
  createHistory: (history: HistoryCreate) =>
    requestJson<HistoryItem>("/api/history", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(history),
    }),

  // DELETE /api/history/{id}
  deleteHistory: (id: number) =>
    requestJson<{ deleted: boolean; id: number }>(`/api/history/${id}`, { method: "DELETE" }),

  // DELETE /api/history
  clearHistory: () => requestJson<{ deleted: boolean; count: number }>("/api/history", { method: "DELETE" }),

  historyAudioUrl: (path: string) => new URL(path, `${requireBase()}/`).toString(),
};

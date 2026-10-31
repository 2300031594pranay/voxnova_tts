# VOXNOVA — Voice Experience and Language Intelligence Assistant

VOXNOVA is a Next-Generation Intelligent Speech System: it turns written text into
expressive, emotion-aware multilingual speech in English, Telugu and Hindi, with
intelligent translation and personalized voices.

## Features

- Smart text input with word/character counts and `.txt` / `.docx` upload
- Automatic language detection (including mixed-language input)
- Emotion-preserving translation with an editable side-by-side preview
- Emotion intelligence panel: detected emotion, category, confidence and prosody
- Speech generation with play/pause, progress, volume, playback speed and MP3 download
- Personal voice upload or recording, with explicit consent
- Dark/light theme, keyboard-friendly and screen-reader-labelled UI

## Technology stack

- **React 19** + **TypeScript**
- **TanStack Start** (file-based routing, SSR, server functions)
- **Vite** build tooling
- **Tailwind CSS v4** + shadcn-style components
- **mammoth** for DOCX text extraction
- Built-in speech engine: Lovable AI (language/translation/emotion analysis) and
  ElevenLabs (voice generation), used until a backend is connected

## Installation

```sh
npm install   # or: bun install
```

## Development commands

```sh
npm run dev        # start the dev server
npm run build      # production build
npm run preview    # preview the production build
npm run lint       # lint the codebase
npm run test       # run tests
```

## Environment variables

Copy `.env.example` to `.env` and adjust:

```sh
cp .env.example .env
```

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Base URL of the FastAPI backend, e.g. `http://localhost:8000`. Leave empty to use the built-in speech engine. |

No API keys or secrets are stored in the frontend. The built-in engine's
credentials live only in server-side environment variables.

## Connecting the FastAPI backend

The frontend is fully runnable on its own. When `VITE_API_BASE_URL` is empty,
all features use the built-in engine. When it is set, the UI switches to the
FastAPI backend automatically — no code changes needed.

All backend calls go through the centralized service layer:

- `src/lib/api.ts` — raw HTTP client for every endpoint (fetch, multipart uploads, error handling)
- `src/lib/speech-service.ts` — high-level operations the UI uses; picks backend vs. built-in engine

UI components never call `fetch` directly.

## Required backend endpoints

| Method | Path | Purpose | Body |
| --- | --- | --- | --- |
| GET | `/api/health` | Health check | — |
| POST | `/api/language/detect` | Detect source language | JSON `{ text }` |
| POST | `/api/translate` | Translate text | JSON `{ text, target_language }` |
| POST | `/api/emotion/analyze` | Emotion + prosody analysis | JSON `{ text }` |
| POST | `/api/speech/generate` | Generate speech audio | JSON `{ text, voice_id? }` → audio bytes |
| POST | `/api/voice/upload` | Upload a voice sample | multipart/form-data `file` |
| POST | `/api/voice/record` | Save a recorded voice | multipart/form-data `file` |
| GET | `/api/voice` | List saved voices | — |
| DELETE | `/api/voice/{voice_id}` | Delete a voice | — |
| GET | `/api/history` | List past generations | — |
| DELETE | `/api/history/{generation_id}` | Delete a generation | — |

Expected JSON shapes are defined as TypeScript interfaces in `src/lib/api.ts`
(`DetectLanguageResult`, `TranslateResult`, `EmotionResult`, `VoiceInfo`,
`HistoryItem`). The backend should enable CORS for the frontend origin.

## Project structure

```text
src/
  routes/            # Pages: / (workspace), /about, /accessibility
  components/tespa/  # Reusable UI: SiteHeader, Waveform, AudioPlayer,
                     # VoicePanel, EmotionPanel, shared Panel/Btn/Stat
  lib/
    api.ts           # FastAPI client (all backend HTTP calls)
    speech-service.ts# Backend-or-builtin switch used by the UI
    speech.functions.ts  # Built-in engine (server functions)
    ai-gateway.server.ts # Server-only AI gateway helper
```

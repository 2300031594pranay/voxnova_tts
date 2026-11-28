# VOXNOVA

**Voice Experience and Language Intelligence Assistant**

**Next-Generation Intelligent Speech System.**

VOXNOVA is a web-based speech experience platform for turning written content into expressive, emotion-aware multilingual audio. The application supports English, Telugu, and Hindi, with tools for language analysis, translation, emotion-aware speech generation, personalized voices, document reading, and accessible playback.

## Project objectives

- Make multilingual text-to-speech workflows accessible and easy to use.
- Preserve emotional meaning when translating and generating speech.
- Support personalized voice experiences through uploaded or recorded samples.
- Provide responsive, keyboard-friendly, and motion-aware interfaces.
- Support both the built-in server engine and a separately deployed FastAPI backend.

## Implemented capabilities

### Speech and language

- Smart text entry with word and character counts.
- Automatic language detection, including mixed-language input.
- Emotion-preserving multilingual translation with an editable side-by-side preview.
- Automatic emotion analysis with emotion, category, confidence, and prosody information.
- Expressive text-to-speech generation.
- Play, pause, seek, volume, playback-speed, regeneration, and MP3 download controls.
- ElevenLabs voice synthesis integration in the built-in server engine.

### Voices, documents, and history

- Personal voice selection through uploaded or recorded voice samples, with explicit consent controls.
- TXT and DOCX document upload and text extraction.
- Paragraph-based document reading with playback progress.
- Speech history interface for reviewing prior generations.

Speech history is stored by the FastAPI backend in MySQL when the backend is configured. Generated audio files are kept on the backend filesystem and served through the history API; audio binaries are not stored in MySQL. Voice management remains backend-dependent.

### Languages

VOXNOVA is designed for:

- English
- Telugu
- Hindi

## Accessibility and user experience

- Dark and light themes.
- Persistent theme, text-scale, contrast, and motion preferences.
- OS and application reduced-motion support.
- Keyboard-accessible controls and screen-reader-labelled interface elements.
- High-contrast support.
- Responsive desktop and mobile navigation.
- Mobile microphone and recording controls with live visual feedback.

## Technology stack

- React 19
- TypeScript
- TanStack Start with file-based routing and server functions
- TanStack Router
- TanStack Query
- Vite
- Tailwind CSS 4
- shadcn-style and Radix UI components
- Motion
- WaveSurfer.js
- Mammoth for DOCX extraction
- Vitest and Testing Library
- ESLint and Prettier
- Bun lockfile support

## Frontend architecture

The root application route supplies the shared HTML shell, application metadata, theme initialization, navigation shell, query provider, notification surface, and 404/error boundaries.

Application pages are located in `src/routes` and are rendered through TanStack Start file-based routing. Reusable application components are divided between:

- `src/components/voxnova` for VOXNOVA-specific application UI.
- `src/components/tespa` for speech, waveform, voice, and emotion UI primitives.
- `src/components/ui` for shadcn-style reusable controls.

## Backend architecture and integrations

VOXNOVA supports two speech-engine modes:

1. **Built-in server engine** — Used when `VITE_API_BASE_URL` is unset. Language analysis, translation, emotion analysis, and speech synthesis are handled by server-side integrations.
2. **FastAPI backend** — Used when `VITE_API_BASE_URL` is configured. UI operations are routed through the centralized frontend service layer.

All browser HTTP calls pass through `src/lib/api.ts`. Higher-level application operations pass through `src/lib/speech-service.ts`, which selects the configured backend or built-in engine.

The server-side built-in engine is implemented in `src/lib/speech.functions.ts` and `src/lib/ai-gateway.server.ts`. Credentials must remain server-side environment variables and must never be placed in frontend code or prefixed with `VITE_`.

### Expected FastAPI API contract

The current frontend integration expects the following endpoints when the separate backend is enabled:

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Backend health check |
| `POST` | `/api/language/detect` | Detect input language |
| `POST` | `/api/translate` | Translate text |
| `POST` | `/api/emotion/analyze` | Analyze emotion and prosody |
| `POST` | `/api/speech/generate` | Generate speech audio |
| `POST` | `/api/voice/upload` | Upload a voice sample |
| `POST` | `/api/voice/record` | Save a recorded voice sample |
| `GET` | `/api/voice` | List saved voices |
| `DELETE` | `/api/voice/{voice_id}` | Delete a saved voice |
| `GET` | `/api/history` | List speech history |
| `POST` | `/api/history` | Create a speech history record |
| `GET` | `/api/history/{id}` | Retrieve a history record |
| `GET` | `/api/history/{id}/audio` | Play generated audio |
| `DELETE` | `/api/history/{id}` | Delete a history item |
| `DELETE` | `/api/history` | Clear all history |

The backend should enable CORS for the deployed frontend origin. Request and response shapes are defined as TypeScript interfaces in `src/lib/api.ts`.

### Configure the MySQL-backed FastAPI service

Create the database and an application user in MySQL (replace the password placeholder with a strong secret):

```sql
CREATE DATABASE voxnova_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'voxnova_user'@'localhost' IDENTIFIED BY 'REPLACE_WITH_A_SECURE_PASSWORD';
GRANT ALL PRIVILEGES ON voxnova_db.* TO 'voxnova_user'@'localhost';
```

In `backend/.env`, set the database values using the names shown in `backend/.env.example`. Keep this file local and do not commit real credentials. The backend creates the `speech_history` table on startup once it can connect to the database.

In PowerShell, start the FastAPI backend from its directory:

```powershell
Set-Location .\backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

Set `VITE_API_BASE_URL=http://localhost:8000` in the frontend `.env` to enable backend speech generation and persistent history, then start the frontend from the project root:

```powershell
npm run dev
```

If MySQL is not configured, existing backend speech generation continues to work, but the history API reports that its database is unavailable.

## Installation

### Prerequisites

- Node.js 22 or a compatible supported runtime
- npm or Bun

### Install dependencies

```sh
npm install
```

or, if Bun is installed:

```sh
bun install
```

### Start development

```sh
npm run dev
```

## Development commands

```sh
npm run dev
npm run build
npm run build:dev
npm run preview
npm run lint
npm run test
npm run test:watch
```

## Environment variables

Copy `.env.example` to the local ignored environment file:

```sh
cp .env.example .env
```

### Public frontend configuration

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Optional FastAPI backend base URL. Leave empty to use the built-in server engine. |

Example placeholder:

```env
VITE_API_BASE_URL=http://localhost:8000
```

### Server-only credentials

The following values are read only by server-side code and must not be exposed through `VITE_*` variables:

| Variable | Purpose |
| --- | --- |
| `LOVABLE_API_KEY` | Server credential for the configured AI gateway. |
| `ELEVENLABS_API_KEY` | Server credential for ElevenLabs speech synthesis. |

Store real values in the deployment platform's secret manager or local server environment. Do not commit credentials to Git or documentation.

## Project structure

```text
.
├── public/                  # Public static assets
├── src/
│   ├── components/
│   │   ├── tespa/           # Speech-specific reusable components
│   │   ├── ui/              # shadcn-style reusable UI components
│   │   └── voxnova/         # VOXNOVA application components
│   ├── hooks/               # Shared React hooks
│   ├── lib/                 # API, speech, theme, motion, and utility modules
│   ├── routes/              # TanStack Start file-based routes
│   ├── test/                # Vitest tests and setup
│   └── types/               # Additional TypeScript declarations
├── .env.example
├── components.json          # shadcn configuration
├── package.json
├── bun.lock
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

## Production build

```sh
npm run build
npm run preview
```

Deployment infrastructure should be selected and configured explicitly. The repository currently includes a TanStack Start server entry and Vite build configuration but does not contain a provider-specific deployment manifest.

## Testing

The repository includes Vitest tests covering application routing, audio-player behavior, emotion motion, and motion policy.

Run the suite with:

```sh
npm run test
```

## Future development roadmap

- Complete and verify the separately deployed FastAPI backend.
- Add persistent voice-management and speech-history storage.
- Complete backend voice-cloning and voice-management workflows.
- Expand history search, filtering, replay, and deletion behavior.
- Add timestamp-based synchronized word highlighting where supported by the voice provider.
- Continue pronunciation assistance and speech-quality evaluation.
- Add deployment automation and production monitoring.
- Expand automated unit, integration, accessibility, and end-to-end testing.

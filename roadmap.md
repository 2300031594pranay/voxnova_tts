# VOXNOVA Development Roadmap

This roadmap distinguishes implemented functionality from integration and validation work that remains.

## Completed work

### Core application

- [x] React, TypeScript, TanStack Start, TanStack Router, and Vite application foundation.
- [x] Dashboard, Speech Studio, My Voices, Speech History, Documents, Accessibility, Settings, and About routes.
- [x] Smart text input with character and word counts.
- [x] TXT and DOCX document input with text extraction.
- [x] Language detection and multilingual translation interface.
- [x] Translation preview and emotion-analysis presentation.
- [x] Text-to-speech controls with playback, seeking, volume, speed, regeneration, and download.
- [x] Real audio waveforms, reduced-motion behavior, and media playback state handling.

### VOXNOVA interface

- [x] Dark-first responsive design system with light-theme support.
- [x] Desktop sidebar and mobile navigation.
- [x] Shared motion system with application and operating-system reduced-motion settings.
- [x] Theme, text scale, high contrast, and motion preferences persisted locally.
- [x] Microphone recording interface with consent controls, recording state, timer, and live waveform feedback.
- [x] Document paragraph segmentation and read-aloud controls.

### Architecture and quality

- [x] Centralized FastAPI client in `src/lib/api.ts`.
- [x] Backend-or-built-in speech selection in `src/lib/speech-service.ts`.
- [x] Server-only built-in speech and AI gateway modules.
- [x] Vitest configuration and initial routing, audio, emotion-motion, and motion-policy tests.

## Current development

### Backend integration

- Complete and verify the separate FastAPI backend contract already represented in `src/lib/api.ts`.
- Verify language detection, translation, emotion analysis, speech generation, voice management, and history operations against the backend.
- Document backend request and response assumptions during integration testing.
- Keep server credentials outside browser code and the public environment configuration.

### Built-in engine

- Validate the built-in server path independently of the optional FastAPI backend.
- Maintain provider configuration in server-only modules.
- Continue provider-level error handling and timeout behavior without changing the browser UI contract.

### Voice management

- [x] Uploaded and recorded voice interface with consent handling.
- [ ] Complete persistent voice storage and backend voice-management operations.
- [ ] Complete voice creation, preview, deletion, and user-safe voice-cloning workflows when supported by the configured provider.

## Planned speech-history integration

- Implement persistent anonymous or authenticated speech-history storage.
- Add replay, download, delete, search, and filtering behavior for stored generations.
- Define and test the associated backend authorization and retention policy.

## Testing and evaluation

- Expand unit coverage for API selection, service errors, and server-function behavior.
- Add integration tests for FastAPI-backed speech operations and voice uploads.
- Add browser tests for Studio generation, document reading, voice recording, and history workflows.
- Verify reduced-motion, keyboard navigation, high contrast, text scaling, and screen-reader behavior.
- Test English, Telugu, and Hindi workflows using representative production-approved test data.
- Run production build and SSR smoke tests before each release.

## Deployment preparation

- Choose and document the production hosting platform.
- Add provider-independent deployment configuration.
- Configure server-only environment secrets in the deployment platform.
- Configure frontend/backend CORS origins.
- Add health checks and production startup validation.
- Add application logging and operational error monitoring.
- Add CI checks for formatting, linting, tests, and production builds.
- Verify SSR behavior, static assets, downloads, and audio responses in production.

## Future improvements

- Synchronized word highlighting when provider audio-timestamp data is available.
- Pronunciation assistance and pronunciation-model integration when a verified provider or local service exists.
- Expanded multilingual voice options.
- More detailed emotional-prosody controls.
- Searchable and filterable speech history.
- Offline handling and improved recovery states for unavailable providers.
- Accessibility testing with assistive technologies.
- Broader automated browser and cross-device coverage.

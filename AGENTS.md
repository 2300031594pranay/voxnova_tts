<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules

- All FastAPI backend HTTP calls go through `src/lib/api.ts`; UI components never call `fetch` directly. `src/lib/speech-service.ts` chooses the backend when `VITE_API_BASE_URL` is set, otherwise the built-in engine (`src/lib/speech.functions.ts`), so the app runs with or without the backend.
- No API keys or secrets in frontend code; credentials stay in server-side env vars only.
- Motion is scoped through the shared MotionSystem, respecting both OS and display settings; the session-only intro lives outside route transitions to avoid navigation replays.
- Decorative brand signals use SignalCanvas; live playback and microphone visualization use Web Audio in LiveAudioSignal, with cached media-element graphs to preserve playback across pause/resume.
- Studio audio output uses dynamically imported WaveSurfer with a shared HTML audio element and the real returned Blob; metadata is captured per generation so later edits cannot mislabel existing audio. Other audio surfaces retain their existing players.
- Dashboard uses the adapted Aceternity LiquidGlass primitive directly, with token-based surfaces and effect-only browser canvas generation; keep it out of shared shells and other routes to isolate presentation and preserve SSR.

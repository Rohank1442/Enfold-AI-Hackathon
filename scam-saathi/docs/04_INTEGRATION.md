# Stage 04 — real-time warnings and the spoken journey

Purpose: connect the streaming pipeline to calm visual warnings and browser text-to-speech on Android Chrome. Prerequisite: Stage 02 streaming/transcription tests, Stage 03 context/reasoning checks, resolved API gates, and fresh implementation approval. Reuse completed Stage 01 localisation and speech controls.

## Implement and exercise

1. Connect React microphone capture to FastAPI's application WebSocket and the selected Sarvam strategy. Use HTTPS/WSS on the phone; enable WebSocket upgrades in the Vite development proxy when implementing. The frontend never connects directly to Sarvam/OpenAI or receives their keys. Keep transport, context management, and assessment responsibilities separate.
2. Show localised provider-processing consent before microphone permission or provider connection. Explain that Sarvam receives audio and OpenAI receives masked descriptions. Decline/withdrawal must stop transmission and close streams; browser microphone permission alone is insufficient. Keep consent only in memory for the current check, and ask again for a new check. Done allows agreed buffered-frame finalization; Cancel discards unsent audio.
3. Show partial captions as provisional and replace them by segment/revision; do not append every hypothesis. Display finalised captions separately. Mask identifying values before exposing captions as well as before GPT requests. Keep response language tied to the user's choice, independent of automatic detection of Hindi, English, or Hinglish.
4. Display a validated warning promptly on meaningful context changes. Warnings are explicitly provisional; they do not mark the check complete, imply verified identity, or establish `looks_safe` while speech is incomplete. Reject model output tagged with an obsolete session, flow generation, or context revision. A correction can invalidate an earlier warning; stop its queued speech, visibly revise it, and assess the corrected context.
5. Prevent the app from transcribing itself. Visual warnings can appear while the user speaks. For an urgent spoken warning, pause/stop capture, clear unsent microphone frames, and close/finalise the active capture stream as appropriate before browser TTS. Clearly state that recording is paused. Resume only on a fresh user tap, with consent still valid; no automatic microphone restart after speech. A normal follow-up is asked only at the end of a user turn. Preserve interruption/context-gap handling if a partial was not finalised.
6. Render the structured risk, reviewed indicators if useful, one short explanation, and the trusted action template. Retain the required three final categories. Speak the same substantive guidance in the preferred language, urgent action first when appropriate, without duplicating it. Do not read a long indicator list or raw JSON. Never speak unvalidated partial GPT JSON.
7. Reuse hear-again and stop-sound without new GPT calls or extra questions. Ask at most two necessary follow-ups across the check; count committed decision IDs once. A replayed WebSocket event or repeated final cannot speak the same warning again or increase the question count. Finished results remain final until a new check.
8. New check/language change clears context, partials, warning state, consent, and pending speech; closes sockets; and releases tracks, worklets, AudioContext, timers, and listeners. Abort pending HTTP work as needed and use a local generation ID plus server revision checks for late asynchronous results. Backend tasks/queues must also clean up after browser disconnect.
9. Bound buffering, connection/response deadlines, heartbeat/inactivity handling, and retry attempts. Reconnect only for transient errors, keep finalised application context, invalidate the partial segment, and ask to repeat any interrupted speech. Do not imply lossless provider session resumption or replay retained audio. Show auth/quota/configuration failures distinctly and do not spin on them.
10. Handle permission denial, unavailable input, empty/noisy speech, malformed audio, lost partial/final events, offline state, provider outage, expired session, masking failure, and missing language voices with separate translated recovery actions. If autoplay fails, retain a large Hear answer button. Service errors are not valid safety verdicts.
11. Replace the Stage 01 setup-only privacy copy when enabling live capture. Explain processing, consent, minimisation, and provider retention honestly. Do not cache audio, transcripts, consent, or session IDs in localStorage, IndexedDB, analytics, or service-worker caches; only the language preference persists. No content logging on the backend.
12. Preserve development-preview isolation. Samples remain visibly/spoken-labelled and unreachable from the production path. Bind live transitions to validated server events; do not turn fixture results into production assessments.

## Timing and usage

Use non-identifying request/session generation IDs, segment/revision numbers, durations, safe error codes, and usage counts. Measure first partial, finalization, GPT latency, end-to-end time-to-warning, and spoken-result timing using the definitions in [Stage 05](05_TEST_AND_SUBMIT.md#performance-and-quality-measurements). Keep capture/send/render timestamps in a consistent client monotonic clock and use server durations or trace correlation rather than subtracting unsynchronised clocks. Count retries and reconnects in latency/cost evidence. Do not count 'checking' as a warning.

Streaming STT is now required. Start with the provider's documented turn controls and small bounded queues; no custom VAD scheduler, local model warm-up, or inference optimisation is part of this build. Only add more scheduling/streaming complexity if measurements justify it. Complete structured Responses output is sufficient before a warning is published.

## Phone exit checklist

- [ ] Open the actual HTTPS URL in Android Chrome and confirm WSS upgrades work.
- [ ] Consent decline/withdrawal causes no new provider transmission; microphone permission is requested only after consent and a tap.
- [ ] Complete Hindi and English journeys: choose language, check sound, consent, speak, see partial/final captions, receive warning/follow-up if needed, hear the final result, replay, and reset.
- [ ] Speak Hinglish with automatic detection and verify responses remain in the preferred language.
- [ ] Voice remains sufficient after setup; visual warnings also work while capturing.
- [ ] TTS cannot enter the microphone stream, and Done/Cancel/language change leave no active microphone.
- [ ] Warning corrections, stale responses, repeated events, replay, and reconnects do not create duplicate warnings/questions.
- [ ] Disconnect, slow requests, denied permission, API errors, missing voice, and playback interruption recover without fabricated safety claims.
- [ ] Real latency/quality/cost observations are recorded; desktop success is not substituted for a phone check.

Next: [Stage 05](05_TEST_AND_SUBMIT.md). Suggested user-run commit: `feat: connect streaming warnings and multilingual spoken guidance`.

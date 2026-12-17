# Stage 04 — connect the complete spoken journey

Purpose: make all required steps work together on Android Chrome. Prerequisite: Stages 01–03.

## Implement and exercise

Connect the React/Vite screens and browser-resource hooks to the FastAPI API. Build with Vite and serve `app/static` through FastAPI for the phone journey; the Vite development proxy is for local development.

1. Connect the microphone recording to transcription and pass its result to the check endpoint. Keep transcription and assessment services separate even if the UI runs them sequentially.
2. On follow-up response, display and speak the question. Return to an answer-ready state after speech ends; recording begins with the user's tap. The user never needs to type.
3. On final result, render the translated verdict, short reason, and trusted action template. Speak the same meaning, with urgent protective action first when needed. Avoid repeating the action twice.
4. Add hear-again without re-running GPT or incrementing a question count. A new check clears server context and local transcripts, cancels requests/audio, and returns to ready.
5. Use AbortController and a local flow-generation ID to prevent late responses from old checks updating the screen. Server-side native inference might finish after a disconnected browser; its cleanup must still run.
6. Disable duplicate submits while a request is pending. Retrying a committed assessment should reuse its request ID; a new utterance gets a new ID. Never double-count follow-up questions.
7. If the model output cannot be safely rendered or speech fails, show a translated recovery action. If browser autoplay blocks the answer, retain a large hear-answer button and verify that tapping it works. Do not silently pass a text-only journey as complete.
8. Handle microphone denied/unavailable, interrupted recordings, empty transcription, offline/network errors, session expiry, and missing language voices independently.
9. Do not store recordings/transcripts in localStorage, IndexedDB, analytics, or service-worker caches. Only the language preference persists. Add a short localised privacy note explaining temporary processing and GPT use.
10. Remove/inactivate Stage 01 fixture responses from the normal path. A development simulation, if retained, must be explicitly labelled and separate from live inference.

## Timing

Use request IDs and stage durations without content logging. Record capture stop, upload complete, transcription complete, assessment complete, speech start, and speech end. First-result latency is capture-stop to substantive-result speech start; also record end-to-end spoken completion. Measure after model warm-up and separately report cold start. Do not count "checking" as the answer.

Do not attempt streaming ASR, custom VAD scheduling, or streaming partial GPT JSON unless the measured baseline fails and the change is justified. Keep spoken descriptions short, preload the selected models, and keep responses concise first.

## Phone exit checklist

- [ ] Open the HTTPS URL on the actual Android phone in Chrome.
- [ ] Complete first-launch Hindi flow: choose language, speak, answer if needed, hear result, replay, start fresh.
- [ ] Repeat fully in English. Change language mid-flow and verify cancellation/isolation.
- [ ] Read nothing after initial setup: voice input/output remains sufficient for the check.
- [ ] Confirm no microphone is left active after done/cancel and no app speech is transcribed as user input.
- [ ] Try a slow request, disconnect, permission denial, and voice playback interruption.
- [ ] Measure real latency, including network and browser speech startup.
- [ ] Desktop success is not substituted for a phone check.

Next: 05_TEST_AND_SUBMIT.md. Suggested commit: `feat: connect complete phone voice assessment flow`.

# Product, requirements, and architecture

Purpose: preserve the agreed scope and user experience so implementation does not drift.

Status: Stage 00 and Stage 01 local milestones remain valid. The architecture below remains the target. The approved configuration-only migration selects `saaras:v4` and `gpt-6.1-terra`; provider integration is still unimplemented. Previous milestone evidence is retained, and current configuration checks are recorded in Stage 00.

## Source and required behaviour

Source: EnfoldAI_Hackathon_Voice_Track_16.pdf, six pages, supplied by the user. Part A is on pages 1–2; common rules on pages 3–4; judging and submission on pages 4–6. No sample pack was supplied in this chat. Obtain it if available; invented cases below are not the official sample pack.

The target user is an Indian adult aged 50–65 who uses WhatsApp/UPI and may be frightened by authority impersonation. Build a calm assistant they can use without reading.

| Requirement | Implementation evidence |
| --- | --- |
| Voice input and output | Complete check by speaking and listening on Android Chrome |
| Hindi plus English | Separate full journeys, including onboarding, follow-ups, errors, and results |
| At most two necessary follow-ups | Server-controlled question counter; one question per response |
| Scam, looks safe, or not sure | Exactly these three final categories, translated for display |
| One short reason and exact next action | Spoken result and matching visible text |
| Assess communication, not the user | Personal-help examples are not automatically flagged |
| Three sample messages correct; spoken answer under 20 seconds | Record actual sample-pack results when pack is available |
| Older-user design | Short sentences, large buttons, high contrast, one obvious main action |
| Real phone and runnable GitHub repo | Phone check and complete setup README |

The brief does not clearly define the start of its 20-second clock. Retain stop-to-first substantive spoken result and stop-to-completed spoken result, and add streaming time-to-warning. For follow-up cases record total conversation time and number of turns. Canonical definitions and denominators are in [Stage 05](05_TEST_AND_SUBMIT.md#performance-and-quality-measurements); an acknowledgement never counts as a warning or result.

## Scope

Included: spoken descriptions of suspicious calls/messages, language preference, limited clarification, assessment, immediate safe guidance, replay, and a new-check action. Text entry may be an accessibility/debug fallback but never replaces working voice.

The next implementation uses external Sarvam streaming STT only if event rules permit it. No assignment PDF or official sample pack exists in this checkout, so permission cannot be established from these files. Record the relevant rule/organiser confirmation before transmitting audio. If external STT is forbidden, pause for a scoped alternative; do not silently add a local implementation.

Excluded initially: detecting incoming numbers, accessing WhatsApp or cellular calls, analysing live call audio, reporting a complaint automatically, screenshots, link reputation, family sharing, offline claims, Parts B/C. These are not dependencies for Part A.

## First launch and localisation

1. Show large options: `हिन्दी — हिन्दी में बात करें` and `English — Continue in English`.
2. Provide a short bilingual invitation. Initial audio may require a user gesture: include an obvious listen action; do not depend on autoplay before interaction.
3. Store only `hi-IN` or `en-IN` in localStorage, and validate values when reading it. Set document language appropriately.
4. After selection, app-generated copy, errors, microphone instructions, model questions, results, and speech use that language. Technical errors remain server-side. Browser permission dialogs are controlled by the OS/browser and may follow device language.
5. A labelled language button remains available. Changing language stops audio/recording and starts a fresh check; it never carries a Hindi conversation into a new English session.
6. Recognise Hindi, English, and Hinglish using automatic input-language detection. Detection never changes the user's Hindi/English response preference. Hinglish is mixed-language input, not a third required interface locale; test its recognition separately rather than promise accuracy.
7. Before audio capture or provider connections, explain in the selected language that audio goes to Sarvam and masked descriptions go to OpenAI. Require an explicit continue/consent action with decline available. Cancel/withdrawal ends consent for further capture/transmission; ask again for a new check. Done stops capture and allows the already-consented buffered frames to finalise. Keep consent only in memory for the current check; do not persist it, recordings, or conversation content on the device.

## Screens and states

| State | Visible main action | Spoken/visible behaviour |
| --- | --- | --- |
| Language choice | Choose language | Options in their own scripts |
| Consent / connecting | Agree and continue / decline | Explain external processing; connect only after consent |
| Ready | Tell me about the call/message | Short invitation; never request secret values |
| Listening | Done speaking | Clear recording indicator; cancel available |
| Streaming / transcribing | Done speaking / cancel | Replace provisional captions; distinguish final transcript segments |
| Assessing / warning | Stop / hear warning | Validated warning can appear during streaming; never imply an unreviewed partial is a final verdict |
| Follow-up | Answer by voice | Ask one short question; record only after app speech ends and user starts recording |
| Result | Hear again | Verdict, reason, next action; secondary new-check action |
| Recoverable error | Retry or hear again | Explain the specific problem simply; retain safe context where possible |

Use large tap targets (design goal at least 48 CSS pixels), readable fonts (roughly 20px body), high contrast, labels plus icons, and minimal motion. Do not encode meaning only in colour. Do not force transcript review on every turn; offer a correction/re-record action without preventing a voice-only journey. Render untrusted text with React text interpolation; never use `dangerouslySetInnerHTML`.

Scam example: `लिंक मत खोलिए। यह धोखाधड़ी लगती है। अकाउंट बंद करने का डर दिखाकर OTP मांगा जा रहा है। अपने बैंक कार्ड पर लिखे नंबर से बैंक से पुष्टि कीजिए।`

Uncertain example: `पक्का नहीं कह सकते। केवल बैंक का नाम बताने से पहचान की पुष्टि नहीं होती। अपने बैंक कार्ड पर लिखे नंबर से पुष्टि कीजिए।`

## Architecture and boundaries

The browser records only the user's deliberate description, not cellular/WhatsApp call audio. React streams audio over a same-origin WebSocket to FastAPI. A small STT Strategy selects Sarvam; provider-specific data is normalised before entering the context manager. Context is masked before reasoning. Browser speech voices remain device-dependent, and the externally processed flow has no offline guarantee.

```mermaid
flowchart LR
    A[React in Chrome] -->|WebSocket after consent| B[FastAPI backend]
    B --> C[Sarvam streaming STT]
    C -->|Partial and final transcripts| D[Conversation context manager]
    D -->|Masked meaningful updates| E[OpenAI Responses with GPT-6.1 Terra]
    E --> F[Validated structured response]
    F --> G[Frontend warning]
    G --> H[Browser text to speech]
```

## Verified API decisions

Checked against official documentation on 17 December 2026; no authenticated API request was made.

| Decision | Verification and consequence |
| --- | --- |
| Sarvam Saaras v4 | Use `STT_MODEL=saaras:v4`. The [Realtime guide](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/realtime-streaming) documents live partial/final events and automatic detection. Account access remains untested. |
| Streaming transport | Select Realtime, not the legacy final-only socket. The [API comparison](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/which-api-to-use) confirms this distinction. Exact parameters belong in Stage 02. |
| OpenAI Responses | Use strict structured output with server validation through the [Responses structured-output API](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses). Keep context in bounded application memory. |
| Initial reasoning model | Use configurable `OPENAI_MODEL=gpt-6.1-terra`, approved by the user. The [Terra model reference](https://developers.openai.com/api/docs/models/gpt-6.1-terra) documents Responses and structured-output support. Verify account access and benchmark actual latency during integration. |

The earlier `gpt-5-mini` target is superseded. [OpenAI deprecations](https://developers.openai.com/api/docs/deprecations) records its 11 December 2026 shutdown and Terra replacement. This history is not a remaining model-selection blocker; no new change to the streaming/context/security architecture is implied.

## Module boundaries

| Proposed file/module | Responsibility |
| --- | --- |
| app/main.py | Application assembly, lifespan, routes/static files |
| app/config.py | Validate environment settings |
| app/schemas.py | Typed requests, responses, action enums |
| app/routes.py | Thin HTTP/WebSocket handlers, consent/start validation, safe error mapping |
| app/conversation.py | Per-session segment revisions, bounded masked context, meaningful-update gate, follow-up count, completion |
| app/assessment.py | Responses API adapter, structured parsing, trusted instructions |
| app/privacy.py | Mask sensitive values before context retention/GPT; preserve risk meaning |
| app/audio.py | Validate/bound audio frames and conversion where needed; no local inference |
| app/speech/base.py | Small streaming STT Strategy protocol and normalised events |
| app/speech/sarvam_provider.py | Sole implemented STT strategy: provider socket, authentication, framing, event mapping |
| index.html | Vite document shell |
| src/main.jsx | React root and shared style import |
| src/ui/App.jsx | React screen rendering, language changes, and preview controls |
| src/flow.js | Explicit UI reducer; synthetic transitions gated by preview state |
| src/ui/Icon.jsx | Small decorative inline icons |
| src/ui/styles.css | Responsive older-user layout |
| src/i18n.js | Hindi/English copy, approved actions, synthetic examples, and language storage helpers |
| src/speech.js | Browser speech lifecycle, voice matching, deadlines, and cancellation |
| src/hooks/useSpeech.js | React binding and speech cleanup on unmount/page exit |
| src/hooks/useAudioStream.js | Planned microphone/PCM capture and WebSocket cleanup, consent-bound |
| vite.config.js | React build into app/static; development API proxy |
| app/static/ | Generated React build served by FastAPI; ignored by Git |
| tests/ | Meaningful service/API tests with mocked providers |

The Stage 00 skeleton and Stage 01 React interface/browser speech controller are implemented and locally checked. All streaming/context/reasoning modules above remain planned. Only the language preference persists. Development previews require `?preview=1` plus an explicit action; production exposes no preview controls. FastAPI serves the Vite build. Use ordinary functions and a small streaming protocol with configured strategy selection. Implement only Sarvam now. Local ASR is a future extension; model downloads, quantization, CPU/GPU inference tuning, and local provider comparisons are removed from current stages. No database, durable queue, agent framework, or elaborate factory is needed.

## Planned application contract

- `GET /api/health`: readiness and safe capability flags; never secrets or filesystem paths.
- `WS /api/stream`: proposed same-origin application endpoint; it is not Sarvam's wire protocol. Validate Origin against configured application origins, connection limits, and a first `start` message containing response language, audio format, check ID if continuing, flow generation, and explicit consent. Browser audio frames carry bounded monotonically ordered sequence numbers. Controls include stop/finalize and cancel/reset. Never send a provider key to the client.
- Server events: `ready`, `transcript.partial`, `transcript.final`, `assessment`, `follow_up`, `result`, and recoverable/fatal `error`. Assign application session/segment IDs and revision numbers independently of provider fields. A partial replaces the previous hypothesis for that segment; a final commits it once. Late revisions/events from an old flow generation cannot mutate a new check.
- An assessment contains `risk_level`, `indicators`, `explanation`, `recommended_action`, and the retained three-category `verdict`. `recommended_action` is a reviewed action-code enum, rendered as a trusted localised template. Include `context_revision`, `decision_id`, `kind` (`warning`, `follow_up`, `result`), and nullable `question` to distinguish provisional warnings from completion. Stage 03 owns schema constraints. Errors never masquerade as successful assessments.
- `DELETE /api/checks/{session_id}`: clears current state on new check; short TTL is also required.

These replace the unimplemented completed-clip `/api/transcriptions` and per-turn `/api/checks` POST plan; do not build both paths for this hackathon. Only `/` and `/api/health` currently exist.

Keep random session IDs in browser memory, and bounded masked context/question count on the server (proposed idle TTL 900 seconds). Use one process and one active reasoning request per session. A small queue retains only the newest meaningful pending revision. Repeated events or decisions cannot append duplicated segments, count a follow-up twice, or replay warnings. Completed checks stay final until reset. Bound sockets, frames, stream duration, context size, retries, and usage without adding a new service.

Input language detection and response language are separate. A stable, meaningful update may trigger a provisional warning; a final segment or explicit Done requests assessment of the latest context. Do not call GPT on every partial, drop negation/revisions, or show `looks_safe` during incomplete speech. Ask at most two necessary questions across the entire check, after the user's turn ends. Partial events and interim warnings never increase that count. Show warnings promptly; stop capture and discard queued audio before spoken output so the app does not transcribe itself. Final results must refer to the latest finalised context.

## Existing code to migrate after approval

| Existing file(s) | Conflict or missing capability |
| --- | --- |
| `app/config.py` | Configuration migration complete: Sarvam key/model, Terra default/override, optional independent keys, retained bounds, and both secrets excluded from repr. Runtime provider checks belong to the future adapters. |
| `.env.example` | Secret-free Sarvam/Terra template migrated. Local `.env` model entries updated with unrelated entries preserved. No credentials belong in Git. |
| `tests/test_config.py` | Updated defaults/overrides, optional independent keys, blank fallback, invalid provider/model, repr redaction, and template checks; numeric/environment tests preserved. |
| `app/main.py`, `scripts/verify_stage00.py` | Only health/static serving exists, and the smoke test asserts exactly two routes/capabilities false. Extend both when new endpoints are actually implemented; configuration alone must not claim readiness. |
| `src/ui/App.jsx`, `src/flow.js`, `src/i18n.js` | Normal microphone is disabled and state transitions are synthetic. Add consent, live partial/final handling, warning state, redacted captions, and current external-processing copy. Preserve localisation, safe rendering, and development-preview isolation. |
| `tests/frontend/flow.test.js` | Its normal-flow prohibition is correct for the current scaffold; update it to allow actual provider events after consent while retaining the prohibition on synthetic production results. |
| `vite.config.js` | HTTP proxy has no WebSocket upgrade setting; add `ws: true` when the stream is implemented. |
| `src/hooks/useSpeech.js`, `src/speech.js` | Reusable browser TTS already exists. Coordinate microphone/queue shutdown with it; preserve cancellation and language matching. |
| `requirements.txt`, `requirements.lock.txt`, `.gitignore` | No local ASR packages were installed. Choose/pin a supported async Sarvam client or direct WebSocket client only after a working install; old model ignore entries can remain harmless safeguards. |

The new consent flow, masking, context manager, STT strategy, and Responses integration do not yet exist. No real Sarvam/OpenAI calls or new latency/accuracy measurements have been performed. Keep previous milestones as historical evidence, not evidence that this revised pipeline works.

## References for implementation

- [Sarvam Realtime endpoint reference](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe/realtime/ws)
- [OpenAI conversation state](https://developers.openai.com/api/docs/guides/conversation-state)
- [Browser microphone and secure contexts](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)
- [AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet)
- [Available browser voices](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/getVoices)

Read current primary documentation when implementation needs exact SDK syntax. Pin dependency versions after a working install, not by inventing version numbers in this plan.

# Product, requirements, and architecture

Purpose: preserve the agreed scope and user experience so implementation does not drift.

Status: Stage 00/01 local milestones remain valid. Stage 02 implements consent-bound PCM capture, FastAPI streaming, the Sarvam strategy, and redacted captions; local checks pass, but live recognition/phone acceptance remains open. Context management, Responses reasoning, and warnings remain planned. Defaults remain `saaras:v4` and `gpt-6.1-terra`. See Stage 02 for current evidence and limitations.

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

The user confirmed on 17 December 2026 that the hackathon permits external STT APIs. Sarvam streaming is implemented; account access remains untested. No assignment PDF or official sample pack exists in this checkout. Per-check app consent is separate from event permission. No local STT implementation is included.

Excluded initially: detecting incoming numbers, accessing WhatsApp or cellular calls, analysing live call audio, reporting a complaint automatically, screenshots, link reputation, family sharing, offline claims, Parts B/C. These are not dependencies for Part A.

## First launch and localisation

1. Show large options: `हिन्दी — हिन्दी में बात करें` and `English — Continue in English`.
2. Provide a short bilingual invitation. Initial audio may require a user gesture: include an obvious listen action; do not depend on autoplay before interaction.
3. Store only `hi-IN` or `en-IN` in localStorage, and validate values when reading it. Set document language appropriately.
4. After selection, app-generated copy, errors, microphone instructions, model questions, results, and speech use that language. Technical errors remain server-side. Browser permission dialogs are controlled by the OS/browser and may follow device language.
5. A labelled language button remains available. Changing language stops audio/recording and starts a fresh check; it never carries a Hindi conversation into a new English session.
6. Recognise Hindi, English, and Hinglish using automatic input-language detection. Detection never changes the user's Hindi/English response preference. Hinglish is mixed-language input, not a third required interface locale; test its recognition separately rather than promise accuracy.
7. Before audio capture or provider connections, explain the selected provider processing in the chosen language. Stage 02 discloses Sarvam and possible provider retention, with GPT explicitly unconnected; Stage 03 must extend consent for masked descriptions sent to OpenAI. Require an explicit continue/consent action with decline available. Cancel/withdrawal ends consent for further capture/transmission; ask again for a new check. Done stops capture and allows the already-consented buffered frames to finalise. Keep consent only in memory for the current check; do not persist it, recordings, or conversation content on the device.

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

| File/module (future modules labelled) | Responsibility |
| --- | --- |
| app/main.py | Application assembly, lifespan, routes/static files |
| app/config.py | Validate environment settings |
| app/schemas.py (future) | Typed reasoning responses and action enums |
| app/streaming.py | Consent/start validation, bounded PCM, segment revisions, relay, deadlines, safe errors |
| app/conversation.py (future) | Bounded masked context, meaningful-update gate, follow-up count, completion |
| app/assessment.py (future) | Responses API adapter, structured parsing, trusted instructions |
| app/privacy.py | Conservative caption masking; extend/test cross-segment PII handling before GPT |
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
| src/hooks/useAudioStream.js | Consent-bound React stream lifecycle and page/unmount cleanup |
| src/audio/ | PCM conversion, worklet, browser resource ownership, and WebSocket controller |
| src/ui/StreamPanel.jsx | Consent/replay, provisional/final captions, Done, withdrawal, and recovery |
| vite.config.js | React build into app/static; development API proxy |
| app/static/ | Generated React build served by FastAPI; ignored by Git |
| tests/ | Meaningful service/API tests with mocked providers |

Stage 00/01 and Stage 02 local implementation checks are recorded in their guides. Streaming/capture are implemented; conversation context, reasoning, and warnings remain future. Only language preference persists. Development previews require `?preview=1` plus an explicit action; production exposes no preview controls. FastAPI serves the Vite build. Sarvam is the sole strategy. Local ASR, model downloads, quantization, inference tuning, and provider comparisons remain outside current stages. No database, durable queue, agent framework, or elaborate factory is needed.

## Application contract and future extensions

- `GET /api/health`: readiness and safe capability flags; never secrets or filesystem paths.
- `WS /api/stream`: implemented same-origin endpoint, separate from Sarvam's protocol. Validate configured Origin, admission limits, then explicit consent, response language, generation, and audio format in `start`. Binary PCM carries a four-byte monotonic sequence prefix. Controls are `stop` and `cancel`; see Stage 02 for the exact contract. There is no server context continuation yet.
- Implemented server events: `ready`, `transcript.partial`, `transcript.final`, `complete`, and safe `error`. Application IDs and revisions prevent duplicate finals and stale updates. `assessment`, `follow_up`, and `result` belong to future stages. Health's `transcription_configured` means key presence only; false availability flags do not authenticate provider access.
- An assessment contains `risk_level`, `indicators`, `explanation`, `recommended_action`, and the retained three-category `verdict`. `recommended_action` is a reviewed action-code enum, rendered as a trusted localised template. Include `context_revision`, `decision_id`, `kind` (`warning`, `follow_up`, `result`), and nullable `question` to distinguish provisional warnings from completion. Stage 03 owns schema constraints. Errors never masquerade as successful assessments.
- Future `DELETE /api/checks/{session_id}`: clears retained reasoning context; short TTL will also be required. Stage 02 retains no server conversation content after socket cleanup.

These replace the unimplemented completed-clip upload plan. Current routes are `/`, `/api/health`, and WebSocket `/api/stream`, plus generated static assets. Future reasoning contracts below are not implemented.

Keep random session IDs in browser memory, and bounded masked context/question count on the server (proposed idle TTL 900 seconds). Use one process and one active reasoning request per session. A small queue retains only the newest meaningful pending revision. Repeated events or decisions cannot append duplicated segments, count a follow-up twice, or replay warnings. Completed checks stay final until reset. Bound sockets, frames, stream duration, context size, retries, and usage without adding a new service.

Input language detection and response language are separate. A stable, meaningful update may trigger a provisional warning; a final segment or explicit Done requests assessment of the latest context. Do not call GPT on every partial, drop negation/revisions, or show `looks_safe` during incomplete speech. Ask at most two necessary questions across the entire check, after the user's turn ends. Partial events and interim warnings never increase that count. Show warnings promptly; stop capture and discard queued audio before spoken output so the app does not transcribe itself. Final results must refer to the latest finalised context.

## Existing code to migrate after approval

| Existing file(s) | Conflict or missing capability |
| --- | --- |
| `app/config.py` | Sarvam/Terra defaults, independent optional keys, exact allowed origins, stream limits, and secrets excluded from repr. Actual account access remains unverified. |
| `.env.example` | Secret-free models/origins/limits. The user is privately configuring ignored `.env`; it was untouched during Stage 02. |
| `tests/test_config.py` | Updated defaults/overrides, optional independent keys, blank fallback, invalid provider/model, repr redaction, and template checks; numeric/environment tests preserved. |
| `app/main.py`, `scripts/verify_stage00.py` | Health/static plus thin streaming route; HTTP smoke checks include generated worklet assets. Local socket smoke uses an injected test strategy, never a production mock flag. |
| `src/ui/App.jsx`, `src/flow.js`, `src/i18n.js` | Live consent/capture/captions enabled; synthetic previews stay development-only. Warning and reasoning states remain future work. |
| `tests/frontend/flow.test.js`, `tests/frontend/audio.test.js` | Real capture entry allowed; synthetic production results prohibited; mocked transport/worklet lifecycle covered. |
| `vite.config.js` | HTTP and WebSocket proxy enabled with `ws: true`. |
| `src/hooks/useSpeech.js`, `src/speech.js` | Browser TTS reused for consent; stopped before capture. Real phone voice quality remains unverified. |
| `requirements.txt`, `requirements.lock.txt`, `.gitignore` | Direct `websockets==17.4` dependency matches installed lock. No local ASR package; credentials/audio/build outputs remain ignored. |

Consent, basic caption masking, STT strategy, and streaming now exist. Masking is not complete anonymisation; extend/test it before future GPT requests. Context manager and Responses integration remain absent. No real Sarvam/OpenAI calls or measured provider latency/accuracy exist. Preserve prior evidence without treating mocked transport as recognition validation. The target diagram above includes future context/reasoning/warning components.

## References for implementation

- [Sarvam Realtime endpoint reference](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe/realtime/ws)
- [OpenAI conversation state](https://developers.openai.com/api/docs/guides/conversation-state)
- [Browser microphone and secure contexts](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)
- [AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet)
- [Available browser voices](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/getVoices)

Read current primary documentation when implementation needs exact SDK syntax. Pin dependency versions after a working install, not by inventing version numbers in this plan.

## Latest implementation evidence

Stage 02 real Sarvam English streaming through FastAPI passed after private key/model field correction; multilingual and phone gates remain open. Stage 03 context/Responses/actions modules now exist as a tested backend foundation. They are not connected to the microphone flow: consent must first include OpenAI processing, masking needs broader coverage, and session/cancellation integration remains pending. OpenAI account check returned HTTP 429 credit_balance_exhausted. Earlier planned-module/account-access statements describe the pre-integration plan; current details are in Stages 02 and 03. No Stage 04 work was done.

Stage 03 consent/transport follow-on is now implemented after separate approval: strict reasoning_consent opt-in on WS /api/stream, assessing/assessment events after Done and finalisation, socket-scoped context, up to two follow-up turns, and cancellation-safe reasoning. No new HTTP endpoint or persistent session registry was added. React renders questions/results without automatic speech; Stage 04 remains separate. Earlier notes about no microphone connection are superseded by this update. Live reasoning remains unverified pending account credit.

Stage 04 spoken-result follow-on (separately approved): `src/decisionSpeech.js` composes reviewed bilingual result/question speech, and `StreamPanel` handles speak-once/replay/stop using the existing controller. Recording stays off while results/questions speak; follow-up capture requires a new tap. Partial-stream warnings/corrections and observed phone acceptance remain pending. Current frontend suite: 32 passing tests. This supersedes earlier statements that no spoken-result integration exists; it does not establish live GPT or phone success.

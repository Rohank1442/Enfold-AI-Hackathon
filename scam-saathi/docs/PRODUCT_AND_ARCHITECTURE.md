# Product, requirements, and architecture

Purpose: preserve the agreed scope and user experience so implementation does not drift.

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

The brief does not clearly define the start of its 20-second clock. Measure recording-stop to first substantive spoken result and to completed spoken result. For follow-up cases also record total conversation time and number of turns; do not claim an acknowledgement satisfies the result target.

## Scope

Included: spoken descriptions of suspicious calls/messages, language preference, limited clarification, assessment, immediate safe guidance, replay, and a new-check action. Text entry may be an accessibility/debug fallback but never replaces working voice.

Excluded initially: detecting incoming numbers, accessing WhatsApp or cellular calls, analysing live call audio, reporting a complaint automatically, screenshots, link reputation, family sharing, offline claims, Parts B/C. These are not dependencies for Part A.

## First launch and localisation

1. Show large options: `हिन्दी — हिन्दी में बात करें` and `English — Continue in English`.
2. Provide a short bilingual invitation. Initial audio may require a user gesture: include an obvious listen action; do not depend on autoplay before interaction.
3. Store only `hi-IN` or `en-IN` in localStorage, and validate values when reading it. Set document language appropriately.
4. After selection, app-generated copy, errors, microphone instructions, model questions, results, and speech use that language. Technical errors remain server-side. Browser permission dialogs are controlled by the OS/browser and may follow device language.
5. A labelled language button remains available. Changing language stops audio/recording and starts a fresh check; it never carries a Hindi conversation into a new English session.
6. Hinglish can be spoken, but recognition quality is a measured limitation, not a promise.

## Screens and states

| State | Visible main action | Spoken/visible behaviour |
| --- | --- | --- |
| Language choice | Choose language | Options in their own scripts |
| Ready | Tell me about the call/message | Short invitation; never request secret values |
| Listening | Done speaking | Clear recording indicator; cancel available |
| Transcribing | Wait | Brief status; no false verdict |
| Assessing | Wait | Brief acknowledgement if needed; avoid repeated speech |
| Follow-up | Answer by voice | Ask one short question; record only after app speech ends and user starts recording |
| Result | Hear again | Verdict, reason, next action; secondary new-check action |
| Recoverable error | Retry or hear again | Explain the specific problem simply; retain safe context where possible |

Use large tap targets (design goal at least 48 CSS pixels), readable fonts (roughly 20px body), high contrast, labels plus icons, and minimal motion. Do not encode meaning only in colour. Do not force transcript review on every turn; offer a correction/re-record action without preventing a voice-only journey. Render untrusted text with React text interpolation; never use `dangerouslySetInnerHTML`.

Scam example: `लिंक मत खोलिए। यह धोखाधड़ी लगती है। अकाउंट बंद करने का डर दिखाकर OTP मांगा जा रहा है। अपने बैंक कार्ड पर लिखे नंबर से बैंक से पुष्टि कीजिए।`

Uncertain example: `पक्का नहीं कह सकते। केवल बैंक का नाम बताने से पहचान की पुष्टि नहीं होती। अपने बैंक कार्ड पर लिखे नंबर से पुष्टि कीजिए।`

## Architecture and boundaries

Android Chrome serves the UI, records microphone audio, uploads the completed clip, and speaks the final text using device/browser voices. A same-origin FastAPI backend converts audio, transcribes with the selected adapter, maintains a short-lived check, and calls GPT for a structured decision. Browser speech output has device-dependent voices and is not guaranteed open source or offline.

| Proposed file/module | Responsibility |
| --- | --- |
| app/main.py | Application assembly, lifespan, routes/static files |
| app/config.py | Validate environment settings |
| app/schemas.py | Typed requests, responses, action enums |
| app/routes.py | Thin HTTP endpoints and error mapping |
| app/conversation.py | Session lifecycle, follow-up limit, final-result rules |
| app/assessment.py | GPT request/structured parsing and trusted prompt |
| app/audio.py | Bounded decoding to consistent PCM; cleanup |
| app/speech/base.py | Transcription protocol and result type |
| app/speech/vosk_provider.py | Language-specific Vosk models |
| app/speech/whisper_provider.py | Multilingual faster-whisper adapter |
| index.html | Vite document shell |
| src/main.jsx | React root and shared style import |
| src/ui/App.jsx | React screen rendering, language changes, and preview controls |
| src/flow.js | Explicit UI reducer; synthetic transitions gated by preview state |
| src/ui/Icon.jsx | Small decorative inline icons |
| src/ui/styles.css | Responsive older-user layout |
| src/i18n.js | Hindi/English copy, approved actions, synthetic examples, and language storage helpers |
| src/speech.js | Browser speech lifecycle, voice matching, deadlines, and cancellation |
| src/hooks/useSpeech.js | React binding and speech cleanup on unmount/page exit |
| vite.config.js | React build into app/static; development API proxy |
| app/static/ | Generated React build served by FastAPI; ignored by Git |
| tests/ | Meaningful service/API tests with mocked providers |

The Stage 00 skeleton and Stage 01 React interface/browser speech controller are implemented and locally checked. Actual phone speech remains unverified; microphone capture, transcription, assessment, and their hooks remain planned. Only the language preference persists. Development previews need `?preview=1` plus an explicit preview action; the production build exposes no preview controls. Use JavaScript React with Vite and a Node build environment. FastAPI serves the generated build from the same origin; Node is not needed to serve that build. Consolidate tiny modules where useful. No database, queues, or custom ASR scheduling infrastructure is needed.

## Small API contract

- `GET /api/health`: readiness and safe capability flags; never secrets or filesystem paths.
- `POST /api/transcriptions`: multipart `audio` plus validated `language`. Returns transcript and a non-identifying request ID. Enforce size/duration/type limits. This is not a verdict.
- `POST /api/checks`: JSON `session_id` (null on first turn), `request_id`, `language`, `transcript`. Returns session ID, `kind` (`follow_up` or `result`), `question` (nullable), `verdict` (nullable; `scam`, `looks_safe`, `not_sure`), `reason`, and an approved `action_code`. Question responses must have a question and no verdict; results must have a verdict and no question.
- `DELETE /api/checks/{session_id}`: clears current state on new check; short TTL is also required.

The server stores context and question count, not the client. Keep random session IDs in browser memory, not localStorage. Use a short idle TTL (proposed 15 minutes) and an upper session bound. One process initially. Prevent simultaneous turns in a session and duplicate request IDs from incrementing question count twice. A completed check remains final until reset. Rate-limit bounded public inference endpoints without introducing a new service.

## References for implementation

- [Vosk model list and licences](https://alphacephei.com/vosk/models)
- [faster-whisper CPU/INT8 setup](https://github.com/SYSTRAN/faster-whisper)
- [OpenAI structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs)
- [Browser microphone and secure contexts](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)
- [MediaRecorder](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder)
- [Available browser voices](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/getVoices)

Read current primary documentation when implementation needs exact SDK syntax. Pin dependency versions after a working install, not by inventing version numbers in this plan.

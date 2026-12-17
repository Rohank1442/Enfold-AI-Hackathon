# Stage 02 — Sarvam streaming speech input

Purpose: stream the user's description from React/Chrome through FastAPI to Sarvam, receive partial/final transcripts, and test Hindi, English, and Hinglish. Prerequisite: the existing Stage 00/01 scaffold and fresh implementation approval. Complete pending phone voice checks alongside integration.

## Gates and verified API choice

The user confirmed on 17 December 2026 that the hackathon permits external STT APIs and approved Stage 02 implementation. No assignment PDF is present in this checkout; this records the user's confirmation. Provider account access and actual usage remain untested. Each app user must separately consent before capture or provider connection.

Use Sarvam Saaras v4 through its current Realtime interface. The [official endpoint reference](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe/realtime/ws), checked on 17 December 2026, specifies:

| Setting | Implemented value |
| --- | --- |
| Provider URL | `wss://api.sarvam.ai/speech-to-text-realtime/ws` |
| Backend authentication | `API-SUBSCRIPTION-KEY` header using `SARVAM_API_KEY` |
| Model | `STT_MODEL=saaras:v4` |
| Input language | `language_code=auto`; never force the interface language onto recognition |
| Audio | Mono raw PCM; initially `encoding=linear16`, `sample_rate=16000` |
| Partial delivery | `stream_type=balanced` initially; compare `fast` if measured latency requires it; never `simulated` |
| Output mode | Start with `transcribe`; test `codemix` on Hinglish before choosing it. Do not translate all input to English. |
| Turn handling | Provider VAD initially; Done uses the documented graceful end/final-drain sequence. Do not mix manual-only controls into VAD mode. |

The [Realtime guide](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/realtime-streaming) documents `transcript.partial` and `transcript.final`, plus detected language with automatic detection. Partials are provisional plain transcription; output-mode transformations apply to finals. The [legacy API comparison](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/which-api-to-use) shows that the older `/speech-to-text/ws` has no interim partials. Keep provider details in the adapter. Account-level support is not proven by documentation.

## Lean implementation

1. Show localised consent describing Sarvam audio processing; clearly state that GPT assessment is not connected in Stage 02. Declining must make no microphone/provider request. After consent, request browser microphone permission only on a deliberate tap. Connect the browser only to FastAPI's `/api/stream`; never put Sarvam credentials in a browser URL, bundle, socket subprotocol, or log. Stage 03 must extend consent before masked OpenAI requests.
2. Capture short PCM frames with a small React hook and AudioWorklet. Convert actual device sample rate to the negotiated format and validate it; browsers may produce 44.1/48 kHz. Use a bounded resampler if needed, not a speech-inference pipeline. MediaRecorder WebM/Opus chunks cannot be relabelled PCM or forwarded to a raw-PCM endpoint.
3. Start with approximately 100 ms frames; verify the provider's current frame limit during implementation. Validate per-frame bytes, sample alignment, audio rate, cumulative duration/bytes, monotonic sequence, and consent on the backend. Retain the proposed 45-second recording ceiling initially. Use bounded queues/backpressure; stop and explain recovery if the network cannot keep up instead of silently dropping audio or buffering indefinitely.
4. Define one small `StreamingSTT` Strategy protocol: open/configure, send audio, receive normalised partial/final/error events, finish, close. Use ordinary configuration to select the strategy. Implement only `SarvamStreamingSTT` now. Do not build a registry, local providers, racing providers, or a generic ASR platform.
5. Run upstream sending and event receiving concurrently with cancellation-safe async I/O. Map the documented provider `utterance_idx` to application session/segment IDs and revision numbers. Replace partial hypotheses for the active segment and commit a final once. Retain earlier committed captions in browser memory; Stage 03 adds server conversation context. Show captions as provisional/final and redacted; never label an empty transcript safe.
6. Done stops capture, sends final buffered frames and the documented provider end control, then waits a bounded time for the last final and session completion. Cancel/withdrawal discards unsent audio and closes both socket sides promptly. New check, language change, disconnect, navigation, and React unmount release tracks, AudioContext/worklet, listeners, timers, and queues. Do not record browser TTS.
7. Separate recoverable transport/service errors from completed transcription. Cover invalid keys, quota/rate limits, rejected formats, missing partials/finals, idle timeout, offline state, and upstream closure. Retry only transient errors with a small bounded backoff; auth/quota/configuration errors require correction. Do not imply resumable provider sessions: reconnect with an application checkpoint, drop the unfinalised partial, and ask the user to repeat the interrupted utterance. Never replay stored audio automatically or duplicate a committed segment.
8. Retain no recordings or persistent raw transcripts. Keep only bounded transient buffers needed for transmission/masking; clean up on every exit path. Provider retention policies must be disclosed separately. Log generated IDs, timing, safe error codes, and usage counters without audio, text, headers, or keys.

Local model downloads, Vosk/Whisper implementation, quantization, CPU/GPU inference optimisation, and provider comparison benchmarks are outside current scope. A future local strategy requires a new scope approval. Local inference RTF is not a primary metric for this provider-managed flow.

## Recognition cases

Use invented or permitted supplied examples, never real identifying details. Use the same reference wording for repeated runs and automatic detection in all three language groups.

| Language | Invented speech | Meaning to preserve |
| --- | --- | --- |
| Hindi | बैंक के नाम पर फोन आया। उन्होंने OTP माँगा और कहा अकाउंट बंद हो जाएगा। | OTP request and threat |
| Hindi | मेरे खाते में पैसे नहीं दिख रहे। मुझे क्या करना चाहिए? | Personal help, not automatically a scam |
| English | A caller said my parcel was held and asked me to pay a release fee. | Parcel claim and payment request |
| English | The message says my order was delivered. It asks me to do nothing. | No requested action |
| Hinglish | Bank से call आया, KYC के लिए link खोलने और OTP देने को बोला। | Mixed-language link and OTP request |
| Hindi | उन्होंने कहा OTP किसी को मत बताना। | Negated sharing; do not lose मत |
| Hinglish | Caller ने कहा don't share your OTP with anyone. | Cross-language negation |
| Silence/noise | Short silence, then background noise | No invented sentence or safety verdict |

Repeat with natural pauses, late negation, corrections, and code-switches. First establish transcription quality, then integrate context/reasoning. Stage 05 defines WER, critical-keyword/negation accuracy, P50/P95 first-partial latency, finalization latency, failure recovery, and cost measurements. Record real observations and sample counts, not invented quality/latency claims.

## Exit checklist

- [x] External STT permission is recorded; explicit consent precedes capture/provider connection in code and mocked checks.
- [ ] Actual Android Chrome PCM streaming yields true partial and final transcripts.
- [ ] Automatic detection works on separate Hindi, English, and Hinglish cases; response-language preference stays unchanged.
- [ ] Missing/duplicate/revised partials, silence, malformed/oversized frames, denied permission, Done, cancellation, disconnect, and final-drain timeout recover honestly.
- [ ] New checks/languages and reconnects cannot reuse stale partials or duplicate committed segments.
- [x] Only Sarvam is implemented behind the STT Strategy; credentials and provider frames remain backend-only.
- [ ] Recognition/latency/cost evidence is recorded using Stage 05 definitions; no raw audio retained by the app.

## Implementation and verification

Implemented on 17 December 2026. Stage 02 acceptance remains open for real Sarvam and Android evidence; do not proceed to Stage 03 yet.

- `app/speech/` owns the protocol and Sarvam Realtime adapter; `app/streaming.py` owns consent validation, frame limits, transcript identity, deadlines, and cancellation. `app/privacy.py` masks common secrets before captions leave the backend. It is conservative masking, not complete anonymisation: identifying names/addresses and secrets across separate segments need Stage 03 coverage before GPT integration.
- `src/audio/` owns a bounded 44.1/48 kHz-to-16 kHz PCM converter, AudioWorklet, resource cleanup, and transport controller. `useAudioStream` binds it to React. `StreamPanel` owns localised consent, spoken consent replay, captions, Done, and withdrawal. No recording or caption is persisted; only language preference uses localStorage.
- Consent/permission precede any provider connection. Capture frames begin only after backend readiness. Done flushes the tail before `stop`; Cancel discards unsent audio. App speech stops before capture. Hidden pages, unmount, navigation, language changes, and errors release resources. Retries retain only completed redacted captions in memory and require an explicit tap; audio is never replayed automatically.
- The adapter retries a transient handshake once; authentication/quota errors require correction. Sarvam receives `audio_input` base64 PCM and an `end` control under VAD. Final transcripts drain until `session.end`; no legacy flush control is used.

### Application WebSocket contract

Allowlisted Origin is required. The first text message within five seconds is:

```json
{"type":"start","consent":true,"language":"hi-IN","generation":"random-client-id","sample_rate":16000,"encoding":"pcm_s16le"}
```

After `ready`, binary frames contain a four-byte unsigned big-endian sequence starting at zero, followed by 2–3,200 bytes of mono PCM16 little-endian audio. Frames are normally 100 ms. Controls are `{"type":"stop"}` and `{"type":"cancel"}`. Server events are `ready`, `transcript.partial`, `transcript.final`, `complete`, and `error`. Transcript events include application session/segment IDs, order, revision, generation, masked text, and detected language. This is separate from Sarvam's wire protocol. No assessment/result events exist yet.

Default limits: 45 seconds/audio turn, at most the smaller of configured upload bytes and audio-duration bytes, 128 segments, 4,000 characters/segment, 12,000 committed caption characters, two concurrent streams, and 12 connection attempts/minute globally. Browser buffered transport is capped at about 16 KiB. Server final drain is eight seconds; browser finalization deadline is 12 seconds. One backend process is required. Use Uvicorn's explicit transport bounds from Stage 00; do not expose an unprotected hackathon server as a production service.

### Reproduce local checks

```powershell
npm test
npm run build
& .\.venv\Scripts\python.exe -m unittest discover -s tests -v
& .\.venv\Scripts\python.exe scripts/verify_stage00.py
& .\.venv\Scripts\python.exe scripts/verify_streaming.py
& .\.venv\Scripts\python.exe -m pip check
```

Observed: 28 Python tests and 28 frontend tests pass. Tests cover adapter framing/events and safe errors, consent/Origin gating, sequence/size/duration rejection, partial replacement/final deduplication, cancellation, final timeout, stale callbacks, explicit retry, backpressure, PCM conversion/worklet flush, caption masking/negation, and WER normalisation. The socket smoke script passes over actual local TCP/WebSockets using an injected **test provider**; it is not Sarvam recognition evidence. Build and real HTTP/static/worklet checks pass.

Browser observations: Hindi/English consent and decline, reset/language change, production preview isolation, and translated microphone-timeout recovery were checked. At 360 CSS pixels the consent screen did not overflow; measured buttons were at least 52 CSS pixels high. The in-app browser microphone never became ready; no real captured audio, Android recognition, intelligible consent speech, or HTTPS/WSS phone flow was verified. Latest UI fixes were also covered by the production rebuild; audible/phone checks remain pending.

At the latest private check, `SARVAM_API_KEY` was absent and the local two model entries differed from `saaras:v4` / `gpt-6.1-terra`. The user is updating the ignored `.env`; the agent has left it untouched. Correct the model entries, add the key privately, and restart FastAPI. `transcription_configured` in health reports key presence only; availability flags remain conservative false and are not authenticated probes.

### Live recognition measurements still required

Check the workspace's [Sarvam data policy](https://docs.sarvam.ai/api/platform/data-retention) before live testing: retention is workspace-controlled and can be indefinite until configured; Model APIs supports a zero-retention setting. The app cannot guarantee provider deletion. UI consent discloses possible retention. Actual account policy has not been inspected.

For synthetic or explicitly permitted uncompressed mono 16 kHz PCM16 WAV fixtures and matching reference text, run these separately after configuring the key:

```powershell
& .\.venv\Scripts\python.exe scripts/check_sarvam.py --audio '<synthetic-en.wav>' --reference '<synthetic-en.txt>' --group en --consent
& .\.venv\Scripts\python.exe scripts/check_sarvam.py --audio '<synthetic-hi.wav>' --reference '<synthetic-hi.txt>' --group hi --consent
& .\.venv\Scripts\python.exe scripts/check_sarvam.py --audio '<synthetic-hinglish.wav>' --reference '<synthetic-hinglish.txt>' --group hinglish --consent
```

The CLI paces 100 ms frames, prints numeric metrics only, and keeps reference/final text transiently for scoring. It does not create recordings. WER uses casefolded whitespace tokens with Unicode punctuation/symbols removed, combining marks preserved, and no transliteration; annotate mixed-script equivalence separately. First-partial time starts at first provider audio send; finalization ends at last final after Done (zero if already received). Application completion metrics instead time through `session.end`; browser first-partial metrics end at receipt, not rendering. These are distinct from phone end-to-end latency. Repeat per language to calculate P50/P95 with sample counts; inspect critical keywords and negation using invented phrases. Reconcile billed duration and actual account charges, including failed attempts, rather than claiming cost from fixture duration alone. No real latency, WER, cost, scam accuracy, GPT latency, or time-to-warning measurement exists yet. Stage 05 defines the remaining metrics.

Next after this acceptance evidence and fresh approval: [Stage 03](03_GPT_REASONING.md), context management followed by Responses reasoning. No Stage 03 code was added.

## Subsequent live check — 17 December 2026

The private file contained credentials in the two model fields. Moved those values to SARVAM_API_KEY/OPENAI_API_KEY and restored saaras:v4/gpt-6.1-terra without displaying secrets. Earlier missing-key observations above describe the pre-correction state.

Actual Sarvam authenticated successfully. A locally synthesised, invented English parcel-fee sentence (4.425 seconds) produced seven partial events and a final. Direct adapter measurement: first partial 594 ms, last-final latency 407 ms, billed duration 4.43 seconds, WER 0.0 using the documented normaliser (one sentence only). A second run through a real local FastAPI application WebSocket passed consent/start, sequenced PCM, partials, final, Done/session completion, and socket cleanup: seven partials, one final, first partial 641 ms, completion 469 ms, 4.43 billed seconds. Temporary synthetic WAV/reference files were deleted. No user audio or transcript was used. Total reported billed audio across these two spoken runs: 8.86 seconds; actual currency charge not inspected. A preceding authenticated handshake sent no speech.

This verifies actual provider streaming and the backend socket path, not browser microphone delivery or phone HTTPS/WSS. Hindi/Hinglish, Android capture/voices, P50/P95, keyword/negation accuracy, and actual account costs remain open. Current backend tests including Stage 03 foundation: 36 passing. Stage 03 was separately approved by the user; it remains incomplete.

Stage 03 follow-on: the application handshake now accepts optional reasoning_consent (default false). Only explicit true enables masked OpenAI assessment after STT finalisation. The normal UI includes both providers in consent; transcription-only tools/tests keep the earlier contract. See Stage 03 for assessing/assessment events and multi-turn lifecycle.

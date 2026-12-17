# Stage 02 — Sarvam streaming speech input

Purpose: stream the user's description from React/Chrome through FastAPI to Sarvam, receive partial/final transcripts, and test Hindi, English, and Hinglish. Prerequisite: the existing Stage 00/01 scaffold and fresh implementation approval. Complete pending phone voice checks alongside integration.

## Gates and verified API choice

First confirm that hackathon rules permit external STT, and record the rule or organiser confirmation. No assignment PDF is present in this checkout. Until permission is established, implement only mocks after coding approval; do not transmit real audio. Provider credentials, account access, quotas, prices, and retention terms also need verification before live testing. Existing Stage 01 consent/privacy text does not authorise external processing.

Use Sarvam Saaras v4 through its current Realtime interface. The [official endpoint reference](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe/realtime/ws), checked on 17 December 2026, specifies:

| Setting | Planned value |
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

1. Show localised consent describing Sarvam audio processing and OpenAI masked-text assessment. Declining must make no microphone/provider request. After consent, request browser microphone permission only on a deliberate tap. Connect the browser only to FastAPI's proposed `/api/stream`; never put Sarvam credentials in a browser URL, bundle, socket subprotocol, or log.
2. Capture short PCM frames with a small React hook and AudioWorklet. Convert actual device sample rate to the negotiated format and validate it; browsers may produce 44.1/48 kHz. Use a bounded resampler if needed, not a speech-inference pipeline. MediaRecorder WebM/Opus chunks cannot be relabelled PCM or forwarded to a raw-PCM endpoint.
3. Start with approximately 100 ms frames; verify the provider's current frame limit during implementation. Validate per-frame bytes, sample alignment, audio rate, cumulative duration/bytes, monotonic sequence, and consent on the backend. Retain the proposed 45-second recording ceiling initially. Use bounded queues/backpressure; stop and explain recovery if the network cannot keep up instead of silently dropping audio or buffering indefinitely.
4. Define one small `StreamingSTT` Strategy protocol: open/configure, send audio, receive normalised partial/final/error events, finish, close. Use ordinary configuration to select the strategy. Implement only `SarvamStreamingSTT` now. Do not build a registry, local providers, racing providers, or a generic ASR platform.
5. Run upstream sending and event receiving concurrently with cancellation-safe async I/O. Map provider events to application session/segment IDs and revision numbers; do not assume an undocumented provider utterance ID. Replace partial hypotheses for the active segment and commit a final once. Retain earlier committed segments for Stage 03 context, not every historical partial. Show captions as provisional/final and redacted; never label an empty transcript safe.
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

- [ ] External STT permission is recorded; consent precedes every live stream.
- [ ] Actual Android Chrome PCM streaming yields true partial and final transcripts.
- [ ] Automatic detection works on separate Hindi, English, and Hinglish cases; response-language preference stays unchanged.
- [ ] Missing/duplicate/revised partials, silence, malformed/oversized frames, denied permission, Done, cancellation, disconnect, and final-drain timeout recover honestly.
- [ ] New checks/languages and reconnects cannot reuse stale partials or duplicate committed segments.
- [ ] Only Sarvam is implemented behind the STT Strategy; credentials and provider frames remain backend-only.
- [ ] Recognition/latency/cost evidence is recorded using Stage 05 definitions; no raw audio retained by the app.

Next: [Stage 03](03_GPT_REASONING.md), first context management, then reasoning with the approved Terra model after account-access verification. Suggested user-run commit: `feat: add consent-based Sarvam streaming STT`.

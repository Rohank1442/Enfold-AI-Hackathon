# Stage 02 — voice input and Vosk/Whisper comparison

Purpose: transcribe real Android Chrome recordings and choose an ASR provider based on measurements. Prerequisite: Stages 00–01. Do not build an ASR serving platform.

## Browser capture and backend audio

Implement browser capture in the React/Vite frontend using a small hook with cleanup on cancellation and unmount. Send audio to the same-origin FastAPI API; keep model adapters on the backend.

1. Use getUserMedia for microphone input and MediaRecorder for the completed utterance. Feature-detect recording MIME types; prefer a supported Opus format and send the real type.
2. Capture only after a tap. Provide done/cancel, a visible recording state, and a 45-second ceiling. On stop/cancel/navigation release every media track and object URL.
3. Upload the actual recorded blob with language to `/api/transcriptions`. Do not rename WebM/Opus bytes to `.wav` and assume they are PCM.
4. Implement bounded conversion to mono 16 kHz signed 16-bit PCM for Vosk; use the same decoded content for fair comparison. Confirm each selected model's input rate requirements.
5. Select one decoding route supported on Windows and deployment (for example PyAV; faster-whisper also documents its bundled FFmpeg-library decoding). A subprocess route needs an installed FFmpeg executable; do not assume it exists. Bound decoded duration and file size, not just compressed size.
6. Use request-scoped temporary files only if necessary; delete on success, exception, and cancellation. Validate malformed/empty audio and do not log its contents.
7. Offload blocking decode/inference from async handlers, with a bounded inference slot. Reuse loaded models. Never spawn a new process or download weights on each request.

## Speech interface

Use one protocol such as `transcribe(audio, language) -> TranscriptionResult`, containing text, selected provider, and measured duration. Providers do not know about GPT, UI, or verdicts. Empty/unclear audio returns a retry condition rather than fabricated text. Do not compare unlike confidence scores across models.

### Vosk candidate

- Review the [official model list](https://alphacephei.com/vosk/models).
- Start with `vosk-model-small-hi-0.22` for Hindi and a small English/Indian-English model available from that list; verify its exact name and licence before download.
- Install Vosk only at this stage. Extract models outside Git and configure their paths.
- Share loaded Model instances, but create a fresh recogniser for each utterance. Use the selected language; do not reuse a Hindi recogniser state for English audio.
- Separate language models do not guarantee Hindi-English code-switching quality.

### Whisper candidate

- Use [faster-whisper](https://github.com/SYSTRAN/faster-whisper) with multilingual `small`, CPU, and INT8 for the initial comparison. Do not choose `small.en`, which is English-only.
- Use transcription, not translation. Pass the selected primary language (`hi` or `en`); test how this behaves for Hinglish.
- Install optional dependencies separately if possible; initialise only the selected runtime provider during normal app startup.
- Do not rely on NVIDIA CUDA for this laptop. Quantised CPU execution is the starting point.
- Warm the model before measurement. If download/setup is blocked, record that honestly; do not silently label an untested candidate inferior.

## Short fair comparison

Use the same invented phrases spoken naturally. Do not use real messages or identifying numbers. Keep recordings transient unless they are permitted supplied test files.

| Language | Invented example | Critical meaning to preserve |
| --- | --- | --- |
| Hindi | बैंक के नाम पर फोन आया। उन्होंने OTP मांगा और कहा अकाउंट बंद हो जाएगा। | Bank impersonation, OTP request, threat |
| Hindi | मेरे खाते में पैसे नहीं दिख रहे। मुझे क्या करना चाहिए? | Personal help, not automatically a scam |
| English | A caller said my parcel was held and asked me to pay a release fee. | Parcel claim and payment request |
| English | The message says my order was delivered. It asks me to do nothing. | No requested action |
| Hinglish | Bank से call आया, KYC के लिए link खोलने और OTP देने को बोला। | Mixed-language link and OTP request |
| Hindi | उन्होंने कहा OTP किसी को मत बताना। | Negation: warning against sharing, not a request to share |
| Silence/noise | A short silent recording | Retry, no invented sentence |

Record provider/version/model, OS/CPU/thread settings, warm inference time, audio duration, and critical-word errors. RTF = transcription compute seconds / audio seconds. Also measure stop-to-transcript latency in the actual phone path. Do not publish invented accuracy percentages or WER without reference transcripts and a documented scoring method.

Choose the provider that preserves scam-relevant meaning and meets the complete flow's latency budget. Keep the other adapter selectable if feasible, but do not ship a default that races both models on every request. If neither is usable within the deadline, discuss browser recognition as an explicit fallback; it is not guaranteed open source or offline.

## Exit checklist

- [ ] Actual phone-produced recording works, not only a preconverted WAV.
- [ ] Hindi/English and a mixed-language example were checked.
- [ ] Silence, denied permission, corrupted input, over-limit input, and cancellation recover cleanly.
- [ ] Model selection and real results are recorded; recordings are not retained.
- [ ] No blocked async event loop or per-request model download.

Next: 03_GPT_REASONING.md. Suggested commit: `feat: add speech adapters and measured provider selection`.

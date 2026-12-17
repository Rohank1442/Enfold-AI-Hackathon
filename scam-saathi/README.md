# Scam Saathi

A Hindi/English voice assistant that assesses suspicious calls and messages and explains the next safe step for older adults (Part A of the EnfoldAI Voice Track).

An older adult describes a suspicious call or message by voice, answers at most **two** necessary follow-up questions, and receives a spoken and on-screen verdict (**Scam**, **Looks safe**, or **Not sure**), one short reason, and a reviewed next action in their chosen language (`hi-IN` or `en-IN`).

## Current status (17 December 2026)

- **Implemented locally (Stages 00–04 end-of-turn flow):**
  - Bilingual React/Vite mobile UI (`hi-IN` / `en-IN`) with browser TTS playback (`src/ui/App.jsx`, `src/ui/StreamPanel.jsx`, `src/speech.js`, `src/decisionSpeech.js`).
  - Consent-gated microphone capture via `AudioWorklet` (16 kHz `pcm_s16le` frames) over same-origin `WS /api/stream` (`src/audio/`, `src/hooks/useAudioStream.js`, `app/streaming.py`).
  - Sarvam Realtime STT adapter (`STT_MODEL=saaras:v4`, `language_code=auto`) with redacted partial/final captions (`app/speech/sarvam_provider.py`, `app/privacy.py`).
  - Bounded in-memory masked conversation context, 2-question cap, and configurable reasoning via OpenAI Responses (`OPENAI_MODEL=gpt-6.1-terra`, `store=False`) or Google Gemini (`REASONING_PROVIDER=gemini`, `GEMINI_MODEL=gemini-3-flash-preview` via Google's OpenAI-compatible JSON mode) with reviewed action templates (`app/conversation.py`, `app/assessment.py`, `app/actions.py`).
- **Automated checks passing locally (mocked providers):** `41` Python unit tests (`unittest`) and `32` frontend unit tests (`npm test`).
- **Live provider & phone status:**
  - `gemini-3-flash-preview` passed a live synthetic `ResponsesReasoner.assess` call (`reasoning_ms=6032`, `input_tokens=574`, `output_tokens=103`, structured `scam` verdict). OpenAI `api.openai.com` remains blocked on account `HTTP 429 credit_balance_exhausted`.
  - **End-of-turn assessment only:** Reasoning runs after `Done` / turn finalization; mid-stream provisional warnings (`kind == "warning"`) are not implemented yet.
  - **Phone & Stage 05 measurements pending:** Real Android Google Chrome HTTPS/WSS testing, Hindi/English device voice verification, official sample-pack testing, and live latency/WER/cost measurements have not been completed.

## Install, build, and run

Verified environment: Windows, Python `3.11.9`, Node `22.22.2`, npm `10.9.7`. Run all commands from `scam-saathi\`.

### 1. Install dependencies and build the frontend

```powershell
npm ci
npm run build
```

`npm run build` outputs the production bundle into `app/static/` (served directly by FastAPI).

### 2. Create the Python virtual environment and install backend packages

```powershell
& "$env:LOCALAPPDATA\Programs\Python\Python311\python.exe" -m venv .venv
& .\.venv\Scripts\python.exe -m pip install -r requirements.txt -c requirements.lock.txt
```

### 3. Configure `.env`

Copy `.env.example` to `.env` (already ignored by Git) and add your backend-only keys:

```dotenv
SARVAM_API_KEY=
OPENAI_API_KEY=
GEMINI_API_KEY=
STT_PROVIDER=sarvam
STT_MODEL=saaras:v4
REASONING_PROVIDER=openai
OPENAI_MODEL=gpt-6.1-terra
GEMINI_MODEL=gemini-3-flash-preview
MAX_AUDIO_SECONDS=45
MAX_UPLOAD_BYTES=8388608
SESSION_TTL_SECONDS=900
APP_ORIGINS=http://127.0.0.1:8000,http://localhost:8000,http://127.0.0.1:5173,http://localhost:5173
MAX_STREAMS=2
```

Notes on configuration:
- Set `REASONING_PROVIDER=gemini` and add `GEMINI_API_KEY` (plus optional `GEMINI_MODEL`, default `gemini-3-flash-preview`) to use Google AI Studio's free tier; set `REASONING_PROVIDER=openai` with `OPENAI_API_KEY` (and funded Organization/Project API credits) for OpenAI Responses.
- Keep all API keys strictly in backend configuration; never expose them in `VITE_*` variables, URLs, or logs.
- `load_dotenv()` does **not** override environment variables already set in your terminal or Windows User/System environment variables.
- Run **one** Uvicorn worker (`--workers` is not used) because active conversation state is held in process memory.

### 4. Start the app

**Production-built UI served by FastAPI (recommended):**

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Open **`http://127.0.0.1:8000/`** (or `http://localhost:8000/`) in your browser. Basic readiness is at `http://127.0.0.1:8000/api/health`.

**Development mode (Vite hot-reload + `?preview=1` screen previews):**

Keep FastAPI running on port `8000` in Terminal 1, and in Terminal 2 run:

```powershell
npm run dev
```

Open **`http://127.0.0.1:5173/`** (Vite proxies `/api` HTTP and WebSocket traffic to `127.0.0.1:8000`). Append `?preview=1` to inspect static screen previews in dev mode; production builds never expose preview controls.

### 5. Open on an Android phone over HTTPS/WSS

Mobile microphone capture (`getUserMedia`) requires a secure HTTPS context:

1. Install `cloudflared` and start a Cloudflare Quick Tunnel while FastAPI is running on port `8000`:
   ```powershell
   cloudflared tunnel --url http://127.0.0.1:8000
   ```
2. Add the printed `https://...trycloudflare.com` origin (exact origin, no trailing slash) to `APP_ORIGINS` in `.env` and restart `uvicorn`.
3. Open that `https://...` URL in Android Chrome. Ensure usable Hindi and English voices are available in the device TTS settings.

## Automated tests and smoke checks

```powershell
# Backend unit tests (41 tests, mocked Sarvam/OpenAI/Gemini providers)
.\.venv\Scripts\python.exe -m unittest discover -s tests -v

# Frontend unit tests (32 tests, mocked browser audio/WebSocket/speech APIs)
npm test

# Local HTTP and WebSocket smoke checks (uses ports 8001 and 8002 with fake STT)
.\.venv\Scripts\python.exe scripts\verify_stage00.py
.\.venv\Scripts\python.exe scripts\verify_streaming.py

# Dependency check
.\.venv\Scripts\python.exe -m pip check
```

For synthetic Sarvam WAV accuracy/latency checks (only with explicit `--consent` and permitted audio):

```powershell
.\.venv\Scripts\python.exe scripts\check_sarvam.py --audio <16khz_mono_pcm.wav> --reference <transcript.txt> --consent
```

## Architecture

```
React in Chrome ──(WS /api/stream after consent)──▶ FastAPI backend (single process)
                                                          │
                         ┌────────────────────────────────┴───────────────────────────────┐
                         ▼                                                                ▼
              Sarvam Realtime STT                                        Conversation + OpenAI Responses
          (saaras:v4, language=auto)                                   (masked context, gpt-6.1-terra, store=False)
                         │                                                                │
                         └──────────────▶ Redacted captions + structured verdict/follow-up ◀┘
                                                          │
                                                          ▼
                                             Browser SpeechSynthesis (hi-IN / en-IN)
```

Key modules:
- Backend: `app/main.py` (routes/static), `app/config.py` (env validation), `app/streaming.py` (WebSocket gate, audio budgets, transcript tracker, turn relay), `app/speech/sarvam_provider.py` (Sarvam Realtime adapter), `app/privacy.py` (regex masking), `app/conversation.py` (masked session state, 2-question cap), `app/assessment.py` (OpenAI Responses + Pydantic validation), `app/actions.py` (localised official action templates).
- Frontend: `src/ui/App.jsx`, `src/ui/StreamPanel.jsx`, `src/flow.js`, `src/i18n.js`, `src/speech.js`, `src/decisionSpeech.js`, `src/audio/` (`capture.js`, `capture.worklet.js`, `pcm.js`, `stream.js`), `src/hooks/` (`useSpeech.js`, `useAudioStream.js`).

## Privacy, safety, and limitations

- **Consent & minimal persistence:** Only the `hi-IN` / `en-IN` preference is stored in `localStorage`. Explicit consent is required per check before microphone capture or external streaming; declining or cancelling stops capture and closes sockets immediately.
- **Masking & no content logging:** `mask_transcript` and identity masking redact digits, spoken numbers, links, emails, and secret values while keeping negation and risk indicators before captions are displayed or text is sent to OpenAI. Audio and conversation text are kept only transiently in memory and are not persisted or logged.
- **Provider retention & network dependency:** Live transcription and reasoning require network access and external APIs (Sarvam receives audio; OpenAI or Google Gemini receives masked text). Note that Google AI Studio's free tier may permit Google to use submitted prompts/outputs to improve products, and app-side transient handling (`store=False` on OpenAI) does not imply zero provider-side retention. Also note the UI consent banner text currently still names OpenAI.
- **Safety boundaries:** The assistant never asks for OTP/PIN/CVV/passwords/account numbers, never advises screen sharing or moving money to a "safe account", and does not perform incoming-call interception, caller reputation checks, or guaranteed fraud detection.

## Build guides

- [Product and architecture](docs/PRODUCT_AND_ARCHITECTURE.md)
- [00 Setup](docs/00_SETUP.md)
- [01 Phone UI and language](docs/01_PHONE_UI.md)
- [02 Streaming speech input](docs/02_SPEECH_INPUT.md)
- [03 Context and GPT reasoning](docs/03_GPT_REASONING.md)
- [04 Warnings and spoken flow](docs/04_INTEGRATION.md)
- [05 Test and submit](docs/05_TEST_AND_SUBMIT.md)

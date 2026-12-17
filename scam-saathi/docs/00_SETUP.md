# Stage 00 — set up the project

Purpose: preserve the completed FastAPI/React setup and document the approved Sarvam/Terra backend configuration. Prerequisite: read AGENTS.md and PRODUCT_AND_ARCHITECTURE.md. No local speech models are required.

## Available and still needed

Python 3.11.9, Git, Node 22.22.2, and npm 10.9.7 are available. Backend dependencies are installed in `.venv`, React/Vite dependencies are installed, and local Stage 00 checks passed. The `py` launcher fails to discover Python here; use the explicit interpreter path below. API billing, phone HTTPS, and deployment remain untested.

Live integration needs usable Sarvam and OpenAI API accounts, with external STT permission confirmed by the user on 17 December 2026 and per-check localised user consent still required. A ChatGPT subscription does not establish API credit. Create/store keys privately; never paste them in chat. The approved initial reasoning model is `gpt-6.1-terra`; verify account access with a synthetic Responses request and benchmark latency during integration. [Official API support](PRODUCT_AND_ARCHITECTURE.md#verified-api-decisions) has been checked. No provider call is needed for setup-only checks.

## Actions

1. Open this exact project directory in Codex or VS Code.
2. Initialise Git here after checking it is not already inside a repository you intend to use.
3. Create a Python 3.11 virtual environment from this project root:

```powershell
Set-Location '<project-root>'
& "$env:LOCALAPPDATA\Programs\Python\Python311\python.exe" -m venv .venv
& .\.venv\Scripts\python.exe -m pip install --upgrade pip
```

4. The current requirements files record the tested Stage 00 dependencies: FastAPI, Uvicorn, OpenAI SDK, Pydantic, python-multipart, and python-dotenv. Install those verified requirements below. Stage 02 adds direct websockets==17.4, already present in the installed lock. The old multipart dependency is historical, not a requirement to build a clip-upload API.

```powershell
& .\.venv\Scripts\python.exe -m pip install -r requirements.txt -c requirements.lock.txt
```

5. Keep `.env`, `.venv/`, caches, temporary audio, and recordings ignored. Existing model-download exclusions may remain defensive safeguards; no model downloads belong to the current plan. Keep dependency definitions and synthetic reference text tracked.
6. Create `.env.example` with empty secret values; create ignored `.env` locally. Load it server-side only.
7. The app assembly, configuration, health route, and React/Vite scaffold are implemented. The Vite build outputs to `app/static`, served by FastAPI from the same origin. Stage 01 language and browser TTS work builds on this. Stage 02 adds Sarvam streaming; GPT assessment remains unimplemented.
8. After app/main.py exists, run:

```powershell
& .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --ws-max-size 4096 --ws-max-queue 8
```

Build the frontend first with `npm ci` and `npm run build` from the project root. `npm run dev` proxies HTTP and WebSocket `/api` to FastAPI on port 8000. The phone flow will use the FastAPI same-origin HTTPS/WSS build.

9. Open `http://127.0.0.1:8000` on this computer. This is not the phone URL. Establish an HTTPS route for the phone early: deploy to a suitable host or use a temporary HTTPS development tunnel if available. Document setup when chosen; an HTTP LAN address is not an adequate phone microphone solution.

## Backend configuration

Implemented configuration: `app/config.py` and the secret-free `.env.example` now use Sarvam and Terra. Keep the ignored local `.env` aligned with the template; the user is updating it privately and it was untouched during Stage 02. Template:

```dotenv
SARVAM_API_KEY=
OPENAI_API_KEY=
STT_PROVIDER=sarvam
STT_MODEL=saaras:v4
OPENAI_MODEL=gpt-6.1-terra
MAX_AUDIO_SECONDS=45
MAX_UPLOAD_BYTES=8388608
SESSION_TTL_SECONDS=900
APP_ORIGINS=http://127.0.0.1:8000,http://localhost:8000,http://127.0.0.1:5173,http://localhost:5173
MAX_STREAMS=2
```

| Variable | Meaning |
| --- | --- |
| SARVAM_API_KEY | Backend-only Sarvam secret; required when streaming is enabled |
| OPENAI_API_KEY | Backend-only OpenAI secret; required when reasoning is enabled |
| STT_MODEL | `saaras:v4`; validated by the selected strategy |
| OPENAI_MODEL | Configurable Responses model, initially `gpt-6.1-terra`; benchmark latency during integration |
| STT_PROVIDER | `sarvam`; only accepted provider setting. Sarvam is the sole implemented strategy. |
| MAX_AUDIO_SECONDS | 45-second default ceiling per user recording turn |
| MAX_UPLOAD_BYTES | 8 MiB configured ceiling, further limited by duration; PCM payloads have a separate 3,200-byte frame bound |
| SESSION_TTL_SECONDS | Reserved for Stage 03 context expiry: 900 seconds |
| APP_ORIGINS | Comma-separated exact HTTP(S) origins allowed to open application sockets; no wildcards or paths |
| MAX_STREAMS | Concurrent streams per single backend process; default two, maximum eight |

The old local-model fields were removed from active settings and `.env.example`; obsolete providers are rejected. Missing/blank model values use `saaras:v4` and `gpt-6.1-terra`. An explicit `OPENAI_MODEL` is configurable; `STT_MODEL` currently validates the selected Saaras v4 contract. Both keys are excluded from settings repr and are independently optional in setup-only mode. Do not log settings or require OpenAI access just to configure/test STT. Health configured flags report key presence only; availability flags remain false pending live verification, not authenticated probes. No secrets may use a `VITE_` prefix or appear in browser assets, URLs, frames, or logs. Verify account access separately from syntactically valid settings.

## Exit checklist

- [x] Root page and health route run under Uvicorn; React JS/CSS assets return HTTP 200.
- [x] Updated configuration tests validate defaults/overrides, independent optional keys, blank fallback, obsolete-provider rejection, numeric limits, environment precedence, both secrets redacted from repr, and the secret-free template. Historical Stage 00 checks remain recorded.
- [x] Secret values, virtual environment, model files, recordings, and generated assets are ignored by Git.
- [x] Phone HTTPS method selected and documented below; installation and actual phone access remain pending.
- [x] README records installed versions, six passing configuration tests, HTTP checks, and the successful React build. Browser TTS was added in Stage 01; Sarvam streaming implementation/local checks are recorded in Stage 02, and reasoning remains future.

## Phone HTTPS method

Use a Cloudflare Quick Tunnel for development. After installing `cloudflared` using its [official downloads](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/), keep FastAPI running on port 8000 and run:

```powershell
cloudflared tunnel --url http://127.0.0.1:8000
```

Add the printed exact HTTPS origin to APP_ORIGINS in private backend configuration and restart FastAPI, then open that URL on Android Chrome. Preserve local origins if needed; update the allowlist whenever the tunnel URL changes. The [official Quick Tunnel documentation](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) explains that the temporary URL depends on the local server and tunnel processes remaining online. The URL changes on restart. This is the selected development method, not a deployed service. `cloudflared` is not currently installed; tunnel launch, HTTPS requests, and real-phone access have not been verified. Complete these before claiming phone readiness.

## Reproduce local verification

```powershell
& .\.venv\Scripts\python.exe -m unittest discover -s tests -v
& .\.venv\Scripts\python.exe scripts/verify_stage00.py
& .\.venv\Scripts\python.exe -m pip check
```

The smoke script starts one temporary Uvicorn process on port 8001, checks real HTTP responses, and terminates that process. No API key or speech model is needed.

Stage 00 implementation note: React with Vite was selected for the frontend by the user. This replaces the original no-build-step plain HTML proposal while keeping FastAPI as the same-origin backend and static build host.

Next: 01_PHONE_UI.md. Suggested commit after implementation: `chore: bootstrap FastAPI app and private configuration`.

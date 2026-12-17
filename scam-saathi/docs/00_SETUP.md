# Stage 00 — set up the project

Purpose: get a minimal backend running before downloading speech models. Prerequisite: read AGENTS.md and PRODUCT_AND_ARCHITECTURE.md.

## Available and still needed

Python 3.11.9, Git, Node 22.22.2, and npm 10.9.7 are available. Backend dependencies are installed in `.venv`, React/Vite dependencies are installed, and local Stage 00 checks passed. The `py` launcher fails to discover Python here; use the explicit interpreter path below. API billing, phone HTTPS, and deployment remain untested.

The developer needs an OpenAI API key with usable API access; a ChatGPT subscription is not evidence of API credit. Create/store the key privately. Never paste it in chat. Choose a GPT model available to that account that supports the structured-output API used by the implementation. Keep the name configurable and confirm it with one tiny synthetic request.

## Actions

1. Open this exact project directory in Codex or VS Code.
2. Initialise Git here after checking it is not already inside a repository you intend to use.
3. Create a Python 3.11 virtual environment from this project root:

```powershell
Set-Location '<project-root>'
& "$env:LOCALAPPDATA\Programs\Python\Python311\python.exe" -m venv .venv
& .\.venv\Scripts\python.exe -m pip install --upgrade pip
```

4. Create requirements.txt for the core backend: FastAPI, Uvicorn, OpenAI Python SDK, python-multipart, and one environment-loading approach. Add pytest/httpx only for relevant tests. Install the verified requirements:

```powershell
& .\.venv\Scripts\python.exe -m pip install -r requirements.txt -c requirements.lock.txt
```

5. Create `.gitignore` before secrets or models: exclude `.env`, `.venv/`, Python/test caches, model downloads, temporary audio, and local benchmark recordings. Keep dependency definitions and synthetic text fixtures tracked.
6. Create `.env.example` with empty secret values; create ignored `.env` locally. Load it server-side only.
7. Create app assembly, configuration, health route, and a minimal React/Vite landing page. The Vite build outputs to `app/static`, which FastAPI serves from the same origin. No assessment or speech model download yet.
8. After app/main.py exists, run:

```powershell
& .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Build the landing page first with `npm ci` and `npm run build` from the project root. For frontend development, use `npm run dev`; it proxies `/api` to FastAPI on port 8000. The phone flow will use the FastAPI same-origin build.

9. Open `http://127.0.0.1:8000` on this computer. This is not the phone URL. Establish an HTTPS route for the phone early: deploy to a suitable host or use a temporary HTTPS development tunnel if available. Document setup when chosen; an HTTP LAN address is not an adequate phone microphone solution.

## Configuration to introduce as used

| Variable | Meaning |
| --- | --- |
| OPENAI_API_KEY | Backend-only secret |
| OPENAI_MODEL | Verified available GPT model name |
| STT_PROVIDER | `vosk` or `whisper` |
| VOSK_HI_MODEL_PATH | Extracted Hindi model directory |
| VOSK_EN_MODEL_PATH | Extracted English model directory |
| WHISPER_MODEL | Multilingual model size, initially `small` for comparison |
| MAX_AUDIO_SECONDS | Proposed recording ceiling: 45 seconds |
| MAX_UPLOAD_BYTES | Proposed compressed-upload ceiling: 8 MiB |
| SESSION_TTL_SECONDS | Proposed idle expiry: 900 seconds |

Do not require an inactive speech provider's settings. Avoid logging config objects containing keys. Propose names consistently with implementation and explain any change.

## Exit checklist

- [x] Root page and health route run under Uvicorn; React JS/CSS assets return HTTP 200.
- [x] Invalid limits, unknown provider, and partial credentials raise useful errors. Empty credentials permit setup only.
- [x] Secret values, virtual environment, model files, recordings, and generated assets are ignored by Git.
- [x] Phone HTTPS method selected and documented below; installation and actual phone access remain pending.
- [x] README records installed versions, six passing configuration tests, HTTP checks, and the successful React build. Speech is not implemented.

## Phone HTTPS method

Use a Cloudflare Quick Tunnel for development. After installing `cloudflared` using its [official downloads](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/), keep FastAPI running on port 8000 and run:

```powershell
cloudflared tunnel --url http://127.0.0.1:8000
```

Open the printed HTTPS URL on Android Chrome. The [official Quick Tunnel documentation](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) explains that the temporary URL depends on the local server and tunnel processes remaining online. The URL changes on restart. This is the selected development method, not a deployed service. `cloudflared` is not currently installed; tunnel launch, HTTPS requests, and real-phone access have not been verified. Complete these before claiming phone readiness.

## Reproduce local verification

```powershell
& .\.venv\Scripts\python.exe -m unittest discover -s tests -v
& .\.venv\Scripts\python.exe scripts/verify_stage00.py
& .\.venv\Scripts\python.exe -m pip check
```

The smoke script starts one temporary Uvicorn process on port 8001, checks real HTTP responses, and terminates that process. No API key or speech model is needed.

Stage 00 implementation note: React with Vite was selected for the frontend by the user. This replaces the original no-build-step plain HTML proposal while keeping FastAPI as the same-origin backend and static build host.

Next: 01_PHONE_UI.md. Suggested commit after implementation: `chore: bootstrap FastAPI app and private configuration`.

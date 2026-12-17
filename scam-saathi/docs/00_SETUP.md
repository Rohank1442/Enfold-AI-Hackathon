# Stage 00 — set up the project

Purpose: get a minimal backend running before downloading speech models. Prerequisite: read AGENTS.md and PRODUCT_AND_ARCHITECTURE.md.

## Available and still needed

Python 3.11, Git, and Node executables were found on this computer while preparing these documents. Package installation, network access, API billing, and deployment have not been tested. Node is not required for the proposed frontend.

The developer needs an OpenAI API key with usable API access; a ChatGPT subscription is not evidence of API credit. Create/store the key privately. Never paste it in chat. Choose a GPT model available to that account that supports the structured-output API used by the implementation. Keep the name configurable and confirm it with one tiny synthetic request.

## Actions

1. Open this exact project directory in Codex or VS Code.
2. Initialise Git here after checking it is not already inside a repository you intend to use.
3. Create a Python 3.11 virtual environment. These commands are for the developer to run when starting implementation:

```powershell
Set-Location 'C:\Users\rohan\Documents\Codex\2026-12-17\new-chat\scam-saathi'
py -3.11 -m venv .venv
& .\.venv\Scripts\python.exe -m pip install --upgrade pip
```

4. Create requirements.txt for the core backend: FastAPI, Uvicorn, OpenAI Python SDK, python-multipart, and one environment-loading approach. Add pytest/httpx only for relevant tests. Install the verified requirements:

```powershell
& .\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

5. Create `.gitignore` before secrets or models: exclude `.env`, `.venv/`, Python/test caches, model downloads, temporary audio, and local benchmark recordings. Keep dependency definitions and synthetic text fixtures tracked.
6. Create `.env.example` with empty secret values; create ignored `.env` locally. Load it server-side only.
7. Create app assembly, configuration, health route, and a plain static landing page. No assessment or speech model download yet.
8. After app/main.py exists, run:

```powershell
& .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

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

- [ ] Root page and health route run from the documented command.
- [ ] Invalid/missing private configuration gives a useful developer error.
- [ ] Secret values and model files are ignored by Git.
- [ ] Phone HTTPS access method is selected, with setup performed early where possible.
- [ ] README records what was actually installed; no claim of functioning speech yet.

Next: 01_PHONE_UI.md. Suggested commit after implementation: `chore: bootstrap FastAPI app and private configuration`.

# Scam Saathi — implementation guide

Status: Stage 00 local setup verified on 17 December 2026. FastAPI serves the React/Vite landing page and health route. Phone HTTPS access is selected and documented but has not been exercised. Models, API connection, speech, phone tests, and deployment remain unverified. This folder is the project root; do not create another project inside it.

Build Part A of the EnfoldAI Voice Track: an older adult describes a suspicious message or call, receives at most two necessary follow-up questions, and hears a verdict, reason, and next action in Hindi or English.

## Start here

Open this folder in Codex or VS Code:

`C:\Users\rohan\OneDrive\Desktop\scam-saathi-instructions\scam-saathi`

Read [AGENTS.md](AGENTS.md) and [the product and architecture](docs/PRODUCT_AND_ARCHITECTURE.md). Then implement the numbered guides in order. No Android Studio is required.

| Order | Guide | Deliverable | Suggested share of a 180-minute build |
| --- | --- | --- | --- |
| 00 | [Setup](docs/00_SETUP.md) | Running FastAPI skeleton, private configuration | 15 min |
| 01 | [Phone UI and language](docs/01_PHONE_UI.md) | Localised screens, browser voice test | 30 min |
| 02 | [Speech input](docs/02_SPEECH_INPUT.md) | Real phone recordings transcribed; Vosk/Whisper comparison | 35 min |
| 03 | [GPT reasoning](docs/03_GPT_REASONING.md) | Structured assessment and bounded conversation | 35 min |
| 04 | [Complete flow](docs/04_INTEGRATION.md) | Hindi/English voice journey on Android Chrome | 30 min |
| 05 | [Test and submit](docs/05_TEST_AND_SUBMIT.md) | Phone evidence, reproducible README, GitHub submission | 35 min |

These are budgets, not promises. Recalculate against actual time remaining before starting. Reserve the last 30 minutes for real-phone testing and submission. Cut bonus features first; preserve required voice input/output and both languages.

## Decisions already made

- Android Google Chrome mobile web app, opened over HTTPS.
- First launch asks Hindi or English; remember the choice on the device. All app-generated text and speech follow it.
- FastAPI serves the React/Vite build from the same origin. Vite is used for frontend development and builds into `app/static`.
- Compare Vosk and Whisper on actual synthetic Hindi/English/Hinglish examples; use one configured provider at a time.
- GPT API performs assessment and follow-up generation. Keep the key on the backend.
- Browser speech synthesis initially; verify a usable Hindi and English voice on the phone.
- No database, accounts, stored recordings, or persistent conversation-content logs.
- No caller-number reputation, automatic call interception, native app, Parts B/C, or bonus features in the first build.

## Stage 00 setup commands

From this folder, install the frontend dependencies and build the landing page:

```powershell
npm ci
npm run build
```

With Python 3.11 installed, create the backend environment and install dependencies:

```powershell
& "$env:LOCALAPPDATA\Programs\Python\Python311\python.exe" -m venv .venv
& .\.venv\Scripts\python.exe -m pip install -r requirements.txt -c requirements.lock.txt
& .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

The app page is served at `http://127.0.0.1:8000/`; basic readiness is at `/api/health`. Python 3.11.9 is already installed at the explicit path above; the `py` launcher does not discover it in this environment. On another machine, use your Python 3.11 executable path or `py -3.11` if supported. Run one backend worker.

An empty, ignored `.env` exists locally. Copy the fields from `.env.example` when needed. Assessment credentials are optional in Stage 00; if set, provide both `OPENAI_API_KEY` and `OPENAI_MODEL` in `.env`. They are loaded only by FastAPI, never Vite. Do not prefix secrets with `VITE_`. Inactive speech model paths are optional. No external API call is performed at this stage.

`npm run dev` starts Vite for development and proxies `/api` to FastAPI on port 8000. Use the built frontend served by FastAPI for the future phone journey.

## Verified setup results

Environment: Windows, Python 3.11.9, Node 22.22.2, npm 10.9.7. Installed direct backend versions are pinned in `requirements.txt`; `requirements.lock.txt` records the Windows environment. `package-lock.json` records the frontend dependency tree.

```powershell
& .\.venv\Scripts\python.exe -m unittest discover -s tests -v
& .\.venv\Scripts\python.exe scripts/verify_stage00.py
& .\.venv\Scripts\python.exe -m pip check
```

Observed: six configuration tests passed; Uvicorn started successfully; real HTTP requests returned 200 for the health route, React document, JS/CSS assets, and OpenAPI schema. The smoke script uses temporary port 8001 and stops its server. The health response reports assessment/transcription availability as false. `pip check` passed and `npm run build` succeeded. Git ignores `.env`, `.venv`, dependencies, generated assets, models, and recordings. These checks do not establish speech or phone compatibility.

Phone HTTPS method: Cloudflare Quick Tunnel to the local FastAPI server. See [Stage 00 phone HTTPS setup](docs/00_SETUP.md#phone-https-method). The tunnel executable is not installed and no public URL or phone check has been verified.

## Progress

- [x] Read and discuss assignment.
- [x] Write implementation instructions.
- [x] 00 Local setup and verification complete; phone HTTPS procedure selected (not exercised).
- [ ] 01 Phone UI and voices checked.
- [ ] 02 Speech providers compared and selected.
- [ ] 03 GPT reasoning checked.
- [ ] 04 Full flow works on phone.
- [ ] 05 Required cases tested and repo submitted.

Before the next coding task, ask for approval as required by AGENTS.md. Stage 01 has not started.

## Before submission

Replace this documentation-first README with a user-facing project README containing the tested install/run commands, environment variables, model download instructions and licences, deployment URL if available, supported phone/browser, architecture, limitations, and actual validation results. Retain links to these build guides. Do not describe planned features as working.

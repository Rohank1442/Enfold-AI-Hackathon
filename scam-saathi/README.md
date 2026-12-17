# Scam Saathi — implementation guide

Status: Stage 01 frontend implemented and locally checked on 17 December 2026. React/Vite provides Hindi/English selection, localised mobile screens, and browser speech controls. FastAPI serves the production build and health route. Real Android speech, enlarged-text phone layout, and HTTPS access remain unverified. Microphone recording, transcription, and GPT assessment are not implemented. This folder is the project root; do not create another project inside it.

The pending implementation plan uses consent-based Sarvam streaming STT and OpenAI Responses reasoning. Backend settings and the secret-free template now default to `STT_MODEL=saaras:v4` and `OPENAI_MODEL=gpt-6.1-terra`. This configuration migration does not implement provider connections. See the product guide's [code migration inventory](docs/PRODUCT_AND_ARCHITECTURE.md#existing-code-to-migrate-after-approval) for remaining work.

Build Part A of the EnfoldAI Voice Track: an older adult describes a suspicious message or call, receives at most two necessary follow-up questions, and hears a verdict, reason, and next action in Hindi or English.

## Start here

Open this folder in Codex or VS Code:

`C:\Users\rohan\OneDrive\Desktop\scam-saathi-instructions\scam-saathi`

Read [AGENTS.md](AGENTS.md) and [the product and architecture](docs/PRODUCT_AND_ARCHITECTURE.md). Then implement the numbered guides in order. No Android Studio is required.

| Order | Guide | Deliverable | Budget / planning status |
| --- | --- | --- | --- |
| 00 | [Setup](docs/00_SETUP.md) | Running FastAPI skeleton, private configuration | 15 min |
| 01 | [Phone UI and language](docs/01_PHONE_UI.md) | Localised screens, browser voice test | 30 min |
| 02 | [Streaming speech input](docs/02_SPEECH_INPUT.md) | Sarvam STT, automatic detection, Hindi/English/Hinglish transcription evidence | Re-estimate for streaming |
| 03 | [Context and GPT reasoning](docs/03_GPT_REASONING.md) | Masked conversation context, meaningful-update gate, Responses structured decisions | Re-estimate after API gates |
| 04 | [Warnings and spoken flow](docs/04_INTEGRATION.md) | Real-time warnings, preferred-language guidance, browser TTS | Re-estimate after Stage 03 |
| 05 | [Test and submit](docs/05_TEST_AND_SUBMIT.md) | End-to-end measurements, phone evidence, runnable submission | Reserve at least final 30 min |

The original 180-minute build split is historical. Recalculate pending work against actual time remaining before starting; reserve the last 30 minutes for real-phone testing and submission. Cut bonus features first; preserve required voice input/output and both response languages.

## Decisions already made

- Android Google Chrome mobile web app, opened over HTTPS.
- First launch asks Hindi or English; remember the choice on the device. All app-generated text and speech follow it.
- FastAPI serves the React/Vite build from the same origin. Vite is used for frontend development and builds into `app/static`.
- Sarvam Saaras v4 is the only planned STT implementation, conditional on hackathon permission for external APIs. Stream through FastAPI with automatic Hindi/English/Hinglish recognition and partial/final transcripts. A small Strategy interface allows future providers; local inference/downloads/tuning are outside current scope.
- Use the OpenAI Responses API with masked conversation context and structured risk, indicators, explanation, and recommended action. Trigger on meaningful revisions rather than every partial; reply in the chosen Hindi/English language. Keys stay on the backend.
- Use configurable `OPENAI_MODEL=gpt-6.1-terra` as the initial reasoning model through Responses. The user approved it as the replacement for retired GPT-5 mini. [Official model support](docs/PRODUCT_AND_ARCHITECTURE.md#verified-api-decisions) is documented; account access and measured latency remain to be verified during integration.
- Obtain explicit provider-processing consent before audio transmission; mask sensitive transcript values before GPT and avoid raw-content persistence.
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

The local `.env` is ignored. Configuration permits empty credentials for setup-only mode, and each provider key can be supplied independently. Missing/blank model entries use the selected defaults; an explicit `OPENAI_MODEL` overrides Terra. `STT_PROVIDER` accepts only `sarvam`, and its currently selected model is `saaras:v4`. The two model entries in local `.env` have been updated without changing other entries. No external API call is performed by this scaffold. See [backend configuration](docs/00_SETUP.md#backend-configuration). Keep keys backend-only and never use `VITE_` secret variables.

`npm run dev` starts Vite for development and proxies `/api` to FastAPI on port 8000. Use the built frontend served by FastAPI for the future phone journey.

## Verified setup results

Environment: Windows, Python 3.11.9, Node 22.22.2, npm 10.9.7. Installed direct backend versions are pinned in `requirements.txt`; `requirements.lock.txt` records the Windows environment. `package-lock.json` records the frontend dependency tree.

```powershell
& .\.venv\Scripts\python.exe -m unittest discover -s tests -v
& .\.venv\Scripts\python.exe scripts/verify_stage00.py
& .\.venv\Scripts\python.exe -m pip check
```

Previously observed: six configuration tests passed; Uvicorn started successfully; real HTTP requests returned 200 for the health route, React document, JS/CSS assets, and OpenAPI schema. The smoke script uses temporary port 8001 and stops its server. The health response reports assessment/transcription availability as false. `pip check` passed and `npm run build` succeeded. Git ignores `.env`, `.venv`, dependencies, generated assets, models, and recordings. These results describe the completed scaffold, including its old configuration assertions; they do not validate Sarvam or the revised pipeline.

After the approved configuration migration, updated tests cover model defaults/overrides, independent optional keys, blank-value fallback, rejection of obsolete providers, both keys excluded from diagnostic representations, environment precedence, numeric limits, and the secret-free template. The HTTP smoke check and `pip check` passed again. Provider availability flags remain false; real Terra latency/usage will be measured during integration.

Phone HTTPS method: Cloudflare Quick Tunnel to the local FastAPI server. See [Stage 00 phone HTTPS setup](docs/00_SETUP.md#phone-https-method). The tunnel executable is not installed and no public URL or phone check has been verified.

## Stage 01 interface and checks

Run `npm run dev` and open `http://127.0.0.1:5173/` to choose Hindi or English and try the speaker check. Only the validated language preference is stored. No microphone permission is requested, and no audio or assessment request is sent. A usable browser/device voice is required for the selected language; the app explains missing voices in that language.

To preview the future flow, open `http://127.0.0.1:5173/?preview=1` and tap the translated **Open screen preview** control after choosing a language. Manual buttons advance through simulated listening, transcription, assessment, follow-up, result, and retry screens. Visible and spoken notices identify invented examples. The production build never exposes these controls, including when `?preview=1` is present.

Run `npm test` for the 15 frontend tests, then `npm run build`. The tests use Node's built-in runner and a fake speech engine; no new dependencies were added. The FastAPI HTTP smoke check and six existing Python tests also passed. Browser checks covered refresh persistence, cancellation/reset, both preview languages, missing-Hindi-voice recovery, and production preview isolation. English reached the browser's speaking state; audible quality was not assessed. See [Stage 01 verification and phone checklist](docs/01_VERIFICATION.md) for evidence and remaining checks.

## Progress

- [x] Read and discuss assignment.
- [x] Write implementation instructions.
- [x] 00 Local setup and verification complete; phone HTTPS procedure selected (not exercised).
- [ ] 01 Frontend implemented and locally checked; actual Android voices and enlarged-text checks pending.
- [ ] 02 External STT permitted, consent-based Sarvam stream and Hindi/English/Hinglish transcription tested.
- [ ] 03 Context/masking/gating tested; approved Terra account access, Responses reasoning, and latency checked.
- [ ] 04 Real-time warnings and multilingual browser speech work on the phone.
- [ ] 05 End-to-end latency/quality/costs measured, required cases tested, and repo submitted.

Before the next coding task, ask for approval as required by AGENTS.md. Stage 02 implementation has not started. Current priority is STT integration and recognition testing, then context, reasoning, warnings, multilingual spoken output, and end-to-end measurements. The existing browser TTS is reused; its real-phone acceptance remains open. No files are staged or committed by the agent.

## Before submission

Replace this build-oriented README with a user-facing README containing tested install/run commands, secret-free provider configuration, API permission/access requirements, consent and masking behaviour, deployment URL if available, supported phone/browser, architecture, limitations, and actual validation results including costs. Retain build-guide links. No local model-download instructions are required for this architecture. Do not describe planned features as working.

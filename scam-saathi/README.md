# Scam Saathi — implementation guide

Status: Stage 02 streaming implementation and local checks completed on 17 December 2026; live English Sarvam/backend streaming passed; Android acceptance remains open. React/Vite provides localised consent, microphone PCM capture, and provisional/final redacted captions through FastAPI. Real recognition, phone HTTPS, and Android speech remain unverified. GPT assessment is not implemented. This folder is the project root; do not create another project inside it.

The backend uses `STT_MODEL=saaras:v4`; future reasoning uses `OPENAI_MODEL=gpt-6.1-terra`. The user confirmed hackathon permission for external STT. See [Stage 02 evidence and live checks](docs/02_SPEECH_INPUT.md#implementation-and-verification) and the [implementation inventory](docs/PRODUCT_AND_ARCHITECTURE.md#existing-code-to-migrate-after-approval). No OpenAI requests are made in this stage.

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
- Sarvam Saaras v4 is the sole implemented STT strategy, with hackathon permission confirmed. Stream through FastAPI with automatic input detection and partial/final transcripts. Actual Hindi/English/Hinglish quality is awaiting live tests. Local inference/downloads/tuning are outside current scope.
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
& .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --ws-max-size 4096 --ws-max-queue 8
```

The app page is served at `http://127.0.0.1:8000/`; basic readiness is at `/api/health`. Python 3.11.9 is already installed at the explicit path above; the `py` launcher does not discover it in this environment. On another machine, use your Python 3.11 executable path or `py -3.11` if supported. Run one backend worker.

The local `.env` is ignored. Supply `SARVAM_API_KEY` privately for live streaming; OpenAI credentials are independent and unused by Stage 02. Missing/blank model entries use the selected defaults; an explicit `OPENAI_MODEL` overrides Terra. `STT_PROVIDER` accepts only `sarvam`, with `STT_MODEL=saaras:v4`. Restart FastAPI after local changes. The agent has not modified the private file during Stage 02. See [backend configuration](docs/00_SETUP.md#backend-configuration), including exact allowed origins. Keep keys backend-only and never use `VITE_` secret variables. A consented microphone check makes billable Sarvam calls when configured.

`npm run dev` starts Vite and proxies HTTP/WebSocket `/api` traffic to FastAPI on port 8000. Use the built frontend served by FastAPI over HTTPS/WSS for phone checks.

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

Run `npm run dev` and open `http://127.0.0.1:5173/` to choose Hindi or English and try the speaker check. Only the validated language preference is stored. The speaker check does not request microphone access. Stage 02 enables a separate microphone action that first explains Sarvam processing and asks for consent. A usable browser/device voice is required for the selected language; the app explains missing voices in that language.

To preview the future flow, open `http://127.0.0.1:5173/?preview=1` and tap the translated **Open screen preview** control after choosing a language. Manual buttons advance through simulated listening, transcription, assessment, follow-up, result, and retry screens. Visible and spoken notices identify invented examples. The production build never exposes these controls, including when `?preview=1` is present.

Stage 01 historically passed 15 frontend tests, build/HTTP checks, and six Python tests. Browser checks covered refresh persistence, cancellation/reset, both preview languages, missing-Hindi-voice recovery, and production preview isolation. English reached the browser's speaking state; audible quality was not assessed. See [Stage 01 verification and phone checklist](docs/01_VERIFICATION.md). Current Stage 02 checks cover 28 frontend and 28 Python tests; see its guide for commands and limitations.

## Progress

- [x] Read and discuss assignment.
- [x] Write implementation instructions.
- [x] 00 Local setup and verification complete; phone HTTPS procedure selected (not exercised).
- [ ] 01 Frontend implemented and locally checked; actual Android voices and enlarged-text checks pending.
- [ ] 02 External STT permitted; streaming implemented and locally checked; live Hindi/English/Hinglish and phone recognition pending.
- [ ] 03 Context/masking/gating tested; approved Terra account access, Responses reasoning, and latency checked.
- [ ] 04 Real-time warnings and multilingual browser speech work on the phone.
- [ ] 05 End-to-end latency/quality/costs measured, required cases tested, and repo submitted.

Before the next coding task, ask for approval as required by AGENTS.md. The user subsequently approved a Stage 03 backend foundation while live Stage 02 verification is blocked: bounded context, final-turn gating, Responses adapter, reviewed action text, and tests now exist, without a browser/transport connection. See [Stage 03 progress](docs/03_GPT_REASONING.md#model-availability-and-api-choice). Current Python total: 36 passing tests. At the latest private presence check the Sarvam/OpenAI keys were absent and local model entries did not match the selected values; the user is editing them privately. Stage 02 live/phone and Stage 03 integration acceptance remain open. Mocked tests do not establish model safety, recognition accuracy, or latency. No files are staged or committed by the agent.

## Before submission

Replace this build-oriented README with a user-facing README containing tested install/run commands, secret-free provider configuration, API permission/access requirements, consent and masking behaviour, deployment URL if available, supported phone/browser, architecture, limitations, and actual validation results including costs. Retain build-guide links. No local model-download instructions are required for this architecture. Do not describe planned features as working.

## Latest verification update

Live English synthetic streaming passed through FastAPI to Sarvam: seven partials, one final, 641 ms first partial and 469 ms Done-to-completion in one run. A separate direct-adapter run scored WER 0.0 on one invented sentence. These are not multilingual/phone benchmarks. See Stage 02 for precise measurement boundaries. Credentials were moved privately out of the model fields into the proper key fields; model names were restored. The previous missing-key notes are historical. OpenAI reached the API but returned 429 credit_balance_exhausted; live Stage 03 reasoning is blocked by account credit. Stage 03 backend foundation is implemented and covered within 36 passing Python tests, without browser integration. Nothing was staged or committed.

Stage 03 follow-on integration: the user approved connecting consented final transcripts to Responses reasoning. Normal capture now asks for Sarvam/OpenAI consent; the socket retains bounded context through at most two follow-ups and clears it on cancel/disconnect/completion. Final results and questions render as plain text with reviewed action templates. Transcription-only clients remain supported. Current verification: 40 Python tests, 29 frontend tests, production build, and HTTP smoke passed. Live reasoning still needs the funded-account check; Stage 04 spoken warnings/answers and phone acceptance are not complete. See Stage 03 for lifecycle and privacy limits.

Stage 04 approved spoken-answer scope is now implemented: validated results/questions speak once in the selected language, with replay/stop, urgent action first, and manual follow-up recording only after speech stops. Duplicate decision events cannot retrigger guidance. Current verification: 32 frontend tests and 40 Python tests pass; build passed. Live GPT, audible phone journeys, partial-stream warnings, and end-to-end timing remain pending; see Stage 04. No files were staged or committed.

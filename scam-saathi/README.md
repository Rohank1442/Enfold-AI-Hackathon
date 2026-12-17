# Scam Saathi — implementation guide

Status: documentation only. The app, dependencies, models, API connection, phone tests, and deployment have not been created or verified yet. This folder is the project root; do not create another project inside it.

Build Part A of the EnfoldAI Voice Track: an older adult describes a suspicious message or call, receives at most two necessary follow-up questions, and hears a verdict, reason, and next action in Hindi or English.

## Start here

Open this folder in Codex or VS Code:

`C:\Users\rohan\Documents\Codex\2026-12-17\new-chat\scam-saathi`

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
- FastAPI serves plain HTML, CSS, and JavaScript from the same origin. No frontend build step initially.
- Compare Vosk and Whisper on actual synthetic Hindi/English/Hinglish examples; use one configured provider at a time.
- GPT API performs assessment and follow-up generation. Keep the key on the backend.
- Browser speech synthesis initially; verify a usable Hindi and English voice on the phone.
- No database, accounts, stored recordings, or persistent conversation-content logs.
- No caller-number reputation, automatic call interception, native app, Parts B/C, or bonus features in the first build.

## Progress

- [x] Read and discuss assignment.
- [x] Write implementation instructions.
- [ ] 00 Setup complete.
- [ ] 01 Phone UI and voices checked.
- [ ] 02 Speech providers compared and selected.
- [ ] 03 GPT reasoning checked.
- [ ] 04 Full flow works on phone.
- [ ] 05 Required cases tested and repo submitted.

For the next coding request, use: **Read AGENTS.md and the product guide, then implement Stage 00 only. Run its checks and report the result. Do not install both speech stacks yet.**

## Before submission

Replace this documentation-first README with a user-facing project README containing the tested install/run commands, environment variables, model download instructions and licences, deployment URL if available, supported phone/browser, architecture, limitations, and actual validation results. Retain links to these build guides. Do not describe planned features as working.

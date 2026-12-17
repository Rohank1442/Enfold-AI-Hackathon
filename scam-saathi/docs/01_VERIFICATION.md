# Stage 01 — implementation and verification

Current note: Stage 02 now enables the normal microphone through a separate consent screen. Statements about a disabled microphone below describe the historical Stage 01 build. See [Stage 02](02_SPEECH_INPUT.md#implementation-and-verification) for current checks.

Scope: historical Stage 01 checks of React JavaScript with Vite, language preference, mobile screens, and browser speech output. The pending plan now uses consent-based Sarvam WebSocket streaming and OpenAI Responses reasoning; those features are not covered by these results. No new npm dependencies were added for Stage 01. Every source module has a purpose comment and named functions have role comments.

## Modules

| Module | Responsibility |
| --- | --- |
| `src/i18n.js` | All Hindi/English copy, fixed action templates, synthetic preview copy, safe language persistence |
| `src/flow.js` | Small reducer for language, ready, listening, transcribing, assessing, follow-up, result, and error states |
| `src/speech.js` | Matching-language voice selection, one utterance at a time, timers, and stale-event protection |
| `src/hooks/useSpeech.js` | React lifecycle, StrictMode-safe cleanup, page-exit cancellation |
| `src/ui/App.jsx`, `Icon.jsx`, `styles.css` | Screen rendering, navigation, focus, icons, and accessible layout |

The app never starts speech on mount or requests microphone access. On the normal home screen the microphone control is disabled with an explanation. The speaker check is available through a tap. A language change cancels speech and clears transient preview context. Only `scam-saathi-language` (`hi-IN` or `en-IN`) is written to localStorage. Blocked/invalid storage recovers without blocking the interface.

These are observations of the current scaffold, not restrictions against the approved streaming direction. When live capture is implemented, replace the setup-only no-recording privacy text, obtain provider-processing consent, and add tests for its decline/withdrawal paths. Preserve language persistence and browser-TTS cancellation behaviour.

Speech loads voices initially and on `voiceschanged`. Exact locale matching is preferred; another locale of the same language is acceptable. Hindi never falls back to English. Voice discovery waits at most 2.5 seconds, playback start at most 5 seconds, and playback at most 45 seconds after start. Missing voices or playback failures release controls and show translated retry guidance. These are recovery deadlines, not measured speech latency. Browser voices may depend on device or external speech services; no offline guarantee is made.

## Repeat the local checks

From the project root:

```powershell
npm test
npm run build
& .\.venv\Scripts\python.exe scripts/verify_stage00.py
& .\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Observed on 17 December 2026:

| Check | Observed result |
| --- | --- |
| Node frontend tests | 15 passed; fake speech engine and deterministic timers |
| React production build | Passed; no additional runtime or test dependencies |
| FastAPI smoke check | Health, production document, JS/CSS assets, and route boundary passed over real local HTTP |
| Existing Python configuration tests | 6 passed |
| Language preference | Hindi and English survived refresh; language change returned to a fresh flow |
| Localised rendering | Hindi home, follow-up/result previews, and missing-voice recovery inspected; both dictionaries have the same keys |
| English speech | Browser reached its speaking state; sound quality was not listened to or certified |
| Hindi speech | Browser had no usable Hindi voice; translated guidance and Hear again recovery appeared |
| Cancellation | Stop sound released the answer control; language changes/new checks cleared previous preview context |
| Preview flow | Manual Hindi/English follow-up and result screens, English retry/reset, and exit-preview behavior checked |
| Production boundary | FastAPI-served build at `/?preview=1` exposed no preview controls; microphone stayed disabled |
| Responsive layout | Effective viewports around 327 and 1164 CSS pixels showed no document horizontal overflow; inspected buttons were at least 52 CSS pixels high |
| Browser errors | No captured console errors/warnings in the checked production page |

The in-app browser does not substitute for Android Chrome. Browser speaking events do not prove audible/intelligible speech. Enlarged-text and real-phone acceptance remain pending. Nothing was staged or committed by the agent during Stage 01. The later documentation-only architecture migration has not rerun or extended these application checks; new pipeline measurements belong in Stage 05.

## Preview the future screens

```powershell
npm run dev
```

Open `http://127.0.0.1:5173/?preview=1`, choose a language, and tap the translated Open screen preview button. The banner explicitly identifies invented samples and says the microphone is off. Advance manually through the mock flow. Follow-up and result playback includes a spoken demonstration notice. Exit preview, change language, or refresh to clear it. Production builds ignore the query flag.

## Pending Android acceptance

1. Follow the [Stage 00 HTTPS procedure](00_SETUP.md#phone-https-method) and open FastAPI's HTTPS URL in actual Android Chrome. The tunnel is not yet installed/verified.
2. Choose Hindi, tap the speaker check, and confirm intelligible Hindi. If unavailable, enable/download a Hindi voice through the device's speech settings and retry. Do not substitute English.
3. Repeat in English. Test replay, stop, and language switching while sound is playing. The speaker test itself must not request microphone permission; in the current build the separate microphone journey requires explicit consent.
4. Check normal and enlarged device text sizes, button readability, and absence of horizontal scrolling. Repeat after refreshing the selected language.
5. Record phone model, Android/Chrome versions, voice names/languages, and observed sound/recovery results. Keep the Stage 01 phone gate unchecked until these observations exist.

Implementation references: [MDN voice discovery](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/getVoices), [MDN speech errors](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisUtterance/error_event), and [React effect cleanup](https://react.dev/reference/react/useEffect).

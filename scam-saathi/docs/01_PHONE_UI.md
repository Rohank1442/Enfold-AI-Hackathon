# Stage 01 — language preference and phone UI

Purpose: establish the user experience and verify voice output on the target phone before investing in model integration. Prerequisite: Stage 00.

Milestone note: the Stage 01 interface and browser TTS are implemented and locally checked; retain the observations below. Stage 02 now adds consent, connection/recovery, and partial/final captions; real-time warnings remain pending. Input auto-detection must not replace the selected Hindi/English response preference. See Stage 02 for implementation evidence and the pending live/phone checks.

## Implement

1. Extend the React JavaScript frontend built with Vite: use `src/ui/App.jsx`, small components/hooks as needed, and `src/ui/styles.css`. Keep `index.html` as the document shell; `app/static` is generated build output. Give each source file a purpose header and functions a short role comment. FastAPI serves the production build from the same origin.
2. Implement first-launch Hindi/English selection using native-script large buttons. Keep only the language preference in localStorage. Returning users see their chosen-language home screen directly.
3. Put every interface string in `src/i18n.js`, including errors, loading text, accessibility labels, verdict labels, and action templates. Set `document.documentElement.lang`.
4. Implement explicit UI states in React (a small reducer is sufficient): language, ready, listening, transcribing, assessing, follow-up, result, error. Use clearly marked synthetic fixtures to preview follow-up/result screens, not hardcoded production answers.
5. Implement browser speech output. Load voices both initially and on `voiceschanged`; choose a matching Hindi or English voice by language tag rather than a hardcoded voice name.
6. Add a user-initiated speaker check after selection: a brief phrase in that language. Initial autoplay can be blocked; retain a large listen/replay action.
7. Before a new utterance, cancel queued app speech. Handle start/end/error events and release disabled controls. Handle empty voice lists with a bounded wait and a visible failure rather than spinning forever.
8. If Hindi voice is unavailable, explain the issue in Hindi and guide the user to enable a Hindi voice in device speech settings, or add another speech-output provider later. Do not silently switch to English or claim voice compliance passed.
9. Provide a microphone button and a large done-speaking button. Actual consent-based PCM capture/WebSocket streaming is Stage 02. Do not automatically record while the app is talking.
10. Provide hear-again, new-check, cancel, and language-change actions. Keep the most relevant one prominent; avoid showing all controls at once.
11. Release speech listeners and browser resources in React effect cleanup. Verify mount/unmount behaviour under StrictMode without duplicate speech or microphone access. Render untrusted text through React text interpolation; never use `dangerouslySetInnerHTML`.

## Copy and behaviour

- Home: `कॉल या मैसेज के बारे में बताइए` / `Tell me about the call or message`.
- Safety hint: `अपना OTP या PIN मत बताइए।` / `Do not tell me your OTP or PIN.`
- Listening: `सुन रहे हैं…` / `Listening…`.
- Stop: `बोलना पूरा हुआ` / `Done speaking`.
- Replay: `फिर सुनें` / `Hear again`.
- Recording permission is requested only after the microphone opens consent and the user explicitly agrees, never on page load.
- A language change cancels current work, clears its session, and prevents late responses from updating the new-language screen.
- Render suspicious text without active links. Do not show raw exception strings.
- Stage 02 replaces setup-only copy with localised Sarvam consent, possible provider retention, and decline/withdrawal before capture/transmission. GPT is explicitly unconnected; Stage 03 must extend consent for masked OpenAI requests. Browser permission alone is insufficient.

## Exit checklist

- [x] Hindi and English selection survives refresh; changing language works in local browser checks.
- [x] Hindi home, follow-up/result previews, and missing-voice recovery use Hindi; translation key parity is tested.
- [ ] On real Android Chrome, both languages have an intelligible spoken speaker test, or a blocking voice issue is recorded and addressed.
- [x] Speech replay/cancellation and stale events are covered by fake-engine tests; browser Stop sound and language changes release controls. Audible Android checks remain pending.
- [ ] Phone layout is readable at normal and enlarged text sizes, without horizontal scrolling.
- [x] Development previews have visible/spoken labels; production preview isolation was checked in the browser.

Implementation and verification details are in [01_VERIFICATION.md](01_VERIFICATION.md). Local checks do not complete the real-phone acceptance gate. Stage 02 implementation and local checks are recorded separately; live recognition acceptance remains open.

Next: [02_SPEECH_INPUT.md](02_SPEECH_INPUT.md), for current streaming evidence; external STT permission and Stage 02 coding approval were supplied by the user. The completed Stage 01 work remains a milestone; new streaming functionality needs separate tests. Supply commit commands for the user rather than staging/committing.

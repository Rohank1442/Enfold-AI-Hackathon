# Stage 01 — language preference and phone UI

Purpose: establish the user experience and verify voice output on the target phone before investing in model integration. Prerequisite: Stage 00.

## Implement

1. Extend the React JavaScript frontend built with Vite: use `src/ui/App.jsx`, small components/hooks as needed, and `src/ui/styles.css`. Keep `index.html` as the document shell; `app/static` is generated build output. Give each source file a purpose header and functions a short role comment. FastAPI serves the production build from the same origin.
2. Implement first-launch Hindi/English selection using native-script large buttons. Keep only the language preference in localStorage. Returning users see their chosen-language home screen directly.
3. Put every interface string in `src/i18n.js`, including errors, loading text, accessibility labels, verdict labels, and action templates. Set `document.documentElement.lang`.
4. Implement explicit UI states in React (a small reducer is sufficient): language, ready, listening, transcribing, assessing, follow-up, result, error. Use clearly marked synthetic fixtures to preview follow-up/result screens, not hardcoded production answers.
5. Implement browser speech output. Load voices both initially and on `voiceschanged`; choose a matching Hindi or English voice by language tag rather than a hardcoded voice name.
6. Add a user-initiated speaker check after selection: a brief phrase in that language. Initial autoplay can be blocked; retain a large listen/replay action.
7. Before a new utterance, cancel queued app speech. Handle start/end/error events and release disabled controls. Handle empty voice lists with a bounded wait and a visible failure rather than spinning forever.
8. If Hindi voice is unavailable, explain the issue in Hindi and guide the user to enable a Hindi voice in device speech settings, or add another speech-output provider later. Do not silently switch to English or claim voice compliance passed.
9. Provide a microphone button and a large done-speaking button. Actual capture/upload is Stage 02. Do not automatically record while the app is talking.
10. Provide hear-again, new-check, cancel, and language-change actions. Keep the most relevant one prominent; avoid showing all controls at once.
11. Release speech listeners and browser resources in React effect cleanup. Verify mount/unmount behaviour under StrictMode without duplicate speech or microphone access. Render untrusted text through React text interpolation; never use `dangerouslySetInnerHTML`.

## Copy and behaviour

- Home: `कॉल या मैसेज के बारे में बताइए` / `Tell me about the call or message`.
- Safety hint: `अपना OTP या PIN मत बताइए।` / `Do not tell me your OTP or PIN.`
- Listening: `सुन रहे हैं…` / `Listening…`.
- Stop: `बोलना पूरा हुआ` / `Done speaking`.
- Replay: `फिर सुनें` / `Hear again`.
- Recording permission is requested when the user taps the microphone, not on first page load.
- A language change cancels current work, clears its session, and prevents late responses from updating the new-language screen.
- Render suspicious text without active links. Do not show raw exception strings.

## Exit checklist

- [ ] Hindi and English selection survives refresh; changing language works.
- [ ] No app-generated English UI leaks into Hindi mode, except product names or intentional technical tokens such as OTP.
- [ ] On real Android Chrome, both languages have an intelligible spoken speaker test, or a blocking voice issue is recorded and addressed.
- [ ] Speech queues do not overlap; replay and cancellation work.
- [ ] Phone layout is readable at normal and enlarged text sizes, without horizontal scrolling.
- [ ] Fixture/demo states are visibly identified and cannot be mistaken for live detection.

Next: 02_SPEECH_INPUT.md. Suggested commit: `feat: add localised mobile flow and browser speech output`.

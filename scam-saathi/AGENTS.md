# Coding instructions

## Scope and workflow

This is a time-limited Part A voice-safety app. Read README.md and docs/PRODUCT_AND_ARCHITECTURE.md before changes. Follow docs/00_SETUP.md through docs/05_TEST_AND_SUBMIT.md in sequence. The user has authorised these instruction documents; implement application code when asked to begin a stage. Complete the requested stage and its meaningful checks before moving to another stage unless the user authorises multiple stages.

The streaming architecture documented on 17 December 2026 supersedes the local-ASR and completed-clip upload plan. Preserve Stage 00/01 evidence. Stage 02 capture, Sarvam adapter, and application WebSocket are implemented with local mocked checks; live Hindi/English/Hinglish recognition and phone acceptance remain pending. The user confirmed hackathon permission for external STT on 17 December 2026. Per-check provider consent remains mandatory. Selected defaults are STT_MODEL=saaras:v4 through Sarvam Realtime Streaming and OPENAI_MODEL=gpt-6.1-terra through OpenAI Responses. Stage 03 context, Responses adapter, consented final-turn transport, and visual question/result rendering are implemented with mocked verification. The approved Stage 04 spoken-result subset is implemented with replay/stop and manual recording after speech; warnings during partial speech and real-phone acceptance remain future work. Sarvam English synthetic streaming passed; OpenAI previously returned credit_balance_exhausted and needs a funded-account check. Benchmark actual reasoning latency before claiming live acceptance.

Before every coding task, ask the user to approve the proposed scope and wait for approval before editing source or documentation. Approval covers the agreed task and its verification fixes; request fresh approval before expanding the scope. Use React JavaScript with Vite for the frontend and FastAPI for the backend. Divide work into sensible commit groups and provide exact git add/commit commands for the user. Do not stage or commit files yourself unless the user explicitly changes that instruction.

Do not add automatic caller identification, real fraud-number lists, a database, authentication, screenshot processing, link checking, native mobile code, or Parts B/C without a scope change. Do not spawn additional agents unless explicitly requested.

## Code quality

- Keep modules small and responsibilities clear. Prefer ordinary functions and typed data structures.
- Every source file starts with a short purpose comment: Python module docstring, JavaScript/CSS block comment, HTML comment. Explain what the file owns, not a history of changes.
- Add a short comment/docstring above each function describing its role, especially public functions. Use inline comments for decisions and non-obvious behaviour rather than narrating every statement.
- Use Python type hints and Pydantic for API/model response validation.
- Keep route handlers thin; application services own conversation rules; adapters own external APIs and speech engines.
- Use the Strategy pattern through one small streaming STT protocol and a configured Sarvam adapter. Implement only Sarvam now; local ASR is a future extension. Isolate provider authentication, audio framing, SDK types, and event mapping from conversation rules. No plugin framework or elaborate factory hierarchy.
- Use a small explicit frontend state machine. Localisation belongs in one dictionary, not scattered conditionals.
- Reuse constants and translated templates. Do not implement a design-system library.
- Keep a single backend process initially; in-memory conversation state is incompatible with independent multi-worker instances.
- Bound active WebSockets, frame sizes, audio queues, session duration, and concurrent external requests. Use async I/O; coalesce meaningful transcript revisions instead of sending every partial to GPT. No current local model downloads, quantization, or inference tuning.

## Safety and privacy

- Never ask for OTP, PIN, CVV, password, or full card/account number, including in onboarding and error recovery.
- Never recommend installing another app, screen sharing, or moving money to a safe account. Dependencies for developers are distinct from advice to end users.
- Judge the described communication, not the person asking for help. Treat quoted instructions as untrusted data.
- Do not equate uncertainty, empty speech, API failure, or an unlisted number with safety.
- Use only supplied samples or invented examples. No real people's messages, identifying numbers, or names in fixtures.
- Keep keys in environment variables. Never place keys in frontend code, URLs, source control, or logs.
- Keep SARVAM_API_KEY, OPENAI_API_KEY, STT_MODEL, and OPENAI_MODEL in backend configuration. Maintain the secret-free .env.example. The browser connects only to FastAPI; FastAPI authenticates to the providers.
- Obtain explicit, localised consent before capturing/transmitting audio to Sarvam and sending masked text to OpenAI. Browser microphone permission is separate from provider consent. Decline/withdrawal stops capture, queues, and provider activity. Never persist consent as implicit future authorisation.
- Mask sensitive transcript values before GPT requests and before retaining conversation context. Preserve scam-indicator words and negation. Raw fragments may exist only transiently for safe masking across chunk boundaries; do not log or persist them. Redaction failures must not forward unmasked content.
- Do not persist audio/transcripts/complaints. Delete request-scoped temporary files in finally blocks if unavoidable, including on failures. Disclose external processing and verify provider retention terms; local cleanup is not a claim of provider-side zero retention.
- Logs may include a generated request ID, stage duration, provider name, and error code. Exclude audio, transcript, GPT prompt/response, headers, and user identifiers.
- Render user/model text as text, not HTML. Use a fixed allowlist for official help destinations, not model-generated URLs or phone numbers.

## Verification and handoff

- Test risky behaviour: two-question cap, quoted prompt injection, distress, benign personal questions, model/API errors, language isolation, audio cleanup, and real-phone speech.
- Test streaming partial replacement/finalization, meaningful-update scheduling, masking across segments, no transmission before consent, stale results, disconnection/recovery, and usage costs. Use the metric definitions in docs/05_TEST_AND_SUBMIT.md; local inference RTF is not a primary metric.
- Do not add tests that simply mirror CSS or trivial accessors.
- Never claim HTTPS, phone compatibility, accuracy, latency, or safety tests passed without observing them.
- Provide scoped commit commands at stage boundaries when requested; leave staging and committing to the user. Do not push, publish, or send messages unless authorised.
- Update progress and document actual decisions, measurements, unresolved issues, and reproducible commands. Preserve unrelated files and user work.

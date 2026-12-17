/* Exercise real speech coordination using deterministic browser events and timers. */
import assert from "node:assert/strict";
import test from "node:test";
import { createSpeechController, selectVoice, VOICE_WAIT_MS, START_WAIT_MS, SPEECH_LIMIT_MS } from "../../src/speech.js";

/** Supply a controllable synthesis engine with no real sound or wall-clock waits. */
function setup(t, voices = [{ lang: "hi-IN" }, { lang: "en-IN" }]) {
  const events = new EventTarget();
  const timers = new Map();
  const spoken = [];
  const changes = [];
  let nextTimer = 0;
  let cancellations = 0;
  const synthesis = {
    voices,
    getVoices() { return this.voices; },
    speak(utterance) { spoken.push(utterance); },
    cancel() { cancellations += 1; },
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
  };
  /** Store utterance text and accept browser event handlers. */
  class Utterance { constructor(text) { this.text = text; } }
  const options = {
    synthesis, Utterance,
    onChange: (state) => changes.push(state),
    schedule: (callback, delay) => { timers.set(++nextTimer, { callback, delay }); return nextTimer; },
    unschedule: (id) => timers.delete(id),
  };
  const controller = createSpeechController(options);
  t.after(() => controller.dispose());
  return {
    controller, options, synthesis, spoken, changes, timers,
    get cancellations() { return cancellations; },
    refresh() { events.dispatchEvent(new Event("voiceschanged")); },
    expire(delay) {
      for (const [id, timer] of timers) {
        if (timer.delay === delay) { timers.delete(id); timer.callback(); break; }
      }
    },
  };
}

test("voice matching never substitutes English for Hindi", () => {
  const voices = [{ lang: "en-US" }, { lang: "hi" }, { lang: "hi_IN" }];
  assert.equal(selectVoice(voices, "hi-IN"), voices[2]);
  assert.equal(selectVoice([voices[0]], "hi-IN"), undefined);
  assert.equal(selectVoice([voices[1]], "hi-IN"), voices[1]);
});

test("mount is silent and user playback chooses the selected language", (t) => {
  const h = setup(t);
  assert.equal(h.spoken.length, 0);
  h.controller.speak("नमस्ते", "hi-IN");
  assert.equal(h.spoken[0].lang, "hi-IN");
  assert.equal(h.spoken[0].voice.lang, "hi-IN");
  h.spoken[0].onstart();
  assert.equal(h.changes.at(-1).status, "speaking");
  h.spoken[0].onend();
  assert.deepEqual(h.changes.at(-1), { status: "idle", error: null });
  assert.equal(h.timers.size, 0);
});

test("voice loading is bounded and late voices permit an explicit retry", (t) => {
  const h = setup(t, []);
  h.controller.speak("नमस्ते", "hi-IN");
  assert.equal(h.changes.at(-1).status, "loading");
  h.expire(VOICE_WAIT_MS);
  assert.equal(h.changes.at(-1).error, "missingVoice");
  h.synthesis.voices = [{ lang: "hi-IN" }];
  h.refresh();
  assert.equal(h.spoken.length, 0);
  h.controller.speak("नमस्ते", "hi-IN");
  assert.equal(h.spoken.length, 1);
});

test("voiceschanged resolves a pending request exactly once", (t) => {
  const h = setup(t, []);
  h.controller.speak("Hello", "en-IN");
  h.synthesis.voices = [{ lang: "en-IN" }];
  h.refresh();
  h.refresh();
  assert.equal(h.spoken.length, 1);
  assert.equal(h.changes.at(-1).status, "starting");
});

test("cancel during voice discovery prevents delayed playback", (t) => {
  const h = setup(t, []);
  h.controller.speak("नमस्ते", "hi-IN");
  h.controller.cancel();
  h.synthesis.voices = [{ lang: "hi-IN" }];
  h.refresh();
  assert.equal(h.spoken.length, 0);
  assert.equal(h.timers.size, 0);
});

test("replay and language change cancel old speech and ignore captured stale events", (t) => {
  const h = setup(t);
  h.controller.speak("नमस्ते", "hi-IN");
  const oldStart = h.spoken[0].onstart;
  const oldError = h.spoken[0].onerror;
  const oldEnd = h.spoken[0].onend;
  h.controller.speak("Hello", "en-IN");
  oldStart(); oldError(); oldEnd();
  assert.equal(h.changes.at(-1).status, "starting");
  assert.equal(h.changes.at(-1).error, null);
  assert.equal(h.spoken[0].onend, null);
  assert.ok(h.cancellations >= 2);
});

test("blocked playback, engine errors, and missing end events all release controls", (t) => {
  const h = setup(t);
  h.controller.speak("Hello", "en-IN");
  h.expire(START_WAIT_MS);
  assert.equal(h.changes.at(-1).error, "playback");
  h.controller.speak("Hello", "en-IN");
  h.spoken.at(-1).onerror({ error: "not-allowed" });
  assert.equal(h.changes.at(-1).status, "idle");
  h.controller.speak("Hello", "en-IN");
  h.spoken.at(-1).onstart();
  h.expire(SPEECH_LIMIT_MS);
  assert.deepEqual(h.changes.at(-1), { status: "idle", error: "playback" });
  assert.equal(h.timers.size, 0);
});

test("unsupported browsers and synchronous engine failures recover without throwing", (t) => {
  const h = setup(t);
  const unsupported = createSpeechController({ onChange: (state) => h.changes.push(state) });
  unsupported.speak("Hello", "en-IN");
  assert.equal(h.changes.at(-1).error, "unsupported");
  unsupported.dispose();
  h.synthesis.speak = () => { throw new Error("engine failed"); };
  h.controller.speak("Hello", "en-IN");
  assert.equal(h.changes.at(-1).error, "playback");
});

test("StrictMode cleanup removes listeners, timers, and pending callbacks", (t) => {
  const h = setup(t, []);
  h.controller.speak("Hello", "en-IN");
  h.controller.dispose();
  const changeCount = h.changes.length;
  h.synthesis.voices = [{ lang: "en-IN" }];
  h.refresh();
  h.controller.speak("Hello", "en-IN");
  assert.equal(h.changes.length, changeCount);
  assert.equal(h.spoken.length, 0);
  assert.equal(h.timers.size, 0);
  const mountedAgain = createSpeechController(h.options);
  mountedAgain.speak("Hello", "en-IN");
  assert.equal(h.spoken.length, 1);
  mountedAgain.dispose();
});

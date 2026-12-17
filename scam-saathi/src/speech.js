/* Coordinate browser speech, bounded waits, and cancellation independently of React. */
import { validLanguage } from "./i18n.js";

export const VOICE_WAIT_MS = 2500;
export const START_WAIT_MS = 5000;
export const SPEECH_LIMIT_MS = 45000;

/** Prefer the requested locale, then another voice in the same language only. */
export function selectVoice(voices, language) {
  const locale = language.toLowerCase();
  return voices.find((voice) => voice.lang.toLowerCase().replaceAll("_", "-") === locale)
    ?? voices.find((voice) => voice.lang.toLowerCase().split(/[-_]/)[0] === locale.split("-")[0]);
}

/** Own one utterance at a time and ignore events from cancelled playback. */
export function createSpeechController({ synthesis, Utterance, onChange, schedule = setTimeout, unschedule = clearTimeout }) {
  let generation = 0;
  let disposed = false;
  let timer;
  let utterance;
  let pending;
  let voices = [];

  /** Notify React only while this controller is mounted. */
  function update(status, error = null) {
    if (!disposed) onChange({ status, error });
  }

  /** Detach callbacks before browser cancellation emits events. */
  function clearPlayback() {
    generation += 1;
    unschedule(timer);
    pending = null;
    if (utterance) utterance.onstart = utterance.onend = utterance.onerror = null;
    utterance = null;
    try { synthesis?.cancel(); } catch { /* Cleanup must also work after browser shutdown. */ }
  }

  /** Stop a request before showing a recoverable, translated error code. */
  function fail(error) {
    clearPlayback();
    update("idle", error);
  }

  /** Start a matching voice and bound missing start/end events. */
  function start(text, language, voice) {
    pending = null;
    unschedule(timer);
    const current = generation;
    try {
      utterance = new Utterance(text);
      utterance.voice = voice;
      utterance.lang = language;
      utterance.rate = 0.9;
      // Events from older playback must never update a newer check.
      utterance.onstart = () => {
        if (current !== generation || disposed) return;
        unschedule(timer);
        update("speaking");
        timer = schedule(() => fail("playback"), SPEECH_LIMIT_MS);
      };
      utterance.onend = () => {
        if (current !== generation || disposed) return;
        clearPlayback();
        update("idle");
      };
      utterance.onerror = () => {
        if (current === generation && !disposed) fail("playback");
      };
      update("starting");
      timer = schedule(() => fail("playback"), START_WAIT_MS);
      synthesis.speak(utterance);
    } catch {
      fail("playback");
    }
  }

  /** Refresh voices initially and when the browser finishes loading them. */
  function refreshVoices() {
    if (disposed) return;
    try { voices = synthesis?.getVoices() ?? []; } catch { voices = []; }
    if (pending) {
      const voice = selectVoice(voices, pending.language);
      if (voice) start(pending.text, pending.language, voice);
    }
  }

  /** Request playback only after a user action, never during mount. */
  function speak(text, language) {
    if (disposed) return;
    clearPlayback();
    if (!synthesis || !Utterance) return fail("unsupported");
    if (!validLanguage(language) || !text.trim()) return fail("playback");
    refreshVoices();
    const voice = selectVoice(voices, language);
    if (voice) return start(text, language, voice);
    pending = { text, language };
    update("loading");
    timer = schedule(() => fail("missingVoice"), VOICE_WAIT_MS);
  }

  /** Cancel loading or playback and release controls for a new interaction. */
  function cancel() {
    clearPlayback();
    update("idle");
  }

  /** Remove the listener and silence playback on cleanup or navigation. */
  function dispose() {
    disposed = true;
    clearPlayback();
    synthesis?.removeEventListener("voiceschanged", refreshVoices);
  }

  synthesis?.addEventListener("voiceschanged", refreshVoices);
  refreshVoices();
  return { speak, cancel, dispose };
}

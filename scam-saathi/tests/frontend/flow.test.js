/* Verify language persistence, reset boundaries, and preview-only transitions. */
import assert from "node:assert/strict";
import test from "node:test";
import { copy, LANGUAGE_KEY, readLanguage, saveLanguage } from "../../src/i18n.js";
import { flowReducer, initialFlow } from "../../src/flow.js";

/** Supply browser-like storage without persisting any test data. */
function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return { values, getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

test("only supported language preferences survive refresh", () => {
  const storage = memoryStorage();
  for (const language of ["hi-IN", "en-IN"]) {
    assert.equal(saveLanguage(storage, language), true);
    assert.equal(initialFlow(readLanguage(storage)).language, language);
    assert.equal(initialFlow(readLanguage(storage)).screen, "ready");
  }
  assert.deepEqual([...storage.values.keys()], [LANGUAGE_KEY]);
  assert.equal(saveLanguage(storage, "fr-FR"), false);
  assert.equal(readLanguage(memoryStorage({ [LANGUAGE_KEY]: "invalid" })), null);
});

test("blocked storage never prevents language selection", () => {
  const storage = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  assert.equal(readLanguage(storage), null);
  assert.equal(saveLanguage(storage, "hi-IN"), false);
  assert.equal(flowReducer(initialFlow(), { type: "SELECT_LANGUAGE", language: "hi-IN" }).screen, "ready");
});

test("normal flow cannot show synthetic listening, errors, or results", () => {
  const state = initialFlow("hi-IN");
  assert.equal(flowReducer(state, { type: "NEXT_PREVIEW" }), state);
  assert.equal(flowReducer(state, { type: "PREVIEW_ERROR" }), state);
  assert.equal(flowReducer(state, { type: "SELECT_LANGUAGE", language: "invalid" }), state);
  const capture = flowReducer(state, { type: "OPEN_CAPTURE" });
  assert.equal(capture.screen, "capture");
  assert.equal(capture.preview, false);
  assert.equal(flowReducer(capture, { type: "CHANGE_LANGUAGE" }).screen, "language");
});

test("manual preview traverses every screen without compulsory extra questions", () => {
  let state = flowReducer(initialFlow("en-IN"), { type: "OPEN_PREVIEW" });
  const screens = ["ready"];
  for (let step = 0; step < 8; step += 1) {
    state = flowReducer(state, { type: "NEXT_PREVIEW" });
    screens.push(state.screen);
  }
  assert.deepEqual(screens, ["ready", "listening", "transcribing", "assessing", "follow-up", "listening", "transcribing", "assessing", "result"]);
  assert.equal(flowReducer(state, { type: "NEXT_PREVIEW" }), state);
  assert.equal(flowReducer(state, { type: "RESET" }).answered, false);
  assert.equal(flowReducer(state, { type: "EXIT_PREVIEW" }).preview, false);
});

test("language changes and new checks discard prior sample context", () => {
  const old = { language: "hi-IN", screen: "result", preview: true, answered: true };
  const changed = flowReducer(old, { type: "CHANGE_LANGUAGE" });
  assert.equal(changed.screen, "language");
  assert.equal(changed.preview, false);
  assert.equal(changed.answered, false);
  assert.deepEqual(flowReducer(changed, { type: "SELECT_LANGUAGE", language: "en-IN" }), initialFlow("en-IN"));
  assert.equal(flowReducer(old, { type: "RESET" }).screen, "ready");
});

test("both languages have matching copy keys and all reviewed action templates", () => {
  /** Collect nested translation keys without asserting particular wording. */
  function keys(value, prefix = "") {
    return Object.entries(value).flatMap(([key, entry]) => typeof entry === "object" ? keys(entry, `${prefix}${key}.`) : `${prefix}${key}`).sort();
  }
  assert.deepEqual(keys(copy["hi-IN"]), keys(copy["en-IN"]));
  assert.equal(Object.keys(copy["hi-IN"].actions).length, 5);
  assert.equal(Object.keys(copy["en-IN"].verdicts).length, 3);
});

/* Verify spoken guidance uses translated, reviewed actions without extra network work. */
import assert from "node:assert/strict";
import test from "node:test";
import { decisionSpeech } from "../../src/decisionSpeech.js";
import { copy } from "../../src/i18n.js";

test("results speak the same verdict, reason, and reviewed action in either locale", () => {
  for (const language of ["en-IN", "hi-IN"]) {
    const text = copy[language];
    const decision = { kind: "result", verdict: "scam", explanation: language === "hi-IN" ? "OTP माँगा गया।" : "They requested an OTP.", recommended_action: "STOP_CONTACT", action_text: "untrusted destination" };
    assert.equal(decisionSpeech(decision, text), `${text.verdicts.scam} ${decision.explanation} ${text.actions.STOP_CONTACT}`);
    assert.ok(!decisionSpeech(decision, text).includes("untrusted destination"));
  }
});

test("urgent action comes first and is spoken once", () => {
  const text = copy["en-IN"];
  const message = decisionSpeech({ kind: "result", verdict: "scam", explanation: "Money was lost.", recommended_action: "URGENT_FINANCIAL_LOSS" }, text);
  assert.ok(message.startsWith(text.actions.URGENT_FINANCIAL_LOSS));
  assert.equal(message.split(text.actions.URGENT_FINANCIAL_LOSS).length, 2);
});

test("questions remain questions and partial or unknown actions never become spoken decisions", () => {
  const text = copy["en-IN"];
  const decision = { kind: "follow_up", explanation: "More context is needed.", question: "Did they request payment?", recommended_action: "VERIFY_INDEPENDENTLY" };
  assert.ok(decisionSpeech(decision, text).includes(decision.question));
  assert.ok(!decisionSpeech(decision, text).includes(text.verdicts.scam));
  assert.equal(decisionSpeech({ ...decision, kind: "warning" }, text), "");
  assert.equal(decisionSpeech({ ...decision, recommended_action: "UNKNOWN" }, text), "");
});

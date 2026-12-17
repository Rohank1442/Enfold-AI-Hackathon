/* Compose spoken guidance from validated decisions and reviewed local action templates. */

/** Keep spoken content aligned with the visible question or final result. */
export function decisionSpeech(decision, text) {
  if (!decision || !["follow_up", "result"].includes(decision.kind)) return "";
  const action = text.actions[decision.recommended_action];
  if (!action || typeof decision.explanation !== "string") return "";
  const content = decision.kind === "follow_up"
    ? [decision.explanation, decision.question, action]
    : [text.verdicts[decision.verdict], decision.explanation, action];
  if (decision.recommended_action === "URGENT_FINANCIAL_LOSS") {
    content.pop();
    content.unshift(action);
  }
  return content.filter(Boolean).join(" ");
}

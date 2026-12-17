/* Own the explicit UI transitions; preview states never represent live inference. */
import { validLanguage } from "./i18n.js";

/** Start a fresh flow without retaining sample questions or previous results. */
export function initialFlow(language = null) {
  return { language: validLanguage(language) ? language : null, screen: validLanguage(language) ? "ready" : "language", preview: false, answered: false };
}

/** Allow only deliberate transitions and keep synthetic data inside preview mode. */
export function flowReducer(state, action) {
  switch (action.type) {
    case "SELECT_LANGUAGE":
      return validLanguage(action.language) ? initialFlow(action.language) : state;
    case "CHANGE_LANGUAGE":
      return { ...initialFlow(state.language), screen: "language" };
    case "RESET":
      return { ...initialFlow(state.language), preview: state.preview };
    case "OPEN_CAPTURE":
      return state.language && !state.preview ? { ...initialFlow(state.language), screen: "capture" } : state;
    case "OPEN_PREVIEW":
      return state.language ? { ...initialFlow(state.language), preview: true } : state;
    case "EXIT_PREVIEW":
      return initialFlow(state.language);
    case "PREVIEW_ERROR":
      return state.preview ? { ...state, screen: "error" } : state;
    case "NEXT_PREVIEW": {
      if (!state.preview) return state;
      const next = { ready: "listening", listening: "transcribing", transcribing: "assessing", assessing: state.answered ? "result" : "follow-up", "follow-up": "listening", error: "ready" };
      return next[state.screen] ? { ...state, screen: next[state.screen], answered: state.answered || state.screen === "follow-up" } : state;
    }
    default:
      return state;
  }
}

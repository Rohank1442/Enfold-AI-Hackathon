/* Render the bilingual phone interface and explicitly separated screen previews. */
import { useEffect, useReducer, useRef, useState } from "react";
import { copy, readLanguage, saveLanguage } from "../i18n.js";
import { flowReducer, initialFlow } from "../flow.js";
import useSpeech from "../hooks/useSpeech.js";
import Icon from "./Icon.jsx";
import StreamPanel from "./StreamPanel.jsx";

const PREVIEW_AVAILABLE = import.meta.env.DEV && new URLSearchParams(window.location.search).get("preview") === "1";

/** Build the spoken/visible content for the current synthetic screen. */
function previewMessage(screen, text) {
  if (screen === "follow-up") return text.preview.question;
  if (screen === "result") return `${text.verdicts.scam}. ${text.preview.reason} ${text.actions.AVOID_LINK_VERIFY_BANK}`;
  if (screen === "error") return text.preview.errorText;
  return "";
}

/** Own navigation and keep speech, language preference, and fixtures isolated. */
export default function App() {
  const [flow, dispatch] = useReducer(flowReducer, null, () => initialFlow(readLanguage()));
  const [storageFailed, setStorageFailed] = useState(false);
  const speech = useSpeech();
  const heading = useRef(null);
  const text = copy[flow.language ?? "en-IN"];
  const busy = speech.status !== "idle";
  const message = previewMessage(flow.screen, text);
  const isLanguage = flow.screen === "language";

  // Focus the screen heading after navigation and keep the browser language current.
  useEffect(() => {
    document.documentElement.lang = flow.language ?? "en-IN";
    document.title = text.brand;
    heading.current?.focus();
  }, [flow.screen, flow.language, text.brand]);

  /** Save only the locale and discard the previous flow and audio. */
  function chooseLanguage(language) {
    speech.cancel();
    setStorageFailed(!saveLanguage(undefined, language));
    dispatch({ type: "SELECT_LANGUAGE", language });
  }

  /** Cancel pending voice discovery/playback before changing screens. */
  function navigate(type) {
    speech.cancel();
    dispatch({ type });
  }

  /** Play reviewed copy and label synthetic examples in spoken audio too. */
  function hearMessage() {
    const content = flow.screen === "capture" ? text.stream.consentSpeech : message ? `${text.preview.spokenNotice} ${message}` : text.speakerPhrase;
    speech.speak(content, flow.language);
  }

  /** Advance the manual demo without capturing audio or calling an API. */
  function nextPreview() {
    speech.cancel();
    const next = flowReducer(flow, { type: "NEXT_PREVIEW" });
    dispatch({ type: "NEXT_PREVIEW" });
    const nextMessage = previewMessage(next.screen, text);
    if (nextMessage) speech.speak(`${text.preview.spokenNotice} ${nextMessage}`, flow.language);
  }

  const titles = { ready: text.home, capture: text.home, listening: text.listening, transcribing: text.transcribing, assessing: text.assessing, "follow-up": text.followUp, result: text.result, error: text.preview.errorTitle };

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="brand"><span className="brand-mark"><Icon name="shield" /></span><span>{text.brand}</span></div>
        {!isLanguage && <button className="quiet" onClick={() => navigate("CHANGE_LANGUAGE")}><Icon name="globe" />{text.changeLanguage}</button>}
      </header>
      <main className="main-card">
        {isLanguage ? <>
          <p className="eyebrow" lang="hi">{copy["hi-IN"].tagline}</p>
          <h1 ref={heading} tabIndex={-1}><span lang="hi">{copy["hi-IN"].chooseTitle}</span><span className="english-heading" lang="en">{copy["en-IN"].chooseTitle}</span></h1>
          <p className="intro"><span lang="hi">{copy["hi-IN"].chooseHint}</span><br /><span lang="en">{copy["en-IN"].chooseHint}</span></p>
          <div className="language-options">
            <button className="primary" lang="hi" onClick={() => chooseLanguage("hi-IN")}>{text.hindi}</button>
            <button className="secondary" lang="en" onClick={() => chooseLanguage("en-IN")}>{text.english}</button>
          </div>
        </> : <>
          {flow.preview && <aside className="preview-banner"><strong>{text.preview.badge}</strong><p>{text.preview.notice}</p><button className="quiet" onClick={() => navigate("EXIT_PREVIEW")}>{text.preview.close}</button></aside>}
          <p className="eyebrow">{text.tagline}</p>
          <h1 ref={heading} tabIndex={-1}>{titles[flow.screen]}</h1>
          {flow.screen === "ready" && <>
            <p className="intro">{text.intro}</p>
            <p className="safety"><Icon name="shield" />{text.safety}</p>
            <section className="speaker-check" aria-labelledby="speaker-title">
              <h2 id="speaker-title">{text.speakerTitle}</h2><p>{text.speakerHint}</p>
              <button className="primary" onClick={hearMessage}><Icon name="speaker" />{text.speakerCheck}</button>
            </section>
            <button className="secondary" disabled={busy} aria-describedby="stage-note" onClick={flow.preview ? nextPreview : () => navigate("OPEN_CAPTURE")}><Icon name="microphone" />{text.microphone}</button>
          </>}
          {flow.screen === "capture" && <StreamPanel language={flow.language} text={text} speech={speech} onExit={() => navigate("RESET")} onHearConsent={hearMessage} onStopSpeech={speech.cancel} />}
          {flow.screen === "listening" && <div className="flow-content"><span className="listening-mark" aria-hidden="true"><Icon name="microphone" /></span><button className="primary" onClick={nextPreview}>{text.done}</button></div>}
          {["transcribing", "assessing"].includes(flow.screen) && <div className="flow-content"><p>{text.preview.notice}</p><button className="primary" onClick={nextPreview}>{text.preview.next}</button></div>}
          {flow.screen === "follow-up" && <div className="flow-content"><p className="question">{text.preview.question}</p><button className="primary" disabled={busy} onClick={nextPreview}><Icon name="microphone" />{text.answer}</button><button className="secondary" onClick={hearMessage}><Icon name="speaker" />{text.hearQuestion}</button></div>}
          {flow.screen === "result" && <section className="flow-content"><p className="verdict">{text.verdicts.scam}</p><h2>{text.reason}</h2><p>{text.preview.reason}</p><h2>{text.nextAction}</h2><p>{text.actions.AVOID_LINK_VERIFY_BANK}</p><button className="primary" onClick={hearMessage}><Icon name="speaker" />{text.hearAnswer}</button><button className="secondary" onClick={() => navigate("RESET")}>{text.newCheck}</button></section>}
          {flow.screen === "error" && <section className="flow-content"><p>{text.preview.errorText}</p><button className="primary" onClick={() => navigate("RESET")}>{text.retry}</button></section>}
          {flow.screen !== "capture" && <div className="speech-feedback">
            <p role="status" aria-live="polite">{text.speechStatus[speech.status]}</p>
            {speech.error && <div className="error-note" role="alert"><p>{text.speechErrors[speech.error]}</p><button className="secondary" onClick={hearMessage}><Icon name="speaker" />{text.hearAgain}</button></div>}
            {busy && <button className="secondary" onClick={speech.cancel}>{text.stopAudio}</button>}
          </div>}
          {flow.preview && flow.screen !== "ready" && <button className="quiet" onClick={() => navigate("RESET")}>{text.cancel}</button>}
          <p className="stage-note" id="stage-note">{text.stageNotice}</p>
          {storageFailed && <p className="error-note" role="alert">{text.storageWarning}</p>}
          {PREVIEW_AVAILABLE && flow.screen !== "capture" && <div className="preview-tools">{!flow.preview ? <button className="quiet" onClick={() => navigate("OPEN_PREVIEW")}>{text.preview.open}</button> : <button className="quiet" onClick={() => navigate("PREVIEW_ERROR")}>{text.preview.showError}</button>}</div>}
        </>}
      </main>
      <footer><Icon name="shield" /><p>{isLanguage ? <><span lang="hi">{copy["hi-IN"].privacy}</span><br /><span lang="en">{copy["en-IN"].privacy}</span></> : text.privacy}</p></footer>
    </div>
  );
}

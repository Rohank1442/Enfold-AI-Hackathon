/* Present consent, captions, and validated bilingual spoken guidance with manual recovery. */
import { useEffect, useRef } from "react";
import { decisionSpeech } from "../decisionSpeech.js";
import useAudioStream from "../hooks/useAudioStream.js";
import Icon from "./Icon.jsx";

/** Keep the real microphone journey separate from synthetic preview rendering. */
export default function StreamPanel({ language, text, onExit, onHearConsent, onStopSpeech, speech }) {
  const stream = useAudioStream();
  const labels = text.stream;
  const active = ["connecting", "listening", "finalizing", "assessing", "follow_up"].includes(stream.status);
  const canRetry = !stream.error?.startsWith("reasoning_") && !["auth", "quota", "provider_config", "not_configured"].includes(stream.error);
  const lastSpoken = useRef(null);
  const speechRef = useRef(speech);
  speechRef.current = speech;
  const message = decisionSpeech(stream.decision, text);
  const hasDecision = ["follow_up", "result"].includes(stream.status);

  // Speak each committed decision once, after capture has stopped; replay remains explicit.
  useEffect(() => {
    if (!hasDecision || !message || !stream.decision?.decision_id || lastSpoken.current === stream.decision.decision_id) return;
    lastSpoken.current = stream.decision.decision_id;
    speechRef.current.speak(message, language);
  }, [hasDecision, message, language, stream.decision]);

  // Unmounting or replacing this check must stop queued guidance as well as capture.
  useEffect(() => () => speechRef.current.cancel(), []);

  /** Replay the current validated decision without making a new reasoning request. */
  function replay() { if (hasDecision && message) speech.speak(message, language); }

  /** Stop all app speech before opening the microphone permission flow. */
  function start() {
    onStopSpeech();
    stream.start(language);
  }

  /** Stop transmission synchronously before React navigates or unmounts the panel. */
  function exit() {
    stream.cancel();
    onExit();
  }

  return (
    <section className="stream-panel" aria-labelledby="stream-heading">
      <h2 id="stream-heading" aria-live="polite">{stream.status === "follow_up" ? text.followUp : text[stream.status] ?? labels[stream.status === "error" ? "errorTitle" : stream.status === "consent" ? "consentTitle" : stream.status]}</h2>
      {stream.status === "consent" && <>
        <p>{labels.consentText}</p>
        <p className="privacy-note">{labels.retention}</p>
        <button className="secondary" onClick={onHearConsent}><Icon name="speaker" />{labels.hearConsent}</button>
        <button className="primary" onClick={start}><Icon name="microphone" />{labels.agree}</button>
        <button className="secondary" onClick={exit}>{labels.decline}</button>
      </>}
      {stream.status === "listening" && <button className="primary" onClick={stream.finish}>{text.done}</button>}
      {stream.status === "error" && <div className="error-note" role="alert">
        <p>{labels.errors[stream.error] ?? (stream.error?.startsWith("reasoning_") ? labels.reasoningError : labels.errors.network)}</p>
        {canRetry && <button className="secondary" onClick={start}>{labels.retry}</button>}
      </div>}
      {stream.decision && ["follow_up", "result"].includes(stream.status) && <div role="status">
        {stream.status === "result" && <h3>{text.verdicts[stream.decision.verdict]}</h3>}
        <p>{stream.decision.explanation}</p>
        <p>{text.actions[stream.decision.recommended_action]}</p>
        {stream.status === "follow_up" && <><p>{stream.decision.question}</p><button className="primary" disabled={speech.status !== "idle"} onClick={start}>{text.answer}</button></>}
        <button className="secondary" onClick={replay}><Icon name="speaker" />{stream.status === "follow_up" ? text.hearQuestion : text.hearAnswer}</button>
        {stream.status === "result" && <button className="primary" onClick={exit}>{text.newCheck}</button>}
      </div>}
      <p role="status" aria-live="polite">{text.speechStatus[speech.status]}</p>
      {speech.error && <div className="error-note" role="alert"><p>{text.speechErrors[speech.error]}</p><button className="secondary" onClick={hasDecision ? replay : onHearConsent}>{text.hearAgain}</button></div>}
      {speech.status !== "idle" && <button className="secondary" onClick={onStopSpeech}>{text.stopAudio}</button>}
      {stream.segments.length > 0 && <div className="captions" aria-label={labels.final}>
        {stream.segments.map((segment) => <div className={segment.final ? "caption-final" : "caption-partial"} key={segment.segment_id}>
          <p className="caption-label">{segment.final ? labels.final : labels.partial}</p>
          <p>{segment.text}</p>
        </div>)}
        <p className="privacy-note">{labels.maskNote}</p>
      </div>}
      {stream.status === "complete" && <>
        <p role="status">{labels.completeNote}</p>
        <button className="primary" onClick={exit}>{text.newCheck}</button>
      </>}
      {(active || stream.status === "error") && <button className="secondary" onClick={exit}>{labels.withdraw}</button>}
    </section>
  );
}

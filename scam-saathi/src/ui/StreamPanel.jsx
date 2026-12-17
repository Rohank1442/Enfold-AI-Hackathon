/* Present consent, live redacted captions, and transcription-only recovery controls. */
import useAudioStream from "../hooks/useAudioStream.js";
import Icon from "./Icon.jsx";

/** Keep the real microphone journey separate from synthetic preview rendering. */
export default function StreamPanel({ language, text, onExit, onHearConsent, onStopSpeech }) {
  const stream = useAudioStream();
  const labels = text.stream;
  const active = ["connecting", "listening", "finalizing", "assessing", "follow_up"].includes(stream.status);
  const canRetry = !stream.error?.startsWith("reasoning_") && !["auth", "quota", "provider_config", "not_configured"].includes(stream.error);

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
        {stream.status === "follow_up" && <><p>{stream.decision.question}</p><button className="primary" onClick={start}>{text.answer}</button></>}
        {stream.status === "result" && <button className="primary" onClick={exit}>{text.newCheck}</button>}
      </div>}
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

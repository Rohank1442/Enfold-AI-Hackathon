/* Coordinate consent, browser audio, WebSocket events, and stale-operation rejection. */
import { validLanguage } from "../i18n.js";

export const CONNECT_TIMEOUT_MS = 20000;
export const FINAL_TIMEOUT_MS = 12000;
export const MAX_BUFFERED_BYTES = 16384;

/** Replace a segment hypothesis while preserving committed segments across an explicit retry. */
export function updateSegments(segments, event) {
  if (typeof event.text !== "string" || event.text.length > 4000 || typeof event.segment_id !== "string"
    || !Number.isInteger(event.order) || event.order < 0 || event.order > 127
    || !Number.isInteger(event.revision) || event.revision < 1) throw new Error("protocol");
  const previous = segments.find((item) => item.segment_id === event.segment_id);
  if (previous && (previous.final || previous.revision >= event.revision)) return segments;
  const segment = { ...event, final: event.type === "transcript.final" };
  const older = segments.filter((item) => item.session_id !== event.session_id);
  const current = segments.filter((item) => item.session_id === event.session_id && item.segment_id !== event.segment_id);
  const result = [...older, ...[...current, segment].sort((a, b) => a.order - b.order)];
  if (result.length > 128 || result.reduce((length, item) => length + item.text.length, 0) > 12000) throw new Error("audio_limit");
  return result;
}

/** Own one stream without exposing keys, persisting content, or automatically replaying audio. */
export function createAudioStream({ prepareAudio, WebSocketClass, location, onChange, schedule = setTimeout, unschedule = clearTimeout, now = () => performance.now(), makeId = () => crypto.randomUUID() }) {
  let state = { status: "consent", segments: [], error: null, metrics: null };
  let epoch = 0;
  let disposed = false;
  let socket, audio, timer, generation, session, abort;
  let sequence = 0;
  let sentBytes = 0;
  let byteLimit = 45 * 32000;
  let firstSent = null;
  let firstPartial = null;
  const spokenDecisions = new Set();

  /** Publish transient state only while the React owner remains mounted. */
  function publish(changes) {
    state = { ...state, ...changes };
    if (!disposed) onChange(state);
  }

  /** Invalidate callbacks before closing browser resources. */
  function release(keepSocket = false) {
    epoch += 1;
    unschedule(timer);
    abort?.abort();
    abort = null;
    if (socket) {
      socket.onopen = socket.onmessage = socket.onerror = socket.onclose = null;
      if (!keepSocket) socket.close();
    }
    const resource = audio;
    if (!keepSocket) socket = null;
    audio = null;
    resource?.close().catch(() => {});
  }

  /** Keep committed captions but discard incomplete hypotheses on a failed stream. */
  function fail(code) {
    release();
    publish({ status: "error", error: code, segments: state.segments.filter((segment) => segment.final) });
  }

  /** Flush the last PCM samples before the final stop control, keeping reception alive. */
  async function finish() {
    if (state.status !== "listening") return;
    const current = epoch;
    publish({ status: "finalizing" });
    unschedule(timer);
    timer = schedule(() => fail("final_timeout"), FINAL_TIMEOUT_MS);
    try {
      await audio.finish();
      if (current !== epoch) return;
      audio = null;
      socket.send(JSON.stringify({ type: "stop" }));
    } catch {
      if (current === epoch) fail("capture");
    }
  }

  /** Require explicit consent before permission prompts or any WebSocket connection. */
  async function start(language, consent, reasoningConsent = false) {
    if (disposed || !validLanguage(language) || consent !== true || !["consent", "error", "follow_up"].includes(state.status)) return;
    const continuing = state.status === "follow_up" && socket?.readyState === 1;
    if (!continuing) spokenDecisions.clear();
    release(continuing);
    const current = epoch;
    abort = new AbortController();
    generation = makeId();
    session = null;
    sequence = 0;
    sentBytes = 0;
    firstSent = firstPartial = null;
    publish({ status: "connecting", error: null, metrics: null, segments: state.segments.filter((segment) => segment.final) });
    timer = schedule(() => fail("timeout"), CONNECT_TIMEOUT_MS);
    try {
      const resource = await prepareAudio(
        /** Attach a sequence prefix and stop if browser transport buffering grows. */
        (pcm) => {
          if (current !== epoch || !["listening", "finalizing"].includes(state.status)) return;
          if (!socket || socket.readyState !== 1) return fail("network");
          if (!(pcm instanceof ArrayBuffer) || !pcm.byteLength || pcm.byteLength > 3200 || pcm.byteLength % 2) return fail("audio_format");
          if (socket.bufferedAmount > MAX_BUFFERED_BYTES) return fail("backpressure");
          const remaining = byteLimit - sentBytes;
          if (remaining <= 0) { finish(); return; }
          if (pcm.byteLength > remaining) pcm = pcm.slice(0, remaining);
          const frame = new Uint8Array(pcm.byteLength + 4);
          new DataView(frame.buffer).setUint32(0, sequence++, false);
          frame.set(new Uint8Array(pcm), 4);
          firstSent ??= now();
          sentBytes += pcm.byteLength;
          try { socket.send(frame.buffer); } catch { fail("network"); }
          if (sentBytes === byteLimit) finish();
        },
        (code) => { if (current === epoch) fail(code); },
        abort.signal,
      );
      if (current !== epoch) { await resource.close(); return; }
      audio = resource;
      const protocol = location.protocol === "https:" ? "wss:" : "ws:";
      if (!continuing) socket = new WebSocketClass(`${protocol}//${location.host}/api/stream`);
      socket.onopen = () => {
        if (current !== epoch) return;
        socket.send(JSON.stringify({ type: "start", consent: true, ...(reasoningConsent ? { reasoning_consent: true } : {}), language, generation, sample_rate: 16000, encoding: "pcm_s16le" }));
      };
      socket.onmessage = (message) => {
        if (current !== epoch) return;
        try {
          const event = JSON.parse(message.data);
          if (event.type === "error") return fail(event.code);
          if (event.generation !== generation) return;
          if (event.type === "ready") {
            if (session || !Number.isFinite(event.max_audio_seconds) || event.max_audio_seconds <= 0) throw new Error("protocol");
            session = event.session_id;
            byteLimit = Math.floor(Math.min(45, event.max_audio_seconds) * 16000) * 2;
            unschedule(timer);
            publish({ status: "listening" });
            audio.start();
            if (current === epoch && state.status === "listening") timer = schedule(finish, Math.min(45, event.max_audio_seconds) * 1000);
          } else if (event.type === "transcript.partial" || event.type === "transcript.final") {
            if (!session || event.session_id !== session) return;
            if (event.type === "transcript.partial" && firstPartial === null && firstSent !== null && event.text?.trim()) firstPartial = Math.round(now() - firstSent);
            publish({ segments: updateSegments(state.segments, event) });
          } else if (event.type === "assessing") {
            if (state.status !== "finalizing") throw new Error("protocol");
            unschedule(timer);
            timer = schedule(() => fail("reasoning_timeout"), 18000);
            publish({ status: "assessing" });
          } else if (event.type === "assessment") {
            if (typeof event.decision_id !== "string" || !event.decision_id || event.decision_id.length > 64) throw new Error("protocol");
            if (spokenDecisions.has(event.decision_id)) return;
            if (state.status !== "assessing" || !["follow_up", "result"].includes(event.kind)
              || typeof event.explanation !== "string" || event.explanation.length > 350
              || !["STOP_CONTACT", "AVOID_LINK_VERIFY_BANK", "VERIFY_INDEPENDENTLY", "NO_ACTION_REQUESTED", "URGENT_FINANCIAL_LOSS"].includes(event.recommended_action)
              || (event.kind === "result" && !["scam", "looks_safe", "not_sure"].includes(event.verdict))
              || (event.kind === "follow_up" && (typeof event.question !== "string" || event.question.length > 180))) throw new Error("protocol");
            if (spokenDecisions.size >= 3) throw new Error("protocol");
            spokenDecisions.add(event.decision_id);
            if (event.kind === "result") release();
            else { unschedule(timer); timer = schedule(() => fail("reasoning_expired"), 115000); }
            publish({ status: event.kind, decision: event });
          } else if (event.type === "complete") {
            if (state.status !== "finalizing" || !state.segments.some((segment) => segment.session_id === session && segment.final)) throw new Error("protocol");
            release();
            publish({ status: "complete", metrics: { first_partial_receive_ms: firstPartial, sent_audio_seconds: event.sent_audio_seconds, billed_audio_seconds: event.billed_audio_seconds, finalization_ms: event.finalization_ms } });
          } else throw new Error("protocol");
        } catch (error) {
          fail(error.message === "audio_limit" ? "audio_limit" : "protocol");
        }
      };
      socket.onerror = () => { if (current === epoch) fail("network"); };
      socket.onclose = () => { if (current === epoch) fail("network"); };
      if (continuing) socket.onopen();
    } catch (error) {
      if (current === epoch) fail(["permission", "microphone", "unsupported"].includes(error.message) ? error.message : "capture");
    }
  }

  /** Withdraw consent and clear captions without finalizing or replaying audio. */
  function cancel() {
    if (socket?.readyState === 1) {
      try { socket.send(JSON.stringify({ type: "cancel" })); } catch { /* Socket may already be gone. */ }
    }
    release();
    publish({ status: "consent", segments: [], error: null, metrics: null, decision: null });
  }

  /** Silence callbacks and release microphone/socket resources on unmount. */
  function dispose() { disposed = true; cancel(); }

  return { start, finish, cancel, dispose };
}

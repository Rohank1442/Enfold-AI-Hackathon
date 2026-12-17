/* Verify PCM conversion and the consent-bound stream controller without browser hardware. */
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { PCMFramer } from "../../src/audio/pcm.js";
import { createAudioStream, updateSegments, CONNECT_TIMEOUT_MS, FINAL_TIMEOUT_MS, MAX_BUFFERED_BYTES } from "../../src/audio/stream.js";

/** Supply deterministic browser transport and capture resources, never real recordings. */
function setup(t, prepareOverride) {
  const sockets = [];
  const states = [];
  const timers = new Map();
  let timerId = 0, generation = 0, captures = 0, starts = 0, closes = 0, finishes = 0;
  let onFrame;
  /** Model the WebSocket surface consumed by the controller. */
  class Socket {
    constructor(url) { this.url = url; this.sent = []; this.readyState = 0; this.bufferedAmount = 0; sockets.push(this); }
    send(data) { this.sent.push(data); }
    close() { this.readyState = 3; }
  }
  const resource = {
    start() { starts += 1; },
    async finish() { finishes += 1; onFrame(new ArrayBuffer(2)); },
    async close() { closes += 1; },
  };
  const controller = createAudioStream({
    prepareAudio: prepareOverride ?? (async (frame) => { captures += 1; onFrame = frame; return resource; }),
    WebSocketClass: Socket, location: { protocol: "https:", host: "test.invalid" },
    onChange: (state) => states.push(state), makeId: () => `generation-${++generation}`,
    now: () => 100,
    schedule: (callback, delay) => { timers.set(++timerId, { callback, delay }); return timerId; },
    unschedule: (id) => timers.delete(id),
  });
  t.after(() => controller.dispose());
  return {
    controller, sockets, states, resource, timers,
    get captures() { return captures; }, get starts() { return starts; }, get closes() { return closes; }, get finishes() { return finishes; },
    frame(buffer = new ArrayBuffer(3200)) { onFrame(buffer); },
    event(event) { sockets.at(-1).onmessage({ data: JSON.stringify(event) }); },
    open() { const socket = sockets.at(-1); socket.readyState = 1; socket.onopen(); },
    ready() { this.open(); this.event({ type: "ready", generation: `generation-${generation}`, session_id: `session-${generation}`, max_audio_seconds: 45 }); },
    transcript(type = "transcript.partial", revision = 1, text = "Never share OTP") {
      this.event({ type, generation: `generation-${generation}`, session_id: `session-${generation}`, segment_id: `session-${generation}:0`, order: 0, revision, text });
    },
    expire(delay) { for (const [id, timer] of timers) { if (timer.delay === delay) { timers.delete(id); timer.callback(); break; } } },
  };
}

test("resampling 44.1/48 kHz across uneven blocks preserves sample counts and byte order", () => {
  for (const rate of [16000, 44100, 48000]) {
    const frames = [];
    const framer = new PCMFramer(rate, (frame) => frames.push(frame));
    for (let offset = 0; offset < rate; offset += 137) framer.push(new Float32Array(Math.min(137, rate - offset)).fill(0.5));
    framer.finish();
    assert.equal(frames.reduce((bytes, frame) => bytes + frame.byteLength, 0), 32000);
    assert.ok(frames.every((frame) => frame.byteLength <= 3200 && frame.byteLength % 2 === 0));
    assert.equal(new DataView(frames[0]).getInt16(0, true), 16384);
  }
});

test("PCM clips safely and Done flushes a short final fragment", () => {
  const frames = [];
  const framer = new PCMFramer(16000, (frame) => frames.push(frame));
  framer.push([2, -2, NaN]);
  assert.equal(frames.length, 0);
  framer.finish();
  assert.deepEqual([...new Int16Array(frames[0])], [32767, -32768, 0]);
  assert.throws(() => new PCMFramer(8000, () => {}), /unsupported/);
});

test("the worklet processor emits ordered PCM and acknowledges its final flush", () => {
  let Processor;
  const posted = [];
  /** Stand in for the worklet host while executing the real processor code. */
  class AudioWorkletProcessor { constructor() { this.port = { postMessage: (message) => posted.push(message) }; } }
  const source = readFileSync(new URL("../../src/audio/capture.worklet.js", import.meta.url), "utf8").replace(/^import .*;$/m, "");
  runInNewContext(source, { AudioWorkletProcessor, PCMFramer, sampleRate: 48000, registerProcessor: (name, constructor) => { Processor = constructor; } });
  const processor = new Processor();
  for (let index = 0; index < 38; index += 1) processor.process([[new Float32Array(128).fill(0.25)]]);
  assert.equal(posted[0].type, "frame");
  assert.equal(posted[0].buffer.byteLength, 3200);
  processor.port.onmessage({ data: "finish" });
  assert.equal(posted.at(-1).type, "flushed");
  assert.equal(processor.process([]), false);
});

test("no microphone or socket exists before valid explicit consent", async (t) => {
  const h = setup(t);
  await h.controller.start("hi-IN", false);
  await h.controller.start("unknown", true);
  assert.equal(h.captures, 0);
  assert.equal(h.sockets.length, 0);
  await h.controller.start("hi-IN", true);
  assert.equal(h.captures, 1);
  assert.equal(h.starts, 0);
  assert.equal(h.sockets[0].url, "wss://test.invalid/api/stream");
  h.ready();
  const start = JSON.parse(h.sockets[0].sent[0]);
  assert.equal(start.consent, true);
  assert.equal(start.language, "hi-IN");
  assert.equal(start.sample_rate, 16000);
  assert.equal(h.starts, 1);
});

test("permission denial never opens a provider connection", async (t) => {
  const h = setup(t, async () => { throw new Error("permission"); });
  await h.controller.start("hi-IN", true);
  assert.equal(h.sockets.length, 0);
  assert.equal(h.states.at(-1).error, "permission");
  assert.equal(h.timers.size, 0);
});

test("cancel while permission is pending closes late resources without starting them", async (t) => {
  let resolve;
  const h = setup(t, () => new Promise((done) => { resolve = done; }));
  const pending = h.controller.start("hi-IN", true);
  h.controller.cancel();
  resolve(h.resource);
  await pending;
  assert.equal(h.closes, 1);
  assert.equal(h.starts, 0);
  assert.equal(h.sockets.length, 0);
});

test("Done sends the final PCM fragment before stop and waits for finalization", async (t) => {
  const h = setup(t);
  await h.controller.start("hi-IN", true);
  h.ready(); h.frame(); h.transcript();
  await h.controller.finish();
  const sent = h.sockets[0].sent;
  assert.equal(new DataView(sent[1]).getUint32(0, false), 0);
  assert.equal(new DataView(sent[2]).getUint32(0, false), 1);
  assert.equal(sent[2].byteLength, 6);
  assert.deepEqual(JSON.parse(sent[3]), { type: "stop" });
  assert.equal(h.states.at(-1).status, "finalizing");
  h.transcript("transcript.final", 2);
  h.event({ type: "complete", generation: "generation-1", sent_audio_seconds: 0.1, billed_audio_seconds: 0.1 });
  assert.equal(h.states.at(-1).status, "complete");
  assert.equal(h.states.at(-1).segments.length, 1);
  assert.equal(h.timers.size, 0);
});

test("partial replacement, stale revisions, and final flags prevent duplicated captions", (t) => {
  const event = { type: "transcript.partial", session_id: "s", segment_id: "s:0", order: 0, revision: 1, text: "Share OTP" };
  let segments = updateSegments([], event);
  segments = updateSegments(segments, { ...event, revision: 2, text: "Never share OTP" });
  assert.equal(segments.length, 1);
  assert.equal(segments[0].text, "Never share OTP");
  assert.equal(updateSegments(segments, event), segments);
  segments = updateSegments(segments, { ...event, type: "transcript.final", revision: 3, text: "Never share OTP" });
  assert.equal(updateSegments(segments, { ...event, revision: 4 }), segments);
});

test("backpressure stops capture instead of buffering or dropping audio silently", async (t) => {
  const h = setup(t);
  await h.controller.start("en-IN", true);
  h.ready();
  h.sockets[0].bufferedAmount = MAX_BUFFERED_BYTES + 1;
  h.frame();
  assert.equal(h.states.at(-1).error, "backpressure");
  assert.equal(h.sockets[0].sent.length, 1);
  assert.equal(h.closes, 1);
});

test("the audio-byte ceiling trims the final frame and stops capture without exceeding the server limit", async (t) => {
  const h = setup(t);
  await h.controller.start("en-IN", true);
  h.open();
  h.event({ type: "ready", generation: "generation-1", session_id: "session-1", max_audio_seconds: 0.05 });
  h.frame();
  await Promise.resolve();
  assert.equal(h.sockets[0].sent[1].byteLength, 1604);
  assert.equal(h.states.at(-1).status, "finalizing");
  assert.equal(h.finishes, 1);
  assert.deepEqual(JSON.parse(h.sockets[0].sent.at(-1)), { type: "stop" });
});

test("connection and final deadlines release controls and microphone resources", async (t) => {
  const h = setup(t);
  await h.controller.start("en-IN", true);
  h.expire(CONNECT_TIMEOUT_MS);
  assert.equal(h.states.at(-1).error, "timeout");
  await h.controller.start("en-IN", true);
  h.ready(); h.frame();
  await h.controller.finish();
  h.expire(FINAL_TIMEOUT_MS);
  assert.equal(h.states.at(-1).error, "final_timeout");
});

test("retry preserves only finals and ignores callbacks captured from an old socket", async (t) => {
  const h = setup(t);
  await h.controller.start("en-IN", true);
  h.ready(); h.transcript("transcript.final", 1);
  const stale = h.sockets[0].onmessage;
  h.sockets[0].onclose();
  assert.equal(h.states.at(-1).segments.length, 1);
  await h.controller.start("en-IN", true);
  h.ready();
  stale({ data: JSON.stringify({ type: "error", code: "quota" }) });
  assert.equal(h.states.at(-1).status, "listening");
  assert.equal(h.sockets[1].sent.length, 1); // No old audio was replayed.
  h.controller.cancel();
  assert.equal(h.states.at(-1).segments.length, 0);
});

test("StrictMode-style disposal prevents delayed callbacks from starting or updating capture", async (t) => {
  const h = setup(t);
  await h.controller.start("hi-IN", true);
  const staleOpen = h.sockets[0].onopen;
  h.controller.dispose();
  const count = h.states.length;
  staleOpen();
  await h.controller.start("hi-IN", true);
  assert.equal(h.states.length, count);
  assert.equal(h.starts, 0);
  assert.equal(h.timers.size, 0);
});


test("reasoning consent, follow-up continuation, and final result keep one check", async (t) => {
  const h = setup(t);
  await h.controller.start("en-IN", true, true);
  h.ready(); h.frame();
  assert.equal(JSON.parse(h.sockets[0].sent[0]).reasoning_consent, true);
  await h.controller.finish();
  h.transcript("transcript.final", 2);
  h.event({ type: "assessing", generation: "generation-1" });
  assert.equal(h.states.at(-1).status, "assessing");
  h.event({ type: "assessment", decision_id: "decision-one", generation: "generation-1", kind: "follow_up", explanation: "Identity is unverified.", recommended_action: "VERIFY_INDEPENDENTLY", question: "Did they request payment?" });
  assert.equal(h.states.at(-1).status, "follow_up");
  h.event({ type: "assessment", decision_id: "decision-one", generation: "generation-1", kind: "follow_up" });
  assert.equal(h.states.at(-1).status, "follow_up");
  await h.controller.start("en-IN", true, true);
  assert.equal(h.sockets.length, 1);
  h.event({ type: "ready", generation: "generation-2", session_id: "session-2", max_audio_seconds: 45 });
  h.frame(); await h.controller.finish();
  h.transcript("transcript.final", 2);
  h.event({ type: "assessing", generation: "generation-2" });
  h.event({ type: "assessment", generation: "generation-1", kind: "result" });
  assert.equal(h.states.at(-1).status, "assessing");
  h.event({ type: "assessment", decision_id: "decision-two", generation: "generation-2", kind: "result", verdict: "not_sure", explanation: "Identity is unverified.", recommended_action: "VERIFY_INDEPENDENTLY" });
  assert.equal(h.states.at(-1).status, "result");
  assert.equal(h.sockets[0].readyState, 3);
  assert.equal(h.timers.size, 0);
});

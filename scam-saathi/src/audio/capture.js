/* Own browser microphone/worklet resources and deterministic stop/flush cleanup. */
import workletUrl from "./capture.worklet.js?worker&url";

/** Prepare a silent microphone graph after consent; connect only when the backend is ready. */
export async function prepareMicrophone(onFrame, onFault, signal) {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !window.AudioContext || !window.AudioWorkletNode) {
    throw new Error("unsupported");
  }
  const context = new AudioContext();
  let resumeFailed = false;
  const resumed = context.resume().catch(() => { resumeFailed = true; });
  let stream, source, node, gain, flushResolve, flushReject, flushTimer;
  let closed = false;
  let finishing = false;

  /** Stop tracks synchronously and close audio resources even after partial setup failure. */
  async function close() {
    if (closed) return;
    closed = true;
    signal?.removeEventListener("abort", abortCapture);
    clearTimeout(flushTimer);
    stream?.getTracks().forEach((track) => track.stop());
    if (node) { node.port.onmessage = null; node.onprocessorerror = null; node.disconnect(); }
    source?.disconnect();
    gain?.disconnect();
    flushReject?.(new Error("capture"));
    flushResolve = flushReject = null;
    await context.close().catch(() => {});
  }

  /** Release the context even while the browser's permission dialog is still pending. */
  function abortCapture() { close(); }
  signal?.addEventListener("abort", abortCapture, { once: true });

  try {
    if (signal?.aborted) throw new Error("capture");
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true }, video: false });
    if (closed) { stream.getTracks().forEach((track) => track.stop()); throw new Error("capture"); }
    await resumed;
    if (resumeFailed) throw new Error("capture");
    await context.audioWorklet.addModule(workletUrl);
    if (closed) throw new Error("capture");
    node = new AudioWorkletNode(context, "scam-saathi-capture", { channelCount: 1, channelCountMode: "explicit" });
    source = context.createMediaStreamSource(stream);
    gain = context.createGain();
    gain.gain.value = 0;
    node.port.onmessage = (event) => {
      if (closed) return;
      if (event.data?.type === "frame") onFrame(event.data.buffer);
      if (event.data?.type === "flushed") {
        clearTimeout(flushTimer);
        const resolve = flushResolve;
        flushResolve = flushReject = null;
        resolve?.();
      }
    };
    node.onprocessorerror = () => onFault("capture");
    stream.getAudioTracks().forEach((track) => track.addEventListener("ended", () => {
      if (!closed && !finishing) onFault("microphone");
    }, { once: true }));
  } catch (error) {
    // Consume any resume failure as well as the permission/setup exception.
    resumed.catch(() => {});
    await close();
    throw new Error(error.name === "NotAllowedError" ? "permission" : "microphone");
  }

  /** Connect the graph only after the upstream session has been accepted. */
  function start() {
    if (closed || context.state !== "running") throw new Error("capture");
    source.connect(node);
    node.connect(gain).connect(context.destination);
  }

  /** End hardware capture, deliver the worklet's ordered tail, then release the graph. */
  async function finish() {
    if (closed) throw new Error("capture");
    finishing = true;
    stream.getTracks().forEach((track) => track.stop());
    try {
      await new Promise((resolve, reject) => {
        flushResolve = resolve;
        flushReject = reject;
        flushTimer = setTimeout(() => reject(new Error("capture")), 1000);
        node.port.postMessage("finish");
      });
    } finally {
      await close();
    }
  }

  return { start, finish, close };
}

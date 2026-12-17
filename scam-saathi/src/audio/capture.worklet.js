/* Convert microphone blocks to PCM on the audio thread without storing recordings. */
import { PCMFramer } from "./pcm.js";

class CaptureProcessor extends AudioWorkletProcessor {
  /** Own a fixed-size framer and acknowledge the ordered final flush. */
  constructor() {
    super();
    this.stopped = false;
    this.framer = new PCMFramer(sampleRate, (buffer) => this.port.postMessage({ type: "frame", buffer }, [buffer]));
    this.port.onmessage = (event) => {
      if (event.data === "finish" && !this.stopped) {
        this.stopped = true;
        this.framer.finish();
        this.port.postMessage({ type: "flushed" });
      }
    };
  }

  /** Consume mono input while leaving outputs silent to prevent microphone feedback. */
  process(inputs) {
    if (this.stopped) return false;
    const samples = inputs[0]?.[0];
    if (samples) this.framer.push(samples);
    return true;
  }
}

registerProcessor("scam-saathi-capture", CaptureProcessor);

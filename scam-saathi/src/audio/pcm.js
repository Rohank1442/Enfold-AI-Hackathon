/* Resample streaming microphone samples into bounded 100 ms mono PCM16 frames. */

export class PCMFramer {
  /** Preserve fractional sample weights across worklet blocks instead of rounding each block. */
  constructor(inputRate, emit, outputRate = 16000, frameSamples = 1600) {
    if (!Number.isFinite(inputRate) || inputRate < outputRate || inputRate > 192000) throw new Error("unsupported");
    this.ratio = inputRate / outputRate;
    this.emit = emit;
    this.frameSamples = frameSamples;
    this.buffer = new ArrayBuffer(frameSamples * 2);
    this.view = new DataView(this.buffer);
    this.length = 0;
    this.weight = 0;
    this.sum = 0;
  }

  /** Average each output sample's input interval, carrying boundaries between audio blocks. */
  push(samples) {
    for (const value of samples) {
      const sample = Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;
      let remaining = 1;
      while (remaining > 1e-9) {
        const used = Math.min(remaining, this.ratio - this.weight);
        this.sum += sample * used;
        this.weight += used;
        remaining -= used;
        if (this.weight >= this.ratio - 1e-9) {
          this.write(this.sum / this.weight);
          this.weight = this.sum = 0;
        }
      }
    }
  }

  /** Write signed little-endian samples and transfer only full, bounded frames. */
  write(sample) {
    this.view.setInt16(this.length++ * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
    if (this.length === this.frameSamples) this.flushFrame();
  }

  /** Release a frame without retaining previously captured audio. */
  flushFrame() {
    if (this.length) this.emit(this.buffer.slice(0, this.length * 2));
    this.buffer = new ArrayBuffer(this.frameSamples * 2);
    this.view = new DataView(this.buffer);
    this.length = 0;
  }

  /** Preserve the last fractional sample and incomplete frame when the user taps Done. */
  finish() {
    if (this.weight > 1e-9) this.write(this.sum / this.weight);
    this.weight = this.sum = 0;
    this.flushFrame();
  }
}

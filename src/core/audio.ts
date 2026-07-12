/**
 * Tiny WebAudio synth — every sound effect is generated, no audio assets.
 * The AudioContext is created lazily on the first user gesture.
 */
export class Sfx {
  muted = false;

  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;

  /** Call from a user-gesture handler; safe to call repeatedly. */
  ensure(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay = 0,
    slide = 0,
  ): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noise(dur: number, vol: number, delay = 0, lowpass = 2000): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.ceil(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  /** Typewriter blip while NPC dialog prints. */
  blip(): void {
    this.tone(300 + Math.random() * 250, 0.04, 'square', 0.025);
  }

  /** Item pickup — quick ascending arpeggio. */
  ding(): void {
    this.tone(523, 0.09, 'triangle', 0.07);
    this.tone(784, 0.09, 'triangle', 0.07, 0.07);
    this.tone(1047, 0.16, 'triangle', 0.07, 0.14);
  }

  /** Achievement fanfare. */
  fanfare(): void {
    this.tone(392, 0.12, 'square', 0.05);
    this.tone(523, 0.12, 'square', 0.05, 0.11);
    this.tone(659, 0.12, 'square', 0.05, 0.22);
    this.tone(784, 0.3, 'square', 0.06, 0.33);
    this.tone(392, 0.3, 'triangle', 0.05, 0.33);
  }

  /** Teleport swoosh. */
  whoosh(): void {
    this.noise(0.35, 0.12, 0, 900);
    this.tone(880, 0.3, 'sine', 0.05, 0, -700);
  }

  /** Slime boop. */
  boop(): void {
    this.tone(220, 0.08, 'sine', 0.09, 0, 160);
    this.noise(0.06, 0.05, 0, 600);
  }

  /** Landing thud. */
  thud(): void {
    this.noise(0.08, 0.08, 0, 300);
  }

  zap(): void {
    this.tone(1400, 0.06, 'sawtooth', 0.03, 0, -900);
  }

  meow(): void {
    this.tone(700, 0.18, 'sawtooth', 0.04, 0, -280);
  }

  coo(): void {
    this.tone(340, 0.09, 'sine', 0.06, 0, 60);
    this.tone(300, 0.12, 'sine', 0.05, 0.1, -40);
  }

  /** Big boss-defeat sting. */
  victory(): void {
    this.tone(262, 0.14, 'square', 0.06);
    this.tone(330, 0.14, 'square', 0.06, 0.12);
    this.tone(392, 0.14, 'square', 0.06, 0.24);
    this.tone(523, 0.4, 'square', 0.07, 0.36);
    this.tone(262, 0.4, 'triangle', 0.06, 0.36);
    this.noise(0.5, 0.06, 0.36, 1500);
  }
}

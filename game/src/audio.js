// Ember Clash — tiny synthesized sound effects. No audio files, no network:
// every sound is a WebAudio oscillator / noise burst built at runtime.
// Created lazily on the first user gesture so browsers allow playback.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 1, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* audio is cosmetic; never break the game */ }
  }

  noise(dur, vol = 1, lowpass = 1200, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = lowpass;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filt);
      filt.connect(gain);
      gain.connect(this.master);
      src.start(t0);
    } catch { /* cosmetic */ }
  }

  punch() { this.noise(0.09, 0.9, 900); this.tone(160, 0.10, 'sine', 0.9, 55); }
  kick() { this.noise(0.12, 1.0, 600); this.tone(110, 0.14, 'sine', 1.0, 40); }
  block() { this.tone(420, 0.06, 'square', 0.25, 300); }
  whiff() { this.noise(0.07, 0.25, 2400); }
  fireball() { this.noise(0.35, 0.55, 3200); this.tone(700, 0.30, 'sawtooth', 0.18, 180); }
  jump() { this.tone(280, 0.12, 'sine', 0.3, 520); }
  ko() {
    this.tone(520, 0.5, 'sawtooth', 0.5, 60);
    this.tone(780, 0.5, 'square', 0.2, 90, 0.05);
    this.noise(0.5, 0.7, 500, 0.05);
  }
  round() { this.tone(660, 0.12, 'square', 0.3); this.tone(880, 0.2, 'square', 0.3, null, 0.12); }
  win() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.4, null, i * 0.13));
  }
}

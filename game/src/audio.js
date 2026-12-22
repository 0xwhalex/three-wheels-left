// Synthesised fairground audio: a puttering boiler engine, crate
// chimes, the clang of a wheel coming off, pepper shots, the bell,
// and a little dawn waltz under the menus. No audio files; every
// sound is oscillators and noise shaped in code. The context only
// starts after a user gesture, as browsers require.

export class FairAudio {
  constructor() {
    this.ctx = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.muted = false;
  }

  ensureStarted() {
    if (this.ctx || typeof window === 'undefined') return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.ctx = new AudioCtor();
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    this.engineOsc.connect(filter).connect(this.engineGain)
      .connect(this.ctx.destination);
    this.engineOsc.start();
  }

  setEngine(speedFactor, wheels) {
    if (!this.ctx || this.muted) return;
    const rough = wheels < 4 ? Math.sin(this.ctx.currentTime * 31) * 14 : 0;
    this.engineOsc.frequency.value = 52 + speedFactor * 165 + rough;
    this.engineGain.gain.value = 0.015 + speedFactor * 0.05;
  }

  tone(freq, seconds, type, gain, slideTo) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    amp.gain.setValueAtTime(gain || 0.08, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  noise(seconds, gain, filterFreq) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 1800;
    const amp = this.ctx.createGain();
    amp.gain.value = gain || 0.1;
    source.connect(filter).connect(amp).connect(this.ctx.destination);
    source.start(now);
  }

  cratePickup() { this.tone(880, 0.14, 'triangle', 0.07, 1320); }
  wheelOff() {
    this.tone(1240, 0.4, 'square', 0.05, 420);
    this.noise(0.3, 0.12, 2600);
    this.tone(196, 0.35, 'triangle', 0.1, 98);
  }
  spareOn() {
    this.tone(523, 0.12, 'triangle', 0.08);
    setTimeout(() => this.tone(784, 0.18, 'triangle', 0.08), 90);
  }
  boost() { this.noise(0.7, 0.1, 900); this.tone(220, 0.7, 'sawtooth', 0.04, 660); }
  shot() { this.tone(980, 0.22, 'square', 0.05, 340); }
  bell() {
    this.tone(1568, 0.9, 'sine', 0.09);
    this.tone(2093, 0.7, 'sine', 0.05);
  }
  bubblePop() { this.tone(640, 0.16, 'sine', 0.09, 1280); }
  countdownBeep(final) { this.tone(final ? 1046 : 587, final ? 0.5 : 0.18, 'triangle', 0.1); }
  finishFanfare() {
    [523, 659, 784, 1046].forEach((freq, i) => {
      setTimeout(() => this.tone(freq, 0.4, 'triangle', 0.09), i * 140);
    });
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.engineGain) this.engineGain.gain.value = 0;
    return this.muted;
  }
}

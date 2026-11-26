// audio.js — everything synthesized with WebAudio, no audio files.
// Engine hum follows throttle, wind follows speed, chime on rings, bell on
// delivery, thunder on lightning. All guarded: no context until the pilot
// interacts, and headless captures never crash on it.
export class AudioBus {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.windGain = null;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 320;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0;
      this.engineOsc.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
      this.engineOsc.start();
      const wind = this.ctx.createBufferSource();
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      wind.buffer = buf; wind.loop = true;
      const windFilter = this.ctx.createBiquadFilter();
      windFilter.type = 'bandpass'; windFilter.frequency.value = 500;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.0;
      wind.connect(windFilter).connect(this.windGain).connect(this.ctx.destination);
      wind.start();
    } catch (e) { this.ctx = null; }
  }

  setEngine(throttle, speedKn) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(48 + throttle * 0.9, t, 0.1);
    this.engineGain.gain.setTargetAtTime(0.02 + (throttle / 100) * 0.05, t, 0.1);
    this.windGain.gain.setTargetAtTime(Math.min(0.05, speedKn / 190 * 0.05), t, 0.2);
  }

  blip(freq, dur, type, vol) {
    if (!this.ctx || this.muted) return;
    try {
      const o = this.ctx.createOscillator();
      o.type = type || 'sine'; o.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol || 0.12, this.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
      o.connect(g).connect(this.ctx.destination);
      o.start(); o.stop(this.ctx.currentTime + dur);
    } catch (e) { /* headless: ignore */ }
  }

  ringChime(chain) { this.blip(660 + chain * 90, 0.35, 'sine', 0.16); this.blip(990 + chain * 90, 0.3, 'triangle', 0.1); }
  bell() { this.blip(523, 0.7, 'sine', 0.18); this.blip(784, 0.9, 'sine', 0.12); }
  thud() { this.blip(70, 0.4, 'sine', 0.25); }
  thunder() { this.blip(45, 1.4, 'sawtooth', 0.14); }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}

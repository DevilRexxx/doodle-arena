// Procedural Web Audio SFX Engine for Doodle Arena

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
    this.jetGain = null;
    this.jetRunning = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.noiseBuffer = this.createNoiseBuffer(1.0);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  createNoiseBuffer(seconds) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  setMuted(m) {
    this.muted = m;
    if (m && this.jetGain && this.ctx) {
      this.jetGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
    }
  }

  playShot(weaponId, distanceFactor = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx || distanceFactor <= 0.04) return;
    const now = ctx.currentTime;
    const vol = Math.min(1, distanceFactor) * 0.28;

    if (weaponId === 'phasr') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1150, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.12);
      gain.gain.setValueAtTime(vol * 0.65, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
      return;
    }

    if (weaponId === 'emp') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.25);
      gain.gain.setValueAtTime(vol * 0.9, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.27);
      return;
    }

    if (weaponId === 'flame') {
      this.playNoiseBurst(0.11, 520, 'bandpass', vol * 0.45);
      return;
    }

    if (weaponId === 'sawgun') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.linearRampToValueAtTime(680, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.18);
      gain.gain.setValueAtTime(vol * 0.7, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
      return;
    }

    if (weaponId === 'smaw' || weaponId === 'rg6') {
      this.playNoiseBurst(0.24, 380, 'lowpass', vol * 0.95);
      this.playTone(130, 48, 0.2, 'sawtooth', vol * 0.65);
      return;
    }

    if (weaponId === 'm93ba' || weaponId === 'm14') {
      this.playNoiseBurst(0.18, 1600, 'highpass', vol * 0.9);
      this.playTone(210, 52, 0.15, 'triangle', vol * 0.95);
      return;
    }

    if (weaponId === 'shotgun' || weaponId === 'aa12') {
      this.playNoiseBurst(0.19, 950, 'lowpass', vol * 1.1);
      this.playTone(145, 42, 0.16, 'triangle', vol * 0.9);
      return;
    }

    if (weaponId === 'uzi' || weaponId === 'tec9' || weaponId === 'mp5') {
      this.playNoiseBurst(0.055, 1900, 'bandpass', vol * 0.7);
      this.playTone(320, 110, 0.05, 'square', vol * 0.35);
      return;
    }

    // Default rifles / pistols (ak47, m16, xm8, tavor, deagle, magnum, minigun)
    const dur = weaponId === 'magnum' || weaponId === 'huntingpistol' ? 0.12 : 0.075;
    const pitch = weaponId === 'minigun' ? 250 : 210;
    this.playNoiseBurst(dur, 1300, 'bandpass', vol * 0.8);
    this.playTone(pitch, 75, dur, 'sawtooth', vol * 0.55);
  }

  playExplosion(distanceFactor = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx || distanceFactor <= 0.04) return;
    const vol = Math.min(1, distanceFactor) * 0.48;
    this.playNoiseBurst(0.45, 420, 'lowpass', vol);
    this.playTone(110, 28, 0.42, 'sine', vol * 0.9);
  }

  playMelee() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playNoiseBurst(0.09, 1400, 'bandpass', 0.18);
    this.playTone(280, 120, 0.08, 'sine', 0.14);
  }

  playReload() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(520, 740, 0.05, 'square', 0.09, now);
    this.playTone(760, 980, 0.05, 'square', 0.09, now + 0.09);
  }

  playDryFire() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(900, 620, 0.025, 'square', 0.07);
  }

  playHitmarker() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(1450, 950, 0.04, 'sine', 0.14);
  }

  playPickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(520, 680, 0.06, 'triangle', 0.12, now);
    this.playTone(780, 1040, 0.08, 'triangle', 0.12, now + 0.06);
  }

  playEmp() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(980, 140, 0.35, 'sawtooth', 0.22);
  }

  setJetpack(active) {
    if (this.muted || !active) {
      if (this.jetGain && this.ctx) {
        this.jetGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      }
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.jetRunning) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
      this.jetGain = gain;
      this.jetRunning = true;
    }
    this.jetGain.gain.setTargetAtTime(0.08, ctx.currentTime, 0.03);
  }

  playNoiseBurst(duration, freq, filterType, volume) {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  playTone(f0, f1, duration, type, volume, startAt) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = startAt ?? ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }
}

export const sfx = new SoundEngine();

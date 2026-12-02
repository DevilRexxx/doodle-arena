// Procedural Studio Web Audio SFX & Tactical Beat Engine for Doodle Arena 2D
// Inspired by measured acoustic cue timings without redistributing proprietary binary assets

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicEnabled = true;
    this.noiseBuffer = null;
    this.reverbNode = null;
    this.masterComp = null;
    this.masterGain = null;
    this.dryGain = null;
    this.wetGain = null;
    this.shaper = null;

    this.jetLowGain = null;
    this.jetHiGain = null;
    this.jetRunning = false;

    this.musicTimer = null;
    this.musicStep = 0;
    this.menuMusicWant = false;
    this.battleMusicWant = false;
    this.buffers = {};
    this.loadingBuffers = false;
    this.menuMusicSource = null;
    this.battleMusicSource = null;
  }

  preloadAudioAssets() {
    if (this.loadingBuffers || !this.ctx || typeof fetch !== 'function') return;
    if (typeof location !== 'undefined' && location.protocol === 'file:') return;
    this.loadingBuffers = true;
    const files = {
      menu: './assets/audio/menu_theme.wav',
      battle: './assets/audio/battle_theme.wav',
      explosion: './assets/audio/explosion.wav',
      gun: './assets/audio/gun_punch.wav',
      victory: './assets/audio/victory.wav',
    };
    for (const [key, url] of Object.entries(files)) {
      fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((ab) => (ab && this.ctx ? this.ctx.decodeAudioData(ab) : null))
        .then((decoded) => {
          if (!decoded) return;
          this.buffers[key] = decoded;
          if (key === 'menu' && this.menuMusicWant && this.musicEnabled && !this.muted && !this.menuMusicSource) {
            this.startWavLoop('menu', 0.28);
          }
          if (key === 'battle' && this.battleMusicWant && this.musicEnabled && !this.muted && !this.battleMusicSource) {
            this.startWavLoop('battle', 0.17);
          }
        })
        .catch(() => {});
    }
  }

  startWavLoop(kind, volume) {
    const buf = this.buffers[kind];
    if (!this.ctx || !buf || this.muted || !this.musicEnabled) return;
    if (kind === 'menu' && this.menuMusicSource) return;
    if (kind === 'battle' && this.battleMusicSource) return;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(this.dryGain);
    src.start(0);
    if (kind === 'menu') this.menuMusicSource = src;
    else this.battleMusicSource = src;
  }

  playBufferCue(key, volume = 0.35, rate = 1.0, withReverb = false) {
    const buf = this.buffers[key];
    if (!this.ctx || !buf || !this.dryGain) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const gain = this.ctx.createGain();
    gain.gain.value = Math.max(0.01, volume);
    src.connect(gain);
    gain.connect(this.dryGain);
    if (withReverb && this.wetGain) gain.connect(this.wetGain);
    src.start(0);
    return true;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
      if (!AC) return null;
      this.ctx = new AC();
      this.noiseBuffer = this.createNoiseBuffer(1.5);
      this.setupMasterGraph();
      this.preloadAudioAssets();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setupMasterGraph() {
    const ctx = this.ctx;
    this.masterComp = ctx.createDynamicsCompressor();
    this.masterComp.threshold.value = -13;
    this.masterComp.knee.value = 12;
    this.masterComp.ratio.value = 6;
    this.masterComp.attack.value = 0.002;
    this.masterComp.release.value = 0.14;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.96;

    this.dryGain = ctx.createGain();
    this.dryGain.gain.value = 0.92;

    this.wetGain = ctx.createGain();
    this.wetGain.gain.value = 0.28;

    // Warm soft-clip waveshaper for punchy firearm/explosion body
    this.shaper = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 256 - 1;
      curve[i] = Math.tanh(x * 2.1);
    }
    this.shaper.curve = curve;

    // Algorithmic canyon / arena impulse response (0.55s)
    const irLen = Math.floor(ctx.sampleRate * 0.55);
    const irBuf = ctx.createBuffer(1, irLen, ctx.sampleRate);
    const ch = irBuf.getChannelData(0);
    for (let i = 0; i < irLen; i++) {
      const decay = Math.pow(1 - i / irLen, 2.8);
      ch[i] = (Math.random() * 2 - 1) * decay;
    }
    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = irBuf;

    this.dryGain.connect(this.masterComp);
    this.wetGain.connect(this.reverbNode);
    this.reverbNode.connect(this.masterComp);
    this.masterComp.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);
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
    if (m) {
      if (this.jetLowGain && this.ctx) {
        this.jetLowGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
        this.jetHiGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
      }
      this.stopMusicLoop();
    } else if (this.musicEnabled) {
      if (this.menuMusicWant) this.setMenuMusic(true);
      else if (this.battleMusicWant) this.setBattleMusic(true);
    }
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopMusicLoop();
    } else if (!this.muted) {
      if (this.menuMusicWant) this.setMenuMusic(true);
      else if (this.battleMusicWant) this.setBattleMusic(true);
    }
  }

  setMenuMusic(active) {
    this.menuMusicWant = active;
    if (active) this.setBattleMusic(false);
    if (!active || this.muted || !this.musicEnabled) {
      if (this.menuMusicSource) {
        try { this.menuMusicSource.stop(); } catch { /* ignore */ }
        this.menuMusicSource = null;
      }
      if (!this.battleMusicWant && this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      return;
    }
    if (this.buffers.menu && this.ctx) {
      this.startWavLoop('menu', 0.28);
      return;
    }
    if (this.musicTimer) return;
    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted || !this.menuMusicWant) return;
      const step = this.musicStep % 16;
      const now = this.ctx.currentTime;
      // Tactical military bass + kick/snare pulse
      if (step === 0 || step === 6 || step === 8 || step === 14) {
        this.playTone(92, 36, 0.14, 'sine', 0.11, now, false);
      }
      if (step === 4 || step === 12) {
        this.playNoise(0.08, 1750, 'bandpass', 0.055, now, true);
      }
      if (step % 2 === 0) {
        const bassNotes = [55, 55, 65.4, 55, 73.4, 65.4, 55, 49];
        const f = bassNotes[(step / 2) % bassNotes.length];
        this.playTone(f, f * 0.96, 0.19, 'triangle', 0.05, now, true);
      }
      if (step === 0 || step === 10) {
        const lead = step === 0 ? 220 : 261.6;
        this.playTone(lead, lead, 0.24, 'sawtooth', 0.018, now, true);
      }
      this.musicStep++;
    }, 145);
  }

  setBattleMusic(active) {
    this.battleMusicWant = active;
    if (!active || this.muted || !this.musicEnabled) {
      if (this.battleMusicSource) {
        try { this.battleMusicSource.stop(); } catch { /* ignore */ }
        this.battleMusicSource = null;
      }
      return;
    }
    if (this.buffers.battle && this.ctx) {
      this.startWavLoop('battle', 0.17);
    }
  }

  stopMusicLoop() {
    if (this.menuMusicSource) {
      try { this.menuMusicSource.stop(); } catch { /* ignore */ }
      this.menuMusicSource = null;
    }
    if (this.battleMusicSource) {
      try { this.battleMusicSource.stop(); } catch { /* ignore */ }
      this.battleMusicSource = null;
    }
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playChatChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(660, 880, 0.05, 'triangle', 0.11, now, false);
  }

  playShot(weaponId, distanceFactor = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx || distanceFactor <= 0.04) return;
    const now = ctx.currentTime;
    const vol = Math.min(1, distanceFactor) * 0.36;
    if (weaponId !== 'phasr' && weaponId !== 'flame' && weaponId !== 'emp') {
      const pitch = weaponId === 'uzi' || weaponId === 'tec9' ? 1.24 : weaponId === 'm93ba' ? 0.78 : 0.94 + Math.random() * 0.12;
      this.playBufferCue('gun', vol * 0.55, pitch, false);
    }

    if (weaponId === 'phasr') {
      this.playTone(1480, 190, 0.16, 'sawtooth', vol * 0.65, now, true);
      this.playTone(740, 140, 0.18, 'triangle', vol * 0.5, now, true);
      this.playNoise(0.07, 3200, 'highpass', vol * 0.25, now, true);
      return;
    }

    if (weaponId === 'emp') {
      this.playTone(720, 82, 0.28, 'sawtooth', vol * 0.8, now, true);
      this.playNoise(0.22, 2100, 'bandpass', vol * 0.5, now, true);
      return;
    }

    if (weaponId === 'flame') {
      this.playNoise(0.14, 480, 'bandpass', vol * 0.55, now, true);
      this.playNoise(0.1, 1200, 'lowpass', vol * 0.25, now, false);
      return;
    }

    if (weaponId === 'sawgun') {
      this.playTone(360, 820, 0.09, 'sawtooth', vol * 0.65, now, true);
      this.playTone(820, 220, 0.14, 'sawtooth', vol * 0.5, now + 0.08, true);
      this.playNoise(0.08, 1900, 'bandpass', vol * 0.35, now, false);
      return;
    }

    if (weaponId === 'smaw' || weaponId === 'rg6') {
      this.playTone(155, 42, 0.22, 'sine', vol * 0.95, now, true);
      this.playNoise(0.32, 620, 'lowpass', vol * 0.95, now, true);
      if (weaponId === 'smaw') {
        this.playNoise(0.36, 1300, 'bandpass', vol * 0.48, now + 0.05, true);
      }
      return;
    }

    if (weaponId === 'm93ba' || weaponId === 'm14') {
      const isHeavy = weaponId === 'm93ba';
      this.playTone(190, 40, isHeavy ? 0.24 : 0.16, 'sine', vol * 1.1, now, true);
      this.playNoise(isHeavy ? 0.42 : 0.26, 2200, 'lowpass', vol * 1.05, now, true);
      this.playNoise(0.09, 3400, 'highpass', vol * 0.7, now, false);
      if (isHeavy) {
        this.playTone(980, 1420, 0.045, 'triangle', vol * 0.22, now + 0.28, false);
      }
      return;
    }

    if (weaponId === 'shotgun' || weaponId === 'aa12') {
      this.playTone(160, 36, 0.18, 'sine', vol * 1.15, now, true);
      this.playNoise(0.28, 1400, 'lowpass', vol * 1.15, now, true);
      this.playNoise(0.11, 2800, 'bandpass', vol * 0.65, now, false);
      if (weaponId === 'shotgun') {
        this.playNoise(0.06, 2400, 'bandpass', vol * 0.25, now + 0.22, false);
      }
      return;
    }

    if (weaponId === 'uzi' || weaponId === 'tec9' || weaponId === 'mp5') {
      const smgFreq = weaponId === 'mp5' ? 2100 : 2650;
      this.playTone(290, 88, 0.055, 'triangle', vol * 0.62, now, false);
      this.playNoise(0.085, smgFreq, 'bandpass', vol * 0.85, now, true);
      this.playNoise(0.04, 4200, 'highpass', vol * 0.35, now, false);
      return;
    }

    if (weaponId === 'minigun') {
      this.playTone(230, 58, 0.07, 'sawtooth', vol * 0.68, now, true);
      this.playNoise(0.09, 1750, 'bandpass', vol * 0.82, now, true);
      this.playTone(460, 420, 0.06, 'triangle', vol * 0.18, now, false);
      return;
    }

    if (weaponId === 'magnum' || weaponId === 'huntingpistol' || weaponId === 'deagle' || weaponId === 'gdeagle') {
      const heavy = weaponId === 'magnum' || weaponId === 'huntingpistol';
      this.playTone(heavy ? 185 : 225, 48, heavy ? 0.15 : 0.11, 'sine', vol * 1.0, now, true);
      this.playNoise(heavy ? 0.22 : 0.16, 1950, 'bandpass', vol * 0.95, now, true);
      this.playNoise(0.06, 3600, 'highpass', vol * 0.45, now, false);
      return;
    }

    // Assault rifles (ak47, m16, xm8, tavor)
    const deep = weaponId === 'ak47';
    this.playTone(deep ? 195 : 245, 58, 0.095, 'sawtooth', vol * 0.72, now, true);
    this.playNoise(0.16, deep ? 1550 : 2100, 'bandpass', vol * 0.92, now, true);
    this.playNoise(0.055, 3800, 'highpass', vol * 0.42, now, false);
  }

  playExplosion(distanceFactor = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx || distanceFactor <= 0.04) return;
    const now = ctx.currentTime;
    const vol = Math.min(1, distanceFactor) * 0.58;
    this.playBufferCue('explosion', vol * 0.95, 0.92 + Math.random() * 0.16, true);
    // Deep sub bass slam + heavy lowpassed crack + debris scatter tail
    this.playTone(108, 24, 0.52, 'sine', vol * 1.05, now, true);
    this.playTone(74, 28, 0.36, 'triangle', vol * 0.7, now, true);
    this.playNoise(0.75, 560, 'lowpass', vol, now, true);
    this.playNoise(0.45, 1900, 'bandpass', vol * 0.42, now + 0.04, true);
  }

  playRicochet(distanceFactor = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx || distanceFactor <= 0.05) return;
    const now = ctx.currentTime;
    const v = Math.min(1, distanceFactor) * 0.09;
    const base = 1850 + Math.random() * 900;
    this.playTone(base, base * 0.55, 0.16, 'sine', v, now, true);
  }

  playGrenadeBounce(distanceFactor = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx || distanceFactor <= 0.05) return;
    const now = ctx.currentTime;
    const v = Math.min(1, distanceFactor) * 0.11;
    this.playTone(1650, 980, 0.04, 'triangle', v, now, false);
    this.playTone(2150, 1400, 0.025, 'sine', v * 0.65, now + 0.03, false);
  }

  playGrenadeThrow() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(1400, 2100, 0.03, 'triangle', 0.08, now, false);
    this.playNoise(0.11, 950, 'bandpass', 0.16, now + 0.03, false);
  }

  playMelee() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoise(0.11, 1650, 'bandpass', 0.24, now, false);
    this.playTone(340, 110, 0.1, 'triangle', 0.18, now, false);
  }

  playReload() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(540, 760, 0.045, 'square', 0.1, now, false);
    this.playNoise(0.035, 2200, 'bandpass', 0.1, now + 0.09, false);
    this.playTone(790, 1140, 0.055, 'triangle', 0.11, now + 0.2, false);
  }

  playSwitch() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(460, 780, 0.04, 'triangle', 0.09, ctx.currentTime, false);
  }

  playZoom() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(1250, 1650, 0.03, 'sine', 0.08, now, false);
  }

  playDryFire() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(1350, 720, 0.035, 'square', 0.09, ctx.currentTime, false);
  }

  playHitmarker() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(1750, 1020, 0.045, 'sine', 0.16, ctx.currentTime, false);
  }

  playPickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(520, 700, 0.06, 'triangle', 0.14, now, false);
    this.playTone(840, 1180, 0.08, 'triangle', 0.15, now + 0.055, false);
  }

  playEmp() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(1040, 120, 0.42, 'sawtooth', 0.28, now, true);
    this.playNoise(0.32, 2600, 'highpass', 0.22, now, true);
  }

  playDeath() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(210, 62, 0.28, 'sawtooth', 0.16, now, true);
  }

  playVictory() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.playBufferCue('victory', 0.42, 1.0, true)) return;
    const now = ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((f, idx) => {
      this.playTone(f, f * 1.01, 0.22, 'triangle', 0.14, now + idx * 0.085, true);
    });
  }

  playUiClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(880, 520, 0.032, 'triangle', 0.08, ctx.currentTime, false);
  }

  setJetpack(active) {
    if (this.muted || !active) {
      if (this.jetLowGain && this.ctx) {
        this.jetLowGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
        this.jetHiGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      }
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.dryGain) return;
    if (!this.jetRunning) {
      const src1 = ctx.createBufferSource();
      src1.buffer = this.noiseBuffer;
      src1.loop = true;
      const f1 = ctx.createBiquadFilter();
      f1.type = 'lowpass';
      f1.frequency.value = 280;
      const g1 = ctx.createGain();
      g1.gain.value = 0;
      src1.connect(f1).connect(g1).connect(this.dryGain);
      src1.start();

      const src2 = ctx.createBufferSource();
      src2.buffer = this.noiseBuffer;
      src2.loop = true;
      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.value = 1150;
      f2.Q.value = 1.4;
      const g2 = ctx.createGain();
      g2.gain.value = 0;
      src2.connect(f2).connect(g2).connect(this.dryGain);
      src2.start();

      this.jetLowGain = g1;
      this.jetHiGain = g2;
      this.jetRunning = true;
    }
    this.jetLowGain.gain.setTargetAtTime(0.11, ctx.currentTime, 0.035);
    this.jetHiGain.gain.setTargetAtTime(0.055, ctx.currentTime, 0.035);
  }

  playNoise(duration, freq, filterType, volume, startAt, withReverb = false) {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || !this.dryGain) return;
    const now = startAt ?? ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.001, volume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(this.shaper);
    this.shaper.connect(gain);
    gain.connect(this.dryGain);
    if (withReverb && this.wetGain) gain.connect(this.wetGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playTone(f0, f1, duration, type, volume, startAt, withReverb = false) {
    const ctx = this.ctx;
    if (!ctx || !this.dryGain) return;
    const now = startAt ?? ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f0), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + duration);
    gain.gain.setValueAtTime(Math.max(0.001, volume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.dryGain);
    if (withReverb && this.wetGain) gain.connect(this.wetGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }
}

export const sfx = new SoundEngine();

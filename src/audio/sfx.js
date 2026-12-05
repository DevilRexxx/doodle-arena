// Real CC0 Acoustic Firearm, Foley & EDM/Rock Audio Engine for Mini Military
// Supports per-weapon authentic CC0 MP3 samples, WebAudio synth fallback, and local Custom Music Picker (IndexedDB)

const WEAPON_AUDIO_MAP = {
  deagle: { buf: 'gun_deagle', rate: 1.0, vol: 0.92 },
  gdeagle: { buf: 'gun_gdeagle', rate: 1.04, vol: 0.92 },
  magnum: { buf: 'gun_magnum', rate: 0.98, vol: 1.0 },
  huntingpistol: { buf: 'gun_pistol', rate: 0.88, vol: 0.96 },
  uzi: { buf: 'gun_uzi', rate: 1.04, vol: 0.82 },
  mp5: { buf: 'gun_mg', rate: 1.18, vol: 0.80 },
  tec9: { buf: 'gun_uzi', rate: 0.90, vol: 0.85 },
  ak47: { buf: 'gun_ak47', rate: 1.0, vol: 0.94 },
  m16: { buf: 'gun_m16', rate: 1.0, vol: 0.90 },
  tavor: { buf: 'gun_m16', rate: 0.89, vol: 0.92 },
  xm8: { buf: 'gun_m16', rate: 1.12, vol: 0.88 },
  m14: { buf: 'gun_dmr', rate: 1.0, vol: 0.98 },
  m93ba: { buf: 'gun_sniper', rate: 0.96, vol: 1.06 },
  shotgun: { buf: 'gun_shotgun', rate: 1.0, vol: 1.02 },
  aa12: { buf: 'gun_aa12', rate: 0.96, vol: 0.96 },
  minigun: { buf: 'gun_minigun', rate: 1.04, vol: 0.84 },
  smaw: { buf: 'gun_smaw', rate: 1.0, vol: 1.02 },
  rg6: { buf: 'gun_rg6', rate: 1.0, vol: 0.96 },
  flame: { buf: 'gun_flame', rate: 1.0, vol: 0.85 },
  sawgun: { buf: 'gun_rg6', rate: 1.14, vol: 0.88 },
  emp: { buf: 'gun_emp', rate: 1.0, vol: 0.95 },
  phasr: { buf: 'gun_phasr', rate: 1.0, vol: 0.86 },
  machete: { buf: 'gun_machete', rate: 1.05, vol: 0.82 },
};

const AUDIO_ASSET_URLS = {
  menu: './assets/audio/menu_theme.mp3',
  battle: './assets/audio/battle_theme.mp3',
  explosion: './assets/audio/fx_explosion.mp3',
  reload: './assets/audio/fx_reload.mp3',
  jetpack: './assets/audio/fx_jetpack.mp3',
  victory: './assets/audio/victory.wav',
  gun_deagle: './assets/audio/gun_deagle.mp3',
  gun_gdeagle: './assets/audio/gun_gdeagle.mp3',
  gun_magnum: './assets/audio/gun_magnum.mp3',
  gun_pistol: './assets/audio/gun_pistol.mp3',
  gun_uzi: './assets/audio/gun_uzi.mp3',
  gun_mg: './assets/audio/gun_mg.mp3',
  gun_ak47: './assets/audio/gun_ak47.mp3',
  gun_m16: './assets/audio/gun_m16.mp3',
  gun_dmr: './assets/audio/gun_dmr.mp3',
  gun_sniper: './assets/audio/gun_sniper.mp3',
  gun_shotgun: './assets/audio/gun_shotgun.mp3',
  gun_aa12: './assets/audio/gun_aa12.mp3',
  gun_minigun: './assets/audio/gun_minigun.mp3',
  gun_smaw: './assets/audio/gun_smaw.mp3',
  gun_rg6: './assets/audio/gun_rg6.mp3',
  gun_flame: './assets/audio/gun_flame.mp3',
  gun_emp: './assets/audio/gun_emp.mp3',
  gun_phasr: './assets/audio/gun_phasr.mp3',
  gun_machete: './assets/audio/gun_machete.mp3',
};

const CUSTOM_DB_NAME = 'da_custom_audio_db';
const CUSTOM_STORE = 'tracks';

function openAudioDb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(CUSTOM_DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(CUSTOM_STORE)) {
          req.result.createObjectStore(CUSTOM_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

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
    this.jetBufGain = null;
    this.jetBufSource = null;
    this.jetRunning = false;

    this.musicTimer = null;
    this.musicStep = 0;
    this.menuMusicWant = false;
    this.battleMusicWant = false;

    this.buffers = {};
    this.customBuffers = { menu: null, battle: null };
    this.customNames = { menu: '', battle: '' };
    this.pendingCustomRaw = { menu: null, battle: null };
    this.loadingBuffers = false;
    this.menuMusicSource = null;
    this.battleMusicSource = null;
    this.flameThrottleAt = 0;

    try {
      this.customNames.menu = localStorage.getItem('da_custom_bgm_menu_name') || '';
      this.customNames.battle = localStorage.getItem('da_custom_bgm_battle_name') || '';
    } catch {
      // ignore storage availability errors
    }
  }

  getCustomTrackNames() {
    return { ...this.customNames };
  }

  async loadSavedCustomMusic() {
    const db = await openAudioDb();
    if (!db) return;
    for (const kind of ['menu', 'battle']) {
      await new Promise((resolve) => {
        try {
          const tx = db.transaction(CUSTOM_STORE, 'readonly');
          const req = tx.objectStore(CUSTOM_STORE).get(kind);
          req.onsuccess = () => {
            const rec = req.result;
            if (rec && rec.data) {
              this.customNames[kind] = rec.name || 'Custom Audio';
              if (this.ctx) {
                this.decodeCustomBuffer(kind, rec.data);
              } else {
                this.pendingCustomRaw[kind] = rec.data;
              }
            }
            resolve();
          };
          req.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }
  }

  decodeCustomBuffer(kind, arrayBuffer) {
    if (!this.ctx || !arrayBuffer) return Promise.resolve(false);
    const copy = arrayBuffer.slice(0);
    return this.ctx.decodeAudioData(copy).then((decoded) => {
      if (!decoded) return false;
      this.customBuffers[kind] = decoded;
      this.restartActiveMusic(kind);
      return true;
    }).catch(() => false);
  }

  async setCustomMusicFile(kind, file) {
    if (kind !== 'menu' && kind !== 'battle') return false;
    if (!file) return this.clearCustomMusic(kind);
    const ctx = this.ensureContext();
    const raw = await file.arrayBuffer();
    const name = String(file.name || 'Custom Track').slice(0, 40);
    this.customNames[kind] = name;
    try { localStorage.setItem(`da_custom_bgm_${kind}_name`, name); } catch { /* ignore */ }
    const db = await openAudioDb();
    if (db) {
      await new Promise((resolve) => {
        try {
          const tx = db.transaction(CUSTOM_STORE, 'readwrite');
          tx.objectStore(CUSTOM_STORE).put({ name, data: raw }, kind);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }
    if (!ctx) {
      this.pendingCustomRaw[kind] = raw;
      return true;
    }
    return this.decodeCustomBuffer(kind, raw);
  }

  async clearCustomMusic(kind) {
    if (kind !== 'menu' && kind !== 'battle') return;
    this.customBuffers[kind] = null;
    this.customNames[kind] = '';
    this.pendingCustomRaw[kind] = null;
    try { localStorage.removeItem(`da_custom_bgm_${kind}_name`); } catch { /* ignore */ }
    const db = await openAudioDb();
    if (db) {
      await new Promise((resolve) => {
        try {
          const tx = db.transaction(CUSTOM_STORE, 'readwrite');
          tx.objectStore(CUSTOM_STORE).delete(kind);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }
    this.restartActiveMusic(kind);
  }

  restartActiveMusic(kind) {
    if (kind === 'menu') {
      if (this.menuMusicSource) {
        try { this.menuMusicSource.stop(); } catch { /* ignore */ }
        this.menuMusicSource = null;
      }
      if (this.menuMusicWant && this.musicEnabled && !this.muted) {
        this.startTrackLoop('menu', 0.28);
      }
    } else if (kind === 'battle') {
      if (this.battleMusicSource) {
        try { this.battleMusicSource.stop(); } catch { /* ignore */ }
        this.battleMusicSource = null;
      }
      if (this.battleMusicWant && this.musicEnabled && !this.muted) {
        this.startTrackLoop('battle', 0.20);
      }
    }
  }

  preloadAudioAssets() {
    if (this.loadingBuffers || !this.ctx || typeof fetch !== 'function') return;
    if (typeof location !== 'undefined' && location.protocol === 'file:' && !String(location.href).includes('android_asset')) return;
    this.loadingBuffers = true;
    for (const kind of ['menu', 'battle']) {
      if (this.pendingCustomRaw[kind]) {
        const raw = this.pendingCustomRaw[kind];
        this.pendingCustomRaw[kind] = null;
        this.decodeCustomBuffer(kind, raw);
      }
    }
    for (const [key, url] of Object.entries(AUDIO_ASSET_URLS)) {
      fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((ab) => (ab && this.ctx ? this.ctx.decodeAudioData(ab) : null))
        .then((decoded) => {
          if (!decoded) return;
          this.buffers[key] = decoded;
          if (key === 'menu' && this.menuMusicWant && this.musicEnabled && !this.muted && !this.menuMusicSource) {
            this.startTrackLoop('menu', 0.28);
          }
          if (key === 'battle' && this.battleMusicWant && this.musicEnabled && !this.muted && !this.battleMusicSource) {
            this.startTrackLoop('battle', 0.20);
          }
        })
        .catch(() => {});
    }
  }

  startTrackLoop(kind, volume) {
    const buf = this.customBuffers[kind] || this.buffers[kind];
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
    this.wetGain.gain.value = 0.24;

    this.shaper = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 256 - 1;
      curve[i] = Math.tanh(x * 2.1);
    }
    this.shaper.curve = curve;

    const irLen = Math.floor(ctx.sampleRate * 0.45);
    const irBuf = ctx.createBuffer(1, irLen, ctx.sampleRate);
    const ch = irBuf.getChannelData(0);
    for (let i = 0; i < irLen; i++) {
      const decay = Math.pow(1 - i / irLen, 3.0);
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
      this.setJetpack(false);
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
    if ((this.customBuffers.menu || this.buffers.menu) && this.ctx) {
      this.startTrackLoop('menu', 0.28);
      return;
    }
    if (this.musicTimer) return;
    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted || !this.menuMusicWant) return;
      const step = this.musicStep % 16;
      const now = this.ctx.currentTime;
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
    if ((this.customBuffers.battle || this.buffers.battle) && this.ctx) {
      this.startTrackLoop('battle', 0.20);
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
    this.playTone(660, 880, 0.05, 'triangle', 0.11, ctx.currentTime, false);
  }

  playShot(weaponId, distanceFactor = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx || distanceFactor <= 0.04) return;
    const vol = Math.min(1, distanceFactor) * 0.44;
    const spec = WEAPON_AUDIO_MAP[weaponId] || { buf: 'gun_ak47', rate: 1.0, vol: 0.9 };
    const humanJitter = 0.97 + Math.random() * 0.06;

    // Throttle sustained flamethrower overlap slightly
    if (weaponId === 'flame') {
      const nowMs = Date.now();
      if (nowMs - this.flameThrottleAt < 180) return;
      this.flameThrottleAt = nowMs;
    }

    if (this.playBufferCue(spec.buf, vol * spec.vol, spec.rate * humanJitter, false)) {
      if (weaponId === 'sawgun') {
        const now = ctx.currentTime;
        this.playTone(540, 960, 0.09, 'sawtooth', vol * 0.32, now, false);
      }
      return;
    }

    // Fallback WebAudio synth while buffers finish loading on cold boot
    const now = ctx.currentTime;
    this.playTone(190, 52, 0.12, 'triangle', vol * 0.7, now, true);
    this.playNoise(0.14, 1850, 'bandpass', vol * 0.8, now, true);
  }

  playExplosion(distanceFactor = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx || distanceFactor <= 0.04) return;
    const vol = Math.min(1, distanceFactor) * 0.65;
    if (this.playBufferCue('explosion', vol, 0.95 + Math.random() * 0.10, false)) {
      this.playTone(82, 24, 0.35, 'sine', vol * 0.35, ctx.currentTime, false);
      return;
    }
    const now = ctx.currentTime;
    this.playTone(108, 24, 0.52, 'sine', vol, now, true);
    this.playNoise(0.65, 560, 'lowpass', vol, now, true);
  }

  playRicochet(distanceFactor = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx || distanceFactor <= 0.05) return;
    const v = Math.min(1, distanceFactor) * 0.09;
    const base = 1850 + Math.random() * 900;
    this.playTone(base, base * 0.55, 0.16, 'sine', v, ctx.currentTime, true);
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
    if (this.playBufferCue('gun_machete', 0.48, 0.96 + Math.random() * 0.08, false)) return;
    const now = ctx.currentTime;
    this.playNoise(0.11, 1650, 'bandpass', 0.24, now, false);
    this.playTone(340, 110, 0.1, 'triangle', 0.18, now, false);
  }

  playReload() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.playBufferCue('reload', 0.44, 0.97 + Math.random() * 0.06, false)) return;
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
    this.playTone(1250, 1650, 0.03, 'sine', 0.08, ctx.currentTime, false);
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

  playHeadshot() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(2350, 1500, 0.04, 'sine', 0.16, now, false);
    this.playTone(2960, 2100, 0.05, 'triangle', 0.09, now + 0.02, false);
  }

  playKillConfirm() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(720, 720, 0.05, 'triangle', 0.14, now, false);
    this.playTone(1080, 1080, 0.07, 'triangle', 0.13, now + 0.055, false);
  }

  playHeartbeat() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(58, 42, 0.11, 'sine', 0.16, now, true);
    this.playTone(52, 38, 0.09, 'sine', 0.1, now + 0.17, true);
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
    if (this.playBufferCue('gun_emp', 0.45, 0.9, true)) return;
    const now = ctx.currentTime;
    this.playTone(1040, 120, 0.42, 'sawtooth', 0.28, now, true);
    this.playNoise(0.32, 2600, 'highpass', 0.22, now, true);
  }

  playDeath() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(210, 62, 0.28, 'sawtooth', 0.16, ctx.currentTime, true);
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
      if (this.jetBufGain && this.ctx) {
        this.jetBufGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      }
      if (this.jetLowGain && this.ctx) {
        this.jetLowGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
        this.jetHiGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      }
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.dryGain) return;
    if (this.buffers.jetpack) {
      if (!this.jetBufSource) {
        const src = ctx.createBufferSource();
        src.buffer = this.buffers.jetpack;
        src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 1800;
        const g = ctx.createGain();
        g.gain.value = 0;
        src.connect(f).connect(g).connect(this.dryGain);
        src.start();
        this.jetBufSource = src;
        this.jetBufGain = g;
      }
      this.jetBufGain.gain.setTargetAtTime(0.14, ctx.currentTime, 0.035);
      return;
    }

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

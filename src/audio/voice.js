import { sfx } from './sfx.js';
import { QUICK_CHAT_LINES, EVENT_LINES, TEST_LINE } from './voiceLines.js';
import { VOICE_MANIFEST } from './voiceManifest.js';

// English character-voice engine.
//
// Primary path: bundled, studio-recorded neural MP3 lines under
// assets/voice/. They sound identical on every device, work offline, and need
// no TTS engine at all.
//
// Fallback: the browser/Android Speech Synthesis API, used when the voice pack
// is switched off, a clip is missing, or playback is blocked. Voices are ranked
// so the most natural installed engine wins, and pitch/rate stay near 1.0 so
// the fallback does not sound robotic.
const PACK_DIR = 'assets/voice/';

function hashName(name) {
  let h = 0;
  for (let i = 0; i < String(name || '').length; i++) {
    h = (h * 31 + String(name).charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// Higher score = usually more natural. Network voices ("online", "natural",
// "neural", "wavenet") sound much better than the tiny local eSpeak/Pico
// engines, so they come first when the device offers them.
function voiceScore(v) {
  const name = `${v.name || ''} ${v.voiceURI || ''}`;
  const lang = v.lang || '';
  let score = 0;
  if (/natural|neural|wavenet|studio|enhanced|premium|online/i.test(name)) score += 120;
  if (/google/i.test(name)) score += 45;
  if (/microsoft/i.test(name)) score += 35;
  if (/samantha|karen|daniel|serena|moira|tessa|aria|jenny|guy|ava|allison|susan|tom/i.test(name)) score += 22;
  if (!v.localService) score += 18;
  if (/^en[-_]US/i.test(lang)) score += 8;
  else if (/^en[-_]GB/i.test(lang)) score += 5;
  if (/espeak|pico|compact|robot|synthetic/i.test(name)) score -= 120;
  return score;
}

class VoiceEngine {
  constructor() {
    this.enabled = true;
    this.usePack = true;
    this.unlocked = false;
    this.supported = typeof window !== 'undefined'
      && 'speechSynthesis' in window
      && typeof window.SpeechSynthesisUtterance !== 'undefined';
    this.audioSupported = typeof window !== 'undefined' && typeof window.Audio !== 'undefined';
    this.voice = null;
    this.voices = [];
    this.ranked = [];
    this.preferredVoiceName = '';
    this.playerName = 'Commando';
    this.pitch = 0.98;
    this.rate = 1.0;
    this.lastSpoken = 0;
    this.lastEvent = {};
    this.audio = null;
    this.listeners = new Set();
    if (this.supported) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => this.refreshVoices());
    }
  }

  onChange(cb) {
    if (typeof cb !== 'function') return () => {};
    this.listeners.add(cb);
    try { cb(this.listVoices()); } catch {}
    return () => this.listeners.delete(cb);
  }

  notify() {
    const list = this.listVoices();
    for (const cb of this.listeners) {
      try { cb(list); } catch {}
    }
  }

  refreshVoices() {
    if (!this.supported) return;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return;
    this.voices = voices;
    const english = voices.filter((v) => /^en(-|_|$)/i.test(v.lang || ''));
    this.ranked = (english.length ? english : voices)
      .slice()
      .sort((a, b) => voiceScore(b) - voiceScore(a) || String(a.name).localeCompare(String(b.name)));
    this.applyVoice();
    this.notify();
  }

  applyVoice() {
    if (!this.ranked.length) {
      this.voice = null;
      return;
    }
    if (this.preferredVoiceName) {
      const match = this.ranked.find((v) => v.name === this.preferredVoiceName || v.voiceURI === this.preferredVoiceName);
      if (match) {
        this.voice = match;
        return;
      }
    }
    this.voice = this.ranked[0] || null;
  }

  listVoices() {
    return this.ranked.map((v) => ({
      name: v.name,
      lang: v.lang,
      localService: Boolean(v.localService),
      natural: /natural|neural|wavenet|studio|enhanced|premium|online/i.test(`${v.name} ${v.voiceURI || ''}`),
    }));
  }

  setPreferredVoice(name) {
    this.preferredVoiceName = String(name || '');
    this.applyVoice();
  }

  getCurrentVoiceName() {
    return this.voice?.name || '';
  }

  setEnabled(on) {
    this.enabled = on !== false;
    if (!this.enabled) this.stop();
  }

  setUsePack(on) {
    this.usePack = on !== false;
  }

  isUsingPack() {
    return this.usePack && this.audioSupported;
  }

  hasClip(text) {
    return Boolean(VOICE_MANIFEST[String(text || '').trim()]);
  }

  setProfile(name, avatar) {
    this.playerName = String(name || 'Commando');
    // Keep the fallback voice natural. Only a tiny, stable depth change is
    // applied so different callsigns do not sound like different robots.
    const h = hashName(this.playerName);
    this.pitch = 0.975 + ((h % 3) * 0.012);
    this.rate = 1.0;
    if (avatar?.voicePitch) {
      const p = Number(avatar.voicePitch);
      if (Number.isFinite(p)) this.pitch = Math.max(0.9, Math.min(1.08, p));
    }
  }

  stop() {
    this.stopAudio();
    if (!this.supported) return;
    try { window.speechSynthesis.cancel(); } catch {}
  }

  stopAudio() {
    if (!this.audio) return;
    try {
      this.audio.pause();
      this.audio.currentTime = 0;
    } catch {}
    this.audio = null;
  }

  // Call once from a real user gesture. Some browsers/WebViews only allow
  // media playback after a gesture, so this pre-buffers a silent clip.
  unlock() {
    if (this.unlocked || !this.audioSupported) return;
    const files = Object.values(VOICE_MANIFEST);
    if (!files.length) return;
    try {
      const a = new window.Audio(PACK_DIR + files[0]);
      a.volume = 0;
      const p = a.play();
      if (p?.then) p.then(() => { a.pause(); this.unlocked = true; }).catch(() => {});
      else this.unlocked = true;
    } catch {}
  }

  speak(text, opts = {}) {
    if (!this.enabled || !text) return false;
    if (sfx.muted) return false;
    const now = Date.now();
    const cooldown = Number(opts.cooldown) || 0;
    if (cooldown > 0 && now - (this.lastSpoken || 0) < cooldown) return false;
    const clean = String(text).replace(/\s+/g, ' ').trim().slice(0, 160);
    if (!clean) return false;

    if (this.usePack && this.audioSupported) {
      const file = VOICE_MANIFEST[clean];
      if (file) {
        const played = this.playPack(file, clean, opts);
        if (played) {
          this.lastSpoken = now;
          return true;
        }
      }
    }
    return this.speakTts(clean, opts);
  }

  playPack(file, text, opts = {}) {
    try {
      if (opts.interrupt !== false) this.stopAudio();
      const a = new window.Audio(PACK_DIR + file);
      a.preload = 'auto';
      a.volume = Math.max(0, Math.min(1, opts.volume ?? 0.95));
      this.audio = a;
      a.addEventListener('ended', () => {
        if (this.audio === a) this.audio = null;
      }, { once: true });
      const p = a.play();
      if (p?.catch) {
        p.catch(() => {
          if (this.audio === a) this.audio = null;
          // Autoplay blocked or file missing: fall back to the device voice.
          if (this.enabled && !sfx.muted) this.speakTts(text, opts);
        });
      }
      return true;
    } catch {
      return false;
    }
  }

  speakTts(clean, opts = {}) {
    if (!this.supported) return false;
    const u = new window.SpeechSynthesisUtterance(clean);
    if (this.voice) u.voice = this.voice;
    u.lang = this.voice?.lang || 'en-US';
    u.pitch = Math.max(0.85, Math.min(1.15, opts.pitch ?? this.pitch));
    u.rate = Math.max(0.85, Math.min(1.15, opts.rate ?? this.rate));
    u.volume = Math.max(0, Math.min(1, opts.volume ?? 1));
    if (opts.interrupt !== false) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    try {
      window.speechSynthesis.speak(u);
      return true;
    } catch {
      return false;
    }
  }

  chat(text, { quick = false } = {}) {
    if (!this.enabled) return false;
    const raw = String(text || '').trim();
    if (!raw) return false;
    const line = quick && QUICK_CHAT_LINES[raw] ? pick(QUICK_CHAT_LINES[raw]) : raw;
    return this.speak(line, { interrupt: true, cooldown: 0 });
  }

  test() {
    return this.speak(TEST_LINE, { interrupt: true });
  }

  event(kind, extra = {}) {
    if (!this.enabled) return false;
    const now = Date.now();
    let minGap = 0;
    if (kind === 'kill') minGap = 2200;
    else if (kind === 'lowHp') minGap = 7000;
    else if (kind === 'multiKill') minGap = 5000;
    else if (kind === 'matchStart') minGap = 1200;
    else if (kind === 'victory' || kind === 'defeat') minGap = 800;
    if (minGap && now - (this.lastEvent[kind] || 0) < minGap) return false;

    let lines = EVENT_LINES[kind];
    if (kind === 'matchStart') lines = EVENT_LINES.matchStart[extra.mode] || EVENT_LINES.matchStart.default;
    if (!lines?.length) return false;
    // Do not machine-gun every kill; skip a few to keep the battlefield natural.
    if (kind === 'kill' && Math.random() < 0.35) return false;
    this.lastEvent[kind] = now;
    return this.speak(pick(lines), { interrupt: kind !== 'kill' });
  }
}

export const voice = new VoiceEngine();

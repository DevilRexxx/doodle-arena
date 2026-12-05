import { sfx } from './sfx.js';

// Lightweight English character-voice layer built on the browser Speech
// Synthesis API. No audio files or network calls are required, so it keeps
// working offline and inside the single-file bundle / Android WebView.
const QUICK_CHAT_LINES = {
  'Nice Shot!': ['Nice shot!', 'Great shot!', 'Clean hit!'],
  'Follow Me!': ['Follow me!', 'On me!', 'Stick with me!'],
  'Need Backup!': ['Need backup!', 'I need backup!', 'Requesting backup!'],
  'Watch Out!': ['Watch out!', 'Enemy contact, watch out!', 'Careful out there!'],
  'Enemy Spotted!': ['Enemy spotted!', 'Contact! Enemy spotted!', 'I see an enemy!'],
  'Defend!': ['Defend the position!', 'Hold this position!', 'Dig in and defend!'],
  'Push!': ['Push forward!', 'Move up, push!', "Let's push!"],
  'Cover Me!': ['Cover me!', 'I need covering fire!', 'Give me cover!'],
  'On My Way!': ['On my way!', 'Moving to you!', 'I will be right there!'],
  'Regroup!': ['Regroup!', 'Everyone regroup!', 'Rally on me!'],
  'Need Medic!': ['I need a medic!', 'Medic!', 'I need medical help!'],
  'Thanks!': ['Thanks!', 'Appreciate it!', 'Thank you!'],
  'Sorry!': ['Sorry!', 'My bad!', 'That was my fault!'],
  'Good Luck!': ['Good luck!', 'Good luck out there!', 'Best of luck!'],
  'GG!': ['Good game!', 'Good game, well played!', 'Good game, everyone!'],
};

const EVENT_LINES = {
  matchStart: {
    deathmatch: ["Let's move out!", 'Weapons hot, let\'s go!', 'Time to fight!'],
    tdm: ['Move out, team!', 'Stick together!', 'Let\'s take them down!'],
    gungame: ["Let's climb the ladder!", 'One kill at a time!', 'Time to upgrade!'],
    survival: ['Here they come!', 'Hold the line!', 'Dig in and fight!'],
    domination: ['Take the zones!', 'Secure those points!', 'Push for the objectives!'],
    ctf: ['Grab the flag!', 'Protect our flag!', 'Let\'s move on the objective!'],
    default: ["Let's move out!", 'Weapons hot!', 'Ready for action!'],
  },
  kill: ['Target down!', 'Enemy eliminated!', 'One down!', 'Got him!', 'Enemy down!'],
  multiKill: ["I'm on a roll!", 'Keep them coming!', 'Too easy!'],
  death: ["I'm hit! I'm down!", 'Man down!', 'I need a medic!'],
  respawn: ["Back in the fight!", "I'm up, I'm up!", 'Ready to go!'],
  lowHp: ["I'm hurt!", 'Taking heavy fire!', 'I need medical!'],
  victory: ['Mission accomplished!', 'Victory is ours!', 'Enemy defeated!'],
  defeat: ['We lost this one.', 'Fall back and regroup.', 'We will get them next time.'],
};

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

class VoiceEngine {
  constructor() {
    this.enabled = true;
    this.supported = typeof window !== 'undefined'
      && 'speechSynthesis' in window
      && typeof window.SpeechSynthesisUtterance !== 'undefined';
    this.voice = null;
    this.voices = [];
    this.playerName = 'Commando';
    this.pitch = 0.95;
    this.rate = 1.02;
    this.lastSpoken = 0;
    this.lastEvent = {};
    if (this.supported) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => this.refreshVoices());
    }
  }

  refreshVoices() {
    if (!this.supported) return;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return;
    this.voices = voices;
    const english = voices.filter((v) => /^en(-|_|$)/i.test(v.lang || ''));
    const preferred = [
      'Google US English',
      'Microsoft Aria Online (Natural)',
      'Microsoft Jenny Online (Natural)',
      'Samantha',
      'Karen',
      'Daniel',
      'Google UK English Female',
      'Google UK English Male',
    ];
    let found = null;
    for (const name of preferred) {
      found = english.find((v) => v.name === name);
      if (found) break;
    }
    if (!found) found = english.find((v) => /natural|neural/i.test(v.name)) || english[0] || null;
    this.voice = found;
  }

  setEnabled(on) {
    this.enabled = on !== false;
    if (!this.enabled) this.stop();
  }

  setProfile(name, avatar) {
    this.playerName = String(name || 'Commando');
    const h = hashName(this.playerName);
    // Each callsign gets a stable, slightly different voice character.
    this.pitch = 0.82 + ((h % 7) * 0.035);
    this.rate = 0.98 + ((h % 5) * 0.018);
    if (avatar?.voicePitch) this.pitch = Number(avatar.voicePitch) || this.pitch;
  }

  stop() {
    if (!this.supported) return;
    try { window.speechSynthesis.cancel(); } catch {}
  }

  speak(text, opts = {}) {
    if (!this.supported || !this.enabled || !text) return false;
    if (sfx.muted) return false;
    const now = Date.now();
    const cooldown = Number(opts.cooldown) || 0;
    if (cooldown > 0 && now - (this.lastSpoken || 0) < cooldown) return false;
    const clean = String(text).replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!clean) return false;
    const u = new window.SpeechSynthesisUtterance(clean);
    if (this.voice) u.voice = this.voice;
    u.lang = this.voice?.lang || 'en-US';
    u.pitch = Math.max(0.5, Math.min(2, opts.pitch ?? this.pitch));
    u.rate = Math.max(0.6, Math.min(1.6, opts.rate ?? this.rate));
    u.volume = Math.max(0, Math.min(1, opts.volume ?? 0.95));
    if (opts.interrupt !== false) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    try {
      window.speechSynthesis.speak(u);
      this.lastSpoken = now;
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
    return this.speak(pick(lines), {
      interrupt: kind !== 'kill',
      pitch: kind === 'death' ? this.pitch - 0.05 : kind === 'victory' ? this.pitch + 0.06 : this.pitch,
      rate: kind === 'death' ? this.rate - 0.04 : this.rate,
    });
  }
}

export const voice = new VoiceEngine();

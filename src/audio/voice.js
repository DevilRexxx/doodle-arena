import { sfx } from './sfx.js';

// English character-voice layer built on the browser Speech Synthesis API.
// No audio files or network calls are required, so it keeps working offline
// and inside the single-file bundle / Android WebView.
//
// Realism notes:
// - Prefer the highest-quality installed voice (neural / natural / online),
//   and let the player pick a different one in Settings -> AUDIO.
// - Keep pitch at 1.0 and rate close to 1.0. Large pitch changes are what make
//   system TTS sound robotic, so character identity comes from the chosen
//   voice instead of extreme pitch shifts.
// - Lines are written as normal spoken sentences with commas and periods so
//   the engine inserts natural pauses.
const QUICK_CHAT_LINES = {
  'Nice Shot!': ['Nice shot.', 'Great shot.', 'That was a clean hit.'],
  'Follow Me!': ['Follow me.', 'On me.', 'Stick with me.'],
  'Need Backup!': ['I need backup.', 'Requesting backup.', 'I could use some backup.'],
  'Watch Out!': ['Watch out.', 'Enemy contact. Watch out.', 'Be careful out there.'],
  'Enemy Spotted!': ['Enemy spotted.', 'Contact. Enemy spotted.', 'I see an enemy.'],
  'Defend!': ['Defend the position.', 'Hold this position.', 'Dig in and defend.'],
  'Push!': ['Push forward.', 'Move up. Push.', "Let's push."],
  'Cover Me!': ['Cover me.', 'I need covering fire.', 'Give me some cover.'],
  'On My Way!': ['On my way.', 'Moving to you.', "I'll be right there."],
  'Regroup!': ['Regroup.', 'Everyone regroup.', 'Rally on me.'],
  'Need Medic!': ['I need a medic.', 'Medic.', 'I need medical help.'],
  'Thanks!': ['Thanks.', 'I appreciate it.', 'Thank you.'],
  'Sorry!': ['Sorry.', 'My bad.', 'That was my fault.'],
  'Good Luck!': ['Good luck.', 'Good luck out there.', 'Best of luck.'],
  'GG!': ['Good game.', 'Good game. Well played.', 'Good game, everyone.'],
};

const EVENT_LINES = {
  matchStart: {
    deathmatch: ["Let's move out.", 'Weapons hot. Let\'s go.', 'Time to fight.'],
    tdm: ['Move out, team.', 'Stick together.', 'Let\'s take them down.'],
    gungame: ["Let's climb the ladder.", 'One kill at a time.', 'Time to upgrade.'],
    survival: ['Here they come.', 'Hold the line.', 'Dig in and fight.'],
    domination: ['Take the zones.', 'Secure those points.', 'Push for the objectives.'],
    ctf: ['Grab the flag.', 'Protect our flag.', 'Move on the objective.'],
    default: ["Let's move out.", 'Weapons hot.', 'Ready for action.'],
  },
  kill: ['Target down.', 'Enemy eliminated.', 'One down.', 'Got him.', 'Enemy down.'],
  multiKill: ["I'm on a roll.", 'Keep them coming.', 'Too easy.'],
  death: ["I'm hit. I'm going down.", 'Man down.', 'I need a medic.'],
  respawn: ['Back in the fight.', "I'm up. I'm up.", 'Ready to go.'],
  lowHp: ["I'm hit.", 'Taking heavy fire.', 'I need medical.'],
  victory: ['Mission accomplished.', 'Victory is ours.', 'Enemy defeated.'],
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
    this.supported = typeof window !== 'undefined'
      && 'speechSynthesis' in window
      && typeof window.SpeechSynthesisUtterance !== 'undefined';
    this.voice = null;
    this.voices = [];
    this.ranked = [];
    this.preferredVoiceName = '';
    this.playerName = 'Commando';
    this.pitch = 0.98;
    this.rate = 1.0;
    this.lastSpoken = 0;
    this.lastEvent = {};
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

  setProfile(name, avatar) {
    this.playerName = String(name || 'Commando');
    // Keep the voice natural. Only a tiny, stable depth change is applied so
    // different callsigns do not sound like completely different robots.
    const h = hashName(this.playerName);
    this.pitch = 0.975 + ((h % 3) * 0.012);
    this.rate = 1.0;
    if (avatar?.voicePitch) {
      const p = Number(avatar.voicePitch);
      if (Number.isFinite(p)) this.pitch = Math.max(0.9, Math.min(1.08, p));
    }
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
    u.pitch = Math.max(0.85, Math.min(1.15, opts.pitch ?? this.pitch));
    u.rate = Math.max(0.85, Math.min(1.15, opts.rate ?? this.rate));
    u.volume = Math.max(0, Math.min(1, opts.volume ?? 1));
    // A very short lead-in makes abrupt utterances feel less clipped on Android.
    u.text = clean;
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

  test() {
    return this.speak('All units, move out. Stay sharp, and watch your corners.', { interrupt: true });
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

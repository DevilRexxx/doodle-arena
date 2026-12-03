import { MAPS, WEAPONS } from './data/gameData.js';
import { sfx } from './audio/sfx.js';
import { drawDetailedGrenade, drawDetailedWeapon } from './engine/weaponArt.js';
import {
  AVATAR_PRESETS,
  BEARD_OPTIONS,
  drawCommandoFigure,
  EYE_OPTIONS,
  GameRenderer,
  HAIR_COLORS,
  HAIR_OPTIONS,
  HAT_OPTIONS,
  PACK_OPTIONS,
  renderMapThumbnail,
  SKIN_TONES,
  SUIT_PRESETS,
} from './engine/renderer.js';
import { GameEngine } from './engine/game.js';
import { randomRoomCode, RoomNetwork } from './net/roomNet.js';
import {
  AVATAR_PART_KEYS,
  AVATAR_PART_LABELS,
  AVATAR_SKIN_IDS,
  AVATAR_SKINS,
  CLASSIC_SKIN_ID,
  getAvatarSkin,
} from './config/avatarSkins.js';
import {
  exportRigConfig,
  getAvatarRigConfig,
  isAvatarRigReady,
  loadRigOverrides,
  preloadAvatarSkin,
  resetRigPartOverride,
  resetRigSkinOverride,
  saveRigOverrides,
  setRigBaseScaleOverride,
  setRigPartOverride,
} from './engine/avatarRig.js';

const stageEl = document.getElementById('stage');
const canvas = document.getElementById('gameCanvas');
const renderer = new GameRenderer(canvas);

// HUD & Overlays
const hud = document.getElementById('hud');
const hpBar = document.getElementById('hpBar');
const hpVal = document.getElementById('hpVal');
const fuelBar = document.getElementById('fuelBar');
const fuelVal = document.getElementById('fuelVal');
const scoreBadge = document.getElementById('scoreBadge');
const modeBadge = document.getElementById('modeBadge');
const killFeedEl = document.getElementById('killFeed');
const leaderboardEl = document.getElementById('leaderboard');
// updateHud() runs ~12x per second. Only touch these lists when their content
// actually changes, otherwise rebuilding them restarts the feed animation and
// makes the kill messages flicker nonstop.
let killFeedSignature = null;
let leaderboardSignature = null;
const streakBanner = document.getElementById('streakBanner');
const centerBanner = document.getElementById('centerBanner');
const pickupPrompt = document.getElementById('pickupPrompt');
const weaponNameEl = document.getElementById('weaponName');
const ammoValEl = document.getElementById('ammoVal');
const reloadBarWrap = document.getElementById('reloadBarWrap');
const reloadBarFill = document.getElementById('reloadBarFill');
const hudWeaponCanvas = document.getElementById('hudWeaponCanvas');
const hudNadeCanvas = document.getElementById('hudNadeCanvas');
const nadeValEl = document.getElementById('nadeVal');
const zoomValEl = document.getElementById('zoomVal');
const zoomValTouchEl = document.getElementById('zoomValTouch');
const touchActions = document.getElementById('touchActions');
const pcBottomBar = document.getElementById('pcBottomBar');
const tPickup = document.getElementById('tPickup');

const menuOverlay = document.getElementById('menuOverlay');
const helpOverlay = document.getElementById('helpOverlay');
const creditsOverlay = document.getElementById('creditsOverlay');
const pauseOverlay = document.getElementById('pauseOverlay');
const endOverlay = document.getElementById('endOverlay');

const screens = {
  home: document.getElementById('screenHome'),
  avatar: document.getElementById('screenAvatar'),
  play: document.getElementById('screenPlay'),
  arsenal: document.getElementById('screenArsenal'),
  multi: document.getElementById('screenMulti'),
};

const homeHeroCanvas = document.getElementById('homeHeroCanvas');
const avatarStudioCanvas = document.getElementById('avatarStudioCanvas');
const lobbyWeaponCanvas = document.getElementById('lobbyWeaponCanvas');
const starterSelect = document.getElementById('starterSelect');
const avatarNameInput = document.getElementById('avatarNameInput');
const avatarPartGrid = document.getElementById('avatarPartGrid');
const hairColorRow = document.getElementById('hairColorRow');

// ================== PERSISTED PROFILE & AVATAR STATE ==================
const STORAGE_KEY = 'doodle_arena_profile_v2';
const DEFAULT_PROFILE = {
  name: 'Commando',
  xp: 0,
  kills: 0,
  matches: 0,
  starter: 'uzi',
  mods: {
    unlimitedAmmo: true,
    unlimitedNitro: true,
    unlimitedBombs: false,
    godMode: false,
    rapidFire: false,
    superSpeed: false,
    wallHack: false,
    longRange: false,
    magicBullet: false,
    autoAim: false,
    zoomBoost: 1,
  },
  hudPrefs: {
    btnScale: 1,
    opacity: 1,
    leftStickRadius: 58,
    rightStickRadius: 62,
    buttons: {},
  },
  avatar: {
    skin: 'peach',
    suit: 'olive',
    hat: 'helmet',
    hair: 'short',
    hairColor: 'black',
    eyewear: 'classic',
    beard: 'stubble',
    pack: 'twin',
    portrait: 'p01',
    rig: 'soldier',
  },
};

// Portrait avatars come from the supplied art sheet (assets/custom/portraits).
const PORTRAITS = [
  { id: 'p01', name: 'Ranger' },   { id: 'p02', name: 'Ghost' },     { id: 'p03', name: 'Snow' },
  { id: 'p04', name: 'Night Ops' },{ id: 'p05', name: 'Desert' },    { id: 'p06', name: 'Jungle' },
  { id: 'p07', name: 'Officer' },  { id: 'p08', name: 'Crimson' },   { id: 'p09', name: 'Ninja' },
  { id: 'p10', name: 'Recon' },    { id: 'p11', name: 'Santa' },     { id: 'p12', name: 'Cyber' },
  { id: 'p13', name: 'Panda' },    { id: 'p14', name: 'Wolf' },      { id: 'p15', name: 'Red Hood' },
  { id: 'p16', name: 'Blue Hood' },{ id: 'p17', name: 'Yellow Hood' },{ id: 'p18', name: 'Ghillie' },
  { id: 'p19', name: 'Skull' },    { id: 'p20', name: 'Devil' },     { id: 'p21', name: 'Pumpkin' },
  { id: 'p22', name: 'Clown' },    { id: 'p23', name: 'Cowboy' },    { id: 'p24', name: 'Cyborg' },
];
const PORTRAIT_IDS = new Set(PORTRAITS.map((p) => p.id));
function portraitId(value) {
  return PORTRAIT_IDS.has(value) ? value : 'p01';
}
function portraitSrc(value) {
  return `assets/custom/portraits/${portraitId(value)}.png`;
}
function portraitForName(name) {
  if (profile && name === profile.name) return portraitId(profile.avatar?.portrait);
  let h = 0;
  const text = String(name || '');
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return PORTRAITS[Math.abs(h) % PORTRAITS.length].id;
}

function loadProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(DEFAULT_PROFILE));
    const parsed = JSON.parse(raw);
    const mergedMods = { ...DEFAULT_PROFILE.mods, ...(parsed.mods || {}) };
    if (!parsed.v3Migrated) {
      mergedMods.unlimitedAmmo = true;
      mergedMods.unlimitedNitro = true;
      mergedMods.unlimitedBombs = false;
      mergedMods.godMode = false;
      mergedMods.rapidFire = false;
      mergedMods.superSpeed = false;
    }
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      v3Migrated: true,
      mods: mergedMods,
      hudPrefs: { ...DEFAULT_PROFILE.hudPrefs, ...(parsed.hudPrefs || {}), buttons: { ...(parsed.hudPrefs?.buttons || {}) } },
      avatar: { ...DEFAULT_PROFILE.avatar, ...(parsed.avatar || {}) },
    };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_PROFILE));
  }
}

function saveProfile() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch { /* ignore storage restrictions */ }
}

const RANKS = [
  { xp: 0,    title: 'PRIVATE',      badge: '▲' },
  { xp: 150,  title: 'CORPORAL',     badge: '▲▲' },
  { xp: 380,  title: 'SERGEANT',     badge: '▲▲▲' },
  { xp: 700,  title: 'LIEUTENANT',   badge: '◆' },
  { xp: 1150, title: 'CAPTAIN',      badge: '◆◆' },
  { xp: 1750, title: 'MAJOR',        badge: '★' },
  { xp: 2600, title: 'COLONEL',      badge: '★★' },
  { xp: 3800, title: 'GENERAL',      badge: '★★★' },
];

const profile = loadProfile();
if (profile.starter && [...starterSelect.options].some((o) => o.value === profile.starter)) {
  starterSelect.value = profile.starter;
}
avatarNameInput.value = profile.name || 'Commando';

function syncHomeRankCard() {
  const xp = profile.xp || 0;
  let rIdx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].xp) rIdx = i;
  }
  const cur = RANKS[rIdx];
  const next = RANKS[rIdx + 1];
  const pct = next ? Math.min(100, Math.round(((xp - cur.xp) / (next.xp - cur.xp)) * 100)) : 100;

  const portraitEl = document.getElementById('homePortrait');
  if (portraitEl) portraitEl.src = portraitSrc(profile.avatar?.portrait);
  document.getElementById('homePlayerName').textContent = profile.name || 'Commando';
  document.getElementById('homeRankTitle').textContent = cur.title;
  document.getElementById('rankChevron').textContent = cur.badge;
  document.getElementById('homeStatsText').textContent = `${profile.kills || 0} Kills • ${xp} XP`;
  document.getElementById('homeExpFill').style.width = `${pct}%`;

  const wId = starterSelect.value;
  document.getElementById('heroWpnLabel').textContent = WEAPONS[wId]?.name || wId;
}
syncHomeRankCard();

// ================== SCREEN ROUTER ==================
let activeScreen = 'home';
function showScreen(name) {
  sfx.ensureContext();
  sfx.playUiClick();
  activeScreen = name;
  Object.entries(screens).forEach(([k, el]) => el.classList.toggle('hidden', k !== name));
  if (name === 'home') syncHomeRankCard();
  if (name === 'avatar') {
    avatarNameInput.value = profile.name || 'Commando';
    const badge = document.getElementById('studioPortrait');
    if (badge) badge.src = portraitSrc(profile.avatar?.portrait);
    renderAvatarGrid();
  }
  if (name === 'arsenal') renderArsenalGrid();
}

// ================== AVATAR & DRESS STUDIO ==================
let activeAvatarTab = 'portrait';
let studioAimAngle = -0.05;
let studioTestJet = false;
let rigPreviewRetry = null;

document.getElementById('btnTestJet').addEventListener('click', (e) => {
  studioTestJet = !studioTestJet;
  e.currentTarget.textContent = studioTestJet ? '🔥 Jet: ON' : '🔥 Jet Flame';
});

avatarStudioCanvas.addEventListener('mousemove', (e) => {
  const r = avatarStudioCanvas.getBoundingClientRect();
  const cx = r.left + r.width * 0.5;
  const cy = r.top + r.height * 0.55;
  studioAimAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
});

avatarNameInput.addEventListener('input', () => {
  profile.name = avatarNameInput.value.slice(0, 14) || 'Commando';
  if (multiNameInput) multiNameInput.value = profile.name;
  saveProfile();
  syncHomeRankCard();
  roomNet.updateProfile({ name: profile.name, avatar: { ...profile.avatar } });
});

// Quick Presets Strip
const presetStrip = document.getElementById('presetStrip');
AVATAR_PRESETS.forEach((p) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'preset-pill';
  btn.textContent = p.name;
  btn.addEventListener('click', () => {
    profile.avatar = { ...p.avatar, portrait: profile.avatar.portrait || 'p01' };
    saveProfile();
    renderAvatarGrid();
  });
  presetStrip.appendChild(btn);
});

document.getElementById('avatarTabs').querySelectorAll('button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById('avatarTabs').querySelectorAll('button').forEach((x) => x.classList.remove('active'));
    btn.classList.add('active');
    activeAvatarTab = btn.dataset.tab;
    renderAvatarGrid();
  });
});

function renderHairColorSwatches() {
  const show = activeAvatarTab === 'hair' || activeAvatarTab === 'beard';
  hairColorRow.classList.toggle('hidden', !show);
  if (!show) return;
  hairColorRow.innerHTML = '<span>HAIR COLOR:</span>';
  Object.entries(HAIR_COLORS).forEach(([id, hex]) => {
    const sw = document.createElement('button');
    sw.type = 'button';
    sw.className = 'swatch-btn' + (profile.avatar.hairColor === id ? ' active' : '');
    sw.style.background = hex;
    sw.title = id;
    sw.addEventListener('click', () => {
      profile.avatar.hairColor = id;
      saveProfile();
      renderAvatarGrid();
    });
    hairColorRow.appendChild(sw);
  });
}

function getTabItems(tab) {
  if (tab === 'portrait') return PORTRAITS;
  if (tab === 'rig') {
    return [
      ...AVATAR_SKIN_IDS.map((id) => ({ id, name: AVATAR_SKINS[id].name })),
      { id: CLASSIC_SKIN_ID, name: 'Classic Vector' },
    ];
  }
  if (tab === 'suit') return Object.entries(SUIT_PRESETS).map(([id, s]) => ({ id, name: s.name }));
  if (tab === 'skin') return Object.entries(SKIN_TONES).map(([id, s]) => ({ id, name: s.name }));
  if (tab === 'hat') return HAT_OPTIONS;
  if (tab === 'hair') return HAIR_OPTIONS;
  if (tab === 'eyewear') return EYE_OPTIONS;
  if (tab === 'beard') return BEARD_OPTIONS;
  if (tab === 'pack') return PACK_OPTIONS;
  return [];
}

function renderAvatarGrid() {
  renderHairColorSwatches();
  avatarPartGrid.innerHTML = '';
  const items = getTabItems(activeAvatarTab);
  const currentVal = activeAvatarTab === 'rig'
    ? (profile.avatar.rig || CLASSIC_SKIN_ID)
    : profile.avatar[activeAvatarTab];

  if (activeAvatarTab === 'portrait') {
    const badge = document.getElementById('studioPortrait');
    if (badge) badge.src = portraitSrc(profile.avatar.portrait);
    PORTRAITS.forEach((p) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'part-card portrait-card' + (profile.avatar.portrait === p.id ? ' active' : '');
      const img = document.createElement('img');
      img.className = 'portrait-thumb';
      img.src = portraitSrc(p.id);
      img.alt = p.name;
      img.loading = 'lazy';
      const lbl = document.createElement('span');
      lbl.textContent = p.name;
      card.append(img, lbl);
      card.addEventListener('click', () => {
        profile.avatar.portrait = p.id;
        saveProfile();
        syncHomeRankCard();
        roomNet.updateProfile({ name: profile.name, avatar: { ...profile.avatar } });
        renderAvatarGrid();
      });
      avatarPartGrid.appendChild(card);
    });
    return;
  }

  if (activeAvatarTab === 'rig') {
    // Part cards are static canvases, so preload the skin atlases and repaint
    // the grid once the PNGs have decoded. The live studio preview redraws
    // itself every frame and needs no retry.
    for (const id of AVATAR_SKIN_IDS) preloadAvatarSkin(id);
    if (!AVATAR_SKIN_IDS.every(isAvatarRigReady)) {
      clearTimeout(rigPreviewRetry);
      rigPreviewRetry = setTimeout(() => {
        if (activeAvatarTab === 'rig') renderAvatarGrid();
      }, 650);
    }
  }

  items.forEach((item) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'part-card' + (currentVal === item.id ? ' active' : '');

    const c = document.createElement('canvas');
    c.width = 68;
    c.height = 54;
    const g = c.getContext('2d');
    const tempAvatar = { ...profile.avatar };
    if (activeAvatarTab === 'rig') {
      if (item.id === CLASSIC_SKIN_ID) delete tempAvatar.rig;
      else tempAvatar.rig = item.id;
    } else {
      tempAvatar[activeAvatarTab] = item.id;
    }
    // Auto-show bare hair when picking hairstyles
    if (activeAvatarTab === 'hair' && tempAvatar.hat !== 'none' && tempAvatar.hat !== 'bandana') {
      tempAvatar.hat = 'none';
    }
    g.save();
    const zoom = (activeAvatarTab === 'hat' || activeAvatarTab === 'eyewear' || activeAvatarTab === 'beard' || activeAvatarTab === 'hair') ? 1.18 : 0.92;
    const offsetY = zoom > 1 ? 48 : 34;
    g.translate(34, offsetY);
    g.scale(zoom, zoom);
    drawCommandoFigure(g, {
      x: 0,
      y: 0,
      aimAngle: -0.08,
      grounded: true,
      elapsed: 0.4,
      avatar: tempAvatar,
      weaponId: activeAvatarTab === 'suit' || activeAvatarTab === 'pack' || activeAvatarTab === 'rig' ? 'uzi' : null,
    });
    g.restore();

    const lbl = document.createElement('span');
    lbl.textContent = item.name;
    card.append(c, lbl);
    card.addEventListener('click', () => {
      if (activeAvatarTab === 'rig') {
        if (item.id === CLASSIC_SKIN_ID) delete profile.avatar.rig;
        else profile.avatar.rig = item.id;
      } else {
        profile.avatar[activeAvatarTab] = item.id;
      }
      if (activeAvatarTab === 'hair' && item.id !== 'none' && profile.avatar.hat !== 'none' && profile.avatar.hat !== 'bandana') {
        profile.avatar.hat = 'none';
      }
      saveProfile();
      renderAvatarGrid();
    });
    avatarPartGrid.appendChild(card);
  });
}

document.getElementById('btnAvatarRand').addEventListener('click', () => {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  profile.avatar = {
    skin: pick(Object.keys(SKIN_TONES)),
    suit: pick(Object.keys(SUIT_PRESETS)),
    hat: pick(HAT_OPTIONS).id,
    hair: pick(HAIR_OPTIONS).id,
    hairColor: pick(Object.keys(HAIR_COLORS)),
    eyewear: pick(EYE_OPTIONS).id,
    beard: pick(BEARD_OPTIONS).id,
    pack: pick(PACK_OPTIONS).id,
    portrait: pick(PORTRAITS).id,
    rig: pick(AVATAR_SKIN_IDS),
  };
  saveProfile();
  renderAvatarGrid();
});

document.getElementById('btnAvatarSave').addEventListener('click', () => {
  profile.name = avatarNameInput.value.trim().slice(0, 14) || 'Commando';
  saveProfile();
  showScreen('home');
});
document.getElementById('btnAvatarBack').addEventListener('click', () => {
  profile.name = avatarNameInput.value.trim().slice(0, 14) || 'Commando';
  saveProfile();
  showScreen('home');
});

// ================== ARSENAL GALLERY ==================
let arsenalCat = 'all';
const STARTER_IDS = new Set(['uzi', 'tec9', 'deagle', 'magnum', 'huntingpistol', 'machete']);
const arsenalGrid = document.getElementById('arsenalGrid');

document.getElementById('arsenalFilters').querySelectorAll('button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById('arsenalFilters').querySelectorAll('button').forEach((x) => x.classList.remove('active'));
    btn.classList.add('active');
    arsenalCat = btn.dataset.cat;
    renderArsenalGrid();
  });
});

function renderArsenalGrid() {
  arsenalGrid.innerHTML = '';
  const cats = arsenalCat === 'all' ? null : new Set(arsenalCat.split(','));
  Object.values(WEAPONS).forEach((st) => {
    if (cats && !cats.has(st.category)) return;
    const isStarter = STARTER_IDS.has(st.id);
    const equipped = starterSelect.value === st.id;

    const card = document.createElement('div');
    card.className = 'wpn-card' + (equipped ? ' equipped' : '');

    const c = document.createElement('canvas');
    c.width = 110;
    c.height = 38;
    const g = c.getContext('2d');
    if (st.category === 'nade') {
      drawDetailedGrenade(g, st.id, 55, 20, 0, 0, 0, 1.3);
    } else {
      drawDetailedWeapon(g, st.id, { ox: 26, oy: 20, scale: 1.02 });
    }

    const title = document.createElement('div');
    title.className = 'wpn-card-title';
    title.textContent = st.name;

    const stats = document.createElement('div');
    stats.className = 'wpn-card-stats';
    const dmg = st.isMelee ? st.meleeDamage : (st.damage * (st.pellets || 1));
    const cap = st.ammoCapacity > 0 ? `${st.ammoCapacity}/${st.ammoReserve}` : (st.dualWield ? 'Dual' : 'Special');
    stats.innerHTML = `<span>DMG: ${dmg || 'AOE'}</span><span>${cap}</span>`;

    card.append(c, title, stats);

    if (isStarter) {
      const eqBtn = document.createElement('button');
      eqBtn.type = 'button';
      eqBtn.className = 'btn ' + (equipped ? 'primary small' : 'secondary small');
      eqBtn.textContent = equipped ? '✔ STARTER' : 'SET STARTER';
      eqBtn.addEventListener('click', () => {
        starterSelect.value = st.id;
        profile.starter = st.id;
        saveProfile();
        syncHomeRankCard();
        renderArsenalGrid();
      });
      card.appendChild(eqBtn);
    }

    arsenalGrid.appendChild(card);
  });
}

// ================== LIVE LOBBY CANVAS PREVIEWS (HiDPI HDR) ==================
function drawHiDpi(c, lw, lh, fn) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  if (c.width !== Math.floor(lw * dpr) || c.height !== Math.floor(lh * dpr)) {
    c.width = Math.floor(lw * dpr);
    c.height = Math.floor(lh * dpr);
  }
  const g = c.getContext('2d');
  g.save();
  g.clearRect(0, 0, c.width, c.height);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.scale(dpr, dpr);
  fn(g);
  g.restore();
}

function renderLobbyPreviews(elapsed) {
  const starterId = starterSelect.value;

  if (activeScreen === 'home') {
    drawHiDpi(homeHeroCanvas, 230, 210, (hc) => {
      // Sandbag bunker pedestal underneath feet
      hc.fillStyle = '#6f5c3e';
      hc.strokeStyle = '#111';
      hc.lineWidth = 2.4;
      for (let sx = -1; sx <= 1; sx++) {
        hc.beginPath();
        hc.roundRect(115 + sx * 36 - 20, 166, 40, 18, 7);
        hc.fill();
        hc.stroke();
      }
      hc.beginPath();
      hc.roundRect(72, 152, 42, 18, 7);
      hc.roundRect(116, 152, 42, 18, 7);
      hc.fill();
      hc.stroke();

      hc.translate(115, 118);
      hc.scale(2.1, 2.1);
      drawCommandoFigure(hc, {
        x: 0,
        y: 0,
        aimAngle: Math.sin(elapsed * 1.9) * 0.14 - 0.08,
        grounded: true,
        elapsed,
        avatar: profile.avatar,
        weaponId: starterId,
      });
    });
  } else if (activeScreen === 'avatar') {
    drawHiDpi(avatarStudioCanvas, 230, 175, (sc) => {
      sc.translate(115, studioTestJet ? 92 + Math.sin(elapsed * 5) * 4 : 104);
      sc.scale(2.05, 2.05);
      drawCommandoFigure(sc, {
        x: 0,
        y: 0,
        aimAngle: studioAimAngle,
        grounded: !studioTestJet,
        jetActive: studioTestJet,
        fuel: 100,
        maxFuel: 100,
        elapsed,
        avatar: profile.avatar,
        weaponId: starterId,
      });
    });
  } else if (activeScreen === 'play') {
    drawHiDpi(lobbyWeaponCanvas, 76, 24, (lwCtx) => {
      drawDetailedWeapon(lwCtx, starterId, { ox: 14, oy: 12, scale: 0.9, spinPhase: elapsed });
    });
  }
}

let lastHudWpnKey = '';
let lastHudNadeKey = '';
function renderHudIcons(info) {
  const wpnKey = `${info.weaponId}|${info.dualWeaponId || ''}`;
  if (wpnKey !== lastHudWpnKey) {
    lastHudWpnKey = wpnKey;
    drawHiDpi(hudWeaponCanvas, 76, 30, (ctx) => {
      if (info.dualWeaponId) {
        drawDetailedWeapon(ctx, info.dualWeaponId, { ox: 12, oy: 12, angle: -0.06, scale: 0.78 });
        drawDetailedWeapon(ctx, info.weaponId, { ox: 24, oy: 18, angle: 0.04, scale: 0.82 });
      } else {
        drawDetailedWeapon(ctx, info.weaponId, { ox: 14, oy: 16, angle: 0, scale: 0.88 });
      }
    });
  }

  const nKey = `${info.grenadeType}`;
  if (nKey !== lastHudNadeKey) {
    lastHudNadeKey = nKey;
    drawHiDpi(hudNadeCanvas, 26, 26, (nCtx) => {
      drawDetailedGrenade(nCtx, info.grenadeType, 13, 14, -0.15, 0, 0, 1.02);
    });
  }
}

// ================== STAGE ORIENTATION & ENGINE ==================
let selectedMapId = MAPS[0].id;
let selectedMode = 'deathmatch';
let selectedDiff = 'veteran';
let selectedCtrl = 'auto';
let isRotatedLandscape = false;

function syncLandscapeStage() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  isRotatedLandscape = vh > vw;
  stageEl.classList.toggle('stage-rotated', isRotatedLandscape);
  const w = isRotatedLandscape ? vh : vw;
  const h = isRotatedLandscape ? vw : vh;
  stageEl.style.width = `${w}px`;
  stageEl.style.height = `${h}px`;
  stageEl.style.left = isRotatedLandscape ? `${vw}px` : '0px';
  renderer.viewW = w;
  renderer.viewH = h;
}

function toStageCoords(clientX, clientY) {
  if (!isRotatedLandscape) return { x: clientX, y: clientY };
  return { x: clientY, y: window.innerWidth - clientX };
}

async function enterLandscapeFullscreen() {
  if (typeof location !== 'undefined' && location.hostname === 'doodlearena.local') {
    syncLandscapeStage();
    return;
  }
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    }
  } catch { /* ignore */ }
  try {
    if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock('landscape');
    }
  } catch { /* ignore */ }
  syncLandscapeStage();
}

const handleStageResize = () => {
  syncLandscapeStage();
  if (typeof game !== 'undefined') applyHudPrefs();
};
window.addEventListener('resize', handleStageResize);
window.addEventListener('orientationchange', handleStageResize);
syncLandscapeStage();

function updateHud(info) {
  const mods = info.mods || {};
  hpBar.style.width = `${Math.max(0, Math.min(100, (info.hp / info.maxHp) * 100))}%`;
  hpVal.textContent = info.hp;
  fuelBar.style.width = `${mods.unlimitedNitro ? 100 : Math.max(0, Math.min(100, (info.fuel / info.maxFuel) * 100))}%`;
  fuelVal.textContent = mods.unlimitedNitro ? '∞' : info.fuel;

  scoreBadge.textContent = `K: ${info.kills} / D: ${info.deaths}`;
  if (info.mode === 'survival') {
    modeBadge.textContent = `W${info.wave} (${info.waveLeft})`;
  } else {
    const mins = Math.floor(info.timeLeft / 60);
    const secs = String(info.timeLeft % 60).padStart(2, '0');
    modeBadge.textContent = `${mins}:${secs}`;
  }

  weaponNameEl.textContent = info.weaponName;
  if (info.reloading && !mods.unlimitedAmmo) {
    ammoValEl.textContent = 'RELOAD...';
    reloadBarWrap.classList.remove('hidden');
    reloadBarFill.style.width = `${Math.round((info.reloadProgress || 0) * 100)}%`;
  } else {
    reloadBarWrap.classList.add('hidden');
    if (info.ammoCapacity > 0) {
      ammoValEl.textContent = mods.unlimitedAmmo ? '∞ / ∞' : `${info.ammo}/${info.reserve}`;
    } else {
      ammoValEl.textContent = 'MELEE';
    }
  }

  renderHudIcons(info);

  nadeValEl.textContent = mods.unlimitedBombs ? `${info.grenadeName} x∞` : `${info.grenadeName} x${info.grenadeCount}`;
  zoomValEl.textContent = `${info.zoomLabel}x`;
  zoomValTouchEl.textContent = `${info.zoomLabel}x`;
  document.getElementById('tZoom')?.classList.toggle('active', Number(info.zoomLabel) > 1);

  if (info.streakBanner) {
    streakBanner.textContent = info.streakBanner;
    streakBanner.classList.remove('hidden');
  } else {
    streakBanner.classList.add('hidden');
  }

  if (!info.alive) {
    centerBanner.textContent = `RESPAWNING IN ${info.respawnTimer}...`;
    centerBanner.classList.remove('hidden');
  } else if (info.outOfBounds) {
    centerBanner.textContent = '⚠ OUT OF BOUNDS! RETURN TO ARENA!';
    centerBanner.classList.remove('hidden');
  } else {
    centerBanner.classList.add('hidden');
  }

  if (info.nearPickup && info.alive) {
    if (!game.useTouchControls) {
      pickupPrompt.textContent = `[E] Pick up / Dual: ${info.nearPickup}`;
      pickupPrompt.classList.remove('hidden');
    } else {
      pickupPrompt.classList.add('hidden');
    }
    tPickup.classList.remove('hidden');
    tPickup.textContent = `✋ GET ${info.nearPickup.toUpperCase()}`;
  } else {
    pickupPrompt.classList.add('hidden');
    tPickup.classList.add('hidden');
  }

  const feedSig = info.killFeed.map((k) => k.text).join('|');
  if (feedSig !== killFeedSignature) {
    killFeedSignature = feedSig;
    killFeedEl.innerHTML = info.killFeed
      .map((k) => `<div class="kill-item"><img class="kill-ico" src="assets/custom/icons/skull.png" alt="" />${escapeHtml(k.text)}</div>`)
      .join('');
  }

  const boardSig = info.leaderboard.map((s) => `${s.name}:${s.kills}`).join('|');
  if (boardSig !== leaderboardSignature) {
    leaderboardSignature = boardSig;
    leaderboardEl.innerHTML = info.leaderboard
      .map((s) => `<div class="lb-row ${s.isPlayer ? 'me' : ''}"><span class="lb-left"><img class="lb-portrait" src="${portraitSrc(portraitForName(s.name))}" alt="" /><span class="lb-name">${escapeHtml(s.name)}</span></span><span>${s.kills}</span></div>`)
      .join('');
  }
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function handleMatchEnd(summary) {
  hud.classList.add('hidden');
  endOverlay.classList.remove('hidden');

  const pKills = game.player?.kills || 0;
  const gainedXp = pKills * 25 + 30;
  profile.kills = (profile.kills || 0) + pKills;
  profile.matches = (profile.matches || 0) + 1;
  profile.xp = (profile.xp || 0) + gainedXp;
  saveProfile();
  syncHomeRankCard();

  const winner = summary.standings[0];
  if (summary.mode === 'survival') {
    document.getElementById('endTitle').textContent = 'SURVIVAL OVER';
    document.getElementById('endSubtitle').textContent = `Wave ${summary.wave} — ${pKills} Kills (+${gainedXp} XP)`;
  } else {
    document.getElementById('endTitle').textContent = winner?.isPlayer ? 'VICTORY!' : `${winner?.name || 'BOT'} WINS`;
    document.getElementById('endSubtitle').textContent = `${game.map.name} • Earned +${gainedXp} XP`;
  }
  document.getElementById('endTable').innerHTML = summary.standings
    .map((s, idx) => `<div class="end-row ${s.isPlayer ? 'me' : ''}"><span class="end-who"><img class="end-portrait" src="${portraitSrc(portraitForName(s.name))}" alt="" /><span>#${idx + 1} ${escapeHtml(s.name)}</span></span><span>${s.kills} K / ${s.deaths} D</span></div>`)
    .join('');
}

const game = new GameEngine(renderer, updateHud, handleMatchEnd);

// ================== MODULAR RIG TUNER (DEV / DEBUG) ==================
loadRigOverrides();

const RIG_TUNER_SLIDERS = [
  { prop: 'offsetX', label: 'Offset X', min: -40, max: 40, step: 0.1, digits: 1 },
  { prop: 'offsetY', label: 'Offset Y', min: -40, max: 40, step: 0.1, digits: 1 },
  { prop: 'pivotX', label: 'Anchor X', min: 0, max: 1, step: 0.01, digits: 2 },
  { prop: 'pivotY', label: 'Anchor Y', min: 0, max: 1, step: 0.01, digits: 2 },
  { prop: 'scale', label: 'Scale', min: 0.4, max: 1.8, step: 0.01, digits: 2 },
  { prop: 'rotation', label: 'Rotate', min: -180, max: 180, step: 1, digits: 0, degrees: true },
];

const rigTuner = {
  panel: document.getElementById('rigTunerPanel'),
  toggle: document.getElementById('rigTunerToggle'),
  close: document.getElementById('rigTunerClose'),
  skinSelect: document.getElementById('rigTunerSkin'),
  partSelect: document.getElementById('rigTunerPart'),
  sliders: document.getElementById('rigTunerSliders'),
  status: document.getElementById('rigTunerStatus'),
  preview: document.getElementById('rigTunerPreview'),
  visible: false,
  skinId: getAvatarSkin(profile.avatar?.rig) ? profile.avatar.rig : 'soldier',
  partKey: 'head',
};

function rigTunerCurrentSkinId() {
  return getAvatarSkin(rigTuner.skinId) ? rigTuner.skinId : 'soldier';
}

function rigTunerSetStatus(text, ok = true) {
  if (!rigTuner.status) return;
  rigTuner.status.textContent = text || '';
  rigTuner.status.style.color = ok ? '#86efac' : '#fca5a5';
}

function rigTunerApplySkin(skinId) {
  const safeId = getAvatarSkin(skinId) ? skinId : 'soldier';
  rigTuner.skinId = safeId;
  profile.avatar.rig = safeId;
  saveProfile();
  if (game.player) game.setPlayerSkin(safeId);
  roomNet.updateProfile({ name: profile.name, avatar: { ...profile.avatar } });
  if (rigTuner.skinSelect) rigTuner.skinSelect.value = safeId;
  rigTunerRenderSliders();
  rigTunerSetStatus(`Skin: ${AVATAR_SKINS[safeId].name}`);
}

function rigTunerFormat(def, value) {
  if (def.degrees) return `${Math.round(value)}°`;
  return Number(value).toFixed(def.digits);
}

function rigTunerReadValue(def) {
  const cfg = getAvatarRigConfig(rigTunerCurrentSkinId());
  if (!cfg) return 0;
  if (def.prop === '__baseScale') {
    const skin = getAvatarSkin(rigTunerCurrentSkinId());
    return skin ? cfg.baseScale / skin.baseScale : 1;
  }
  const part = cfg.parts[rigTuner.partKey];
  if (!part) return 0;
  const raw = Number(part[def.prop]) || 0;
  return def.degrees ? raw * 180 / Math.PI : raw;
}

function rigTunerWriteValue(def, uiValue) {
  const skinId = rigTunerCurrentSkinId();
  if (def.prop === '__baseScale') {
    setRigBaseScaleOverride(skinId, uiValue);
  } else {
    const value = def.degrees ? uiValue * Math.PI / 180 : uiValue;
    setRigPartOverride(skinId, rigTuner.partKey, { [def.prop]: value });
  }
  saveRigOverrides();
}

function rigTunerAddSlider(def) {
  const row = document.createElement('label');
  row.className = 'rig-tuner-slider';
  const name = document.createElement('span');
  name.textContent = def.label;
  const input = document.createElement('input');
  input.type = 'range';
  input.min = String(def.min);
  input.max = String(def.max);
  input.step = String(def.step);
  input.value = String(rigTunerReadValue(def));
  const out = document.createElement('output');
  out.textContent = rigTunerFormat(def, Number(input.value));
  input.addEventListener('input', () => {
    const value = Number(input.value);
    out.textContent = rigTunerFormat(def, value);
    rigTunerWriteValue(def, value);
  });
  row.append(name, input, out);
  rigTuner.sliders.appendChild(row);
}

function rigTunerRenderSliders() {
  if (!rigTuner.sliders) return;
  rigTuner.sliders.innerHTML = '';
  rigTunerAddSlider({ prop: '__baseScale', label: 'Base', min: 0.5, max: 1.6, step: 0.01, digits: 2 });
  for (const def of RIG_TUNER_SLIDERS) rigTunerAddSlider(def);
}

function rigTunerPopulate() {
  if (rigTuner.skinSelect) {
    rigTuner.skinSelect.innerHTML = '';
    for (const id of AVATAR_SKIN_IDS) {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = AVATAR_SKINS[id].name;
      rigTuner.skinSelect.appendChild(opt);
    }
    rigTuner.skinSelect.value = rigTunerCurrentSkinId();
  }
  if (rigTuner.partSelect) {
    rigTuner.partSelect.innerHTML = '';
    for (const key of AVATAR_PART_KEYS) {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = AVATAR_PART_LABELS[key] || key;
      rigTuner.partSelect.appendChild(opt);
    }
    rigTuner.partSelect.value = rigTuner.partKey;
  }
}

function rigTunerToggle(force) {
  const next = typeof force === 'boolean' ? force : !rigTuner.visible;
  rigTuner.visible = next;
  rigTuner.panel?.classList.toggle('hidden', !next);
  rigTuner.toggle?.classList.toggle('active', next);
  if (next) {
    const current = game.player?.avatar?.rig;
    if (getAvatarSkin(current)) rigTuner.skinId = current;
    rigTunerPopulate();
    rigTunerRenderSliders();
    rigTunerSetStatus('Live tuning. F2 closes.');
  }
}

async function rigTunerCopyJson() {
  const cfg = exportRigConfig(rigTunerCurrentSkinId());
  if (!cfg) {
    rigTunerSetStatus('Nothing to copy.', false);
    return;
  }
  const text = JSON.stringify(cfg, null, 2);
  let copied = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      copied = true;
    }
  } catch {
    copied = false;
  }
  if (!copied) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { copied = document.execCommand('copy'); } catch { copied = false; }
    ta.remove();
  }
  rigTunerSetStatus(copied ? 'Rig JSON copied to clipboard.' : 'Copy blocked by the browser.', copied);
}

function drawRigTunerPreview(elapsed) {
  if (!rigTuner.visible || !rigTuner.preview) return;
  const skinId = rigTunerCurrentSkinId();
  drawHiDpi(rigTuner.preview, 150, 170, (g) => {
    g.translate(75, 142);
    g.scale(1.55, 1.55);
    drawCommandoFigure(g, {
      x: 0,
      y: 0,
      aimAngle: -0.35,
      grounded: true,
      elapsed,
      avatar: { ...profile.avatar, rig: skinId },
      weaponId: 'uzi',
    });
  });
}

rigTuner.toggle?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  rigTunerToggle();
});
rigTuner.close?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  rigTunerToggle(false);
});
rigTuner.skinSelect?.addEventListener('change', () => {
  rigTunerApplySkin(rigTuner.skinSelect.value);
});
rigTuner.partSelect?.addEventListener('change', () => {
  rigTuner.partKey = rigTuner.partSelect.value;
  rigTunerRenderSliders();
});
document.getElementById('rigTunerResetPart')?.addEventListener('click', () => {
  resetRigPartOverride(rigTunerCurrentSkinId(), rigTuner.partKey);
  saveRigOverrides();
  rigTunerRenderSliders();
  rigTunerSetStatus('Part reset.');
});
document.getElementById('rigTunerResetSkin')?.addEventListener('click', () => {
  resetRigSkinOverride(rigTunerCurrentSkinId());
  saveRigOverrides();
  rigTunerRenderSliders();
  rigTunerSetStatus('Skin reset.');
});
document.getElementById('rigTunerCopy')?.addEventListener('click', rigTunerCopyJson);
for (const type of ['pointerdown', 'mousedown', 'touchstart', 'keydown', 'wheel']) {
  rigTuner.panel?.addEventListener(type, (e) => e.stopPropagation(), { passive: type !== 'keydown' });
}

// ================== BUILD CHOOSE-A-MAP GRID (10 AUTHENTIC MAPS) ==================
const mapGrid = document.getElementById('mapGrid');
MAPS.forEach((m) => {
  const card = document.createElement('button');
  card.className = 'map-card' + (m.id === selectedMapId ? ' active' : '');
  card.type = 'button';

  const prev = document.createElement('canvas');
  prev.width = 360;
  prev.height = 168;
  renderMapThumbnail(prev, m);

  const title = document.createElement('div');
  title.className = 'm-name';
  title.textContent = m.name + (m.gravityFactor < 1 ? ' (Low-G)' : '');
  const desc = document.createElement('div');
  desc.className = 'm-desc';
  desc.textContent = m.description;

  card.append(prev, title, desc);
  card.addEventListener('click', () => {
    selectedMapId = m.id;
    document.querySelectorAll('.map-card').forEach((el) => el.classList.remove('active'));
    card.classList.add('active');
  });
  mapGrid.appendChild(card);
});

function wireSeg(id, cb) {
  const el = document.getElementById(id);
  el.querySelectorAll('button').forEach((b) => {
    b.addEventListener('click', () => {
      el.querySelectorAll('button').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      cb(b.dataset.val);
    });
  });
}

wireSeg('modeSeg', (v) => {
  selectedMode = v;
  document.getElementById('botCountField').classList.toggle('hidden', v === 'survival');
  if (v === 'survival') {
    const survIdx = MAPS.findIndex((m) => m.id === 'survival');
    const survCard = survIdx >= 0 ? mapGrid.children[survIdx] : null;
    if (survCard) survCard.click();
  }
});
wireSeg('diffSeg', (v) => { selectedDiff = v; });
wireSeg('ctrlSeg', (v) => {
  selectedCtrl = v;
  game.setControlMode(v);
  syncTouchVisibility();
});

const botCountInput = document.getElementById('botCountInput');
botCountInput.addEventListener('input', () => {
  document.getElementById('botCountLabel').textContent = botCountInput.value;
});

starterSelect.addEventListener('change', () => {
  profile.starter = starterSelect.value;
  saveProfile();
  syncHomeRankCard();
});

function syncTouchVisibility() {
  const showTouch = game.useTouchControls && game.state === 'playing';
  touchActions.classList.toggle('hidden', !showTouch);
  pcBottomBar.classList.toggle('hidden', game.useTouchControls || game.state !== 'playing');
  document.getElementById('btnCtrlMode').textContent = game.useTouchControls ? '📱' : '🖱';
}

function syncModButtons() {
  document.querySelectorAll('.mod-btn').forEach((btn) => {
    const key = btn.dataset.mod;
    btn.classList.toggle('active', Boolean(profile.mods[key]));
  });
}

document.querySelectorAll('.mod-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.ensureContext();
    sfx.playUiClick();
    const key = btn.dataset.mod;
    profile.mods[key] = !profile.mods[key];
    saveProfile();
    syncModButtons();
    if (game.state === 'playing' || game.state === 'paused') {
      game.setMods(profile.mods);
    }
  });
});
syncModButtons();

menuOverlay.addEventListener('pointerdown', () => {
  sfx.ensureContext();
  if (game.state === 'menu') sfx.setMenuMusic(true);
});

function launchGame() {
  sfx.ensureContext();
  sfx.setMenuMusic(false);
  sfx.setBattleMusic(true);
  enterLandscapeFullscreen();
  menuOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  endOverlay.classList.add('hidden');
  creditsOverlay.classList.add('hidden');
  document.getElementById('chatDrawer')?.classList.add('hidden');
  hud.classList.remove('hidden');
  lastHudWpnKey = '';
  lastHudNadeKey = '';
  game.input.touchCrouch = false;
  const tcBtn = document.getElementById('tCrouch');
  if (tcBtn) tcBtn.classList.remove('active');

  game.setControlMode(selectedCtrl);
  game.startMatch({
    mapId: selectedMapId,
    mode: selectedMode,
    difficulty: selectedDiff,
    botCount: Number(botCountInput.value),
    starterWeapon: starterSelect.value,
    avatar: { ...profile.avatar },
    playerName: profile.name || 'Commando',
    mods: { ...profile.mods },
  });
  syncTouchVisibility();
}

// Home Buttons & Navigation
document.getElementById('btnQuickPlay').addEventListener('click', () => {
  selectedMode = 'deathmatch';
  const dmMaps = MAPS.filter((m) => m.id !== 'survival');
  selectedMapId = dmMaps[Math.floor(Math.random() * dmMaps.length)].id;
  launchGame();
});
document.getElementById('btnSoloPlay').addEventListener('click', () => showScreen('play'));
document.getElementById('btnSurvivalMode').addEventListener('click', () => {
  selectedMode = 'survival';
  selectedMapId = 'survival';
  launchGame();
});
const multiNameInput = document.getElementById('multiNameInput');
if (multiNameInput) {
  multiNameInput.value = profile.name || 'Commando';
  multiNameInput.addEventListener('input', () => {
    profile.name = multiNameInput.value.slice(0, 14) || 'Commando';
    avatarNameInput.value = profile.name;
    saveProfile();
    syncHomeRankCard();
    roomNet.updateProfile({ name: profile.name, avatar: { ...profile.avatar } });
  });
}

const syncMicButtons = (isLive) => {
  const bHud = document.getElementById('btnMic');
  const bMul = document.getElementById('btnMultiMic');
  if (bHud) {
    bHud.classList.toggle('live', isLive);
    bHud.textContent = isLive ? '🎙' : '🎤';
  }
  if (bMul) {
    bMul.classList.toggle('live', isLive);
    bMul.textContent = isLive ? '🎙 Mic LIVE' : '🎤 Mic OFF';
  }
};

const handleToggleMic = async () => {
  try {
    const active = await roomNet.toggleMic();
    syncMicButtons(active);
  } catch (err) {
    setMultiStatus(err.message || 'Allow Microphone access to use Voice Chat', 'err');
  }
};
document.getElementById('btnMic')?.addEventListener('click', handleToggleMic);
document.getElementById('btnMultiMic')?.addEventListener('click', handleToggleMic);

document.getElementById('btnOpenAvatar').addEventListener('click', () => showScreen('avatar'));
document.getElementById('homeRankCard').addEventListener('click', () => showScreen('avatar'));
document.getElementById('heroClickArea').addEventListener('click', () => showScreen('avatar'));
document.getElementById('btnOpenArsenal').addEventListener('click', () => showScreen('arsenal'));
document.getElementById('btnOpenMulti').addEventListener('click', () => {
  if (multiNameInput) multiNameInput.value = profile.name || 'Commando';
  showScreen('multi');
});
document.getElementById('btnPlayBack').addEventListener('click', () => showScreen('home'));
document.getElementById('btnArsenalBack').addEventListener('click', () => showScreen('home'));
document.getElementById('btnMultiBack').addEventListener('click', () => showScreen('home'));

// ================== ONLINE SERVER & LAN / WI-FI ROOM HUB ==================
const multiMapSelect = document.getElementById('multiMapSelect');
const multiWeaponSelect = document.getElementById('multiWeaponSelect');
const multiStatusBox = document.getElementById('multiStatusBox');
const multiRosterList = document.getElementById('multiRosterList');
const multiPlayerCount = document.getElementById('multiPlayerCount');
const btnMultiStart = document.getElementById('btnMultiStart');
const btnMultiLeave = document.getElementById('btnMultiLeave');

MAPS.filter((m) => m.id !== 'survival').forEach((m) => {
  const opt = document.createElement('option');
  opt.value = m.id;
  opt.textContent = `${m.name} (${m.theme})`;
  multiMapSelect.appendChild(opt);
});

function setMultiStatus(msg, kind = 'info') {
  multiStatusBox.textContent = msg;
  multiStatusBox.className = `multi-status ${kind === 'ok' ? 'ok' : kind === 'wait' ? 'wait' : kind === 'err' ? 'err' : ''}`;
}

function launchMultiplayerFromCfg(cfg, isHost) {
  sfx.ensureContext();
  sfx.setMenuMusic(false);
  sfx.setBattleMusic(true);
  enterLandscapeFullscreen();
  menuOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  endOverlay.classList.add('hidden');
  creditsOverlay.classList.add('hidden');
  document.getElementById('chatDrawer')?.classList.add('hidden');
  hud.classList.remove('hidden');
  lastHudWpnKey = '';
  lastHudNadeKey = '';
  game.input.touchCrouch = false;
  const tcBtn = document.getElementById('tCrouch');
  if (tcBtn) tcBtn.classList.remove('active');

  game.setControlMode(selectedCtrl);
  game.startMultiplayerMatch({
    mapId: cfg.mapId || multiMapSelect.value,
    mode: 'deathmatch',
    players: cfg.players,
    starterWeapon: cfg.starterWeapon || multiWeaponSelect.value,
    mods: { ...profile.mods },
    isHost,
    localPeerId: roomNet.localPeerId,
    net: roomNet,
  });
  syncTouchVisibility();
}

const roomNet = new RoomNetwork({
  onStatus: (msg, st) => setMultiStatus(msg, st),
  onRosterChange: (roster, cfg) => {
    multiPlayerCount.textContent = String(roster.length);
    multiRosterList.innerHTML = roster.map((r) => `
      <div class="roster-row">
        <span class="roster-who"><img class="roster-portrait" src="${portraitSrc(portraitForName(r.name))}" alt="" /><span>${r.isHost ? '👑 ' : ''}${escapeHtml(r.name)}</span></span>
        <span class="roster-via">${escapeHtml(r.via || 'READY')}</span>
      </div>
    `).join('');
    btnMultiLeave.classList.toggle('hidden', !roomNet.role);
    btnMultiStart.disabled = roomNet.role === 'client';
    if (roomNet.role === 'client' && cfg) {
      if (cfg.mapId) multiMapSelect.value = cfg.mapId;
      if (cfg.starterWeapon) multiWeaponSelect.value = cfg.starterWeapon;
      btnMultiStart.textContent = '⏳ WAITING FOR HOST...';
    } else {
      btnMultiStart.textContent = '⚔ START PVP MATCH ▶';
    }
  },
  onMatchStart: (cfg) => {
    launchMultiplayerFromCfg(cfg, false);
  },
  onSnapshot: (snap) => game.applySnapshot(snap),
  onPeerInput: (peerId, inp) => game.setRemoteInput(peerId, inp),
  onAudioCue: (cue) => game.playRemoteAudioCue(cue),
  onChatMessage: (msg) => pushChatMessage(msg.name, msg.text, msg.peerId),
});
roomNet.emitRoster();

document.querySelectorAll('#multiTabs button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#multiTabs button').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const netTab = btn.dataset.net;
    document.getElementById('netTabOnline').classList.toggle('hidden', netTab !== 'online');
    document.getElementById('netTabLan').classList.toggle('hidden', netTab !== 'lan');
  });
});

function currentRoomProfile() {
  return { name: profile.name || 'Commando', avatar: { ...profile.avatar } };
}
function currentRoomCfg() {
  return { mapId: multiMapSelect.value, mode: 'deathmatch', starterWeapon: multiWeaponSelect.value };
}

multiMapSelect.addEventListener('change', () => roomNet.updateConfig(currentRoomCfg()));
multiWeaponSelect.addEventListener('change', () => roomNet.updateConfig(currentRoomCfg()));

const copyTextBtn = async (text, btn) => {
  try {
    await navigator.clipboard.writeText(text);
    const old = btn.textContent;
    btn.textContent = '✔ Copied';
    setTimeout(() => { btn.textContent = old; }, 1200);
  } catch {
    setMultiStatus('Copy manually from the box above', 'wait');
  }
};

document.getElementById('btnOnlineHost').addEventListener('click', async () => {
  try {
    const code = document.getElementById('onlineHostCode').value || randomRoomCode();
    document.getElementById('onlineHostCode').value = code;
    const finalCode = await roomNet.hostOnlineRoom(code, currentRoomProfile(), currentRoomCfg());
    document.getElementById('onlineCodeVal').textContent = finalCode;
    document.getElementById('onlineCodeWrap').classList.remove('hidden');
  } catch (err) {
    setMultiStatus(err.message || 'Online Host Error', 'err');
  }
});

document.getElementById('btnCopyOnlineCode').addEventListener('click', (e) => {
  copyTextBtn(document.getElementById('onlineCodeVal').textContent, e.currentTarget);
});

document.getElementById('btnOnlineJoin').addEventListener('click', async () => {
  try {
    const code = document.getElementById('onlineJoinCode').value;
    await roomNet.joinOnlineRoom(code, currentRoomProfile());
  } catch (err) {
    setMultiStatus(err.message || 'Failed to join Online Room', 'err');
  }
});

document.getElementById('btnLanHost').addEventListener('click', async () => {
  try {
    const invite = await roomNet.hostLanDirect(currentRoomProfile(), currentRoomCfg());
    const out = document.getElementById('lanInviteOut');
    out.value = invite;
    out.classList.remove('hidden');
    document.getElementById('btnCopyLanInvite').classList.remove('hidden');
    document.getElementById('lanReplyHostRow').classList.remove('hidden');
  } catch (err) {
    setMultiStatus(err.message || 'LAN Host Error', 'err');
  }
});

document.getElementById('btnCopyLanInvite').addEventListener('click', (e) => {
  copyTextBtn(document.getElementById('lanInviteOut').value, e.currentTarget);
});

document.getElementById('btnLanAccept').addEventListener('click', async () => {
  try {
    await roomNet.acceptLanReply(document.getElementById('lanReplyIn').value);
  } catch (err) {
    setMultiStatus(err.message || 'Invalid Reply Code', 'err');
  }
});

document.getElementById('btnLanJoin').addEventListener('click', async () => {
  try {
    const reply = await roomNet.joinLanDirect(document.getElementById('lanInviteIn').value, currentRoomProfile());
    document.getElementById('lanReplyOut').value = reply;
    document.getElementById('lanReplyJoinRow').classList.remove('hidden');
  } catch (err) {
    setMultiStatus(err.message || 'Invalid LAN Invite Code', 'err');
  }
});

document.getElementById('btnCopyLanReply').addEventListener('click', (e) => {
  copyTextBtn(document.getElementById('lanReplyOut').value, e.currentTarget);
});

document.getElementById('btnLanWsHost').addEventListener('click', async () => {
  try {
    await roomNet.connectLanRelay(
      document.getElementById('lanWsUrl').value.trim(),
      'host',
      document.getElementById('lanWsRoom').value.trim(),
      currentRoomProfile(),
      currentRoomCfg()
    );
  } catch (err) {
    setMultiStatus(err.message || 'LAN Relay Host Error', 'err');
  }
});

document.getElementById('btnLanWsJoin').addEventListener('click', async () => {
  try {
    await roomNet.connectLanRelay(
      document.getElementById('lanWsUrl').value.trim(),
      'client',
      document.getElementById('lanWsRoom').value.trim(),
      currentRoomProfile()
    );
  } catch (err) {
    setMultiStatus(err.message || 'LAN Relay Join Error', 'err');
  }
});

btnMultiLeave.addEventListener('click', () => {
  roomNet.disconnect();
  setMultiStatus('Disconnected from room.', 'info');
  roomNet.emitRoster();
});

btnMultiStart.addEventListener('click', () => {
  if (roomNet.role === 'client') return;
  const roster = roomNet.getRoster();
  if (roster.length < 2) {
    setMultiStatus('Wait for at least 1 friend to join the room first!', 'wait');
    return;
  }
  const cfg = {
    ...currentRoomCfg(),
    players: roster,
  };
  roomNet.broadcastStartMatch(cfg);
  launchMultiplayerFromCfg(cfg, true);
});

document.getElementById('btnDeploy').addEventListener('click', launchGame);
document.getElementById('btnPlayAgain').addEventListener('click', launchGame);
document.getElementById('btnRestart').addEventListener('click', launchGame);
document.getElementById('btnLobbyFs').addEventListener('click', enterLandscapeFullscreen);
document.getElementById('btnFullscreen').addEventListener('click', enterLandscapeFullscreen);

document.getElementById('btnHelp').addEventListener('click', () => helpOverlay.classList.remove('hidden'));
document.getElementById('btnCloseHelp').addEventListener('click', () => helpOverlay.classList.add('hidden'));
document.getElementById('btnCredits').addEventListener('click', () => creditsOverlay.classList.remove('hidden'));
document.getElementById('btnCloseCredits').addEventListener('click', () => creditsOverlay.classList.add('hidden'));

const installOverlay = document.getElementById('installOverlay');
let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
});
document.getElementById('btnInstallApp').addEventListener('click', async () => {
  sfx.ensureContext();
  sfx.playUiClick();
  if (deferredInstallPrompt) {
    try {
      await deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
    } catch { /* ignore */ }
    deferredInstallPrompt = null;
  } else {
    installOverlay.classList.remove('hidden');
  }
});
document.getElementById('btnCloseInstall').addEventListener('click', () => installOverlay.classList.add('hidden'));

const isApkOrigin = typeof location !== 'undefined' && location.hostname === 'doodlearena.local';
if (isApkOrigin) {
  document.getElementById('btnInstallApp')?.classList.add('hidden');
}

if (!isApkOrigin && typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof location !== 'undefined' && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
    reg.update().catch(() => {});
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!sessionStorage.getItem('da_sw_refreshed')) {
      sessionStorage.setItem('da_sw_refreshed', '1');
      location.reload();
    }
  });
}

const settingsOverlay = document.getElementById('settingsOverlay');
const hudCustomizeBar = document.getElementById('hudCustomizeBar');
const secretModOverlay = document.getElementById('secretModOverlay');
let isCustomizingHud = false;
let customizeReturnScreen = 'menu';

function applyHudPrefs() {
  const hp = profile.hudPrefs || DEFAULT_PROFILE.hudPrefs;
  const scale = Number(hp.btnScale) || 1;
  const op = Number(hp.opacity) || 1;
  const leftR = Number(hp.leftStickRadius || hp.stickRadius) || 58;
  const rightR = Number(hp.rightStickRadius || (hp.stickRadius ? hp.stickRadius + 4 : 62)) || 62;
  game.touch.left.maxR = leftR;
  game.touch.right.maxR = rightR;
  game.hudPrefs = {
    opacity: op,
    leftStick: hp.leftStick || null,
    rightStick: hp.rightStick || null,
  };

  // Position draggable Left Move Stick & Right Aim Stick handles
  const w = renderer.viewW || 960;
  const h = renderer.viewH || 540;
  const lx = hp.leftStick ? hp.leftStick.x * w : 96;
  const ly = hp.leftStick ? hp.leftStick.y * h : h - 98;
  const rx = hp.rightStick ? hp.rightStick.x * w : w - 96;
  const ry = hp.rightStick ? hp.rightStick.y * h : h - 98;

  const cLeft = document.getElementById('custLeftStick');
  const cRight = document.getElementById('custRightStick');
  if (cLeft) {
    cLeft.style.width = `${leftR * 2}px`;
    cLeft.style.height = `${leftR * 2}px`;
    cLeft.style.left = `${Math.round(lx - leftR)}px`;
    cLeft.style.top = `${Math.round(ly - leftR)}px`;
  }
  if (cRight) {
    cRight.style.width = `${rightR * 2}px`;
    cRight.style.height = `${rightR * 2}px`;
    cRight.style.left = `${Math.round(rx - rightR)}px`;
    cRight.style.top = `${Math.round(ry - rightR)}px`;
  }

  document.querySelectorAll('#touchActions .t-btn').forEach((btn) => {
    btn.style.opacity = String(op);
    btn.style.transform = btn.id === 'tPickup' ? `translateX(-50%) scale(${scale})` : `scale(${scale})`;
    const saved = hp.buttons && hp.buttons[btn.id];
    if (saved) {
      btn.style.left = `${saved.x}px`;
      btn.style.top = `${saved.y}px`;
      btn.style.right = 'auto';
      btn.style.bottom = 'auto';
      if (btn.id === 'tPickup') btn.style.transform = `scale(${scale})`;
    } else {
      btn.style.left = '';
      btn.style.top = '';
      btn.style.right = '';
      btn.style.bottom = '';
    }
  });

  const sScale = document.getElementById('setBtnScale');
  const sOp = document.getElementById('setHudOpacity');
  const sLeft = document.getElementById('setLeftStickRadius');
  const sRight = document.getElementById('setRightStickRadius');
  const cScale = document.getElementById('custBtnScale');
  const cLeftS = document.getElementById('custLeftRad');
  const cRightS = document.getElementById('custRightRad');
  if (sScale) { sScale.value = scale; document.getElementById('valBtnScale').textContent = `${scale.toFixed(2)}x`; }
  if (sOp) { sOp.value = op; document.getElementById('valHudOpacity').textContent = `${Math.round(op * 100)}%`; }
  if (sLeft) { sLeft.value = leftR; document.getElementById('valLeftStickRadius').textContent = `${leftR}px`; }
  if (sRight) { sRight.value = rightR; document.getElementById('valRightStickRadius').textContent = `${rightR}px`; }
  if (cScale) { cScale.value = scale; document.getElementById('custValBtn').textContent = `${scale.toFixed(2)}x`; }
  if (cLeftS) { cLeftS.value = leftR; document.getElementById('custValLeft').textContent = `${leftR}`; }
  if (cRightS) { cRightS.value = rightR; document.getElementById('custValRight').textContent = `${rightR}`; }
}
applyHudPrefs();

const bindPrefRange = (id, key) => {
  document.getElementById(id)?.addEventListener('input', (e) => {
    profile.hudPrefs[key] = Number(e.target.value);
    saveProfile();
    applyHudPrefs();
  });
};
bindPrefRange('setBtnScale', 'btnScale');
bindPrefRange('custBtnScale', 'btnScale');
bindPrefRange('setHudOpacity', 'opacity');
bindPrefRange('setLeftStickRadius', 'leftStickRadius');
bindPrefRange('custLeftRad', 'leftStickRadius');
bindPrefRange('setRightStickRadius', 'rightStickRadius');
bindPrefRange('custRightRad', 'rightStickRadius');

const openSettings = (from) => {
  customizeReturnScreen = from;
  applyHudPrefs();
  syncCustomMusicLabels();
  settingsOverlay.classList.remove('hidden');
};

function syncCustomMusicLabels() {
  const names = sfx.getCustomTrackNames();
  const menuLbl = document.getElementById('customMenuMusicName');
  const battleLbl = document.getElementById('customBattleMusicName');
  if (menuLbl) menuLbl.textContent = names.menu || 'Default (CC0 EDM)';
  if (battleLbl) battleLbl.textContent = names.battle || 'Default (CC0 Combat)';
}

sfx.loadSavedCustomMusic().then(syncCustomMusicLabels).catch(() => {});

document.getElementById('customMenuMusicInput')?.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (file) {
    await sfx.setCustomMusicFile('menu', file);
    syncCustomMusicLabels();
  }
  e.target.value = '';
});
document.getElementById('customBattleMusicInput')?.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (file) {
    await sfx.setCustomMusicFile('battle', file);
    syncCustomMusicLabels();
  }
  e.target.value = '';
});
document.getElementById('btnClearMenuMusic')?.addEventListener('click', async () => {
  await sfx.clearCustomMusic('menu');
  syncCustomMusicLabels();
});
document.getElementById('btnClearBattleMusic')?.addEventListener('click', async () => {
  await sfx.clearCustomMusic('battle');
  syncCustomMusicLabels();
});
document.getElementById('btnHomeSettings')?.addEventListener('click', () => openSettings('menu'));
document.getElementById('btnPauseSettings')?.addEventListener('click', () => {
  pauseOverlay.classList.add('hidden');
  openSettings('playing');
});
document.getElementById('btnCloseSettings')?.addEventListener('click', () => {
  settingsOverlay.classList.add('hidden');
  if (customizeReturnScreen === 'playing' && game.state === 'paused') {
    pauseOverlay.classList.remove('hidden');
  }
});
document.getElementById('btnResetHudLayout')?.addEventListener('click', () => {
  profile.hudPrefs.buttons = {};
  profile.hudPrefs.leftStick = null;
  profile.hudPrefs.rightStick = null;
  saveProfile();
  applyHudPrefs();
});

function setCustomizeHudMode(active) {
  isCustomizingHud = active;
  game.previewSticks = active;
  hudCustomizeBar.classList.toggle('hidden', !active);
  document.getElementById('custLeftStick')?.classList.toggle('hidden', !active);
  document.getElementById('custRightStick')?.classList.toggle('hidden', !active);
  if (active) {
    settingsOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    menuOverlay.classList.add('hidden');
    hud.classList.remove('hidden');
    touchActions.classList.remove('hidden');
    tPickup.classList.remove('hidden');
    applyHudPrefs();
    document.querySelectorAll('#touchActions .t-btn').forEach((b) => b.classList.add('customizing'));
  } else {
    document.querySelectorAll('#touchActions .t-btn').forEach((b) => b.classList.remove('customizing'));
    if (game.state === 'menu') {
      hud.classList.add('hidden');
      menuOverlay.classList.remove('hidden');
    } else {
      syncTouchVisibility();
      if (game.state === 'paused') pauseOverlay.classList.remove('hidden');
    }
  }
}

document.getElementById('btnStartCustomizeHud')?.addEventListener('click', () => setCustomizeHudMode(true));
document.getElementById('btnCustSave')?.addEventListener('click', () => {
  saveProfile();
  setCustomizeHudMode(false);
});
document.getElementById('btnCustReset')?.addEventListener('click', () => {
  profile.hudPrefs.buttons = {};
  profile.hudPrefs.leftStick = null;
  profile.hudPrefs.rightStick = null;
  saveProfile();
  applyHudPrefs();
});

// Drag & drop HUD touch buttons AND Left/Right Joysticks when Customizing
let dragBtn = null;
let dragKind = null; // 'btn' | 'leftStick' | 'rightStick'
let dragOffX = 0;
let dragOffY = 0;
document.querySelectorAll('#touchActions .t-btn').forEach((btn) => {
  btn.addEventListener('pointerdown', (e) => {
    if (!isCustomizingHud) return;
    e.preventDefault();
    e.stopPropagation();
    dragBtn = btn;
    dragKind = 'btn';
    const pt = toStageCoords(e.clientX, e.clientY);
    dragOffX = pt.x - btn.offsetLeft;
    dragOffY = pt.y - btn.offsetTop;
  });
});
['custLeftStick', 'custRightStick'].forEach((id) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('pointerdown', (e) => {
    if (!isCustomizingHud) return;
    e.preventDefault();
    e.stopPropagation();
    dragBtn = el;
    dragKind = id === 'custLeftStick' ? 'leftStick' : 'rightStick';
    const pt = toStageCoords(e.clientX, e.clientY);
    const r = el.offsetWidth * 0.5;
    dragOffX = pt.x - (el.offsetLeft + r);
    dragOffY = pt.y - (el.offsetTop + r);
  });
});
window.addEventListener('pointermove', (e) => {
  if (!isCustomizingHud || !dragBtn) return;
  const pt = toStageCoords(e.clientX, e.clientY);
  const w = renderer.viewW || 960;
  const h = renderer.viewH || 540;
  if (dragKind === 'btn') {
    const nx = Math.max(8, Math.min(w - 56, Math.round(pt.x - dragOffX)));
    const ny = Math.max(48, Math.min(h - 52, Math.round(pt.y - dragOffY)));
    profile.hudPrefs.buttons[dragBtn.id] = { x: nx, y: ny };
  } else {
    const r = dragBtn.offsetWidth * 0.5;
    const cx = Math.max(r + 6, Math.min(w - r - 6, pt.x - dragOffX));
    const cy = Math.max(r + 48, Math.min(h - r - 6, pt.y - dragOffY));
    profile.hudPrefs[dragKind] = { x: cx / w, y: cy / h };
  }
  applyHudPrefs();
});
window.addEventListener('pointerup', () => {
  dragBtn = null;
  dragKind = null;
});

// ================= SECRET HIDDEN MOD VAULT (5x Tap Logo or Timer) =================
const secretWpnSel = document.getElementById('secretWeaponSelect');
if (secretWpnSel) {
  Object.values(WEAPONS).forEach((w) => {
    const opt = document.createElement('option');
    opt.value = w.id;
    opt.textContent = `${w.name} (${w.category})`;
    secretWpnSel.appendChild(opt);
  });
}

function openSecretModVault() {
  syncModButtons();
  const zBoost = String(profile.mods.zoomBoost || 1);
  document.querySelectorAll('#secretZoomSeg button').forEach((b) => {
    b.classList.toggle('active', b.dataset.zoom === zBoost);
  });
  const tgtSel = document.getElementById('secretTargetSelect');
  if (tgtSel) {
    tgtSel.innerHTML = '<option value="">Custom Name Only</option>';
    for (const s of game.soldiers || []) {
      if (s.isPlayer) continue;
      const opt = document.createElement('option');
      opt.value = String(s.id);
      opt.textContent = `Copy: ${s.name}`;
      tgtSel.appendChild(opt);
    }
  }
  if (game.state === 'playing') game.state = 'paused';
  secretModOverlay.classList.remove('hidden');
}

function bindSecretFiveTap(el) {
  if (!el) return;
  let taps = 0;
  let resetTimer = null;
  el.addEventListener('click', () => {
    taps++;
    if (resetTimer) clearTimeout(resetTimer);
    if (taps >= 5) {
      taps = 0;
      openSecretModVault();
      return;
    }
    resetTimer = setTimeout(() => { taps = 0; }, 2000);
  });
}
bindSecretFiveTap(document.getElementById('secretLogoTrigger'));
bindSecretFiveTap(document.getElementById('modeBadge'));

document.getElementById('btnCloseSecretMod')?.addEventListener('click', () => {
  secretModOverlay.classList.add('hidden');
  if (game.state === 'paused' && pauseOverlay.classList.contains('hidden')) {
    game.state = 'playing';
  }
});

document.querySelectorAll('#secretZoomSeg button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#secretZoomSeg button').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    profile.mods.zoomBoost = Number(btn.dataset.zoom) || 1;
    saveProfile();
    game.setMods(profile.mods);
  });
});

document.getElementById('btnSecretEquipWpn')?.addEventListener('click', () => {
  const id = secretWpnSel.value;
  if (game.player) {
    game.equipCustomWeapon(id);
  } else {
    profile.starter = id;
    saveProfile();
    syncHomeRankCard();
  }
});

document.getElementById('btnSecretApplySpoof')?.addEventListener('click', () => {
  const tgtId = document.getElementById('secretTargetSelect').value;
  const customNm = document.getElementById('secretSpoofName').value.trim();
  const targetSoldier = tgtId ? game.soldiers.find((s) => String(s.id) === tgtId) : null;
  const nextName = customNm || targetSoldier?.name || profile.name;
  const nextAvatar = targetSoldier?.avatar ? { ...targetSoldier.avatar } : null;
  profile.name = nextName.slice(0, 14);
  if (nextAvatar) profile.avatar = nextAvatar;
  avatarNameInput.value = profile.name;
  if (multiNameInput) multiNameInput.value = profile.name;
  saveProfile();
  syncHomeRankCard();
  game.impersonateSoldier(profile.name, nextAvatar);
});

const openPauseMenu = () => {
  if (game.state === 'playing') {
    game.state = 'paused';
    pauseOverlay.classList.remove('hidden');
  }
};
document.getElementById('btnPause').addEventListener('click', openPauseMenu);
document.getElementById('btnResume').addEventListener('click', () => {
  pauseOverlay.classList.add('hidden');
  game.state = 'playing';
});

const toggleMusic = () => {
  sfx.ensureContext();
  const next = !sfx.musicEnabled;
  sfx.setMusicEnabled(next);
  document.getElementById('btnMenuMusic').classList.toggle('off', !next);
  document.getElementById('btnMenuMusic').style.opacity = next ? '1' : '0.45';
  document.getElementById('btnHudMusic').innerHTML = '<img class="hud-ico" src="assets/custom/icons/music.png" alt="" />';
  document.getElementById('btnHudMusic').style.opacity = next ? '1' : '0.5';
};
document.getElementById('btnMenuMusic')?.addEventListener('click', toggleMusic);
document.getElementById('btnHudMusic')?.addEventListener('click', toggleMusic);

// ================= IN-GAME CHAT SYSTEM =================
const chatFeedEl = document.getElementById('chatFeed');
const chatDrawer = document.getElementById('chatDrawer');
const chatInputEl = document.getElementById('chatInput');

function pushChatMessage(name, text, peerId = null) {
  if (!text) return;
  sfx.playChatChime();
  game.showChatBubble(name, text, peerId);
  if (!chatFeedEl) return;
  const line = document.createElement('div');
  line.className = 'chat-msg-line';
  line.innerHTML = `<strong>${escapeHtml(name)}:</strong> ${escapeHtml(text)}`;
  chatFeedEl.appendChild(line);
  while (chatFeedEl.children.length > 4) chatFeedEl.removeChild(chatFeedEl.firstChild);
  setTimeout(() => { line.remove(); }, 5500);
}

function sendPlayerChat(text) {
  const clean = String(text || '').trim().slice(0, 60);
  if (!clean) return;
  const myName = game.player?.name || profile.name || 'Commando';
  pushChatMessage(myName, clean, roomNet.localPeerId);
  if (game.netMode !== 'local') {
    roomNet.sendChat(myName, clean);
  }
  chatDrawer?.classList.add('hidden');
}

document.getElementById('btnHudChat')?.addEventListener('click', (e) => {
  e.stopPropagation();
  chatDrawer?.classList.toggle('hidden');
  if (!chatDrawer?.classList.contains('hidden')) {
    chatInputEl?.focus();
  }
});
document.querySelectorAll('.chat-chip').forEach((chip) => {
  chip.addEventListener('click', () => sendPlayerChat(chip.dataset.msg));
});
document.getElementById('btnChatSend')?.addEventListener('click', () => {
  sendPlayerChat(chatInputEl?.value);
  if (chatInputEl) chatInputEl.value = '';
});
chatInputEl?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    sendPlayerChat(chatInputEl.value);
    chatInputEl.value = '';
  }
});
document.getElementById('btnQuit').addEventListener('click', () => {
  pauseOverlay.classList.add('hidden');
  hud.classList.add('hidden');
  game.state = 'menu';
  if (game.netMode !== 'local') { roomNet.disconnect(); syncMicButtons(false); }
  menuOverlay.classList.remove('hidden');
  sfx.setMenuMusic(true);
  showScreen('home');
});
document.getElementById('btnEndLobby').addEventListener('click', () => {
  endOverlay.classList.add('hidden');
  game.state = 'menu';
  if (game.netMode !== 'local') { roomNet.disconnect(); syncMicButtons(false); }
  menuOverlay.classList.remove('hidden');
  sfx.setMenuMusic(true);
  showScreen('home');
});

const toggleMute = () => {
  const next = !sfx.muted;
  sfx.setMuted(next);
  document.getElementById('btnMute').innerHTML = `<img class="hud-ico" src="assets/custom/icons/${next ? 'mute' : 'sound'}.png" alt="" />`;
  document.getElementById('btnMenuMute').innerHTML = `<img class="mm-tool-ico" src="assets/custom/icons/${next ? 'mute' : 'sound'}.png" alt="" />`;
};
document.getElementById('btnMute').addEventListener('click', toggleMute);
document.getElementById('btnMenuMute').addEventListener('click', toggleMute);

document.getElementById('btnCtrlMode').addEventListener('click', () => {
  const next = game.useTouchControls ? 'pc' : 'touch';
  selectedCtrl = next;
  game.setControlMode(next);
  syncTouchVisibility();
});

// Top HUD Buttons
document.getElementById('btnWeapon').addEventListener('click', () => { game.input.wantSwitch = true; });
document.getElementById('btnReloadTop').addEventListener('click', () => { game.input.wantReload = true; });
document.getElementById('btnNade').addEventListener('click', () => { game.input.wantCycleNade = true; });
document.getElementById('btnZoom').addEventListener('click', () => { game.input.wantZoom = true; });
pickupPrompt.addEventListener('click', () => { game.input.wantPickup = true; });

const bindTouchBtn = (id, fn) => {
  const el = document.getElementById(id);
  if (!el) return;
  let lastTouchTs = 0;
  el.addEventListener('touchstart', (e) => {
    if (isCustomizingHud) return;
    lastTouchTs = Date.now();
    e.preventDefault();
    e.stopPropagation();
    sfx.ensureContext();
    fn();
  }, { passive: false });
  el.addEventListener('click', (e) => {
    if (isCustomizingHud) return;
    if (Date.now() - lastTouchTs < 480) return;
    e.stopPropagation();
    fn();
  });
};
bindTouchBtn('tPickup', () => { game.input.wantPickup = true; });
bindTouchBtn('tZoom', () => { game.input.wantZoom = true; });
bindTouchBtn('tReload', () => { game.input.wantReload = true; });
bindTouchBtn('tSwap', () => { game.input.wantSwitch = true; });
bindTouchBtn('tCycleNade', () => { game.input.wantCycleNade = true; });
bindTouchBtn('tNade', () => { game.input.wantGrenade = true; });
bindTouchBtn('tMelee', () => { game.input.wantMelee = true; });
const tCrouchBtn = document.getElementById('tCrouch');
if (tCrouchBtn) {
  let lastCrouchTs = 0;
  const toggleTouchCrouch = () => {
    game.input.touchCrouch = !game.input.touchCrouch;
    tCrouchBtn.classList.toggle('active', game.input.touchCrouch);
  };
  tCrouchBtn.addEventListener('touchstart', (e) => {
    if (isCustomizingHud) return;
    lastCrouchTs = Date.now();
    e.preventDefault();
    e.stopPropagation();
    toggleTouchCrouch();
  }, { passive: false });
  tCrouchBtn.addEventListener('click', (e) => {
    if (isCustomizingHud) return;
    if (Date.now() - lastCrouchTs < 480) return;
    e.stopPropagation();
    toggleTouchCrouch();
  });
}

// Keyboard & Mouse
window.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (e.code === 'F2') {
    e.preventDefault();
    rigTunerToggle();
    return;
  }
  game.input.keys.add(e.code);
  if (e.code === 'KeyE') game.input.wantPickup = true;
  if (e.code === 'KeyQ') game.input.wantSwitch = true;
  if (e.code === 'KeyR') game.input.wantReload = true;
  if (e.code === 'KeyF') game.input.wantMelee = true;
  if (e.code === 'KeyG') game.input.wantGrenade = true;
  if (e.code === 'KeyC' || e.code === 'Tab') {
    e.preventDefault();
    game.input.wantCycleNade = true;
  }
  if (e.code === 'KeyZ') game.input.wantZoom = true;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (game.state === 'playing') {
      game.state = 'paused';
      pauseOverlay.classList.remove('hidden');
    } else if (game.state === 'paused') {
      pauseOverlay.classList.add('hidden');
      game.state = 'playing';
    }
  }
});

window.addEventListener('keyup', (e) => {
  game.input.keys.delete(e.code);
});

canvas.addEventListener('mousemove', (e) => {
  const pt = toStageCoords(e.clientX, e.clientY);
  game.input.mouseX = pt.x;
  game.input.mouseY = pt.y;
});

canvas.addEventListener('mousedown', (e) => {
  sfx.ensureContext();
  const pt = toStageCoords(e.clientX, e.clientY);
  game.input.mouseX = pt.x;
  game.input.mouseY = pt.y;
  if (e.button === 0) game.input.mouseDown = true;
  if (e.button === 2) game.input.rightMouseDown = true;
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) game.input.mouseDown = false;
  if (e.button === 2) game.input.rightMouseDown = false;
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', () => {
  if (game.state === 'playing') game.input.wantZoom = true;
}, { passive: true });

// Dual Virtual Joystick Touch Handler (Landscape-aware)
canvas.addEventListener('touchstart', (e) => {
  if (game.state !== 'playing') return;
  sfx.ensureContext();
  if (selectedCtrl === 'auto' && !game.useTouchControls) {
    game.setControlMode('touch');
    syncTouchVisibility();
  }
  e.preventDefault();
  const w = renderer.viewW || 960;
  const h = renderer.viewH || 540;
  const lx = game.hudPrefs?.leftStick ? game.hudPrefs.leftStick.x * w : 96;
  const ly = game.hudPrefs?.leftStick ? game.hudPrefs.leftStick.y * h : h - 98;
  const rx = game.hudPrefs?.rightStick ? game.hudPrefs.rightStick.x * w : w - 96;
  const ry = game.hudPrefs?.rightStick ? game.hudPrefs.rightStick.y * h : h - 98;
  for (const t of e.changedTouches) {
    const pt = toStageCoords(t.clientX, t.clientY);
    const dL = Math.hypot(pt.x - lx, pt.y - ly);
    const dR = Math.hypot(pt.x - rx, pt.y - ry);
    const pickLeft = dL <= dR;
    if (pickLeft && !game.touch.left.active) {
      const L = game.touch.left;
      L.id = t.identifier;
      L.active = true;
      L.baseX = pt.x;
      L.baseY = pt.y;
      L.curX = pt.x;
      L.curY = pt.y;
      L.dx = 0;
      L.dy = 0;
    } else if (!pickLeft && !game.touch.right.active) {
      const R = game.touch.right;
      R.id = t.identifier;
      R.active = true;
      R.baseX = pt.x;
      R.baseY = pt.y;
      R.curX = pt.x;
      R.curY = pt.y;
      R.dx = 0;
      R.dy = 0;
    }
  }
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
  if (game.state !== 'playing') return;
  e.preventDefault();
  for (const t of e.changedTouches) {
    const pt = toStageCoords(t.clientX, t.clientY);
    for (const st of [game.touch.left, game.touch.right]) {
      if (st.active && st.id === t.identifier) {
        const vx = pt.x - st.baseX;
        const vy = pt.y - st.baseY;
        const dist = Math.hypot(vx, vy);
        const clamped = Math.min(dist, st.maxR);
        const ang = Math.atan2(vy, vx);
        st.curX = st.baseX + Math.cos(ang) * clamped;
        st.curY = st.baseY + Math.sin(ang) * clamped;
        st.dx = (st.curX - st.baseX) / st.maxR;
        st.dy = (st.curY - st.baseY) / st.maxR;
      }
    }
  }
}, { passive: false });

const endTouch = (e) => {
  for (const t of e.changedTouches) {
    for (const st of [game.touch.left, game.touch.right]) {
      if (st.active && st.id === t.identifier) {
        st.active = false;
        st.id = null;
        st.dx = 0;
        st.dy = 0;
      }
    }
  }
};
window.addEventListener('touchend', endTouch);
window.addEventListener('touchcancel', endTouch);

// Main 60fps loop
let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (game.state === 'menu') {
    game.elapsed += dt;
    renderLobbyPreviews(game.elapsed);
  } else {
    game.step(dt);
  }
  renderer.render(game);
  drawRigTunerPreview(game.elapsed);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

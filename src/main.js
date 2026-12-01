import { MAPS } from './data/gameData.js';
import { sfx } from './audio/sfx.js';
import { drawDetailedGrenade, drawDetailedWeapon } from './engine/weaponArt.js';
import { drawCommandoFigure, GameRenderer, SUIT_PRESETS } from './engine/renderer.js';
import { GameEngine } from './engine/game.js';

const stageEl = document.getElementById('stage');
const canvas = document.getElementById('gameCanvas');
const renderer = new GameRenderer(canvas);

// DOM references
const hud = document.getElementById('hud');
const hpBar = document.getElementById('hpBar');
const hpVal = document.getElementById('hpVal');
const fuelBar = document.getElementById('fuelBar');
const fuelVal = document.getElementById('fuelVal');
const scoreBadge = document.getElementById('scoreBadge');
const modeBadge = document.getElementById('modeBadge');
const killFeedEl = document.getElementById('killFeed');
const leaderboardEl = document.getElementById('leaderboard');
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

const avatarPreviewCanvas = document.getElementById('avatarPreviewCanvas');
const lobbyWeaponCanvas = document.getElementById('lobbyWeaponCanvas');
const starterSelect = document.getElementById('starterSelect');

// Customizer Options
const SUIT_KEYS = ['olive', 'desert', 'arctic', 'shadow', 'crimson'];
const HAT_OPTIONS = [
  { id: 'helmet', label: 'M1 Helmet' },
  { id: 'beret', label: 'Red Beret' },
  { id: 'bandana', label: 'Bandana' },
  { id: 'nvg', label: 'NVG Ops' },
  { id: 'cap', label: 'Field Cap' },
];
const EYE_OPTIONS = [
  { id: 'aviators', label: 'Aviators' },
  { id: 'visor', label: 'Cyber Visor' },
  { id: 'scouter', label: 'Scouter' },
  { id: 'eyes', label: 'Classic' },
];
const BEARD_OPTIONS = [
  { id: 'stubble', label: 'Stubble' },
  { id: 'beard', label: 'Full Beard' },
  { id: 'mustache', label: 'Stache' },
  { id: 'none', label: 'Clean' },
];

const avatarState = { suitIdx: 0, hatIdx: 0, eyeIdx: 0, beardIdx: 0 };
function getSelectedAvatar() {
  return {
    suit: SUIT_KEYS[avatarState.suitIdx],
    hat: HAT_OPTIONS[avatarState.hatIdx].id,
    eyewear: EYE_OPTIONS[avatarState.eyeIdx].id,
    beard: BEARD_OPTIONS[avatarState.beardIdx].id,
  };
}

function updateAvatarLabels() {
  const suitId = SUIT_KEYS[avatarState.suitIdx];
  document.getElementById('lblSuit').textContent = SUIT_PRESETS[suitId]?.name || suitId;
  document.getElementById('lblHat').textContent = HAT_OPTIONS[avatarState.hatIdx].label;
  document.getElementById('lblEye').textContent = EYE_OPTIONS[avatarState.eyeIdx].label;
  document.getElementById('lblBeard').textContent = BEARD_OPTIONS[avatarState.beardIdx].label;
}

document.querySelectorAll('.cyc-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const part = btn.dataset.part;
    if (part === 'suit') avatarState.suitIdx = (avatarState.suitIdx + 1) % SUIT_KEYS.length;
    if (part === 'hat') avatarState.hatIdx = (avatarState.hatIdx + 1) % HAT_OPTIONS.length;
    if (part === 'eyewear') avatarState.eyeIdx = (avatarState.eyeIdx + 1) % EYE_OPTIONS.length;
    if (part === 'beard') avatarState.beardIdx = (avatarState.beardIdx + 1) % BEARD_OPTIONS.length;
    updateAvatarLabels();
  });
});
updateAvatarLabels();

function renderLobbyPreviews(elapsed) {
  const starterId = starterSelect.value;

  // Live animated Commando preview
  const avCtx = avatarPreviewCanvas.getContext('2d');
  avCtx.clearRect(0, 0, avatarPreviewCanvas.width, avatarPreviewCanvas.height);
  avCtx.save();
  avCtx.translate(92, 84);
  avCtx.scale(1.62, 1.62);
  drawCommandoFigure(avCtx, {
    x: 0,
    y: 0,
    aimAngle: Math.sin(elapsed * 2.1) * 0.14 - 0.06,
    vx: 0,
    grounded: true,
    crouching: false,
    jetActive: false,
    fuel: 100,
    maxFuel: 100,
    elapsed,
    avatar: getSelectedAvatar(),
    weaponId: starterId,
    dualId: null,
    muzzleFlash: 0,
  });
  avCtx.restore();

  // Selected Starter Weapon icon
  const lwCtx = lobbyWeaponCanvas.getContext('2d');
  lwCtx.clearRect(0, 0, lobbyWeaponCanvas.width, lobbyWeaponCanvas.height);
  drawDetailedWeapon(lwCtx, starterId, {
    ox: 18,
    oy: 15,
    angle: 0,
    facing: 1,
    scale: 1.05,
    spinPhase: elapsed,
  });
}

let lastHudWpnKey = '';
let lastHudNadeKey = '';
function renderHudIcons(info) {
  const wpnKey = `${info.weaponId}|${info.dualWeaponId || ''}`;
  if (wpnKey !== lastHudWpnKey) {
    lastHudWpnKey = wpnKey;
    const ctx = hudWeaponCanvas.getContext('2d');
    ctx.clearRect(0, 0, hudWeaponCanvas.width, hudWeaponCanvas.height);
    if (info.dualWeaponId) {
      drawDetailedWeapon(ctx, info.dualWeaponId, { ox: 12, oy: 12, angle: -0.06, scale: 0.78 });
      drawDetailedWeapon(ctx, info.weaponId, { ox: 24, oy: 18, angle: 0.04, scale: 0.82 });
    } else {
      drawDetailedWeapon(ctx, info.weaponId, { ox: 14, oy: 16, angle: 0, scale: 0.88 });
    }
  }

  const nKey = `${info.grenadeType}`;
  if (nKey !== lastHudNadeKey) {
    lastHudNadeKey = nKey;
    const nCtx = hudNadeCanvas.getContext('2d');
    nCtx.clearRect(0, 0, hudNadeCanvas.width, hudNadeCanvas.height);
    drawDetailedGrenade(nCtx, info.grenadeType, 13, 14, -0.15, 0, 0, 1.02);
  }
}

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
  renderer.viewW = isRotatedLandscape ? vh : vw;
  renderer.viewH = isRotatedLandscape ? vw : vh;
}

function toStageCoords(clientX, clientY) {
  if (!isRotatedLandscape) {
    return { x: clientX, y: clientY };
  }
  return {
    x: clientY,
    y: window.innerWidth - clientX,
  };
}

async function enterLandscapeFullscreen() {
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

window.addEventListener('resize', syncLandscapeStage);
window.addEventListener('orientationchange', syncLandscapeStage);
syncLandscapeStage();

function updateHud(info) {
  hpBar.style.width = `${Math.max(0, Math.min(100, (info.hp / info.maxHp) * 100))}%`;
  hpVal.textContent = info.hp;
  fuelBar.style.width = `${Math.max(0, Math.min(100, (info.fuel / info.maxFuel) * 100))}%`;
  fuelVal.textContent = info.fuel;

  scoreBadge.textContent = `K: ${info.kills} / D: ${info.deaths}`;
  if (info.mode === 'survival') {
    modeBadge.textContent = `W${info.wave} (${info.waveLeft})`;
  } else {
    const mins = Math.floor(info.timeLeft / 60);
    const secs = String(info.timeLeft % 60).padStart(2, '0');
    modeBadge.textContent = `${mins}:${secs}`;
  }

  weaponNameEl.textContent = info.weaponName;
  if (info.reloading) {
    ammoValEl.textContent = 'RELOAD...';
    reloadBarWrap.classList.remove('hidden');
    reloadBarFill.style.width = `${Math.round((info.reloadProgress || 0) * 100)}%`;
  } else {
    reloadBarWrap.classList.add('hidden');
    if (info.ammoCapacity > 0) {
      ammoValEl.textContent = `${info.ammo}/${info.reserve}`;
    } else {
      ammoValEl.textContent = 'MELEE';
    }
  }

  renderHudIcons(info);

  nadeValEl.textContent = `${info.grenadeName} x${info.grenadeCount}`;
  zoomValEl.textContent = `${info.zoomLabel}x`;
  zoomValTouchEl.textContent = `${info.zoomLabel}x`;

  if (info.streakBanner) {
    streakBanner.textContent = info.streakBanner;
    streakBanner.classList.remove('hidden');
  } else {
    streakBanner.classList.add('hidden');
  }

  if (!info.alive) {
    centerBanner.textContent = `RESPAWNING IN ${info.respawnTimer}...`;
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
    tPickup.textContent = `GET ${info.nearPickup.toUpperCase()}`;
  } else {
    pickupPrompt.classList.add('hidden');
    tPickup.classList.add('hidden');
  }

  killFeedEl.innerHTML = info.killFeed
    .map((k) => `<div class="kill-item">${escapeHtml(k.text)}</div>`)
    .join('');

  leaderboardEl.innerHTML = info.leaderboard
    .map((s) => `<div class="lb-row ${s.isPlayer ? 'me' : ''}"><span>${escapeHtml(s.name)}</span><span>${s.kills}</span></div>`)
    .join('');
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function handleMatchEnd(summary) {
  hud.classList.add('hidden');
  endOverlay.classList.remove('hidden');
  const winner = summary.standings[0];
  if (summary.mode === 'survival') {
    document.getElementById('endTitle').textContent = 'SURVIVAL OVER';
    document.getElementById('endSubtitle').textContent = `Reached Wave ${summary.wave} — ${game.player.kills} Kills`;
  } else {
    document.getElementById('endTitle').textContent = winner?.isPlayer ? 'VICTORY!' : `${winner?.name || 'BOT'} WINS`;
    document.getElementById('endSubtitle').textContent = `Deathmatch on ${game.map.name}`;
  }
  document.getElementById('endTable').innerHTML = summary.standings
    .map((s, idx) => `<div class="end-row ${s.isPlayer ? 'me' : ''}"><span>#${idx + 1} ${escapeHtml(s.name)}</span><span>${s.kills} K / ${s.deaths} D</span></div>`)
    .join('');
}

const game = new GameEngine(renderer, updateHud, handleMatchEnd);

// Build Map Selector with mini-previews
const mapGrid = document.getElementById('mapGrid');
MAPS.forEach((m) => {
  const card = document.createElement('button');
  card.className = 'map-card' + (m.id === selectedMapId ? ' active' : '');
  card.type = 'button';

  const prev = document.createElement('canvas');
  prev.width = 160;
  prev.height = 68;
  const g = prev.getContext('2d');
  g.fillStyle = m.theme === 'moon' ? '#121829' : m.theme === 'desert' ? '#5c3c22' : m.theme === 'snow' ? '#49647d' : '#263a2e';
  g.fillRect(0, 0, prev.width, prev.height);
  g.fillStyle = m.theme === 'moon' ? '#8c94ab' : m.theme === 'desert' ? '#e2b673' : m.theme === 'snow' ? '#e6f2fa' : '#73b35c';
  const sx = prev.width / m.width;
  const sy = prev.height / m.height;
  for (let y = 0; y < m.height; y++) {
    for (let x = 0; x < m.width; x++) {
      if (m.tiles[y * m.width + x]) {
        g.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy));
      }
    }
  }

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
    const survCard = [...mapGrid.children][4];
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

function syncTouchVisibility() {
  const showTouch = game.useTouchControls && game.state === 'playing';
  touchActions.classList.toggle('hidden', !showTouch);
  pcBottomBar.classList.toggle('hidden', game.useTouchControls || game.state !== 'playing');
  document.getElementById('btnCtrlMode').textContent = game.useTouchControls ? '📱' : '🖱';
}

function launchGame() {
  sfx.ensureContext();
  enterLandscapeFullscreen();
  menuOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  endOverlay.classList.add('hidden');
  creditsOverlay.classList.add('hidden');
  hud.classList.remove('hidden');
  lastHudWpnKey = '';
  lastHudNadeKey = '';

  game.setControlMode(selectedCtrl);
  game.startMatch({
    mapId: selectedMapId,
    mode: selectedMode,
    difficulty: selectedDiff,
    botCount: Number(botCountInput.value),
    starterWeapon: starterSelect.value,
    avatar: getSelectedAvatar(),
  });
  syncTouchVisibility();
}

document.getElementById('btnDeploy').addEventListener('click', launchGame);
document.getElementById('btnPlayAgain').addEventListener('click', launchGame);
document.getElementById('btnRestart').addEventListener('click', launchGame);
document.getElementById('btnLobbyFs').addEventListener('click', enterLandscapeFullscreen);
document.getElementById('btnFullscreen').addEventListener('click', enterLandscapeFullscreen);

document.getElementById('btnHelp').addEventListener('click', () => helpOverlay.classList.remove('hidden'));
document.getElementById('btnCloseHelp').addEventListener('click', () => helpOverlay.classList.add('hidden'));
document.getElementById('btnCredits').addEventListener('click', () => creditsOverlay.classList.remove('hidden'));
document.getElementById('btnCloseCredits').addEventListener('click', () => creditsOverlay.classList.add('hidden'));

document.getElementById('btnPause').addEventListener('click', () => {
  if (game.state === 'playing') {
    game.state = 'paused';
    pauseOverlay.classList.remove('hidden');
  }
});
document.getElementById('btnResume').addEventListener('click', () => {
  pauseOverlay.classList.add('hidden');
  game.state = 'playing';
});
document.getElementById('btnQuit').addEventListener('click', () => {
  pauseOverlay.classList.add('hidden');
  hud.classList.add('hidden');
  game.state = 'menu';
  menuOverlay.classList.remove('hidden');
});
document.getElementById('btnEndLobby').addEventListener('click', () => {
  endOverlay.classList.add('hidden');
  game.state = 'menu';
  menuOverlay.classList.remove('hidden');
});

document.getElementById('btnMute').addEventListener('click', (e) => {
  const next = !sfx.muted;
  sfx.setMuted(next);
  e.currentTarget.textContent = next ? '🔇' : '🔊';
});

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
  el.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); fn(); }, { passive: false });
  el.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
};
bindTouchBtn('tPickup', () => { game.input.wantPickup = true; });
bindTouchBtn('tZoom', () => { game.input.wantZoom = true; });
bindTouchBtn('tReload', () => { game.input.wantReload = true; });
bindTouchBtn('tSwap', () => { game.input.wantSwitch = true; });
bindTouchBtn('tCycleNade', () => { game.input.wantCycleNade = true; });
bindTouchBtn('tNade', () => { game.input.wantGrenade = true; });
bindTouchBtn('tMelee', () => { game.input.wantMelee = true; });

// Keyboard & Mouse
window.addEventListener('keydown', (e) => {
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
  const halfW = renderer.viewW * 0.5;
  for (const t of e.changedTouches) {
    const pt = toStageCoords(t.clientX, t.clientY);
    if (pt.x < halfW && !game.touch.left.active) {
      const L = game.touch.left;
      L.id = t.identifier;
      L.active = true;
      L.baseX = pt.x;
      L.baseY = pt.y;
      L.curX = pt.x;
      L.curY = pt.y;
      L.dx = 0;
      L.dy = 0;
    } else if (pt.x >= halfW && !game.touch.right.active) {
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
canvas.addEventListener('touchend', endTouch);
canvas.addEventListener('touchcancel', endTouch);

// Main 60fps loop
let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (game.state === 'menu') {
    game.elapsed += dt;
    game.camera.x = 700 + Math.sin(game.elapsed * 0.25) * 280;
    game.camera.y = 420;
    game.camera.zoom = 0.9;
    renderLobbyPreviews(game.elapsed);
  } else {
    game.step(dt);
  }
  renderer.render(game);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

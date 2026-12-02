import { TILE_POLYGONS, WEAPONS } from '../data/gameData.js';
import { drawDetailedGrenade, drawDetailedWeapon } from './weaponArt.js';
import { drawAimLaser2D } from './aim.js';
import { PhaserArenaBridge } from './phaserEngine.js';

function lerpVal(a, b, t) {
  return a + (b - a) * t;
}

function lerpAngle(a, b, t) {
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + diff * t;
}

const BACKDROP_IMAGES = {};
const BACKDROP_SOURCES = {
  home: './assets/bg_home.jpg',
  jungle: './assets/bg_jungle.jpg',
  desert: './assets/bg_desert.jpg',
  snow: './assets/bg_snow.jpg',
  moon: './assets/bg_moon.jpg',
};

function getBackdropImage(key) {
  if (typeof Image === 'undefined') return null;
  if (!BACKDROP_IMAGES[key] && BACKDROP_SOURCES[key]) {
    const img = new Image();
    img.decoding = 'async';
    img.src = BACKDROP_SOURCES[key];
    BACKDROP_IMAGES[key] = img;
  }
  const im = BACKDROP_IMAGES[key];
  return im && im.complete && im.naturalWidth > 0 ? im : null;
}

if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const rad = Math.min(Number(r) || 0, Math.abs(w) / 2, Math.abs(h) / 2);
    this.beginPath();
    this.moveTo(x + rad, y);
    this.arcTo(x + w, y, x + w, y + h, rad);
    this.arcTo(x + w, y + h, x, y + h, rad);
    this.arcTo(x, y + h, x, y, rad);
    this.arcTo(x, y, x + w, y, rad);
    this.closePath();
    return this;
  };
}

export const SKIN_TONES = {
  fair:  { name: 'Fair',  fill: '#fcd8b8', shade: '#e0ad82' },
  peach: { name: 'Peach', fill: '#f4c397', shade: '#d49866' },
  tan:   { name: 'Tan',   fill: '#dca273', shade: '#b57b4e' },
  olive: { name: 'Olive', fill: '#c89263', shade: '#9e6b42' },
  brown: { name: 'Brown', fill: '#99623b', shade: '#734525' },
  dark:  { name: 'Dark',  fill: '#664026', shade: '#472a16' },
};

export const HAIR_COLORS = {
  black:  '#1c2026',
  brown:  '#4d3221',
  blonde: '#dfb752',
  red:    '#b84228',
  grey:   '#9ca3af',
};

export const SUIT_PRESETS = {
  olive:    { name: 'Olive BDU',     body: '#517a43', dark: '#37542d', helmet: '#466b38', pants: '#3e5936', style: 'bdu' },
  woodland: { name: 'Woodland Camo', body: '#4b6b3a', dark: '#2d4023', helmet: '#3e592f', pants: '#3c5430', style: 'camo' },
  desert:   { name: 'Drill Tan',     body: '#b89b6a', dark: '#8a7148', helmet: '#7c6543', pants: '#967c52', style: 'tan' },
  swat:     { name: 'SWAT Armor',    body: '#323844', dark: '#1c2028', helmet: '#252a34', pants: '#252a34', style: 'armor' },
  arctic:   { name: 'Arctic Snow',   body: '#cbd5e1', dark: '#64748b', helmet: '#94a3b8', pants: '#94a3b8', style: 'camo' },
  tuxedo:   { name: 'Agent Tuxedo',  body: '#181b22', dark: '#0d0f14', helmet: '#22262e', pants: '#181b22', style: 'tux' },
  crimson:  { name: 'Crimson Ops',   body: '#b84239', dark: '#7a2722', helmet: '#8f3028', pants: '#452b2b', style: 'bdu' },
  tank:     { name: 'Rambo Tank',    body: '#3f5e36', dark: '#2a3d24', helmet: '#3f5e36', pants: '#3e5936', style: 'tank' },
};

export const HAT_OPTIONS = [
  { id: 'helmet',     name: 'M1 Helmet' },
  { id: 'sergeant',   name: 'Drill Sarge' },
  { id: 'redberet',   name: 'Red Beret' },
  { id: 'greenberet', name: 'Green Beret' },
  { id: 'bandana',    name: 'Bandana' },
  { id: 'nvg',        name: 'NVG Ops' },
  { id: 'boonie',     name: 'Camo Boonie' },
  { id: 'ghost',      name: 'Ghost Skull' },
  { id: 'hockey',     name: 'Hockey Mask' },
  { id: 'balaclava',  name: 'Spec Balaclava' },
  { id: 'cyber',      name: 'Cyber Mech' },
  { id: 'none',       name: 'No Hat' },
];

export const HAIR_OPTIONS = [
  { id: 'short',  name: 'Side Part' },
  { id: 'spiky',  name: 'Spiky' },
  { id: 'mohawk', name: 'Mohawk' },
  { id: 'afro',   name: 'Afro' },
  { id: 'flow',   name: 'Long Flow' },
  { id: 'buzz',   name: 'Buzz Cut' },
  { id: 'none',   name: 'Bald' },
];

export const EYE_OPTIONS = [
  { id: 'classic',  name: 'Classic' },
  { id: 'aviators', name: 'Aviators' },
  { id: 'visor',    name: 'Cyber Visor' },
  { id: 'scouter',  name: 'Scouter' },
  { id: 'eyepatch', name: 'Eyepatch' },
  { id: 'nerd',     name: 'Spec Glasses' },
];

export const BEARD_OPTIONS = [
  { id: 'stubble',  name: 'Stubble' },
  { id: 'beard',    name: 'Full Beard' },
  { id: 'mustache', name: 'Sarge Stache' },
  { id: 'cigar',    name: 'Cigar' },
  { id: 'clean',    name: 'Clean' },
];

export const PACK_OPTIONS = [
  { id: 'twin',    name: 'Twin Tank' },
  { id: 'nitro',   name: 'Nitro Blue' },
  { id: 'stealth', name: 'Stealth Pack' },
];

export const AVATAR_PRESETS = [
  { name: 'Ranger',  avatar: { skin: 'peach', suit: 'olive',    hat: 'helmet',   hair: 'short', hairColor: 'black', eyewear: 'classic',  beard: 'stubble',  pack: 'twin' } },
  { name: 'Sarge',   avatar: { skin: 'brown', suit: 'desert',   hat: 'sergeant', hair: 'buzz',  hairColor: 'black', eyewear: 'aviators', beard: 'mustache', pack: 'twin' } },
  { name: 'Rambo',   avatar: { skin: 'tan',   suit: 'tank',     hat: 'bandana',  hair: 'flow',  hairColor: 'black', eyewear: 'classic',  beard: 'stubble',  pack: 'stealth' } },
  { name: 'Ghost',   avatar: { skin: 'peach', suit: 'swat',     hat: 'ghost',    hair: 'buzz',  hairColor: 'black', eyewear: 'visor',    beard: 'clean',    pack: 'stealth' } },
  { name: 'Agent',   avatar: { skin: 'fair',  suit: 'tuxedo',   hat: 'none',     hair: 'spiky', hairColor: 'brown', eyewear: 'aviators', beard: 'clean',    pack: 'nitro' } },
  { name: 'Cypher',  avatar: { skin: 'olive', suit: 'arctic',   hat: 'cyber',    hair: 'none',  hairColor: 'grey',  eyewear: 'visor',    beard: 'clean',    pack: 'nitro' } },
];

const THEMES = {
  jungle: {
    skyTop: '#c0d5da',
    skyMid: '#cfe0e4',
    skyBot: '#deecef',
    hill1: '#9bb379',
    hill2: '#7a9458',
    mountain: '#b4c7cd',
    bgEarth: '#695d4c',
    bgCave: '#4c4235',
    bgBunker: '#3f4146',
    concrete: '#84888e',
    concreteLight: '#b3b8bf',
    concreteDark: '#63676d',
    wood: '#7f6948',
    woodLight: '#9e845c',
    woodDark: '#59472e',
    earth: '#8b7e6b',
    earthDark: '#615647',
    pebble: '#9ea3a6',
    crust: '#5ea14a',
    crustDark: '#417832',
    crustHighlight: '#7dc763',
    ink: '#13161b',
  },
  desert: {
    skyTop: '#faf0bd',
    skyMid: '#f6e49e',
    skyBot: '#edd582',
    hill1: '#d1b062',
    hill2: '#b39045',
    mountain: '#ebd583',
    bgEarth: '#9c7c49',
    bgCave: '#785d33',
    bgBunker: '#665439',
    concrete: '#c7af74',
    concreteLight: '#e3cc92',
    concreteDark: '#9e8751',
    wood: '#8a6c42',
    woodLight: '#a68556',
    woodDark: '#634c2b',
    earth: '#b89658',
    earthDark: '#8a6d3b',
    pebble: '#d1b67f',
    crust: '#e3bf76',
    crustDark: '#bd974e',
    crustHighlight: '#fae0a2',
    ink: '#1f150a',
  },
  snow: {
    skyTop: '#d3dce3',
    skyMid: '#dce3eb',
    skyBot: '#e8eef5',
    hill1: '#8697ad',
    hill2: '#667890',
    mountain: '#c2cbd8',
    bgEarth: '#5b6c80',
    bgCave: '#404e5e',
    bgBunker: '#3f4c59',
    concrete: '#8fb1cf',
    concreteLight: '#bdd8f0',
    concreteDark: '#6789a8',
    wood: '#786248',
    woodLight: '#947a5b',
    woodDark: '#52422f',
    earth: '#6c8094',
    earthDark: '#4f6073',
    pebble: '#98aec2',
    crust: '#f2f8ff',
    crustDark: '#b8d1ea',
    crustHighlight: '#ffffff',
    ink: '#141c26',
  },
  moon: {
    skyTop: '#03050a',
    skyMid: '#070b14',
    skyBot: '#0f1626',
    hill1: '#23293a',
    hill2: '#161b26',
    mountain: '#1e2433',
    bgEarth: '#33394a',
    bgCave: '#232836',
    bgBunker: '#292f3d',
    concrete: '#71788a',
    concreteLight: '#9ca3b5',
    concreteDark: '#4f5566',
    wood: '#5e6473',
    woodLight: '#7c8294',
    woodDark: '#424652',
    earth: '#5d6375',
    earthDark: '#3f4554',
    pebble: '#848b9e',
    crust: '#9299ad',
    crustDark: '#666d80',
    crustHighlight: '#bfc6db',
    ink: '#090b10',
  },
};

function drawJetpack(ctx, facing, breathe, packId, jetActive, fuel, maxFuel, empTimer) {
  if (jetActive && fuel > 0 && !empTimer) {
    const flicker = 16 + Math.random() * 14;
    const isBoost = maxFuel > 110 || packId === 'nitro';
    ctx.save();
    ctx.fillStyle = isBoost ? '#38dcff' : '#ff7b1c';
    ctx.beginPath();
    ctx.moveTo(-facing * 17, 6);
    ctx.lineTo(-facing * (14 + flicker * 0.25), 16 + flicker);
    ctx.lineTo(-facing * 6, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = isBoost ? '#c9faff' : '#fff59e';
    ctx.beginPath();
    ctx.ellipse(-facing * 12, 11, 4.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const jpX = facing > 0 ? -18 : 8;
  ctx.fillStyle = packId === 'nitro' ? '#0284c7' : packId === 'stealth' ? '#1e293b' : '#475569';
  ctx.strokeStyle = '#12151b';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(jpX, -11 + breathe * 0.5, 10.5, 20.5, 3.2);
  ctx.fill();
  ctx.stroke();

  // Metallic fuel stripe + gauge indicator
  ctx.fillStyle = packId === 'nitro' ? '#bae6fd' : packId === 'stealth' ? '#ef4444' : '#cbd5e1';
  ctx.fillRect(jpX + 2.2, -8.5 + breathe * 0.5, 2.8, 13.5);
  const fuelPct = Math.max(0, Math.min(1, fuel / Math.max(1, maxFuel)));
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(jpX + 6, -8 + breathe * 0.5, 2.2, 12);
  ctx.fillStyle = fuelPct > 0.3 ? '#38bdf8' : '#ef4444';
  ctx.fillRect(jpX + 6, 4 + breathe * 0.5 - fuelPct * 12, 2.2, fuelPct * 12);

  // Dual thruster nozzles
  ctx.fillStyle = '#141820';
  ctx.fillRect(jpX + 1.5, 8.5 + breathe * 0.5, 7.5, 4);
}

function drawCommandoTorso(ctx, facing, breathe, suit) {
  ctx.save();
  ctx.translate(0, breathe);

  ctx.fillStyle = suit.body;
  ctx.strokeStyle = '#12151b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-11.5, -11.5, 23, 21.5, 6);
  ctx.fill();
  ctx.stroke();

  // Fast volumetric shoulder highlight & bottom shadow bevel
  ctx.fillStyle = suit.style === 'tank' ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.14)';
  ctx.fillRect(-10, -10.2, 20, 4.5);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(-10, 1.5, 20, 3);

  if (suit.style === 'camo') {
    ctx.fillStyle = suit.dark;
    ctx.beginPath();
    ctx.ellipse(-5, -4, 4.5, 3, 0.3, 0, Math.PI * 2);
    ctx.ellipse(5, 1, 4, 3.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = suit.body === '#cbd5e1' ? '#e2e8f0' : '#748f48';
    ctx.beginPath();
    ctx.ellipse(3, -6, 3.5, 2.2, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (suit.style === 'tux') {
    // Crisp white dress shirt V + crimson necktie
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(facing * 2 - 4, -10.5);
    ctx.lineTo(facing * 2 + 4, -10.5);
    ctx.lineTo(facing * 2, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(facing * 2 - 1.5, -10);
    ctx.lineTo(facing * 2 + 1.5, -10);
    ctx.lineTo(facing * 2 + 2, 1);
    ctx.lineTo(facing * 2, 4);
    ctx.lineTo(facing * 2 - 2, 1);
    ctx.closePath();
    ctx.fill();
  } else if (suit.style === 'tan') {
    ctx.fillStyle = '#29241e';
    ctx.fillRect(facing > 0 ? 1 : -3, -10, 2.6, 12);
    ctx.fillStyle = suit.dark;
    ctx.fillRect(-7.5, -5, 5.5, 6);
    ctx.fillRect(2, -5, 5.5, 6);
  } else if (suit.style === 'tank') {
    ctx.strokeStyle = '#1c1f24';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-9, -9);
    ctx.lineTo(9, 5);
    ctx.stroke();
    ctx.fillStyle = '#f5c542';
    for (let i = -3; i <= 3; i++) {
      ctx.fillRect(i * 2.4 - 1, -2 + i * 1.9, 1.8, 3.2);
    }
  } else {
    // Kevlar Plate Carrier + Twin Ammo Mag Pouches + Shoulder Straps
    ctx.fillStyle = suit.dark;
    ctx.strokeStyle = '#12151b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-9.5, -8.5, 19, 13.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1c212b';
    ctx.fillRect(-7.5, -11, 3.2, 4);
    ctx.fillRect(4.3, -11, 3.2, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(-7.2, -4.5, 5.8, 6.2);
    ctx.fillRect(1.4, -4.5, 5.8, 6.2);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(-7.2, -1.5, 5.8, 1.2);
    ctx.fillRect(1.4, -1.5, 5.8, 1.2);
  }

  // Tactical radio clip on back shoulder
  ctx.fillStyle = '#161a22';
  ctx.fillRect(-facing * 8.5, -13, 2.5, 4);

  // Heavy utility belt & metallic buckle
  ctx.fillStyle = '#1f232b';
  ctx.fillRect(-11, 4.5, 22, 4.8);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(facing > 0 ? 2 : -6, 4.5, 4.2, 4.8);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(facing > 0 ? 2.5 : -5.5, 5.3, 1.4, 2.4);
  ctx.restore();
}

function drawCommandoHead(ctx, facing, breathe, suit, avatar, elapsed) {
  const skin = SKIN_TONES[avatar.skin] || SKIN_TONES.peach;
  const hairCol = HAIR_COLORS[avatar.hairColor] || HAIR_COLORS.black;
  const hat = avatar.hat || 'helmet';
  const hair = avatar.hair || 'short';
  const eyewear = avatar.eyewear || 'classic';
  const beard = avatar.beard || 'stubble';

  ctx.save();
  ctx.translate(0, breathe);

  // Back hair flow if selected (behind head)
  if (hair === 'flow' && hat !== 'balaclava' && hat !== 'cyber') {
    ctx.fillStyle = hairCol;
    ctx.strokeStyle = '#12151b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-facing * 6, -28);
    ctx.lineTo(-facing * 17, -14);
    ctx.lineTo(-facing * 12, -11);
    ctx.lineTo(-facing * 5, -17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Head base (fast crisp 2-tone shading without expensive per-frame radial gradients)
  const isMaskedHead = hat === 'balaclava' || hat === 'ghost' || hat === 'cyber';
  ctx.fillStyle = hat === 'balaclava' ? '#1d2129' : hat === 'ghost' ? '#242930' : hat === 'cyber' ? '#9ca3af' : skin.fill;
  ctx.strokeStyle = '#12151b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, -20.5, 12.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (!isMaskedHead) {
    ctx.fillStyle = skin.shade;
    ctx.beginPath();
    ctx.arc(0, -20.5, 11.4, 0.28, Math.PI - 0.28);
    ctx.fill();
    // Ear + tactical comms mic boom
    ctx.fillStyle = skin.shade;
    ctx.beginPath();
    ctx.arc(-facing * 10.5, -19.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#1e222b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-facing * 10, -18.5);
    ctx.lineTo(facing * 2, -13.5);
    ctx.stroke();
  }

  // Ghost skull jaw / Cyber faceplate / Hockey mask
  if (hat === 'ghost') {
    // Skull print over lower face + headset
    ctx.fillStyle = '#e5e7eb';
    ctx.strokeStyle = '#12151b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(facing * 2, -16, 7.5, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#111';
    for (let t = -3; t <= 4; t += 2.5) ctx.fillRect(facing * 2 + t, -15.5, 1.2, 4);
  } else if (hat === 'hockey') {
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#12151b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(facing * 3.5, -19.5, 8.8, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(facing * 3.5 - 3, -27, 6, 3);
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(facing * 6, -22, 1.8, 0, Math.PI * 2);
    ctx.arc(facing * 1.5, -22, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'balaclava') {
    // Skin slit around eyes
    ctx.fillStyle = skin.fill;
    ctx.beginPath();
    ctx.roundRect(facing > 0 ? -1 : -10.5, -24.5, 11.5, 5.5, 2.5);
    ctx.fill();
  }

  // Facial hair (unless full mask hides it)
  if (!isMaskedHead && hat !== 'hockey') {
    if (beard === 'beard') {
      ctx.fillStyle = hairCol;
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(facing * 1.5, -19, 12, 0.12, Math.PI - 0.12);
      ctx.fill();
      ctx.stroke();
    } else if (beard === 'stubble') {
      ctx.fillStyle = 'rgba(45, 34, 26, 0.3)';
      ctx.beginPath();
      ctx.arc(facing * 1, -19.2, 11.4, 0.2, Math.PI - 0.2);
      ctx.fill();
    }
  }

  // Eyes / Eyewear (skipped only on Cyber Helm which draws glowing mech visor)
  const eyeCx = facing > 0 ? 5.5 : -5.5;
  if (hat === 'cyber') {
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#12151b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(facing > 0 ? -2 : 2, -25);
    ctx.lineTo(facing * 12, -23);
    ctx.lineTo(facing * 11, -18);
    ctx.lineTo(facing > 0 ? -2 : 2, -19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(facing > 0 ? 3 : -9.5, -23, 6.5, 2.4);
  } else if (hat !== 'hockey') {
    if (eyewear === 'aviators') {
      ctx.fillStyle = '#181c24';
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(facing > 0 ? -1 : -11.5, -24, 12.5, 6.4, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(130, 215, 255, 0.35)';
      ctx.fillRect(facing > 0 ? 1 : -9.5, -23, 5, 2);
    } else if (eyewear === 'visor') {
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(facing > 0 ? -1.5 : -11.5, -24.5, 13, 6.5, 2.2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(facing > 0 ? 2 : -9, -22.5, 7, 2);
    } else if (eyewear === 'scouter') {
      ctx.fillStyle = '#fff';
      ctx.fillRect(eyeCx - 4, -23.5, 5, 4.5);
      ctx.fillStyle = '#111';
      ctx.fillRect(eyeCx - 2, -22.5, 2.5, 2.5);
      ctx.fillStyle = 'rgba(56, 224, 107, 0.78)';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(facing > 0 ? 2 : -11, -24.5, 9, 6, 2);
      ctx.fill();
      ctx.stroke();
    } else if (eyewear === 'eyepatch') {
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-11, -24);
      ctx.lineTo(11, -20);
      ctx.stroke();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(eyeCx, -21.5, 3.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (eyewear === 'nerd') {
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(eyeCx, -21.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(eyeCx + facing * 1, -21.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(eyeCx - 0.5, -21.5, 3.3, 2.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.arc(eyeCx + facing * 0.8, -21.5, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(eyeCx + facing * 1.1, -21.5, 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(eyeCx - 3.6, -25.6);
      ctx.lineTo(eyeCx + 4.2, facing > 0 ? -24.1 : -26.2);
      ctx.stroke();
    }
  }

  // Mustache / Mouth / Cigar
  if (!isMaskedHead && hat !== 'hockey') {
    if (beard === 'mustache') {
      ctx.fillStyle = hairCol;
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(facing * 5.2, -14.8, 5.2, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (beard === 'cigar') {
      ctx.fillStyle = '#6b4226';
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 1.4;
      ctx.save();
      ctx.translate(facing * 5, -14);
      ctx.rotate(facing * 0.25);
      ctx.fillRect(0, -1.5, facing * 9, 3);
      ctx.strokeRect(0, -1.5, facing * 9, 3);
      ctx.fillStyle = '#ff6b1a';
      ctx.fillRect(facing * 8, -1.5, facing * 2, 3);
      ctx.restore();
    } else if (beard !== 'beard') {
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(facing > 0 ? 2 : -7, -14.2);
      ctx.lineTo(facing > 0 ? 7.5 : -1.5, -14.8);
      ctx.stroke();
    }
  }

  // Hair on top when Hat is 'none' or 'bandana'
  if (hat === 'none' || hat === 'bandana') {
    ctx.fillStyle = hairCol;
    ctx.strokeStyle = '#12151b';
    ctx.lineWidth = 2;
    if (hair === 'spiky') {
      ctx.beginPath();
      ctx.moveTo(-11, -25);
      ctx.lineTo(-10, -35);
      ctx.lineTo(-4, -31);
      ctx.lineTo(0, -38);
      ctx.lineTo(5, -31);
      ctx.lineTo(10, -35);
      ctx.lineTo(11, -25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hair === 'mohawk') {
      ctx.beginPath();
      ctx.roundRect(-3.5, -39, 7, 15, 2);
      ctx.fill();
      ctx.stroke();
    } else if (hair === 'afro') {
      ctx.beginPath();
      ctx.arc(0, -29, 13.5, Math.PI * 0.85, Math.PI * 2.15);
      ctx.fill();
      ctx.stroke();
    } else if (hair === 'short' || hair === 'flow') {
      ctx.beginPath();
      ctx.arc(0, -24.5, 12.6, Math.PI * 0.95, Math.PI * 2.05);
      ctx.fill();
      ctx.stroke();
    } else if (hair === 'buzz') {
      ctx.beginPath();
      ctx.arc(0, -23.2, 12.2, Math.PI, 0);
      ctx.fill();
    }
  }

  // Headgear / Hats (all 12 types!)
  ctx.strokeStyle = '#12151b';
  ctx.lineWidth = 2.4;
  if (hat === 'redberet' || hat === 'greenberet') {
    ctx.fillStyle = hat === 'redberet' ? '#a82323' : '#3e7334';
    ctx.beginPath();
    ctx.ellipse(-facing * 2, -29.5, 14, 7, -facing * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1e222b';
    ctx.fillRect(-11.5, -26.5, 23, 3);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(facing * 6, -29, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'sergeant') {
    // Drill Sergeant Broad Brim Campaign Hat
    ctx.fillStyle = '#756144';
    ctx.beginPath();
    ctx.moveTo(-10, -26);
    ctx.lineTo(-4, -37);
    ctx.lineTo(0, -34.5);
    ctx.lineTo(4, -37);
    ctx.lineTo(10, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5c4b32';
    ctx.beginPath();
    ctx.ellipse(0, -26, 18.5, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(-2, -31.5, 4, 2.5);
  } else if (hat === 'boonie') {
    ctx.fillStyle = '#556e43';
    ctx.beginPath();
    ctx.arc(0, -25, 12, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-17, -23);
    ctx.quadraticCurveTo(0, -28, 17, -23);
    ctx.lineTo(13, -21);
    ctx.quadraticCurveTo(0, -25, -13, -21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'bandana') {
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.roundRect(-12.5, -29.5, 25, 7.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-facing * 12, -26.5);
    ctx.lineTo(-facing * 22, -23 + Math.sin(elapsed * 12) * 2.2);
    ctx.lineTo(-facing * 18, -19 + Math.sin(elapsed * 12) * 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'ghost') {
    // Headset band & tactical earcup
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -21, 13.5, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#12151b';
    ctx.lineWidth = 2;
    ctx.fillRect(-facing * 4 - 3, -24, 6, 9);
    ctx.strokeRect(-facing * 4 - 3, -24, 6, 9);
  } else if (hat === 'cyber') {
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(-12, -23);
    ctx.lineTo(-8, -36);
    ctx.lineTo(3, -37);
    ctx.lineTo(13, -27);
    ctx.lineTo(12, -23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'helmet' || hat === 'nvg') {
    ctx.fillStyle = suit.helmet;
    ctx.beginPath();
    ctx.arc(0, -22.5, 13.8, Math.PI * 0.9, Math.PI * 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#242933';
    ctx.fillRect(-13.2, -25.5, 26.4, 3.5);
    if (hat === 'nvg') {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(facing > 0 ? 5 : -13, -30, 8, 5);
      ctx.strokeRect(facing > 0 ? 5 : -13, -30, 8, 5);
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(facing > 0 ? 12 : -12, -27.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawCommandoFigure(ctx, opts) {
  const {
    x = 0,
    y = 0,
    aimAngle = 0,
    vx = 0,
    grounded = true,
    crouching = false,
    jetActive = false,
    fuel = 100,
    maxFuel = 100,
    empTimer = 0,
    recoilAnim = 0,
    meleeSwingTimer = 0,
    elapsed = 0,
    avatar = {},
    weaponId = 'uzi',
    dualId = null,
    muzzleFlash = 0,
    leanAngle = 0,
    walkPhase = null,
  } = opts;

  const suit = SUIT_PRESETS[avatar.suit] || SUIT_PRESETS.olive;
  const skin = SKIN_TONES[avatar.skin] || SKIN_TONES.peach;
  const packId = avatar.pack || 'twin';
  const facing = Math.cos(aimAngle) >= 0 ? 1 : -1;
  const crouchShift = 0;
  const breathe = grounded && Math.abs(vx) < 10 ? Math.sin(elapsed * 4) * 1.1 : 0;

  ctx.save();
  ctx.translate(x, y + crouchShift);

  if (grounded) {
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(0, crouching ? 15.5 : 27, crouching ? 13 : 16, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (crouching) {
    ctx.scale(0.95, 0.85);
  }

  if (leanAngle) {
    ctx.rotate(leanAngle);
  }

  drawJetpack(ctx, facing, breathe, packId, jetActive, fuel, maxFuel, empTimer);

  // Articulated 2-segment legs + tactical knee pads + Pro-Pack cleated boots
  const speedRatio = Math.min(1, Math.abs(vx) / 180);
  const stridePhase = grounded && walkPhase !== null ? walkPhase : (speedRatio > 0.1 ? elapsed * 18 : 0);
  const runAng = grounded
    ? Math.sin(stridePhase) * 0.68 * Math.min(1, 0.35 + speedRatio)
    : 0;

  const drawLeg = (hipX, hipY, swing, shade, phaseOff) => {
    ctx.save();
    ctx.translate(hipX, hipY);
    if (crouching) {
      ctx.rotate(swing * 0.35);
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 8.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(facing * 7, 4.5);
      ctx.lineTo(facing * 1.5, 10.5);
      ctx.stroke();
      ctx.strokeStyle = shade;
      ctx.lineWidth = 4.4;
      ctx.stroke();
    } else if (!grounded) {
      ctx.rotate(-facing * 0.24 + swing * 0.18);
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(facing * 4, 8);
      ctx.lineTo(-facing * 2, 16);
      ctx.stroke();
      ctx.strokeStyle = shade;
      ctx.lineWidth = 4.6;
      ctx.stroke();
    } else {
      // Articulated hip -> knee bend -> shin for natural lifelike running stride
      const ph = stridePhase + phaseOff;
      const hipAng = Math.sin(ph) * 0.56 * speedRatio;
      const lift = Math.max(0, -Math.cos(ph)) * speedRatio;
      const kneeX = Math.sin(hipAng) * 8.5;
      const kneeY = Math.cos(hipAng) * 8.5 - lift * 1.8;
      const footX = kneeX + Math.sin(hipAng - lift * 0.85 * facing) * 8.2;
      const footY = kneeY + Math.cos(hipAng - lift * 0.85 * facing) * 8.2;

      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 8.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();
      ctx.strokeStyle = shade;
      ctx.lineWidth = 4.8;
      ctx.stroke();
      // Hard-shell tactical knee pad
      ctx.fillStyle = '#252a33';
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(kneeX - 3, kneeY - 2.2, 6, 4.4, 1.5);
      ctx.fill();
      ctx.stroke();

      const fx = footX - (facing > 0 ? 4 : 8.5);
      const by = footY;
      ctx.fillStyle = '#242932';
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx + (facing > 0 ? 1 : 2.5), by - 2.5);
      ctx.lineTo(fx + (facing > 0 ? 8.5 : 10), by - 2.5);
      ctx.lineTo(fx + 12.5, by + 3.2);
      ctx.lineTo(fx, by + 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9ca3af';
      ctx.fillRect(fx + 1, by + 3.2, 3, 2);
      ctx.fillRect(fx + 5.2, by + 3.2, 2.5, 2);
      ctx.fillRect(fx + 8.8, by + 3.2, 3, 2);
      ctx.restore();
      return;
    }

    const bx = crouching ? facing * 1.5 : (!grounded ? -facing * 2 : 0);
    const by = crouching ? 10.5 : 16;
    const fx = bx - (facing > 0 ? 4 : 8.5);
    // Authentic trapezoidal combat boot + metallic cleat sole (Pro-Pack style)
    ctx.fillStyle = '#242932';
    ctx.strokeStyle = '#12151b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx + (facing > 0 ? 1 : 2.5), by - 2.5);
    ctx.lineTo(fx + (facing > 0 ? 8.5 : 10), by - 2.5);
    ctx.lineTo(fx + 12.5, by + 3.2);
    ctx.lineTo(fx, by + 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Metal sole cleats
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(fx + 1, by + 3.2, 3, 2);
    ctx.fillRect(fx + 5.2, by + 3.2, 2.5, 2);
    ctx.fillRect(fx + 8.8, by + 3.2, 3, 2);
    ctx.restore();
  };

  drawLeg(-4, crouching ? 5 : 8, -runAng, suit.dark, Math.PI);
  drawLeg(4, crouching ? 5 : 8, runAng, suit.pants, 0);

  drawCommandoTorso(ctx, facing, breathe, suit);

  const armCol = suit.style === 'tank' ? skin.fill : suit.body;
  const backArmCol = suit.style === 'tank' ? skin.shade : suit.dark;

  // Support / Dual Arm
  const wpnStats = WEAPONS[weaponId];
  const isOneHand = !dualId && wpnStats && (wpnStats.dualWield || weaponId === 'machete' || weaponId === 'riot');
  if (dualId) {
    drawArmAndGun(ctx, dualId, 0, -5 + breathe, aimAngle + 0.05, facing, backArmCol, recoilAnim * 0.7, 0.94, elapsed, muzzleFlash);
  } else if (!isOneHand && weaponId) {
    ctx.save();
    ctx.translate(0, -3 + breathe);
    ctx.rotate(aimAngle);
    if (facing < 0) ctx.scale(1, -1);
    ctx.strokeStyle = '#12151b';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(19, 3);
    ctx.stroke();
    ctx.strokeStyle = backArmCol;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#1f242c';
    ctx.beginPath();
    ctx.arc(19, 3, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawCommandoHead(ctx, facing, breathe, suit, avatar, elapsed);

  // Primary Arm + Weapon
  if (weaponId) {
    drawArmAndGun(ctx, weaponId, 0, -2 + breathe, aimAngle, facing, armCol, recoilAnim, 1.0, elapsed, muzzleFlash);
  }

  // Melee slash arc
  if (meleeSwingTimer > 0) {
    ctx.save();
    ctx.rotate(aimAngle);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(16, 0, 30, -0.95, 0.95);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(130, 225, 255, 0.7)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(20, 0, 25, -0.75, 0.75);
    ctx.stroke();
    ctx.restore();
  }

  if (empTimer > 0) {
    ctx.strokeStyle = '#4de8ff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -8, 24 + Math.sin(elapsed * 32) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawArmAndGun(ctx, weaponId, ox, oy, angle, facing, armColor, kick, scale, elapsed, muzzleFlash) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(angle);
  if (facing < 0) ctx.scale(1, -1);
  ctx.translate(-kick * 4, 0);
  ctx.scale(scale, scale);

  ctx.strokeStyle = '#12151b';
  ctx.lineWidth = 7.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, 0);
  ctx.lineTo(8, 3);
  ctx.stroke();
  ctx.strokeStyle = armColor;
  ctx.lineWidth = 4.6;
  ctx.stroke();

  // Tactical elbow/wrist cuff + fingerless combat glove
  ctx.fillStyle = '#242934';
  ctx.strokeStyle = '#12151b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(8, 3, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d4a373';
  ctx.fillRect(9.2, 1.5, 2.2, 2.6);

  drawDetailedWeapon(ctx, weaponId, {
    ox: 0,
    oy: 0,
    angle: 0,
    facing: 1,
    scale: 1,
    kick: 0,
    spinPhase: elapsed,
    muzzleGlow: muzzleFlash,
  });

  ctx.restore();
}

function drawMapProp(g, prop) {
  const { kind, x, y } = prop;
  g.save();
  g.translate(x, y);
  g.strokeStyle = '#13161b';
  g.lineWidth = 2.2;
  g.lineJoin = 'round';

  if (kind === 'palmTree' || kind === 'fanTree') {
    const isFan = kind === 'fanTree';
    // Segmented curved palm trunk
    const segs = isFan ? 5 : 8;
    for (let i = 0; i < segs; i++) {
      g.fillStyle = '#735a38';
      g.beginPath();
      g.ellipse(i * 1.4, -i * 22 - 11, 10 - i * 0.4, 13, 0.08, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    const topX = segs * 1.4;
    const topY = -segs * 22;
    g.fillStyle = '#4e8a42';
    const fronds = isFan ? 9 : 6;
    for (let i = 0; i < fronds; i++) {
      const a = -Math.PI + (i / (fronds - 1)) * Math.PI * 1.15 - 0.1;
      g.save();
      g.translate(topX, topY);
      g.rotate(a);
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(36, -24, 72, 10);
      g.quadraticCurveTo(36, -4, 0, 6);
      g.closePath();
      g.fill();
      g.stroke();
      g.restore();
    }
  } else if (kind === 'everTree') {
    g.fillStyle = '#5c462e';
    g.fillRect(-7, -38, 14, 38);
    g.strokeRect(-7, -38, 14, 38);
    for (let tier = 0; tier < 3; tier++) {
      const ty = -30 - tier * 36;
      const w = 52 - tier * 10;
      g.fillStyle = '#385e43';
      g.beginPath();
      g.moveTo(0, ty - 48);
      g.lineTo(w, ty);
      g.lineTo(-w, ty);
      g.closePath();
      g.fill();
      g.stroke();
      // Snow cap
      g.fillStyle = '#f1f7fc';
      g.beginPath();
      g.moveTo(0, ty - 48);
      g.lineTo(w * 0.52, ty - 23);
      g.lineTo(0, ty - 28);
      g.lineTo(-w * 0.52, ty - 23);
      g.closePath();
      g.fill();
      g.stroke();
    }
  } else if (kind === 'obelisk') {
    g.fillStyle = '#c4ae78';
    g.beginPath();
    g.moveTo(-20, 0);
    g.lineTo(-12, -138);
    g.lineTo(0, -162);
    g.lineTo(12, -138);
    g.lineTo(20, 0);
    g.closePath();
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(-14, -44); g.lineTo(14, -44);
    g.moveTo(-13, -92); g.lineTo(13, -92);
    g.stroke();
  } else {
    // bushPalm, bushFan, bushLeaf
    g.fillStyle = kind === 'bushLeaf' ? '#497352' : '#508a42';
    for (let i = -2; i <= 2; i++) {
      g.beginPath();
      g.ellipse(i * 12, -10 - Math.abs(i % 2) * 8, 14, 22, i * 0.35, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
  }
  g.restore();
}

export function renderMapThumbnail(canvas, map) {
  const g = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const th = THEMES[map.theme] || THEMES.jungle;

  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, th.skyTop);
  sky.addColorStop(1, th.skyBot);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);

  if (map.theme !== 'moon') {
    g.fillStyle = th.hill1;
    g.fillRect(0, h * 0.55, w, h * 0.45);
  }

  const sx = w / map.width;
  const sy = h / map.height;

  // bgTiles first
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const bg = map.bgTiles[y * map.width + x];
      if (!bg) continue;
      g.fillStyle = bg === 1 || bg === 2 ? th.bgBunker : th.bgCave;
      g.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy));
      if (bg === 2) {
        g.fillStyle = th.skyBot;
        g.fillRect(x * sx + sx * 0.25, y * sy + sy * 0.25, Math.max(1.5, sx * 0.5), Math.max(1.5, sy * 0.5));
      }
    }
  }

  // fgTiles by material
  const mats = map.fgMats || [];
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const i = y * map.width + x;
      if (!map.tiles[i]) continue;
      const m = mats[i] || 1;
      g.fillStyle = m === 3 ? th.concrete : m === 2 ? th.wood : th.earth;
      g.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy));
      if (m === 1 && (y === 0 || !map.tiles[(y - 1) * map.width + x])) {
        g.fillStyle = th.crust;
        g.fillRect(x * sx, y * sy, Math.ceil(sx), Math.max(1.5, sy * 0.35));
      }
    }
  }
}

export function renderHomeBackdrop(ctx, w, h, elapsed) {
  const aiBg = getBackdropImage('home');
  if (aiBg) {
    const scale = Math.max(w / aiBg.naturalWidth, h / aiBg.naturalHeight) * 1.04;
    const dw = aiBg.naturalWidth * scale;
    const dh = aiBg.naturalHeight * scale;
    const swayX = Math.sin(elapsed * 0.45) * 8;
    const dx = (w - dw) * 0.5 + swayX;
    const dy = (h - dh) * 0.5;
    ctx.drawImage(aiBg, dx, dy, dw, dh);
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, Math.min(w, h) * 0.2, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(18, 22, 32, 0.08)');
    vig.addColorStop(1, 'rgba(10, 14, 22, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    return;
  }
  // Procedural fallback twilight purple-to-slate jungle backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#6a528a');
  sky.addColorStop(0.55, '#465878');
  sky.addColorStop(1, '#263a31');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Distant twin mountain silhouettes
  ctx.fillStyle = '#384863';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.72);
  ctx.lineTo(w * 0.24, h * 0.52);
  ctx.lineTo(w * 0.48, h * 0.76);
  ctx.lineTo(w * 0.72, h * 0.54);
  ctx.lineTo(w, h * 0.74);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Silhouette jungle bush treeline
  ctx.fillStyle = '#0e1712';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 24; x += 22) {
    const spike = (Math.sin(x * 0.08) * 18 + Math.cos(x * 0.19) * 11);
    ctx.lineTo(x, h * 0.8 + spike);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Framing tropical palm trunks & serrated leaves on Left & Right edges
  const drawEdgePalm = (side) => {
    ctx.save();
    if (side < 0) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    const sway = Math.sin(elapsed * 1.4 + side) * 3;
    ctx.strokeStyle = '#0c120d';
    ctx.lineWidth = 2.5;
    ctx.fillStyle = '#2d4723';
    ctx.beginPath();
    ctx.moveTo(14, h);
    ctx.lineTo(28, 30);
    ctx.lineTo(44, 30);
    ctx.lineTo(36, h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const angles = [-0.45, -0.05, 0.38, 0.85, 1.35];
    for (let i = 0; i < angles.length; i++) {
      ctx.save();
      ctx.translate(36, 48 + sway * 0.4);
      ctx.rotate(angles[i]);
      ctx.fillStyle = i % 2 === 0 ? '#315226' : '#25401d';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(78, -28, 155, 16);
      ctx.lineTo(126, 22);
      ctx.lineTo(132, 34);
      ctx.quadraticCurveTo(64, 4, 0, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  };
  drawEdgePalm(1);
  drawEdgePalm(-1);
}

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.tileCache = null;
    this.cachedMapId = null;
    this.viewW = 960;
    this.viewH = 540;
    this.uiCanvas = typeof document !== 'undefined' ? document.getElementById('uiCanvas') : null;
    this.uiCtx = this.uiCanvas ? this.uiCanvas.getContext('2d') : null;
    this.phaser = null;
    this.ctx = null;

    const hasPhaser = typeof window !== 'undefined' && typeof window.Phaser !== 'undefined' && Boolean(canvas);
    if (hasPhaser) {
      this.phaser = new PhaserArenaBridge(canvas, this, {
        THEMES,
        SUIT_PRESETS,
        WEAPONS,
        getBackdropImage,
        drawJetpack,
        drawCommandoTorso,
        drawCommandoHead,
        drawDetailedWeapon,
        drawDetailedGrenade,
      });
    } else if (canvas) {
      this.ctx = canvas.getContext('2d');
    }

    this.stars = Array.from({ length: 95 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.82,
      r: 0.7 + Math.random() * 1.7,
      a: 0.4 + Math.random() * 0.6,
    }));
    this.snowflakes = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 2.5,
      s: 0.04 + Math.random() * 0.07,
    }));
    this.motes = Array.from({ length: 34 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.012,
      vy: (Math.random() - 0.5) * 0.007,
      r: 0.6 + Math.random() * 1.5,
      a: 0.35 + Math.random() * 0.65,
      tw: 0.5 + Math.random() * 1.9,
      phase: Math.random() * Math.PI * 2,
      sway: 0.8 + Math.random() * 2.4,
    }));
  }

  buildMapCache(map) {
    const ts = map.tileSize;
    const off = document.createElement('canvas');
    off.width = map.width * ts;
    off.height = map.height * ts;
    const g = off.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    const th = THEMES[map.theme] || THEMES.jungle;

    // 0. Back Props (Trees, Obelisks)
    for (const pr of map.props || []) {
      if (!pr.fg) drawMapProp(g, pr);
    }

    // 1. Background cave / bunker walls / windows
    for (let ty = 0; ty < map.height; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        const bg = map.bgTiles[ty * map.width + tx];
        if (!bg) continue;
        const x = tx * ts;
        const y = ty * ts;

        if (bg === 1 || bg === 2) {
          // Architectural dark steel bunker interior
          g.fillStyle = th.bgBunker;
          g.fillRect(x, y, ts, ts);
          g.strokeStyle = 'rgba(0,0,0,0.35)';
          g.lineWidth = 1.6;
          g.strokeRect(x + 1, y + 1, ts - 2, ts - 2);
          if (bg === 2) {
            // Cut out authentic bright sky window hole in bunker steel!
            g.clearRect(x + 14, y + 14, ts - 28, ts - 28);
            g.fillStyle = 'rgba(230, 244, 250, 0.25)';
            g.fillRect(x + 14, y + 14, ts - 28, ts - 28);
            g.strokeStyle = th.ink;
            g.lineWidth = 2.4;
            g.strokeRect(x + 14, y + 14, ts - 28, ts - 28);
          }
        } else if (bg === 5) {
          g.fillStyle = map.theme === 'snow' ? '#4a6b5a' : '#4a7a3e';
          g.beginPath();
          g.arc(x + 22, y + 40, 18, 0, Math.PI * 2);
          g.arc(x + 42, y + 36, 16, 0, Math.PI * 2);
          g.fill();
        } else {
          // Cavern/earth recessed backdrop with rock seams
          g.fillStyle = bg === 3 ? th.bgCave : th.bgEarth;
          g.fillRect(x, y, ts, ts);
          g.strokeStyle = 'rgba(0,0,0,0.22)';
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(x, y + 32); g.lineTo(x + ts, y + 32);
          g.moveTo(x + 32, y); g.lineTo(x + 32, y + 32);
          g.stroke();
        }
      }
    }

    // 2. Ambient drop shadows under solid overhangs
    for (let ty = 0; ty < map.height - 1; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        if (map.tiles[ty * map.width + tx] && !map.tiles[(ty + 1) * map.width + tx]) {
          g.fillStyle = 'rgba(0,0,0,0.22)';
          g.fillRect(tx * ts, (ty + 1) * ts, ts, 8);
        }
      }
    }

    // 3. Solid terrain & bunker materials (concrete, logs, grass earth, cave rock)
    const mats = map.fgMats || [];
    for (let ty = 0; ty < map.height; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        const i = ty * map.width + tx;
        const type = map.tiles[i];
        if (!type) continue;
        const poly = TILE_POLYGONS[type];
        if (!poly) continue;

        const mat = mats[i] || 1;
        const ox = tx * ts;
        const oy = ty * ts;
        const above = ty > 0 ? map.tiles[(ty - 1) * map.width + tx] : 0;
        const left = tx > 0 ? map.tiles[ty * map.width + (tx - 1)] : 0;
        const right = tx < map.width - 1 ? map.tiles[ty * map.width + (tx + 1)] : 0;
        const below = ty < map.height - 1 ? map.tiles[(ty + 1) * map.width + tx] : 0;

        g.save();
        g.beginPath();
        g.moveTo(ox + poly[0][0], oy + poly[0][1]);
        for (let k = 1; k < poly.length; k++) g.lineTo(ox + poly[k][0], oy + poly[k][1]);
        g.closePath();

        if (mat === 3) {
          // Architectural Concrete / Desert Sandstone Bricks / Translucent Snow Ice Blocks
          g.fillStyle = th.concrete;
          g.fill();
          g.clip();
          if (!above) { g.fillStyle = th.concreteLight; g.fillRect(ox, oy, ts, 9); }
          if (!left)  { g.fillStyle = th.concreteLight; g.fillRect(ox, oy, 8, ts); }
          if (!right) { g.fillStyle = th.concreteDark;  g.fillRect(ox + ts - 8, oy, 8, ts); }
          if (!below) { g.fillStyle = th.concreteDark;  g.fillRect(ox, oy + ts - 9, ts, 9); }
          if (map.theme === 'snow') {
            // Glossy diagonal ice sheen glints (tile64Snow_new look)
            g.strokeStyle = 'rgba(255,255,255,0.52)';
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(ox + 14, oy + 44);
            g.lineTo(ox + 38, oy + 16);
            g.moveTo(ox + 28, oy + 50);
            g.lineTo(ox + 46, oy + 28);
            g.stroke();
          }
          g.strokeStyle = 'rgba(0,0,0,0.22)';
          g.lineWidth = 1.6;
          g.strokeRect(ox + 9, oy + 9, ts - 18, ts - 18);
        } else if (mat === 2) {
          // Bound Timber Log Walls & Stakes
          g.fillStyle = th.wood;
          g.fill();
          g.clip();
          for (let ly = 0; ly < 4; ly++) {
            const py = oy + ly * 16;
            g.fillStyle = ly % 2 === 0 ? th.wood : th.woodLight;
            g.fillRect(ox, py, ts, 16);
            g.fillStyle = th.woodDark;
            g.fillRect(ox, py + 12, ts, 4);
            // Wood bark dashes
            g.fillRect(ox + ((tx * 13 + ly * 19) % 36), py + 5, 14, 2);
            // Log cut-end circular rings if exposed edge
            if (!left) {
              g.fillStyle = '#b39564';
              g.strokeStyle = th.ink;
              g.lineWidth = 1.8;
              g.beginPath();
              g.arc(ox + 9, py + 8, 6.5, 0, Math.PI * 2);
              g.fill();
              g.stroke();
            }
            if (!right) {
              g.fillStyle = '#b39564';
              g.strokeStyle = th.ink;
              g.lineWidth = 1.8;
              g.beginPath();
              g.arc(ox + ts - 9, py + 8, 6.5, 0, Math.PI * 2);
              g.fill();
              g.stroke();
            }
          }
        } else {
          // Earthy Terrain + Theme-Specific Mineral Shards/Stones + Rim Caps & Snow Icicles
          g.fillStyle = mat === 4 ? th.earthDark : th.earth;
          g.fill();
          g.clip();

          if (!above || !below || !left || !right) {
            const s1 = ((tx * 29 + ty * 17) % 24) + 10;
            const s2 = ((tx * 13 + ty * 37) % 28) + 26;
            if (map.theme === 'snow') {
              // Faceted blue ice crystal shards
              g.fillStyle = '#99cbe8';
              g.strokeStyle = '#3c6e8f';
              g.lineWidth = 1.4;
              g.beginPath();
              g.moveTo(ox + s1, oy + (!above ? 18 : 42));
              g.lineTo(ox + s1 + 7, oy + (!above ? 11 : 35));
              g.lineTo(ox + s1 + 13, oy + (!above ? 19 : 43));
              g.lineTo(ox + s1 + 6, oy + (!above ? 24 : 49));
              g.closePath();
              g.fill();
              g.stroke();
            } else {
              g.fillStyle = th.pebble;
              g.strokeStyle = th.ink;
              g.lineWidth = 1.6;
              g.beginPath();
              g.roundRect(ox + s1, oy + (!above ? 11 : 38), 11, 8, 2);
              g.roundRect(ox + s2 - 12, oy + (!below ? 44 : 20), 9, 7, 2);
              g.fill();
              g.stroke();
            }
          }

          if (!above || type === 19 || type === 2 || type === 3) {
            const minY = Math.min(...poly.map((p) => p[1]));
            g.fillStyle = th.crustDark;
            g.fillRect(ox, oy + minY, ts, 12);
            g.fillStyle = th.crust;
            g.fillRect(ox, oy + minY, ts, 8);
            g.fillStyle = th.crustHighlight;
            g.fillRect(ox, oy + minY, ts, 2.5);
            if (map.theme === 'jungle') {
              g.fillStyle = th.crust;
              g.strokeStyle = th.ink;
              g.lineWidth = 1.4;
              for (let b = 2; b < ts; b += 13) {
                g.beginPath();
                g.moveTo(ox + b, oy + minY + 7);
                g.lineTo(ox + b + 4, oy + minY + 13);
                g.lineTo(ox + b + 8, oy + minY + 7);
                g.stroke();
              }
            } else if (map.theme === 'snow') {
              // Billowing rounded snow mounds
              g.fillStyle = '#ffffff';
              g.strokeStyle = '#7c9cb8';
              g.lineWidth = 1.2;
              for (let b = 0; b < ts; b += 16) {
                g.beginPath();
                g.arc(ox + b + 8, oy + minY + 8, 7, 0, Math.PI);
                g.fill();
                g.stroke();
              }
            } else if (map.theme === 'desert') {
              // Scalloped warm sand lip
              g.fillStyle = '#fae0a2';
              for (let b = 2; b < ts; b += 16) {
                g.beginPath();
                g.ellipse(ox + b + 6, oy + minY + 9, 6, 3, 0, 0, Math.PI);
                g.fill();
              }
            }
          }
        }
        g.restore();

        // Crisp exposed comic outline around solid faces
        const topEmpty = ty === 0 || !map.tiles[(ty - 1) * map.width + tx];
        const botEmpty = ty === map.height - 1 || !map.tiles[(ty + 1) * map.width + tx];
        const leftEmpty = tx === 0 || !map.tiles[ty * map.width + (tx - 1)];
        const rightEmpty = tx === map.width - 1 || !map.tiles[ty * map.width + (tx + 1)];

        // Hanging icicles on Snow exposed ceilings
        if (map.theme === 'snow' && botEmpty && type === 1 && ((tx + ty) % 2 === 0)) {
          g.fillStyle = '#e8f5ff';
          g.strokeStyle = th.ink;
          g.lineWidth = 1.6;
          for (let ic = 8; ic < ts - 8; ic += 20) {
            const ilen = 8 + ((tx * 7 + ic) % 9);
            g.beginPath();
            g.moveTo(ox + ic, oy + ts);
            g.lineTo(ox + ic + 4, oy + ts + ilen);
            g.lineTo(ox + ic + 8, oy + ts);
            g.closePath();
            g.fill();
            g.stroke();
          }
        }

        g.strokeStyle = th.ink;
        g.lineWidth = 2.6;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        if (type !== 1 || topEmpty || botEmpty || leftEmpty || rightEmpty) {
          g.beginPath();
          for (let k = 0; k < poly.length; k++) {
            const p1 = poly[k];
            const p2 = poly[(k + 1) % poly.length];
            if (type === 1) {
              if (p1[1] === 0 && p2[1] === 0 && !topEmpty) continue;
              if (p1[1] === 64 && p2[1] === 64 && !botEmpty) continue;
              if (p1[0] === 0 && p2[0] === 0 && !leftEmpty) continue;
              if (p1[0] === 64 && p2[0] === 64 && !rightEmpty) continue;
            }
            g.moveTo(ox + p1[0], oy + p1[1]);
            g.lineTo(ox + p2[0], oy + p2[1]);
          }
          g.stroke();
        }
      }
    }

    // 4. Foreground Props (Bushes / Rocks)
    for (const pr of map.props || []) {
      if (pr.fg) drawMapProp(g, pr);
    }

    this.tileCache = off;
    this.cachedMapId = map.id + '_' + map.width;
  }

  drawCinematicOverlay(ctx, game, w, h) {
    const theme = game.map?.theme || 'jungle';
    const elapsed = game.elapsed || 0;
    const moteColors = {
      desert: '255, 224, 170',
      snow: '232, 246, 255',
      jungle: '205, 255, 196',
      moon: '166, 202, 255',
    };
    const col = moteColors[theme] || '255, 255, 255';

    // Slow sunlit dust motes add depth between the terrain and the HUD.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.motes) {
      const x = (((m.x + elapsed * m.vx) % 1) + 1) % 1 * w;
      const wave = Math.sin(elapsed * m.sway + m.phase) * 0.012;
      const y = ((((m.y + elapsed * m.vy + wave) % 1) + 1) % 1) * h;
      const twinkle = 0.5 + 0.5 * Math.sin(elapsed * m.tw + m.phase);
      ctx.fillStyle = `rgba(${col}, ${0.05 + m.a * twinkle * 0.16})`;
      ctx.beginPath();
      ctx.arc(x, y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Soft cinematic vignette + top light so the arena feels lit, not flat.
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.34, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(0.66, 'rgba(0, 0, 0, 0.07)');
    vig.addColorStop(1, 'rgba(0, 0, 0, 0.38)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    const top = ctx.createLinearGradient(0, 0, 0, h * 0.42);
    top.addColorStop(0, theme === 'moon' ? 'rgba(130, 178, 255, 0.07)' : 'rgba(255, 244, 205, 0.08)');
    top.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, w, h * 0.42);
  }

  renderOverlayUi(ctx, game, w, h) {
    const player = game.player;
    const map = game.map;
    if (map?.theme === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      for (const sf of this.snowflakes) {
        const sx = ((sf.x + game.elapsed * 0.025) % 1) * w;
        const sy = ((sf.y + game.elapsed * sf.s) % 1) * h;
        ctx.beginPath();
        ctx.arc(sx, sy, sf.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    this.drawCinematicOverlay(ctx, game, w, h);
    if (player && player.damageFlash > 0) {
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.28, w * 0.5, h * 0.5, w * 0.72);
      vig.addColorStop(0, 'rgba(200,20,20,0)');
      vig.addColorStop(1, `rgba(210,20,20,${player.damageFlash * 0.48})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }
    if (game.state === 'playing' && player?.alive) {
      this.drawEnemyAlerts(ctx, game, w, h);
      this.drawRadar(ctx, game, 14, 70);
    }
    if (!game.useTouchControls && game.state === 'playing' && player?.alive) {
      this.drawCrosshair(ctx, game.input.mouseX, game.input.mouseY, game.hitmarkerTimer > 0);
    }
    if ((game.useTouchControls && game.state === 'playing') || game.previewSticks) {
      this.drawTouchSticks(ctx, game.touch, w, h, game.hudPrefs);
    }
  }

  render(game) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    const w = this.viewW;
    const h = this.viewH;

    if (this.phaser && !this.phaser.failed) {
      this.phaser.resize(w, h);
      this.phaser.sync(game);
      if (this.uiCanvas && this.uiCtx) {
        if (this.uiCanvas.width !== Math.floor(w * dpr) || this.uiCanvas.height !== Math.floor(h * dpr)) {
          this.uiCanvas.width = Math.floor(w * dpr);
          this.uiCanvas.height = Math.floor(h * dpr);
        }
        const uctx = this.uiCtx;
        uctx.setTransform(1, 0, 0, 1, 0, 0);
        uctx.clearRect(0, 0, this.uiCanvas.width, this.uiCanvas.height);
        uctx.save();
        uctx.scale(dpr, dpr);
        if (this.phaser.ready) {
          if (game.state === 'menu') {
            renderHomeBackdrop(uctx, w, h, game.elapsed);
            if (game.previewSticks) this.drawTouchSticks(uctx, game.touch, w, h, game.hudPrefs);
          } else {
            this.renderOverlayUi(uctx, game, w, h);
          }
          uctx.restore();
          return;
        }
        uctx.restore();
      }
      if (this.phaser.ready) return;
    }

    const targetCanvas = this.ctx ? this.canvas : this.uiCanvas;
    const ctx = this.ctx || this.uiCtx;
    if (!targetCanvas || !ctx) return;
    if (targetCanvas.width !== Math.floor(w * dpr) || targetCanvas.height !== Math.floor(h * dpr)) {
      targetCanvas.width = Math.floor(w * dpr);
      targetCanvas.height = Math.floor(h * dpr);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    ctx.save();
    ctx.scale(dpr, dpr);

    if (game.state === 'menu') {
      renderHomeBackdrop(ctx, w, h, game.elapsed);
      if (game.previewSticks) {
        this.drawTouchSticks(ctx, game.touch, w, h, game.hudPrefs);
      }
      ctx.restore();
      return;
    }

    const map = game.map;
    if (!this.tileCache || this.cachedMapId !== map.id + '_' + map.width) {
      this.buildMapCache(map);
    }

    const th = THEMES[map.theme] || THEMES.jungle;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, th.skyTop);
    skyGrad.addColorStop(0.6, th.skyMid);
    skyGrad.addColorStop(1, th.skyBot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    const alpha = game.renderAlpha ?? 1;
    const cam = game.camera;
    const camX = lerpVal(cam.prevX ?? cam.x, cam.x, alpha);
    const camY = lerpVal(cam.prevY ?? cam.y, cam.y, alpha);
    const camZoom = lerpVal(cam.prevZoom ?? cam.zoom, cam.zoom, alpha);

    const themeBg = getBackdropImage(map.theme || 'jungle');
    if (themeBg) {
      const imgScale = Math.max(w / themeBg.naturalWidth, h / themeBg.naturalHeight);
      const dw = themeBg.naturalWidth * imgScale;
      const dh = themeBg.naturalHeight * imgScale;
      const scroll = ((camX * 0.09) % (dw * 2) + (dw * 2)) % (dw * 2);
      const dy = (h - dh) * 0.5;
      for (let tileIdx = -1; tileIdx <= 2; tileIdx++) {
        const xPos = tileIdx * dw - scroll;
        if (xPos + dw < -10 || xPos > w + 10) continue;
        ctx.save();
        if (Math.abs(tileIdx) % 2 === 1) {
          ctx.translate(xPos + dw, dy);
          ctx.scale(-1, 1);
          ctx.drawImage(themeBg, 0, 0, dw + 1, dh);
        } else {
          ctx.drawImage(themeBg, xPos, dy, dw + 1, dh);
        }
        ctx.restore();
      }
      // Subtle atmospheric veil so mid-ground tiles & projectiles retain razor-sharp contrast
      ctx.fillStyle = map.theme === 'moon' ? 'rgba(6, 10, 20, 0.22)' : 'rgba(245, 250, 255, 0.14)';
      ctx.fillRect(0, 0, w, h);
    } else if (map.theme === 'moon') {
      for (const s of this.stars) {
        ctx.fillStyle = `rgba(255,255,255,${s.a})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#336fd1';
      ctx.beginPath();
      ctx.arc(w * 0.82, h * 0.22, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4ea854';
      ctx.beginPath();
      ctx.arc(w * 0.81, h * 0.21, 13, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Distant soft mountain ridge matching bg_new / bgSnow_new / bgDesert_new
      if (map.theme === 'desert') {
        this.drawParallaxPyramids(ctx, w, h, camX * 0.08, th.mountain);
      } else {
        this.drawParallaxHills(ctx, w, h, camX * 0.07, th.mountain, h * 0.48, 42, 0.0028);
      }
      if (map.theme === 'jungle') {
        this.drawJungleSilhouettes(ctx, w, h, camX * 0.16, th.hill1, h * 0.63);
        this.drawJungleSilhouettes(ctx, w, h, camX * 0.28, th.hill2, h * 0.77);
      } else if (map.theme === 'snow') {
        this.drawPineSilhouettes(ctx, w, h, camX * 0.16, th.hill1, h * 0.62);
        this.drawPineSilhouettes(ctx, w, h, camX * 0.28, th.hill2, h * 0.76);
      } else {
        this.drawParallaxHills(ctx, w, h, camX * 0.16, th.hill1, h * 0.65, 30, 0.003);
        this.drawParallaxHills(ctx, w, h, camX * 0.28, th.hill2, h * 0.78, 26, 0.0045);
      }
    }

    // 2. World Transform (Smooth 120Hz Interpolated Camera)
    ctx.save();
    const shakeX = game.shake > 0.2 ? (Math.random() - 0.5) * game.shake : 0;
    const shakeY = game.shake > 0.2 ? (Math.random() - 0.5) * game.shake : 0;
    ctx.translate(w * 0.5 + shakeX, h * 0.5 + shakeY);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-camX, -camY);

    // Draw ONLY visible viewport region of tileCache for 4x faster mobile GPU rendering
    const halfViewW = (w * 0.5) / Math.max(0.2, camZoom) + 32;
    const halfViewH = (h * 0.5) / Math.max(0.2, camZoom) + 32;
    const sx0 = Math.max(0, Math.floor(camX - halfViewW));
    const sy0 = Math.max(0, Math.floor(camY - halfViewH));
    const sx1 = Math.min(this.tileCache.width, Math.ceil(camX + halfViewW));
    const sy1 = Math.min(this.tileCache.height, Math.ceil(camY + halfViewH));
    if (sx1 > sx0 && sy1 > sy0) {
      ctx.drawImage(this.tileCache, sx0, sy0, sx1 - sx0, sy1 - sy0, sx0, sy0, sx1 - sx0, sy1 - sy0);
    }

    // Subtle High-Altitude & Abyss Out-of-Bounds Warning Markers
    const mapMaxW = map.width * map.tileSize;
    const mapMaxH = map.height * map.tileSize;
    ctx.save();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.48)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(0, -480); ctx.lineTo(mapMaxW, -480);
    ctx.moveTo(0, mapMaxH + 420); ctx.lineTo(mapMaxW, mapMaxH + 420);
    ctx.stroke();
    ctx.restore();

    for (const pk of game.pickups) {
      if (!pk.active) continue;
      this.drawPickup(ctx, pk, game.elapsed, game.player?.nearPickup?.id === pk.id);
    }

    for (const cloud of game.gasClouds) {
      const alpha = Math.min(1, cloud.life / 1.5) * 0.45;
      const grad = ctx.createRadialGradient(cloud.x, cloud.y, 10, cloud.x, cloud.y, cloud.radius);
      grad.addColorStop(0, `rgba(125, 232, 58, ${alpha})`);
      grad.addColorStop(0.65, `rgba(75, 175, 38, ${alpha * 0.8})`);
      grad.addColorStop(1, 'rgba(50, 120, 25, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cloud.x, cloud.y, cloud.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const gr of game.grenades) {
      const gx = lerpVal(gr.prevX ?? gr.x, gr.x, alpha);
      const gy = lerpVal(gr.prevY ?? gr.y, gr.y, alpha);
      const ga = lerpVal(gr.prevAngle ?? gr.angle, gr.angle, alpha);
      drawDetailedGrenade(ctx, gr.type, gx, gy, ga, gr.age, game.elapsed, 1);
    }

    for (const sh of game.shells || []) {
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.angle);
      ctx.fillStyle = '#e5b94c';
      ctx.strokeStyle = '#3d2c0b';
      ctx.lineWidth = 0.8;
      ctx.fillRect(-3.2, -1.4, 6.4, 2.8);
      ctx.strokeRect(-3.2, -1.4, 6.4, 2.8);
      ctx.restore();
    }

    for (const s of game.soldiers) {
      if (!s.alive) continue;
      const wpn = s.weapons[s.activeSlot];
      const sx = lerpVal(s.prevX ?? s.x, s.x, alpha);
      const sy = lerpVal(s.prevY ?? s.y, s.y, alpha);
      const sAim = lerpAngle(s.prevAimAngle ?? s.aimAngle, s.aimAngle, alpha);
      const sLean = lerpVal(s.prevLeanAngle ?? (s.leanAngle || 0), s.leanAngle || 0, alpha);
      const sWalk = lerpVal(s.prevWalkPhase ?? (s.walkPhase || 0), s.walkPhase || 0, alpha);
      drawCommandoFigure(ctx, {
        x: sx,
        y: sy,
        aimAngle: sAim,
        vx: s.vx,
        grounded: s.grounded,
        crouching: s.crouching,
        jetActive: s.jetActive,
        fuel: s.fuel,
        maxFuel: s.maxFuel,
        empTimer: s.empTimer,
        recoilAnim: s.recoilAnim,
        meleeSwingTimer: s.meleeSwingTimer,
        elapsed: game.elapsed,
        avatar: s.avatar || {},
        weaponId: wpn?.id || 'uzi',
        dualId: s.dualWeapon?.id || null,
        muzzleFlash: s.muzzleFlash || 0,
        leanAngle: sLean,
        walkPhase: sWalk,
      });

      // Name & Health Bar (show player callsign visibly to everyone)
      if (s.name) {
        const barW = 44;
        const bx = sx - barW / 2;
        const by = s.crouching ? sy - 38 : sy - 49;
        ctx.font = '900 11px Impact, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#0d1016';
        ctx.lineWidth = 3.2;
        ctx.strokeText(s.name, sx, by - 5);
        ctx.fillStyle = s.isPlayer ? '#fde047' : '#ffffff';
        ctx.fillText(s.name, sx, by - 5);

        if (!s.isPlayer || s.hp < s.maxHp) {
          ctx.fillStyle = 'rgba(10, 13, 20, 0.78)';
          ctx.fillRect(bx - 1, by - 1, barW + 2, 6);
          const pct = Math.max(0, s.hp / s.maxHp);
          ctx.fillStyle = pct > 0.5 ? '#43d96b' : pct > 0.25 ? '#f5b324' : '#ff3b3b';
          ctx.fillRect(bx, by, barW * pct, 4);
        }
      }

      if (s.chatText && s.chatTimer > 0) {
        const bubbleY = s.crouching ? sy - 58 : sy - 68;
        ctx.font = '800 10.5px system-ui, sans-serif';
        const tw = Math.min(148, Math.max(40, ctx.measureText(s.chatText).width + 14));
        ctx.fillStyle = 'rgba(15, 23, 35, 0.92)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(sx - tw / 2, bubbleY - 14, tw, 18, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.fillText(s.chatText, sx, bubbleY - 2);
      }
    }

    for (const p of game.projectiles) {
      this.drawProjectile(ctx, p);
    }

    for (const pt of game.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = a;
      if (pt.starburst) {
        // HDR Starburst Explosion Flare (blast_new.png style!)
        const rad = pt.size * (1.2 - a * 0.35);
        const grad = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, rad);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        grad.addColorStop(0.35, 'rgba(255, 224, 102, 0.85)');
        grad.addColorStop(0.7, 'rgba(255, 110, 24, 0.4)');
        grad.addColorStop(1, 'rgba(255, 90, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
        ctx.fill();

        // 8-point HDR radiant star spike
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.fillStyle = `rgba(255, 248, 220, ${a * 0.9})`;
        for (let r = 0; r < 2; r++) {
          ctx.rotate(Math.PI / 4);
          ctx.beginPath();
          ctx.moveTo(0, -rad * 0.95);
          ctx.lineTo(rad * 0.16, 0);
          ctx.lineTo(0, rad * 0.95);
          ctx.lineTo(-rad * 0.16, 0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      } else if (pt.ring) {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 4 * a + 1;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1.75 - a * 0.75), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    ctx.font = '900 13px Impact, system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const fn of game.floatTexts) {
      const a = Math.min(1, fn.life / 0.45);
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 3.5;
      ctx.strokeText(fn.text, fn.x, fn.y);
      ctx.fillStyle = fn.color;
      ctx.fillText(fn.text, fn.x, fn.y);
    }
    ctx.globalAlpha = 1;

    const player = game.player;
    drawAimLaser2D(ctx, game, alpha);

    // Hidden Mod: X-Ray Wall Hack ESP (see & track enemies through walls)
    if (game.mods?.wallHack && player) {
      const px0 = lerpVal(player.prevX ?? player.x, player.x, alpha);
      const py0 = lerpVal(player.prevY ?? player.y, player.y, alpha);
      ctx.save();
      for (const s of game.soldiers) {
        if (!s.alive || s.isPlayer) continue;
        const ex = lerpVal(s.prevX ?? s.x, s.x, alpha);
        const ey = lerpVal(s.prevY ?? s.y, s.y, alpha);
        const distM = Math.round(Math.hypot(ex - px0, ey - py0) / 32);
        ctx.strokeStyle = 'rgba(255, 48, 79, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(px0, py0 - 6);
        ctx.lineTo(ex, ey - 6);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = '#ff2a55';
        ctx.lineWidth = 2.2;
        ctx.strokeRect(ex - 16, ey - 32, 32, 54);
        ctx.fillStyle = '#ff2a55';
        ctx.font = '900 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${s.name} [${distM}m] ♥${Math.ceil(s.hp)}`, ex, ey - 37);
      }
      ctx.restore();
    }

    ctx.restore(); // end world transform

    this.drawCinematicOverlay(ctx, game, w, h);

    if (map.theme === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      for (const sf of this.snowflakes) {
        const sx = ((sf.x + game.elapsed * 0.025) % 1) * w;
        const sy = ((sf.y + game.elapsed * sf.s) % 1) * h;
        ctx.beginPath();
        ctx.arc(sx, sy, sf.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (player && player.damageFlash > 0) {
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.28, w * 0.5, h * 0.5, w * 0.72);
      vig.addColorStop(0, 'rgba(200,20,20,0)');
      vig.addColorStop(1, `rgba(210,20,20,${player.damageFlash * 0.48})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    if (game.state === 'playing' && player?.alive) {
      this.drawEnemyAlerts(ctx, game, w, h);
      this.drawRadar(ctx, game, 14, 70);
    }

    if (!game.useTouchControls && game.state === 'playing' && player?.alive) {
      this.drawCrosshair(ctx, game.input.mouseX, game.input.mouseY, game.hitmarkerTimer > 0);
    }

    if ((game.useTouchControls && game.state === 'playing') || game.previewSticks) {
      this.drawTouchSticks(ctx, game.touch, w, h, game.hudPrefs);
    }

    ctx.restore();
  }

  drawJungleSilhouettes(ctx, w, h, scrollX, color, baseY) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = -20; x <= w + 40; x += 26) {
      const wx = x + scrollX;
      const peak = Math.sin(wx * 0.011) * 18 + Math.cos(wx * 0.037) * 14 + ((Math.floor(wx / 26) % 2 === 0) ? -14 : 8);
      ctx.lineTo(x, baseY + peak);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  drawPineSilhouettes(ctx, w, h, scrollX, color, baseY) {
    ctx.fillStyle = color;
    ctx.fillRect(0, baseY + 12, w, h - baseY);
    const step = 42;
    const off = ((scrollX % step) + step) % step;
    for (let x = -off - step; x <= w + step; x += step) {
      const th = 42 + ((Math.abs(Math.floor((x + scrollX) / step)) * 17) % 26);
      ctx.beginPath();
      ctx.moveTo(x, baseY + 14 - th);
      ctx.lineTo(x + 24, baseY + 16);
      ctx.lineTo(x - 24, baseY + 16);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawEnemyAlerts(ctx, game, w, h) {
    const cam = game.camera;
    const halfW = (w * 0.5) / cam.zoom;
    const halfH = (h * 0.5) / cam.zoom;
    for (const s of game.soldiers) {
      if (!s.alive || s.isPlayer) continue;
      const dx = s.x - cam.x;
      const dy = s.y - cam.y;
      if (Math.abs(dx) <= halfW && Math.abs(dy) <= halfH) continue;
      if (Math.hypot(dx, dy) > 1350) continue;

      const ang = Math.atan2(dy, dx);
      const sx = Math.max(30, Math.min(w - 30, w * 0.5 + (dx / Math.max(Math.abs(dx / (w * 0.46)), Math.abs(dy / (h * 0.44))))));
      const sy = Math.max(70, Math.min(h - 30, h * 0.5 + (dy / Math.max(Math.abs(dx / (w * 0.46)), Math.abs(dy / (h * 0.44))))));

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ang);
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-6, -6);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  drawParallaxPyramids(ctx, w, h, scrollX, color) {
    ctx.fillStyle = color;
    for (let i = -1; i < 4; i++) {
      const px = ((i * 420 - (scrollX % 420)) + 420) % 1680 - 220;
      const base = h * 0.72;
      const size = 145 + ((i + 4) % 2) * 55;
      ctx.beginPath();
      ctx.moveTo(px - size, base);
      ctx.lineTo(px, base - size * 0.78);
      ctx.lineTo(px + size, base);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawParallaxHills(ctx, w, h, scrollX, color, baseY, amp, freq) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 40; x += 28) {
      const wx = x + scrollX;
      const y = baseY + Math.sin(wx * freq) * amp + Math.cos(wx * freq * 2.1) * (amp * 0.42);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  drawRadar(ctx, game, rx, ry) {
    const rw = 122;
    const rh = 58;
    const map = game.map;
    const sx = rw / (map.width * map.tileSize);
    const sy = rh / (map.height * map.tileSize);

    ctx.save();
    ctx.fillStyle = 'rgba(12, 18, 26, 0.76)';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(135, 165, 190, 0.32)';
    for (let ty = 0; ty < map.height; ty += 2) {
      for (let tx = 0; tx < map.width; tx += 2) {
        if (map.tiles[ty * map.width + tx]) {
          ctx.fillRect(rx + tx * map.tileSize * sx, ry + ty * map.tileSize * sy, 3, 2);
        }
      }
    }

    ctx.fillStyle = '#ffd147';
    for (const pk of game.pickups) {
      if (!pk.active) continue;
      ctx.fillRect(rx + pk.x * sx - 1, ry + pk.y * sy - 1, 2.2, 2.2);
    }

    for (const s of game.soldiers) {
      if (!s.alive) continue;
      ctx.fillStyle = s.isPlayer ? '#4ade80' : '#ef4444';
      ctx.beginPath();
      ctx.arc(rx + s.x * sx, ry + s.y * sy, s.isPlayer ? 3.2 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawPickup(ctx, pk, elapsed, isNear = false) {
    const bob = Math.sin(elapsed * 4.2 + pk.x * 0.02) * 4;
    const x = pk.x;
    const y = pk.y + bob;
    const isHealth = pk.itemId === 'healthpack';
    const isBoost = pk.itemId === 'boosttank';
    const ringColor = isNear ? '#fde047' : isHealth ? '#4ade80' : isBoost ? '#38bdf8' : '#facc15';

    ctx.save();
    if (isNear) {
      const pulse = 25 + Math.sin(elapsed * 10) * 3;
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(x, y, pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = ringColor + '30';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.stroke();

    if (isNear && !isHealth && !isBoost) {
      const wLabel = WEAPONS[pk.itemId]?.name || pk.itemId;
      ctx.font = '900 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0e1116';
      ctx.fillRect(x - 36, y - 38, 72, 15);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x - 36, y - 38, 72, 15);
      ctx.fillStyle = '#fde047';
      ctx.fillText(`GET ${wLabel}`, x, y - 27.5);
    }

    if (isHealth) {
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x - 12, y - 10, 24, 20, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e63946';
      ctx.fillRect(x - 3, y - 6.5, 6, 13);
      ctx.fillRect(x - 6.5, y - 3, 13, 6);
    } else if (isBoost) {
      ctx.fillStyle = '#0ea5e9';
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x - 9, y - 11, 8, 22, 3);
      ctx.roundRect(x + 1, y - 11, 8, 22, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(x - 6, y - 7, 2, 10);
      ctx.fillRect(x + 4, y - 7, 2, 10);
    } else if (WEAPONS[pk.itemId]?.category === 'nade') {
      drawDetailedGrenade(ctx, pk.itemId, x, y, 0, 0, elapsed, 1.15);
    } else {
      drawDetailedWeapon(ctx, pk.itemId, { ox: x - 14, oy: y, scale: 0.78, spinPhase: elapsed });
    }

    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#0d1016';
    ctx.lineWidth = 3.2;
    const label = isHealth ? 'MEDKIT' : isBoost ? 'BOOST' : (WEAPONS[pk.itemId]?.name || pk.itemId);
    ctx.strokeText(label, x, y - 24);
    ctx.fillStyle = '#fff';
    ctx.fillText(label, x, y - 24);
    ctx.restore();
  }

  drawProjectile(ctx, p) {
    ctx.save();
    if (p.kind === 'saw') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin || 0);
      ctx.fillStyle = '#e2e9f2';
      ctx.strokeStyle = '#15181e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const r = i % 2 === 0 ? 12 : 7.5;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'rocket') {
      const ang = Math.atan2(p.vy, p.vx);
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-10, -3.5, 20, 7);
      ctx.strokeRect(-10, -3.5, 20, 7);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-11, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'flame') {
      const a = Math.max(0.15, p.life / p.maxLife);
      ctx.globalAlpha = a * 0.88;
      ctx.fillStyle = a > 0.55 ? '#ffea61' : a > 0.25 ? '#ff7b1c' : '#d4331a';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7 + (1 - a) * 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'emp') {
      ctx.strokeStyle = '#48e8ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#c9faff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'beam') {
      ctx.strokeStyle = p.color || '#48f0ff';
      ctx.lineWidth = p.width || 3;
      ctx.beginPath();
      ctx.moveTo(p.prevX, p.prevY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    } else {
      ctx.strokeStyle = p.color || '#ffe169';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.prevX, p.prevY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawCrosshair(ctx, mx, my, hitActive) {
    ctx.save();
    ctx.translate(mx, my);
    ctx.strokeStyle = hitActive ? '#ff3b3b' : '#ffffff';
    ctx.lineWidth = 2;
    const g = 5, l = 13;
    ctx.beginPath();
    ctx.moveTo(-l, 0); ctx.lineTo(-g, 0);
    ctx.moveTo(g, 0); ctx.lineTo(l, 0);
    ctx.moveTo(0, -l); ctx.lineTo(0, -g);
    ctx.moveTo(0, g); ctx.lineTo(0, l);
    ctx.stroke();
    if (hitActive) {
      ctx.beginPath();
      ctx.moveTo(-8, -8); ctx.lineTo(-3, -3);
      ctx.moveTo(8, -8); ctx.lineTo(3, -3);
      ctx.moveTo(-8, 8); ctx.lineTo(-3, 3);
      ctx.moveTo(8, 8); ctx.lineTo(3, 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawTouchSticks(ctx, touch, w, h, hudPrefs = null) {
    const restLeftX = hudPrefs?.leftStick?.x !== undefined ? hudPrefs.leftStick.x * w : 96;
    const restLeftY = hudPrefs?.leftStick?.y !== undefined ? hudPrefs.leftStick.y * h : h - 98;
    const restRightX = hudPrefs?.rightStick?.x !== undefined ? hudPrefs.rightStick.x * w : w - 96;
    const restRightY = hudPrefs?.rightStick?.y !== undefined ? hudPrefs.rightStick.y * h : h - 98;
    const padAlpha = hudPrefs?.opacity ?? 1;

    const drawPad = (st, rx, ry, isRight) => {
      const bx = st.active ? st.baseX : rx;
      const by = st.active ? st.baseY : ry;
      const cx = st.active ? st.curX : rx;
      const cy = st.active ? st.curY : ry;
      const maxR = st.maxR;

      ctx.save();
      ctx.globalAlpha = padAlpha;
      // Frosted tactical outer bezel
      ctx.fillStyle = 'rgba(12, 18, 28, 0.44)';
      ctx.strokeStyle = isRight
        ? (touch.rightFiring ? 'rgba(239, 68, 68, 0.95)' : 'rgba(251, 191, 36, 0.58)')
        : 'rgba(56, 189, 248, 0.56)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by, maxR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (isRight) {
        // Inner AIM-only threshold vs outer FIRE trigger zone (zero clipped text)
        const fireR = maxR * 0.46;
        ctx.strokeStyle = touch.rightFiring ? 'rgba(239, 68, 68, 0.85)' : 'rgba(251, 191, 36, 0.58)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(bx, by, fireR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = touch.rightFiring ? '#fca5a5' : 'rgba(253, 224, 71, 0.82)';
        ctx.font = '900 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(touch.rightFiring ? '🔥 FIRE' : 'AIM', bx, by - maxR + 15);
        ctx.fillStyle = 'rgba(248, 113, 113, 0.82)';
        ctx.fillText('SHOOT', bx, by + maxR - 9);

        const aimAng = touch.lastAimAngle ?? 0;
        if (st.active || touch.rightFiring) {
          ctx.strokeStyle = touch.rightFiring ? 'rgba(239, 68, 68, 0.72)' : 'rgba(253, 224, 71, 0.5)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(aimAng) * maxR, by + Math.sin(aimAng) * maxR);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
        ctx.font = '900 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('▲ JET', bx, by - maxR + 15);
        ctx.fillText('▼ DUCK', bx, by + maxR - 9);
        ctx.fillText('◄', bx - maxR + 11, by + 3.5);
        ctx.fillText('►', bx + maxR - 11, by + 3.5);
      }

      const knobR = isRight ? 25 : 24;
      ctx.fillStyle = isRight
        ? (touch.rightFiring ? '#ef4444' : '#f59e0b')
        : '#0284c7';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, knobR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.arc(cx - 5, cy - 6, knobR * 0.42, 0, Math.PI * 2);
      ctx.fill();

      // Target reticle inside Aim stick knob
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      if (isRight) {
        ctx.moveTo(cx - 7, cy); ctx.lineTo(cx + 7, cy);
        ctx.moveTo(cx, cy - 7); ctx.lineTo(cx, cy + 7);
      }
      ctx.stroke();
      ctx.restore();
    };

    drawPad(touch.left, restLeftX, restLeftY, false);
    drawPad(touch.right, restRightX, restRightY, true);
  }
}

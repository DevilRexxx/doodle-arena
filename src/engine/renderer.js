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
  leather:  { name: 'Leather Jacket', body: '#26282e', dark: '#14161a', helmet: '#1c1f24', pants: '#1a1d24', style: 'jacket' },
  bomber:   { name: 'Brown Bomber',   body: '#6b4a2f', dark: '#4a3120', helmet: '#5a3d27', pants: '#2c3038', style: 'jacket' },
  hoodie:   { name: 'Grey Hoodie',    body: '#4b5563', dark: '#313a47', helmet: '#4b5563', pants: '#2f3540', style: 'hoodie' },
  trench:   { name: 'Trench Coat',    body: '#8a6a45', dark: '#5f472d', helmet: '#7a5c3b', pants: '#3c3a36', style: 'trench' },
  track:    { name: 'Red Tracksuit',  body: '#b3262e', dark: '#7c171d', helmet: '#b3262e', pants: '#8f1c23', style: 'track' },
  heroIron:    { name: 'Iron Man Suit',  body: '#b3261e', dark: '#7f1210', helmet: '#d4a017', pants: '#8f1a14', style: 'bodysuit' },
  heroSpider:  { name: 'Spider Suit',    body: '#c62828', dark: '#8e1b1b', helmet: '#c62828', pants: '#1d4ed8', style: 'bodysuit' },
  heroHulk:    { name: 'Hulk Body',      body: '#4d9b45', dark: '#2f6b2c', helmet: '#4d9b45', pants: '#5b3f8c', style: 'bodysuit' },
  heroThor:    { name: 'Asgard Armor',   body: '#6b7280', dark: '#3f4650', helmet: '#8a939f', pants: '#3f3f46', style: 'bodysuit' },
  heroSuper:   { name: 'Krypton Suit',   body: '#1e4fa8', dark: '#12336e', helmet: '#1e4fa8', pants: '#1e4fa8', style: 'bodysuit' },
  heroBat:     { name: 'Gotham Armor',   body: '#2b2f36', dark: '#15181c', helmet: '#15181c', pants: '#22262c', style: 'bodysuit' },
  heroJoker:   { name: 'Clown Prince',   body: '#6b2f8a', dark: '#46205c', helmet: '#6b2f8a', pants: '#3a2f52', style: 'bodysuit' },
  heroWidow:   { name: 'Red Room Suit',  body: '#1c1f26', dark: '#0c0e12', helmet: '#1c1f26', pants: '#1c1f26', style: 'bodysuit' },
  heroFlash:   { name: 'Speed Suit',     body: '#b91c1c', dark: '#7f1212', helmet: '#b91c1c', pants: '#b91c1c', style: 'bodysuit' },
  heroCap:     { name: 'Sentinel Suit',  body: '#1e3a8a', dark: '#172554', helmet: '#1e3a8a', pants: '#1e3a8a', style: 'bodysuit' },
  heroThanos:  { name: 'Titan Armor',    body: '#5b3a7a', dark: '#3b2452', helmet: '#c8a24a', pants: '#2f2440', style: 'bodysuit' },
  heroStrange: { name: 'Mystic Robe',    body: '#1e3a5f', dark: '#13263f', helmet: '#1e3a5f', pants: '#1e3a5f', style: 'bodysuit' },
  heroRider:   { name: 'Hellfire Jacket', body: '#1a1a1a', dark: '#0a0a0a', helmet: '#1a1a1a', pants: '#1a1a1a', style: 'bodysuit' },
};

// Full roster of playable superhero costumes. Each hero overrides the garment
// palette and gets a hand-drawn head/torso overlay in drawCommandoFigure().
export const HERO_PRESETS = {
  ironman:    { name: 'Iron Man',      suit: 'heroIron',    skin: 'fair',  headFill: '#b3261e', power: '#67e8f9', cape: null,   gender: 'male' },
  spiderman:  { name: 'Spider-Man',    suit: 'heroSpider',  skin: 'fair',  headFill: '#c62828', power: '#f8fafc', cape: null,   gender: 'male' },
  hulk:       { name: 'Hulk',          suit: 'heroHulk',    skin: 'olive', headFill: null,      power: '#a3e635', cape: null,   gender: 'male' },
  thor:       { name: 'Thor',          suit: 'heroThor',    skin: 'fair',  headFill: null,      power: '#facc15', cape: '#8f1d1d', gender: 'male' },
  superman:   { name: 'Superman',      suit: 'heroSuper',   skin: 'fair',  headFill: null,      power: '#ef4444', cape: '#b91c1c', gender: 'male' },
  batman:     { name: 'Batman',        suit: 'heroBat',     skin: 'peach', headFill: '#22262c', power: '#facc15', cape: '#0b0d11', gender: 'male' },
  joker:      { name: 'Joker',         suit: 'heroJoker',   skin: 'fair',  headFill: '#f1efe4', power: '#22c55e', cape: null,   gender: 'male' },
  blackwidow: { name: 'Black Widow',   suit: 'heroWidow',   skin: 'fair',  headFill: null,      power: '#ef4444', cape: null,   gender: 'female' },
  flash:      { name: 'The Flash',     suit: 'heroFlash',   skin: 'fair',  headFill: '#b91c1c', power: '#facc15', cape: null,   gender: 'male' },
  capamerica: { name: 'Captain America', suit: 'heroCap',   skin: 'fair',  headFill: '#1e3a8a', power: '#f8fafc', cape: null,   gender: 'male' },
  thanos:     { name: 'Thanos',        suit: 'heroThanos',  skin: 'olive', headFill: '#6b4a8a', power: '#c8a24a', cape: '#3b2452', gender: 'male' },
  drstrange:  { name: 'Dr. Strange',   suit: 'heroStrange', skin: 'peach', headFill: null,      power: '#f97316', cape: '#9f1239', gender: 'male' },
  ghostrider: { name: 'Ghost Rider',   suit: 'heroRider',   skin: 'grey',  headFill: '#e7e5e4', power: '#fb923c', cape: null,   gender: 'male' },
};

export const HERO_OPTIONS = [
  { id: 'none', name: 'No Hero' },
  ...Object.entries(HERO_PRESETS).map(([id, h]) => ({ id, name: h.name })),
];

export const GENDER_OPTIONS = [
  { id: 'male', name: 'Male' },
  { id: 'female', name: 'Female' },
];

export const GLOVE_OPTIONS = [
  { id: 'tactical', name: 'Tactical' },
  { id: 'fingerless', name: 'Fingerless' },
  { id: 'leather', name: 'Leather' },
  { id: 'armored', name: 'Armored' },
  { id: 'energy', name: 'Energy' },
  { id: 'none', name: 'Bare Hand' },
];

export const BOOT_OPTIONS = [
  { id: 'combat', name: 'Combat Boot' },
  { id: 'jungle', name: 'Jungle Boot' },
  { id: 'sneaker', name: 'Sneaker' },
  { id: 'armored', name: 'Armored' },
  { id: 'hero', name: 'Hero Boot' },
];

const GLOVE_STYLES = {
  tactical:  { fill: '#242934', accent: '#4b5563', fingers: false },
  fingerless:{ fill: '#5b4632', accent: '#8a6a48', fingers: true },
  leather:   { fill: '#3a2a1d', accent: '#6b4c33', fingers: false },
  armored:   { fill: '#4b5563', accent: '#cbd5e1', fingers: false },
  energy:    { fill: '#0e7490', accent: '#67e8f9', fingers: false, glow: true },
  none:      { fill: null, accent: null, fingers: true },
};

const BOOT_STYLES = {
  combat:  { fill: '#242932', accent: '#9ca3af', sole: '#11151b' },
  jungle:  { fill: '#6b4f31', accent: '#c9a26b', sole: '#3b2a18' },
  sneaker: { fill: '#e2e8f0', accent: '#ef4444', sole: '#cbd5e1' },
  armored: { fill: '#4b5563', accent: '#d4a017', sole: '#1f2937' },
  hero:    { fill: '#8f1d1d', accent: '#facc15', sole: '#11151b' },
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
  { id: 'ponytail', name: 'Ponytail' },
  { id: 'bob',     name: 'Bob Cut' },
  { id: 'wavy',    name: 'Long Wavy' },
  { id: 'pixie',   name: 'Pixie' },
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
  { name: 'Iron Man',    avatar: { skin: 'fair',  suit: 'heroIron',    hat: 'none', hair: 'short', hairColor: 'black', eyewear: 'classic', beard: 'clean', pack: 'nitro',   gender: 'male',   gloves: 'energy',   boots: 'hero', hero: 'ironman' } },
  { name: 'Spider-Man',  avatar: { skin: 'fair',  suit: 'heroSpider',  hat: 'none', hair: 'short', hairColor: 'black', eyewear: 'classic', beard: 'clean', pack: 'twin',    gender: 'male',   gloves: 'tactical', boots: 'hero', hero: 'spiderman' } },
  { name: 'Batman',      avatar: { skin: 'peach', suit: 'heroBat',     hat: 'none', hair: 'short', hairColor: 'black', eyewear: 'classic', beard: 'clean', pack: 'stealth', gender: 'male',   gloves: 'armored',  boots: 'hero', hero: 'batman' } },
  { name: 'Superman',    avatar: { skin: 'fair',  suit: 'heroSuper',   hat: 'none', hair: 'short', hairColor: 'black', eyewear: 'classic', beard: 'clean', pack: 'twin',    gender: 'male',   gloves: 'tactical', boots: 'hero', hero: 'superman' } },
  { name: 'Hulk',        avatar: { skin: 'olive', suit: 'heroHulk',    hat: 'none', hair: 'none',  hairColor: 'black', eyewear: 'classic', beard: 'clean', pack: 'twin',    gender: 'male',   gloves: 'none',     boots: 'hero', hero: 'hulk' } },
  { name: 'Black Widow', avatar: { skin: 'fair',  suit: 'heroWidow',   hat: 'none', hair: 'bob',   hairColor: 'red',   eyewear: 'classic', beard: 'clean', pack: 'stealth', gender: 'female', gloves: 'tactical', boots: 'hero', hero: 'blackwidow' } },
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
    earth: '#7b6647',
    earthDark: '#5a4833',
    pebble: '#8f8d82',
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

  if (packId === 'none') return;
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

function drawStar(ctx, cx, cy, outer, inner, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawHeroTorso(ctx, heroId, facing, suit, avatar = {}) {
  const fx = facing * 1.1;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (heroId === 'ironman') {
    // Gold chest plates + glowing arc reactor.
    ctx.fillStyle = '#d4a017';
    ctx.strokeStyle = '#5b3a05';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-10, -9); ctx.lineTo(-3.5, -9.5); ctx.lineTo(-2, -3); ctx.lineTo(-9.5, -2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, -9); ctx.lineTo(3.5, -9.5); ctx.lineTo(2, -3); ctx.lineTo(9.5, -2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-8, 0.5, 6, 3.5);
    ctx.fillRect(2, 0.5, 6, 3.5);
    const glow = ctx.createRadialGradient(fx, -4.2, 0.4, fx, -4.2, 6.5);
    glow.addColorStop(0, 'rgba(224, 255, 255, 0.98)');
    glow.addColorStop(0.42, 'rgba(103, 232, 249, 0.85)');
    glow.addColorStop(1, 'rgba(14, 116, 144, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(fx, -4.2, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e0ffff';
    ctx.strokeStyle = '#0e7490';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(fx, -4.2, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.arc(fx, -4.2, 4.1, 0, Math.PI * 2); ctx.stroke();
  } else if (heroId === 'spiderman') {
    // Web lattice + spider sigil over the red chest.
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.72)';
    ctx.lineWidth = 0.8;
    for (let r = 2.5; r <= 10; r += 2.5) {
      ctx.beginPath();
      ctx.ellipse(fx, -3.5, r * 0.95, r * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2 + 0.2;
      ctx.beginPath();
      ctx.moveTo(fx, -3.5);
      ctx.lineTo(fx + Math.cos(ang) * 10, -3.5 + Math.sin(ang) * 7.5);
      ctx.stroke();
    }
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.ellipse(fx, -3.2, 1.7, 2.7, 0, 0, Math.PI * 2); ctx.fill();
    for (const side of [-1, 1]) {
      for (let l = 0; l < 4; l++) {
        ctx.beginPath();
        ctx.moveTo(fx, -4.5 + l * 0.9);
        ctx.quadraticCurveTo(fx + side * (4 + l), -8 + l * 1.5, fx + side * (7 + l * 0.7), -6 + l * 2.1);
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#111';
        ctx.stroke();
      }
    }
    // Blue rib panels.
    ctx.fillStyle = 'rgba(29, 78, 216, 0.9)';
    ctx.beginPath(); ctx.moveTo(-11, -2); ctx.lineTo(-7.5, 4); ctx.lineTo(-9.5, 8); ctx.lineTo(-11, 8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(11, -2); ctx.lineTo(7.5, 4); ctx.lineTo(9.5, 8); ctx.lineTo(11, 8); ctx.closePath(); ctx.fill();
  } else if (heroId === 'hulk') {
    // Hulking bare chest, abs and torn purple shorts.
    ctx.fillStyle = 'rgba(20, 60, 20, 0.30)';
    ctx.beginPath(); ctx.ellipse(-5, -5, 5.5, 3.2, 0.2, 0, Math.PI * 2);
    ctx.ellipse(5, -5, 5.5, 3.2, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20, 50, 20, 0.55)';
    ctx.lineWidth = 1.1;
    for (let r = 0; r < 3; r++) {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.roundRect(side * 3 - 1.8, 0 + r * 2.6, 3.6, 1.9, 0.7);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#5b3f8c';
    ctx.beginPath();
    ctx.moveTo(-10, 4.4); ctx.lineTo(10, 4.4); ctx.lineTo(9.2, 9.4);
    ctx.lineTo(6, 7.8); ctx.lineTo(3.5, 9.6); ctx.lineTo(0, 8); ctx.lineTo(-3.5, 9.6);
    ctx.lineTo(-6, 7.8); ctx.lineTo(-9.2, 9.4);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(-4, 5); ctx.lineTo(-2, 9); ctx.stroke();
  } else if (heroId === 'thor') {
    // Asgardian plate discs, leather straps and gold buckle.
    ctx.strokeStyle = '#2b2f36';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(9, 4); ctx.moveTo(10, -8); ctx.lineTo(-9, 4); ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#5b6472';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(side * 5.2, -5.2, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath(); ctx.arc(side * 5.2, -5.2, 1.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-3, 5.3, 6, 3.2);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-1.2, 5.7, 2.4, 2.4);
  } else if (heroId === 'superman') {
    // Kryptonian shield.
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(fx, -8.6); ctx.lineTo(fx + 5.4, -6.8); ctx.lineTo(fx + 4.2, -1.2);
    ctx.lineTo(fx, 2.4); ctx.lineTo(fx - 4.2, -1.2); ctx.lineTo(fx - 5.4, -6.8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(fx + 2.2, -6.6);
    ctx.quadraticCurveTo(fx - 2.6, -4, fx + 1.4, -3.1);
    ctx.quadraticCurveTo(fx - 1.8, -2, fx - 2.2, -1.4);
    ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-11, 4.6, 22, 2.6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-11, 6.9, 22, 1.2);
  } else if (heroId === 'batman') {
    // Bat sigil + gold utility belt.
    ctx.fillStyle = '#0b0d11';
    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(fx, -5.4);
    ctx.quadraticCurveTo(fx + 2, -7.8, fx + 6.5, -6.6);
    ctx.lineTo(fx + 4.2, -3.2);
    ctx.lineTo(fx + 7.5, -2.6);
    ctx.quadraticCurveTo(fx + 3.4, -1.2, fx, 1.4);
    ctx.quadraticCurveTo(fx - 3.4, -1.2, fx - 7.5, -2.6);
    ctx.lineTo(fx - 4.2, -3.2);
    ctx.lineTo(fx - 6.5, -6.6);
    ctx.quadraticCurveTo(fx - 2, -7.8, fx, -5.4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-11, 4.6, 22, 3.4);
    ctx.fillStyle = '#a16207';
    for (let i = -3; i <= 3; i++) ctx.fillRect(i * 2.6 - 0.6, 5.2, 1.2, 2.2);
  } else if (heroId === 'joker') {
    // Purple tailcoat, green waistcoat, white shirt, red carnation.
    ctx.fillStyle = '#2f7d4f';
    ctx.beginPath(); ctx.moveTo(-7, -8); ctx.lineTo(0, 2); ctx.lineTo(7, -8); ctx.lineTo(7.5, 6); ctx.lineTo(-7.5, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.moveTo(-3.5, -8); ctx.lineTo(3.5, -8); ctx.lineTo(0, 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(-5.5, -6.5, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-0.8, -6.4, 1.6, 1.6);
    ctx.fillStyle = '#3b1d4f';
    ctx.fillRect(-10, 4.8, 20, 2.2);
  } else if (heroId === 'blackwidow') {
    // Red hourglass, gold widow-bite belt.
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(fx - 4.2, -7); ctx.lineTo(fx + 4.2, -2.2); ctx.lineTo(fx - 4.2, 2.2);
    ctx.lineTo(fx + 4.2, 2.2); ctx.lineTo(fx - 4.2, -2.2); ctx.lineTo(fx + 4.2, -7);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-10, 5, 20, 2.2);
    ctx.fillStyle = '#111';
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 4, 6.1, 1.1, 0, Math.PI * 2); ctx.fill(); }
  } else if (heroId === 'flash') {
    // Lightning chest badge + speed belt.
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(fx, -3.6, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(fx + 1.8, -7.4); ctx.lineTo(fx - 2.4, -3.4); ctx.lineTo(fx - 0.2, -3.2);
    ctx.lineTo(fx - 1.6, 0.2); ctx.lineTo(fx + 2.8, -4.2); ctx.lineTo(fx + 0.6, -4.4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-10, 5.2, 20, 2.2);
    ctx.fillStyle = '#7f1212';
    for (let i = -2; i <= 2; i++) ctx.fillRect(i * 4 - 0.6, 5.5, 1.2, 1.6);
  } else if (heroId === 'capamerica') {
    // Star shield crest + patriotic midriff stripes.
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(fx, -3.8, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dc2626';
    drawStar(ctx, fx, -3.8, 4.2, 1.7, 5); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    drawStar(ctx, fx, -3.8, 2.3, 0.95, 5); ctx.fill();
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-11, 3.6, 22, 1.4);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-11, 5, 22, 1.2);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-11, 6.2, 22, 1.4);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-11, 7.6, 22, 1);
  } else if (heroId === 'thanos') {
    // Gold cuirass with heavy shoulder rims.
    ctx.fillStyle = '#c8a24a';
    ctx.strokeStyle = '#6b4f14';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-9.5, -8.5); ctx.lineTo(9.5, -8.5); ctx.lineTo(7.5, 3.5);
    ctx.lineTo(0, 6); ctx.lineTo(-7.5, 3.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a3822f';
    ctx.fillRect(-7, -1.5, 14, 1.4);
    ctx.fillRect(-6, 1.5, 12, 1.4);
    ctx.fillStyle = '#5b3a7a';
    ctx.beginPath(); ctx.moveTo(-3, 4.5); ctx.lineTo(3, 4.5); ctx.lineTo(1.6, 8); ctx.lineTo(-1.6, 8); ctx.closePath(); ctx.fill();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#c8a24a';
      ctx.beginPath(); ctx.ellipse(side * 10.5, -8, 3.6, 2.6, side * 0.3, 0, Math.PI * 2); ctx.fill();
    }
  } else if (heroId === 'drstrange') {
    // High-collared blue tunic, gold trim and Eye of Agamotto.
    ctx.fillStyle = '#13263f';
    ctx.beginPath(); ctx.moveTo(-9, -10); ctx.lineTo(-4, -13.5); ctx.lineTo(4, -13.5); ctx.lineTo(9, -10); ctx.lineTo(6, -7); ctx.lineTo(-6, -7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c8a24a';
    ctx.beginPath(); ctx.moveTo(-4, -9); ctx.lineTo(0, 2); ctx.lineTo(4, -9); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(200,162,74,0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-9, 1.5); ctx.lineTo(0, 4); ctx.lineTo(9, 1.5); ctx.stroke();
    ctx.fillStyle = '#c8a24a';
    ctx.beginPath(); ctx.arc(fx, -3.6, 2.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.ellipse(fx, -3.6, 1.3, 1.9, 0, 0, Math.PI * 2); ctx.fill();
  } else if (heroId === 'ghostrider') {
    // Leather jacket, silver zip, shoulder spikes and chain.
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(fx, -8.5); ctx.lineTo(fx, 5); ctx.stroke();
    ctx.fillStyle = '#6b7280';
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(side * (8 + i * 1.1), -9 + i * 1.4);
        ctx.lineTo(side * (11 + i * 0.8), -11 + i * 1.4);
        ctx.lineTo(side * (9.5 + i * 1.0), -7.6 + i * 1.4);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-9, -6); ctx.quadraticCurveTo(0, -2.5, 9, -6);
    ctx.moveTo(-9, -4.4); ctx.quadraticCurveTo(0, -0.9, 9, -4.4);
    ctx.stroke();
    ctx.fillStyle = '#d4a017';
    ctx.beginPath(); ctx.arc(0, 5.6, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(-0.8, 5.2, 0.6, 0, Math.PI * 2); ctx.arc(0.8, 5.2, 0.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawCommandoTorso(ctx, facing, breathe, suit, avatar = {}) {
  const female = (avatar.gender || 'male') === 'female';
  const hero = avatar.hero && HERO_PRESETS[avatar.hero] ? HERO_PRESETS[avatar.hero] : null;
  ctx.save();
  ctx.translate(0, breathe);
  // Softer female silhouette + bulkier heroic frames.
  if (female) ctx.scale(0.92, 1.0);
  if (avatar.hero === 'hulk') ctx.scale(1.09, 1.04);

  ctx.fillStyle = suit.body;
  ctx.strokeStyle = '#12151b';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.roundRect(-11.5, -11.5, 23, 21.5, 6);
  ctx.fill();
  ctx.stroke();

  // Directional key light from top-left plus a soft right-side falloff.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-11.5, -11.5, 23, 21.5, 6);
  ctx.clip();
  const bodyShade = ctx.createLinearGradient(-13, -13, 13, 13);
  bodyShade.addColorStop(0, 'rgba(255,255,255,0.20)');
  bodyShade.addColorStop(0.38, 'rgba(255,255,255,0.03)');
  bodyShade.addColorStop(0.7, 'rgba(0,0,0,0.10)');
  bodyShade.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = bodyShade;
  ctx.fillRect(-12, -12, 24, 22);
  ctx.restore();

  // Neck shadow anchors the head onto the shoulders.
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.beginPath();
  ctx.ellipse(0, -10, 7.5, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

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
  } else if (suit.style === 'bodysuit') {
    // Clean superhero bodysuit: centre seam, chest panel and rib shading.
    ctx.strokeStyle = 'rgba(0,0,0,0.26)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -9.5);
    ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.moveTo(-9, -2);
    ctx.quadraticCurveTo(0, 1.5, 9, -2);
    ctx.stroke();
    // Subtle waist taper highlight.
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(-9, 3.2, 18, 1.4);
  } else if (suit.style === 'jacket') {
    // Open leather/bomber jacket with collar, zipper and ribbed hem.
    ctx.fillStyle = suit.dark;
    ctx.beginPath();
    ctx.moveTo(-6, -10);
    ctx.lineTo(0, -1);
    ctx.lineTo(6, -10);
    ctx.lineTo(9, -9);
    ctx.lineTo(2, 4);
    ctx.lineTo(-2, 4);
    ctx.lineTo(-9, -9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-8.5, -8.5);
    ctx.lineTo(-2.5, 1.5);
    ctx.moveTo(8.5, -8.5);
    ctx.lineTo(2.5, 1.5);
    ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(facing * 2, -8);
    ctx.lineTo(facing * 2, 5);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(-10, 3.6, 20, 2.4);
  } else if (suit.style === 'hoodie') {
    // Hood roll behind the neck, drawstrings and kangaroo pocket.
    ctx.fillStyle = suit.dark;
    ctx.beginPath();
    ctx.ellipse(0, -10.5, 9.5, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-3, -8);
    ctx.lineTo(-3.5, 1);
    ctx.moveTo(3, -8);
    ctx.lineTo(3.5, 1);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.beginPath();
    ctx.roundRect(-7.5, 0, 15, 4.5, 2);
    ctx.fill();
  } else if (suit.style === 'track') {
    // Racing stripes down the shoulders and a metallic centre zip.
    ctx.fillStyle = 'rgba(248,250,252,0.85)';
    ctx.fillRect(-10, -10.5, 2.2, 17);
    ctx.fillRect(7.8, -10.5, 2.2, 17);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -9.5);
    ctx.lineTo(0, 5);
    ctx.stroke();
  } else if (suit.style === 'trench') {
    // Long trench coat flaps + storm flap and wide lapels.
    ctx.fillStyle = suit.dark;
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.lineTo(-13, 20);
    ctx.lineTo(-4, 17);
    ctx.lineTo(0, 20);
    ctx.lineTo(4, 17);
    ctx.lineTo(13, 20);
    ctx.lineTo(10, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = suit.body;
    ctx.beginPath();
    ctx.moveTo(-9, -9);
    ctx.lineTo(0, 1);
    ctx.lineTo(9, -9);
    ctx.lineTo(6, 4);
    ctx.lineTo(-6, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1f232b';
    ctx.fillRect(-10, 2.2, 20, 3);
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

  // Tactical radio clip on back shoulder (military kits only).
  if (!hero) {
    ctx.fillStyle = '#161a22';
    ctx.fillRect(-facing * 8.5, -13, 2.5, 4);
  }

  if (hero) {
    drawHeroTorso(ctx, avatar.hero, facing, suit, avatar);
  } else {
    // Heavy utility belt & metallic buckle
    ctx.fillStyle = '#1f232b';
    ctx.fillRect(-11, 4.5, 22, 4.8);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(facing > 0 ? 2 : -6, 4.5, 4.2, 4.8);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(facing > 0 ? 2.5 : -5.5, 5.3, 1.4, 2.4);
  }
  ctx.restore();
}

function drawCommandoHead(ctx, facing, breathe, suit, avatar, elapsed) {
  const hero = avatar.hero && HERO_PRESETS[avatar.hero] ? HERO_PRESETS[avatar.hero] : null;
  const female = (avatar.gender || (hero ? hero.gender : 'male')) === 'female';
  const heroSkin = avatar.hero === 'hulk' ? { fill: '#5aa64f', shade: '#3b7a35' }
    : avatar.hero === 'thanos' ? { fill: '#7b58a3', shade: '#563a75' }
      : avatar.hero === 'joker' ? { fill: '#f1efe4', shade: '#d8d4c4' }
        : null;
  const skin = heroSkin || SKIN_TONES[avatar.skin] || SKIN_TONES.peach;
  const hairCol = HAIR_COLORS[avatar.hairColor] || HAIR_COLORS.black;
  const hat = avatar.hat || 'helmet';
  const hair = avatar.hair || 'short';
  const eyewear = avatar.eyewear || 'classic';
  const beard = avatar.beard || 'stubble';

  ctx.save();
  ctx.translate(0, breathe);

  // Back hair flow if selected (behind head)
  if (!hero && (hair === 'flow' || hair === 'wavy' || hair === 'ponytail' || hair === 'bob') && hat !== 'balaclava' && hat !== 'cyber') {
    const long = hair === 'wavy' || hair === 'flow';
    ctx.fillStyle = hairCol;
    ctx.strokeStyle = '#12151b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (long) {
      ctx.moveTo(-facing * 5, -29);
      ctx.quadraticCurveTo(-facing * 20, -20, -facing * 16, -5);
      ctx.quadraticCurveTo(-facing * 11, -10, -facing * 6, -17);
      ctx.closePath();
    } else {
      ctx.moveTo(-facing * 6, -28);
      ctx.lineTo(-facing * 15, -16);
      ctx.lineTo(-facing * 11, -11);
      ctx.lineTo(-facing * 5, -17);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
  }

  // Head base (fast crisp 2-tone shading without expensive per-frame radial gradients)
  const isMaskedHead = hat === 'balaclava' || hat === 'ghost' || hat === 'cyber';
  ctx.fillStyle = hero ? (hero.headFill || skin.fill)
    : hat === 'balaclava' ? '#1d2129' : hat === 'ghost' ? '#242930' : hat === 'cyber' ? '#9ca3af' : skin.fill;
  ctx.strokeStyle = '#12151b';
  ctx.lineWidth = 1.9;
  ctx.fill();
  ctx.stroke();

  // Spherical face shading: lit brow, shaded jaw.
  ctx.save();
  ctx.clip();
  const faceShade = ctx.createRadialGradient(-4.5, -26, 2.5, 0, -20, 15);
  faceShade.addColorStop(0, 'rgba(255,255,255,0.24)');
  faceShade.addColorStop(0.55, 'rgba(255,255,255,0.03)');
  faceShade.addColorStop(1, 'rgba(0,0,0,0.30)');
  ctx.fillStyle = faceShade;
  ctx.fillRect(-13, -34, 26, 27);
  // Cheekbone lift and a soft jaw contour give the face readable structure.
  ctx.fillStyle = 'rgba(255, 244, 226, 0.13)';
  ctx.beginPath();
  ctx.ellipse(facing * 6.1, -18.6, 3.1, 2.5, facing * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(74, 38, 26, 0.11)';
  ctx.beginPath();
  ctx.ellipse(-facing * 3.6, -12.0, 5.0, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Superhero heads replace all normal facial gear/hair.
  if (hero) {
    drawHeroHead(ctx, avatar.hero, facing, suit, avatar, elapsed, female);
    ctx.restore();
    return;
  }

  if (!isMaskedHead) {
    ctx.fillStyle = skin.shade;
    ctx.beginPath();
    ctx.arc(0, -20.5, 11.4, 0.28, Math.PI - 0.28);
    ctx.fill();
    // Ear + slim tactical comms boom (kept to the near cheek).
    ctx.fillStyle = skin.shade;
    ctx.beginPath();
    ctx.arc(-facing * 10.5, -19.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(60, 32, 20, 0.45)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(-facing * 10.5, -19.6, 1.7, Math.PI * 0.2, Math.PI * 1.5);
    ctx.stroke();
    ctx.strokeStyle = '#1e222b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-facing * 10.1, -18.2);
    ctx.quadraticCurveTo(-facing * 6.6, -15.1, -facing * 3.4, -13.6);
    ctx.stroke();
    ctx.fillStyle = '#1e222b';
    ctx.beginPath();
    ctx.arc(-facing * 3.4, -13.6, 0.9, 0, Math.PI * 2);
    ctx.fill();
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
      // Sculpted eye socket: slight shadow, almond sclera, layered iris.
      ctx.fillStyle = 'rgba(58, 32, 22, 0.10)';
      ctx.beginPath();
      ctx.ellipse(eyeCx, -22.1, 4.5, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f6f2ea';
      ctx.strokeStyle = '#1a1d24';
      ctx.lineWidth = 0.72;
      ctx.beginPath();
      ctx.moveTo(eyeCx - 3.5, -21.6);
      ctx.quadraticCurveTo(eyeCx - 0.3, -24.5, eyeCx + 3.4, -21.7);
      ctx.quadraticCurveTo(eyeCx + 0.2, -19.2, eyeCx - 3.5, -21.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const irisX = eyeCx + facing * 0.9;
      const iris = ctx.createRadialGradient(irisX - 0.4, -22.5, 0.2, irisX, -21.5, 2.0);
      iris.addColorStop(0, '#8ec0ff');
      iris.addColorStop(0.5, '#2b6be0');
      iris.addColorStop(1, '#12306e');
      ctx.fillStyle = iris;
      ctx.beginPath();
      ctx.arc(irisX, -21.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b1220';
      ctx.beginPath();
      ctx.arc(irisX + facing * 0.1, -21.5, 0.82, 0, Math.PI * 2);
      ctx.fill();
      // Wet catchlights.
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      ctx.arc(irisX - facing * 0.35, -22.35, 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(190, 225, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(irisX + facing * 0.55, -20.85, 0.32, 0, Math.PI * 2);
      ctx.fill();

      // Upper eyelid defines the gaze; a crease above keeps the eye adult.
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = female ? 1.1 : 1.28;
      ctx.beginPath();
      ctx.moveTo(eyeCx - 3.6, -21.6);
      ctx.quadraticCurveTo(eyeCx - 0.4, -24.9, eyeCx + 3.5, -21.7);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(92, 54, 40, 0.36)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(eyeCx - 3.1, -24.0);
      ctx.quadraticCurveTo(eyeCx - 0.2, -26.4, eyeCx + 3.0, -24.2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(120, 70, 55, 0.40)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(eyeCx - 2.9, -20.3);
      ctx.quadraticCurveTo(eyeCx + 0.1, -19.2, eyeCx + 3.0, -20.5);
      ctx.stroke();
      if (female) {
        ctx.strokeStyle = '#12151b';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(eyeCx + facing * 3.1, -22.3);
        ctx.quadraticCurveTo(eyeCx + facing * 4.4, -23.2, eyeCx + facing * 5.3, -23.7);
        ctx.moveTo(eyeCx + facing * 2.9, -21.5);
        ctx.quadraticCurveTo(eyeCx + facing * 4.3, -21.2, eyeCx + facing * 5.1, -21.3);
        ctx.stroke();
      }
      // Tapered brow: thicker at the nose, fine at the temple.
      const browOuterX = eyeCx - facing * 3.9;
      const browInnerX = eyeCx + facing * 3.5;
      const browOuterY = -25.0;
      const browInnerY = female ? -25.6 : -26.0;
      const browArchY = female ? -26.9 : -26.35;
      ctx.fillStyle = 'rgba(38, 30, 26, 0.92)';
      ctx.beginPath();
      ctx.moveTo(browOuterX, browOuterY);
      ctx.quadraticCurveTo((browOuterX + browInnerX) * 0.5, browArchY - 0.3, browInnerX, browInnerY);
      ctx.lineTo(browInnerX, browInnerY + (female ? 0.5 : 0.75));
      ctx.quadraticCurveTo((browOuterX + browInnerX) * 0.5, browArchY + (female ? 0.75 : 1.15), browOuterX, browOuterY + 0.95);
      ctx.closePath();
      ctx.fill();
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
      // Nose bridge highlight + nostril + soft underside shadow.
      ctx.fillStyle = 'rgba(255,255,255,0.13)';
      ctx.beginPath();
      ctx.ellipse(facing * 4.0, -19.0, 1.05, 3.0, facing * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30, 18, 12, 0.40)';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(facing * 2.5, -19.4);
      ctx.quadraticCurveTo(facing * 5.3, -17.3, facing * 2.8, -16.2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(42, 22, 14, 0.32)';
      ctx.beginPath();
      ctx.ellipse(facing * 4.55, -16.55, 0.85, 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Lips: soft cupid's bow; female lips stay rosy and compact.
      const mouthX = facing * 2.2;
      ctx.strokeStyle = female ? 'rgba(128, 62, 72, 0.62)' : 'rgba(70, 32, 30, 0.75)';
      ctx.lineWidth = female ? 0.95 : 1.4;
      ctx.beginPath();
      ctx.moveTo(mouthX - (female ? 2.4 : 3.2), -13.6);
      ctx.quadraticCurveTo(mouthX - 0.8, -13.1, mouthX + (female ? 2.0 : 2.8), -13.5);
      ctx.stroke();
      ctx.fillStyle = female ? 'rgba(214, 120, 132, 0.72)' : 'rgba(120, 58, 52, 0.35)';
      ctx.beginPath();
      ctx.ellipse(mouthX - 0.2, -12.95, female ? 2.1 : 2.9, female ? 0.95 : 0.85, 0, 0, Math.PI);
      ctx.fill();
      if (female) {
        ctx.fillStyle = 'rgba(255, 190, 198, 0.30)';
        ctx.beginPath();
        ctx.ellipse(mouthX - 0.5, -13.25, 1.4, 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Philtrum + lower-lip sheen.
      ctx.strokeStyle = 'rgba(90, 48, 40, 0.26)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(mouthX, -15.4);
      ctx.lineTo(mouthX + facing * 0.2, -14.2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 210, 205, 0.24)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(mouthX - 1.1, -12.55);
      ctx.quadraticCurveTo(mouthX, -12.35, mouthX + 1.0, -12.6);
      ctx.stroke();
      // Chin crease.
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(facing * 1.2, -10.2, 3.1, 0.3, Math.PI - 0.3);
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
      ctx.moveTo(-11, -27.2);
      ctx.lineTo(-10, -36.5);
      ctx.lineTo(-4, -31);
      ctx.lineTo(0, -38);
      ctx.lineTo(5, -31);
      ctx.lineTo(10, -35);
      ctx.lineTo(11, -27.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hair === 'mohawk') {
      ctx.beginPath();
      ctx.roundRect(-3.5, -40.5, 7, 14, 2);
      ctx.fill();
      ctx.stroke();
    } else if (hair === 'afro') {
      ctx.beginPath();
      ctx.arc(0, -31.2, 13.5, Math.PI * 0.88, Math.PI * 2.12);
      ctx.fill();
      ctx.stroke();
    } else if (hair === 'short' || hair === 'flow') {
      // Swept side-part with a lifted hairline so the brow stays readable.
      ctx.beginPath();
      ctx.moveTo(-11.9, -27.8);
      ctx.quadraticCurveTo(-11.2, -38.2, 0.4, -38.0);
      ctx.quadraticCurveTo(11.8, -37.8, 12.3, -28.2);
      ctx.quadraticCurveTo(8.6, -32.2, 2.2, -31.6);
      ctx.quadraticCurveTo(-4.4, -31.0, -7.4, -32.4);
      ctx.quadraticCurveTo(-9.8, -30.4, -11.9, -27.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Part line + swept strand grooves.
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(1.6, -37.2);
      ctx.quadraticCurveTo(0.4, -34.0, 1.8, -31.4);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.10)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-8.2, -35.6);
      ctx.quadraticCurveTo(-6.0, -33.6, -4.6, -32.0);
      ctx.moveTo(5.2, -36.4);
      ctx.quadraticCurveTo(7.0, -34.0, 8.6, -31.4);
      ctx.stroke();
    } else if (hair === 'ponytail') {
      ctx.beginPath();
      ctx.moveTo(-11.9, -26.2);
      ctx.quadraticCurveTo(-11.6, -36.6, 0, -36.4);
      ctx.quadraticCurveTo(11.7, -36.2, 12.2, -26.8);
      ctx.quadraticCurveTo(6.8, -29.6, 0, -29.0);
      ctx.quadraticCurveTo(-6.8, -28.6, -11.9, -26.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-facing * 8, -27);
      ctx.quadraticCurveTo(-facing * 17, -31, -facing * 18, -21);
      ctx.quadraticCurveTo(-facing * 15, -22, -facing * 11, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(-facing * 9.5, -26.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (hair === 'bob') {
      // Glossy bob: cap sits above the brows, side locks frame the jaw.
      ctx.beginPath();
      ctx.arc(0, -27.8, 12.7, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(13.4, -19, 12.4, -12.0);
      ctx.quadraticCurveTo(11.3, -15.2, 10.6, -28.4);
      ctx.quadraticCurveTo(4.2, -27.0, 0.6, -27.2);
      ctx.quadraticCurveTo(-4.2, -26.2, -10.6, -28.4);
      ctx.quadraticCurveTo(-11.3, -15.2, -12.4, -12.0);
      ctx.quadraticCurveTo(-13.4, -19, -12.7, -27.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, -28.0, 10.5, Math.PI * 1.16, Math.PI * 1.62);
      ctx.stroke();
    } else if (hair === 'wavy') {
      // Soft waves with a lifted hairline so the eyes stay readable.
      ctx.beginPath();
      ctx.moveTo(-12.6, -22.5);
      for (let i = 0; i < 3; i++) {
        const x = -12.6 + i * 8.4;
        ctx.quadraticCurveTo(x + 3.4, -34.5 - (i % 2) * 1.6, x + 8.4, -30 + (i % 2) * 1.4);
      }
      ctx.quadraticCurveTo(13.2, -26, 12.2, -16);
      ctx.quadraticCurveTo(11.2, -25.2, 9.8, -26.6);
      ctx.quadraticCurveTo(0, -25.4, -9.8, -26.6);
      ctx.quadraticCurveTo(-11.2, -25.2, -12.2, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hair === 'pixie') {
      ctx.beginPath();
      ctx.moveTo(-11.9, -26.6);
      ctx.quadraticCurveTo(-9.5, -36.6, 2, -35.8);
      ctx.quadraticCurveTo(12.8, -35.0, 12.1, -26.6);
      ctx.quadraticCurveTo(6.5, -28.6, 2.4, -27.8);
      ctx.quadraticCurveTo(-4.6, -26.2, -11.9, -26.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hair === 'buzz') {
      ctx.beginPath();
      ctx.arc(0, -26.4, 12.2, Math.PI, 0);
      ctx.fill();
    }
  }

  // Glossy hair sheen and sideburns keep the hair from reading as a flat cap.
  if (!isMaskedHead && (hat === 'none' || hat === 'bandana') && hair !== 'none' && hair !== 'buzz' && hair !== 'afro') {
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -28.0, 10.1, Math.PI * 1.06, Math.PI * 1.55);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(-2.2, -29.0, 7.2, Math.PI * 1.12, Math.PI * 1.52);
    ctx.stroke();
  }
  if (!isMaskedHead && !female && (hat === 'none' || hat === 'bandana')) {
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.moveTo(-11.6, -23.5);
    ctx.quadraticCurveTo(-12.4, -18.5, -11.2, -15.8);
    ctx.lineTo(-9.2, -16.5);
    ctx.quadraticCurveTo(-9.9, -19.5, -9.4, -23.0);
    ctx.closePath();
    ctx.fill();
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


function drawHeroHead(ctx, heroId, facing, suit, avatar, elapsed, female) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.scale(facing, 1); // draw everything in facing-right space

  // ---- Shared facial feature helpers ----
  // Eye with iris, pupil, catchlight and subtle lid
  const eye = (ex, ey, rx, ry, opts = {}) => {
    ctx.fillStyle = opts.white || '#f8fafc';
    ctx.strokeStyle = opts.ink || '#12151b';
    ctx.lineWidth = opts.lw || 1.4;
    ctx.beginPath();
    ctx.ellipse(ex, ey, rx, ry, opts.rot || 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (opts.pupil !== false) {
      // Iris
      ctx.fillStyle = opts.iris || opts.pupil || '#0f172a';
      ctx.beginPath();
      ctx.arc(ex + (opts.px ?? 0.3), ey + (opts.py ?? 0), Math.max(0.6, rx * 0.5), 0, Math.PI * 2);
      ctx.fill();
      // Pupil
      ctx.fillStyle = opts.pupilColor || '#111827';
      ctx.beginPath();
      ctx.arc(ex + (opts.px ?? 0.3), ey + (opts.py ?? 0), Math.max(0.35, rx * 0.28), 0, Math.PI * 2);
      ctx.fill();
      // Catchlight (makes eyes look alive)
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.arc(ex + (opts.px ?? 0.3) + 0.45, ey - rx * 0.28, Math.max(0.35, rx * 0.18), 0, Math.PI * 2);
      ctx.fill();
    }
    // Upper lid shadow for depth
    if (opts.lid !== false) {
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(ex, ey - ry * 0.35, rx * 0.95, ry * 0.45, 0, 0, Math.PI);
      ctx.stroke();
    }
  };

  // Simple eyebrow arch
  const brow = (cx, cy, width, color, thick = 1.6, angry = false) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = thick;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (angry) {
      ctx.moveTo(cx - width/2, cy + 1);
      ctx.quadraticCurveTo(cx, cy - 2.5, cx + width/2, cy + 1);
    } else {
      ctx.moveTo(cx - width/2, cy + 0.5);
      ctx.quadraticCurveTo(cx, cy - 1.5, cx + width/2, cy + 0.5);
    }
    ctx.stroke();
  };

  // Nose bridge + tip
  const nose = (nx, ny, color, width = 2.2) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(nx, ny - 2);
    ctx.lineTo(nx, ny + 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(nx, ny + 1.5, 1.1, 0, Math.PI * 2);
    ctx.fill();
  };

  // Lips: upper cupid + lower lip
  const lips = (mx, my, color, female = false) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(mx - 0.2, my, female ? 2.4 : 2.0, female ? 1.0 : 0.8, 0, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(mx - (female ? 2.6 : 2.2), my);
    ctx.quadraticCurveTo(mx - 0.6, my + 0.5, mx + (female ? 2.6 : 2.2), my);
    ctx.stroke();
  };

  if (heroId === 'ironman') {
    // Gold helmet shell (more defined)
    ctx.fillStyle = '#d4a017';
    ctx.strokeStyle = '#5b3a05';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -21, 13.2, Math.PI * 0.78, Math.PI * 2.22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Red faceplate with defined eye slits
    ctx.fillStyle = '#b3261e';
    ctx.beginPath();
    ctx.moveTo(-2.5, -30.5);
    ctx.quadraticCurveTo(7, -31, 9.5, -25);
    ctx.lineTo(9, -17.5);
    ctx.quadraticCurveTo(5, -12.5, 1.5, -12);
    ctx.lineTo(-3, -14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6b1210';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Gold jaw + mouth vents
    ctx.fillStyle = '#d4a017';
    ctx.beginPath();
    ctx.moveTo(9, -17.5);
    ctx.quadraticCurveTo(6.5, -12, 1.5, -11.5);
    ctx.lineTo(-2, -13.5);
    ctx.lineTo(1.5, -17);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5b3a05';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(3 + i * 1.8, -17.2);
      ctx.lineTo(3.6 + i * 1.8, -13.9);
      ctx.stroke();
    }
    // Glowing eye slit
    const glow = ctx.createLinearGradient(0, -24, 10, -22);
    glow.addColorStop(0, '#e0ffff');
    glow.addColorStop(1, '#38bdf8');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.moveTo(0.5, -24.6);
    ctx.lineTo(9.6, -23.4);
    ctx.lineTo(9.3, -20.9);
    ctx.lineTo(0.8, -21.7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0e7490';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    // Gold ear disc + crown line
    ctx.fillStyle = '#eab308';
    ctx.beginPath(); ctx.arc(-6.5, -21.5, 2.9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5b3a05'; ctx.lineWidth = 0.9; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1, -30.4); ctx.quadraticCurveTo(0, -34.2, 3.5, -32.8); ctx.stroke();
  } else if (heroId === 'spiderman') {
    // Web lattice clipped to the mask
    ctx.save();
    ctx.beginPath(); ctx.arc(0, -20.5, 12.5, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = 'rgba(10, 10, 10, 0.82)';
    ctx.lineWidth = 0.9;
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, -20.5);
      ctx.lineTo(Math.cos(ang) * 14, -20.5 + Math.sin(ang) * 14);
      ctx.stroke();
    }
    for (let r = 3; r <= 12; r += 2.3) {
      ctx.beginPath();
      ctx.ellipse(0, -20.5, r, r * 0.95, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    // Iconic white lenses with black rim
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#0b0b0b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-1.5, -25.5);
    ctx.quadraticCurveTo(7.5, -27.5, 11.2, -22.5);
    ctx.quadraticCurveTo(8.5, -17.5, 2.5, -19.2);
    ctx.quadraticCurveTo(-1.5, -21, -1.5, -25.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4.5, -25.2);
    ctx.quadraticCurveTo(-10.5, -26.5, -12.2, -21.5);
    ctx.quadraticCurveTo(-9.2, -18, -4.8, -20.2);
    ctx.quadraticCurveTo(-3.2, -22.5, -4.5, -25.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Small spider sigil on chest (drawn by torso), subtle mouth line on mask
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(1, -16);
    ctx.lineTo(4, -16.5);
    ctx.stroke();
  } else if (heroId === 'hulk') {
    // Green skin face, messy dark hair
    ctx.fillStyle = '#5aa64f';
    ctx.strokeStyle = '#3b7a35';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, -20.5, 12.8, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1f2e1c';
    ctx.strokeStyle = '#0d140c';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-13, -25);
    ctx.lineTo(-11, -34); ctx.lineTo(-6, -30); ctx.lineTo(-3, -37);
    ctx.lineTo(1, -31); ctx.lineTo(6, -36); ctx.lineTo(8, -29);
    ctx.lineTo(13, -31); ctx.lineTo(12, -23);
    ctx.quadraticCurveTo(0, -31, -13, -25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Heavy brow ridge (angry)
    ctx.fillStyle = 'rgba(24, 66, 24, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-10, -26);
    ctx.quadraticCurveTo(0, -29, 11, -24.5);
    ctx.lineTo(10, -21.5);
    ctx.quadraticCurveTo(0, -24.5, -10, -23);
    ctx.closePath();
    ctx.fill();
    // Deep-set angry eyes
    eye(6, -22, 3.4, 2.1, { white: '#f4fbe9', pupil: '#2f6b2c', lw: 1.3 });
    eye(-3, -22.2, 2.7, 1.9, { white: '#f4fbe9', pupil: '#2f6b2c', lw: 1.3 });
    ctx.strokeStyle = '#142e12';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(2, -25.6); ctx.lineTo(9.5, -24.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, -25.4); ctx.lineTo(-1, -25.2); ctx.stroke();
    // Broad nose + grimace mouth
    nose(2, -18.5, 'rgba(18, 50, 18, 0.8)', 1.6);
    ctx.fillStyle = '#3b1f1f';
    ctx.beginPath();
    ctx.moveTo(-1, -13.5);
    ctx.quadraticCurveTo(4, -11.2, 9, -13.8);
    ctx.quadraticCurveTo(4, -14.5, -1, -13.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(1 + i * 2, -13.5); ctx.lineTo(1.4 + i * 2, -12.1); ctx.stroke();
    }
    // Ears
    ctx.fillStyle = '#4d9b45';
    ctx.strokeStyle = '#1c3a1a';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(-11.5, -21, 3.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (heroId === 'thor') {
    // Blond swept hair
    ctx.fillStyle = '#d9b45a';
    ctx.strokeStyle = '#7a5a1e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12.5, -23);
    ctx.quadraticCurveTo(-13, -34, 0, -34.5);
    ctx.quadraticCurveTo(12, -34, 12.5, -25);
    ctx.quadraticCurveTo(8, -29, 2, -28);
    ctx.quadraticCurveTo(-6, -27, -12.5, -23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Winged silver helmet
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(0, -23, 12.6, Math.PI * 1.02, Math.PI * 1.98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 9, -27);
      ctx.lineTo(side * 18, -33);
      ctx.lineTo(side * 15, -24);
      ctx.lineTo(side * 10, -23.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(0, -28, 2, 0, Math.PI * 2); ctx.fill();
    // Defined handsome face: blue eyes, strong brows, beard
    ctx.fillStyle = '#f1efe4';
    ctx.beginPath();
    ctx.ellipse(0, -19, 11.5, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a34a'; ctx.lineWidth = 1; ctx.stroke();
    eye(5.5, -21, 3, 2, { pupil: '#2563eb' });
    eye(-2.5, -21.2, 2.4, 1.8, { pupil: '#2563eb' });
    ctx.strokeStyle = '#7a5a1e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(2, -24.2); ctx.lineTo(8.5, -23.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, -24.6); ctx.lineTo(-1, -24.4); ctx.stroke();
    brow(2, -24, 7, '#c9a34a', 2);
    nose(2, -18.5, '#c9a34a', 1.6);
    lips(2, -13.5, '#c9a34a', false);
    // Full beard + moustache
    ctx.fillStyle = '#c9a34a';
    ctx.strokeStyle = '#7a5a1e';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(2, -13.5, 12, 0.05, Math.PI - 0.3);
    ctx.quadraticCurveTo(0, -8.5, -10.5, -14.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b8933f';
    ctx.beginPath(); ctx.ellipse(4, -15.5, 4.6, 1.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a5a1e'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(1, -14); ctx.quadraticCurveTo(4, -13, 8, -14.4); ctx.stroke();
  } else if (heroId === 'superman') {
    // Black hair with spit curl
    ctx.fillStyle = '#111827';
    ctx.strokeStyle = '#05070b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12.5, -24);
    ctx.quadraticCurveTo(-13, -35, 0, -35);
    ctx.quadraticCurveTo(12.5, -35, 12.5, -25);
    ctx.quadraticCurveTo(8, -30, 3, -29.5);
    ctx.quadraticCurveTo(-2, -29, -6, -31);
    ctx.quadraticCurveTo(-9, -29, -12.5, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -30);
    ctx.quadraticCurveTo(9, -31, 8, -26);
    ctx.quadraticCurveTo(7.5, -23.5, 5.5, -25);
    ctx.stroke();
    // Strong handsome face: chiseled jaw, blue eyes
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(-9, -16.5);
    ctx.quadraticCurveTo(0, -10, 10, -16);
    ctx.quadraticCurveTo(8, -8.5, 2, -8);
    ctx.quadraticCurveTo(-6, -9, -9, -16.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1; ctx.stroke();
    eye(5.5, -21, 3.1, 2.1, { pupil: '#2563eb' });
    eye(-2.5, -21.2, 2.4, 1.8, { pupil: '#2563eb' });
    ctx.strokeStyle = '#111827'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(2, -24.4); ctx.lineTo(8.8, -23.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5.5, -24.4); ctx.lineTo(-1, -24.1); ctx.stroke();
    brow(2, -24.5, 7, '#111827', 1.8);
    nose(2, -18.6, '#b45309', 1.2);
    lips(2, -13, '#7f1d1d', false);
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(2, -9.8, 3.4, 0.35, Math.PI - 0.35); ctx.stroke();
  } else if (heroId === 'batman') {
    // Exposed jaw, black cowl with pointed ears
    ctx.fillStyle = '#e8b98e';
    ctx.beginPath();
    ctx.moveTo(-8, -16.5);
    ctx.quadraticCurveTo(0, -10.5, 10, -16);
    ctx.quadraticCurveTo(7, -9, 1, -8.6);
    ctx.quadraticCurveTo(-5, -9.5, -8, -16.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#151a21';
    ctx.strokeStyle = '#05070a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12.8, -17);
    ctx.lineTo(-12, -31); ctx.lineTo(-6, -29);
    ctx.lineTo(-8, -39); ctx.lineTo(0, -33);
    ctx.lineTo(6, -39); ctx.lineTo(6, -28);
    ctx.lineTo(12.6, -29); ctx.lineTo(12.8, -17);
    ctx.quadraticCurveTo(8, -14, 4, -16);
    ctx.quadraticCurveTo(0, -18, -4, -16);
    ctx.quadraticCurveTo(-9, -14, -12.8, -17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // White eye slits with defined shape
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-1, -25);
    ctx.lineTo(8, -24);
    ctx.lineTo(7.4, -21);
    ctx.lineTo(-0.4, -22.3);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-9, -24.6);
    ctx.lineTo(-3.4, -24);
    ctx.lineTo(-3.8, -22);
    ctx.lineTo(-8.6, -22.6);
    ctx.closePath(); ctx.fill();
    // Grim mouth + chin
    ctx.strokeStyle = '#4b2e20';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0.5, -12.4); ctx.lineTo(6.5, -12.8); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(2, -10.6, 2.6, 0.3, Math.PI - 0.3); ctx.stroke();
  } else if (heroId === 'joker') {
    // Green slicked hair, white face, blood-red grin
    ctx.fillStyle = '#3f8f3a';
    ctx.strokeStyle = '#174d16';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12.5, -24);
    ctx.quadraticCurveTo(-13, -36, 0, -36);
    ctx.quadraticCurveTo(12, -36, 12.5, -27);
    ctx.quadraticCurveTo(7, -31, 2, -30);
    ctx.quadraticCurveTo(-3, -29, -5, -33);
    ctx.quadraticCurveTo(-9, -30, -12.5, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // White face paint
    ctx.fillStyle = '#f1efe4';
    ctx.beginPath();
    ctx.ellipse(0, -20.5, 12.2, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1; ctx.stroke();
    // Purple eye shadow + green eyes
    ctx.fillStyle = 'rgba(76, 29, 111, 0.45)';
    ctx.beginPath(); ctx.ellipse(6, -22.5, 5.4, 3.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-2.5, -22.5, 3.8, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    eye(6, -22, 2.7, 1.9, { pupil: '#16a34a' });
    eye(-2.5, -22.2, 2.1, 1.6, { pupil: '#16a34a' });
    ctx.strokeStyle = '#14532d'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(2, -26); ctx.quadraticCurveTo(6, -28, 9.5, -25.2); ctx.stroke();
    // Nose + enormous grin
    nose(2, -19, 'rgba(60,30,30,0.55)', 1.1);
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(-5, -14.5);
    ctx.quadraticCurveTo(2, -9, 10.5, -14.8);
    ctx.quadraticCurveTo(2, -12.4, -5, -14.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fefce8';
    ctx.beginPath();
    ctx.moveTo(-3.5, -14);
    ctx.quadraticCurveTo(2.5, -10.6, 9, -14.4);
    ctx.quadraticCurveTo(2.6, -12.6, -3.5, -14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 0.9;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(-1 + i * 2.2, -13.9); ctx.lineTo(-0.6 + i * 2.2, -12.9); ctx.stroke();
    }
  } else if (heroId === 'blackwidow') {
    // Red bob with side sweep, green eyes, red lips
    ctx.fillStyle = '#a51c1c';
    ctx.strokeStyle = '#4c0a0a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12.5, -22);
    ctx.quadraticCurveTo(-14, -35, 0, -35.5);
    ctx.quadraticCurveTo(13, -35, 12.5, -24);
    ctx.quadraticCurveTo(11.2, -16, 9.4, -12.6);
    ctx.quadraticCurveTo(9.8, -18.5, 9.2, -25.4);
    ctx.quadraticCurveTo(0, -23.4, -9.2, -25.2);
    ctx.quadraticCurveTo(-10.2, -17.5, -9.6, -12.8);
    ctx.quadraticCurveTo(-11.4, -16, -12.5, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, -34);
    ctx.quadraticCurveTo(8, -33, 10, -25);
    ctx.quadraticCurveTo(5, -30, -2, -34);
    ctx.closePath();
    ctx.fillStyle = '#c22a2a';
    ctx.fill();
    // Feminine face: defined eyes, red lips
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.ellipse(0, -19.5, 11.2, 12.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4c0a0a'; ctx.lineWidth = 1; ctx.stroke();
    eye(5.5, -21, 2.9, 2, { pupil: '#15803d' });
    eye(-2.5, -21.2, 2.2, 1.7, { pupil: '#15803d' });
    ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(8.5, -22.5); ctx.lineTo(10.4, -24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8.4, -21.4); ctx.lineTo(10.3, -21.1); ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(2, -24.6); ctx.quadraticCurveTo(6, -26.3, 9, -24.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5.5, -24.4); ctx.quadraticCurveTo(-1, -25.5, 0.5, -24.4); ctx.stroke();
    brow(2, -24.2, 6, '#4c0a0a', 1.4);
    nose(2, -19, '#b91c1c', 1);
    lips(0, -13.6, '#b91c1c', true);
    // Earpiece
    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.arc(-10.5, -20, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (heroId === 'flash') {
    // Red cowl covering skull, exposed jaw, yellow bolts
    ctx.fillStyle = '#b91c1c';
    ctx.strokeStyle = '#5b0b0b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12.8, -17.5);
    ctx.quadraticCurveTo(-13.5, -34, 0, -35);
    ctx.quadraticCurveTo(13.5, -34, 12.8, -18);
    ctx.quadraticCurveTo(9, -15, 0, -15.5);
    ctx.quadraticCurveTo(-9, -15, -12.8, -17.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Exposed mouth/jaw
    ctx.fillStyle = '#f0bd91';
    ctx.beginPath();
    ctx.moveTo(-5, -16.6);
    ctx.quadraticCurveTo(2, -11, 10, -16.4);
    ctx.quadraticCurveTo(6, -9.4, 0.5, -9.4);
    ctx.quadraticCurveTo(-4, -10.6, -5, -16.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a5a38'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(1, -12.6); ctx.quadraticCurveTo(5, -11.8, 8, -13.4); ctx.stroke();
    // White lenses
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.quadraticCurveTo(7, -27.5, 10, -23.5);
    ctx.quadraticCurveTo(7, -19.5, 2, -21);
    ctx.quadraticCurveTo(-0.5, -22.5, 0, -26);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-5, -25.5);
    ctx.quadraticCurveTo(-10, -26.5, -11.8, -22);
    ctx.quadraticCurveTo(-8.6, -19.2, -4.6, -21.2);
    ctx.quadraticCurveTo(-3.2, -23, -5, -25.5);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // Gold lightning ear bolts
    ctx.fillStyle = '#facc15';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 12.8, -27);
      ctx.lineTo(side * 9.6, -23);
      ctx.lineTo(side * 12.4, -23.4);
      ctx.lineTo(side * 10.8, -19);
      ctx.lineTo(side * 14.2, -24);
      ctx.lineTo(side * 11.8, -24.2);
      ctx.closePath();
      ctx.fill();
    }
  } else if (heroId === 'capamerica') {
    // Blue helmet + white A + wing temples
    ctx.fillStyle = '#f0bd91';
    ctx.beginPath();
    ctx.moveTo(-9, -17);
    ctx.quadraticCurveTo(0, -9, 10.5, -16.5);
    ctx.quadraticCurveTo(8, -8.5, 1, -8);
    ctx.quadraticCurveTo(-6, -9, -9, -17);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1e3a8a';
    ctx.strokeStyle = '#0f1f4d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12.8, -17);
    ctx.quadraticCurveTo(-13.6, -34, 0, -35);
    ctx.quadraticCurveTo(13.6, -34, 12.8, -17);
    ctx.quadraticCurveTo(9, -14, 3, -16);
    ctx.quadraticCurveTo(-3, -18, -12.8, -17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // White A
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(1, -31);
    ctx.lineTo(5.5, -22.5);
    ctx.moveTo(1, -31);
    ctx.lineTo(-3.5, -22.5);
    ctx.moveTo(-1, -26.5);
    ctx.lineTo(3, -26.5);
    ctx.stroke();
    // Wings
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 0.9;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 12, -25);
      ctx.quadraticCurveTo(side * 18, -29, side * 16, -21);
      ctx.quadraticCurveTo(side * 14, -19.5, side * 12, -21);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // Eyes
    eye(5.5, -21, 2.8, 1.9, { pupil: '#2563eb' });
    eye(-2.5, -21.2, 2.1, 1.6, { pupil: '#2563eb' });
    ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(2, -24.5); ctx.lineTo(8.5, -24); ctx.stroke();
    ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, -12.6); ctx.lineTo(6.5, -12.9); ctx.stroke();
  } else if (heroId === 'thanos') {
    // Purple titan: gold brow band, deep-set eyes, ridged chin
    ctx.fillStyle = '#c8a24a';
    ctx.strokeStyle = '#6b4f14';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -23.5, 13, Math.PI * 0.96, Math.PI * 2.04);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a3822f';
    ctx.fillRect(-9, -25.6, 18, 1.4);
    // Brow + eyes
    ctx.fillStyle = 'rgba(55, 30, 75, 0.55)';
    ctx.beginPath(); ctx.ellipse(5, -22, 5.6, 2.6, 0, 0, Math.PI * 2); ctx.fill();
    eye(6, -21.6, 2.8, 1.9, { pupil: '#1d4ed8' });
    eye(-3, -21.8, 2.2, 1.7, { pupil: '#1d4ed8' });
    ctx.strokeStyle = '#3b2452'; ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.moveTo(2, -24.8); ctx.lineTo(9.5, -24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, -24.6); ctx.lineTo(-1, -24.4); ctx.stroke();
    // Wide nose + ridged jaw
    nose(2, -18.5, 'rgba(45, 20, 60, 0.65)', 1.3);
    ctx.strokeStyle = 'rgba(45, 20, 60, 0.45)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-1 + i * 2.1, -11.8);
      ctx.lineTo(-1 + i * 2.1, -8.6);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3b2452'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(-1, -12.2); ctx.quadraticCurveTo(2.5, -11.2, 6.5, -12.6); ctx.stroke();
  } else if (heroId === 'drstrange') {
    // Dark hair, grey temples, goatee and moustache
    ctx.fillStyle = '#1f2933';
    ctx.strokeStyle = '#0c1116';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12.4, -24);
    ctx.quadraticCurveTo(-13, -35, 0, -35);
    ctx.quadraticCurveTo(12.5, -35, 12.4, -25);
    ctx.lineTo(9.5, -27);
    ctx.quadraticCurveTo(0, -30, -9.5, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9ca3af';
    ctx.beginPath(); ctx.ellipse(-8, -22.5, 2.4, 3.2, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8.6, -22.5, 2.1, 2.9, 0.3, 0, Math.PI * 2); ctx.fill();
    // Stern face: blue eyes, defined brows, goatee
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(-9, -16.5);
    ctx.quadraticCurveTo(0, -9, 10.5, -16);
    ctx.quadraticCurveTo(8, -8.5, 2, -8);
    ctx.quadraticCurveTo(-6, -9, -9, -16.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#374151'; ctx.lineWidth = 1; ctx.stroke();
    eye(5.5, -21, 2.9, 2, { pupil: '#2563eb' });
    eye(-2.5, -21.2, 2.2, 1.7, { pupil: '#2563eb' });
    ctx.strokeStyle = '#111827'; ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.moveTo(2, -24.6); ctx.lineTo(8.7, -24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5.5, -24.4); ctx.lineTo(-1, -24.2); ctx.stroke();
    brow(2, -24.5, 7, '#1f2933', 1.8);
    nose(2, -18.6, '#374151', 1.2);
    lips(2, -15.6, '#1f2933', false);
    // Goatee + moustache
    ctx.fillStyle = '#1f2933';
    ctx.beginPath();
    ctx.moveTo(-4, -15);
    ctx.quadraticCurveTo(2, -11.5, 8, -15.4);
    ctx.quadraticCurveTo(6, -8.6, 2, -8.2);
    ctx.quadraticCurveTo(-2, -9.2, -4, -15);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath(); ctx.ellipse(2.4, -15.6, 4.4, 1.5, 0, 0, Math.PI * 2); ctx.fill();
  } else if (heroId === 'ghostrider') {
    // Hellfire crown
    for (let i = 0; i < 7; i++) {
      const fx = -10 + i * 3.4;
      const h = 9 + ((i * 7) % 9) + Math.sin(elapsed * 9 + i) * 2.5;
      const grad = ctx.createLinearGradient(fx, -33, fx, -33 - h);
      grad.addColorStop(0, 'rgba(251, 146, 60, 0.95)');
      grad.addColorStop(0.55, 'rgba(249, 115, 22, 0.75)');
      grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(fx - 2.4, -32);
      ctx.quadraticCurveTo(fx - 1.2, -34 - h * 0.45, fx, -32 - h);
      ctx.quadraticCurveTo(fx + 1.4, -34 - h * 0.4, fx + 2.4, -32);
      ctx.closePath();
      ctx.fill();
    }
    // Bone skull shading + sockets
    ctx.strokeStyle = '#78716c';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, -20, 12.1, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.ellipse(6, -22, 3.7, 3.1, -0.16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-3.5, -22, 3.0, 2.7, 0.16, 0, Math.PI * 2); ctx.fill();
    // Hellfire pupils
    ctx.fillStyle = '#fb923c';
    ctx.beginPath(); ctx.arc(6.4, -22.2, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-3.2, -22.2, 1.2, 0, Math.PI * 2); ctx.fill();
    // Nasal cavity
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.moveTo(0.5, -18.4);
    ctx.lineTo(2.6, -15.4);
    ctx.lineTo(-1.2, -15.2);
    ctx.closePath(); ctx.fill();
    // Teeth
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.moveTo(-4.5, -13.8);
    ctx.quadraticCurveTo(1, -10.6, 8.2, -14);
    ctx.quadraticCurveTo(6.5, -11.2, 1.6, -10.2);
    ctx.quadraticCurveTo(-2.6, -10.8, -4.5, -13.8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e7e5e4';
    ctx.lineWidth = 0.9;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(-2.4 + i * 1.75, -12.9 + (i % 2) * 0.2);
      ctx.lineTo(-2.2 + i * 1.75, -11.2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHeroBack(ctx, heroId, facing, elapsed, avatar = {}) {
  const hero = HERO_PRESETS[heroId];
  if (!hero) return;
  ctx.save();
  const sway = Math.sin(elapsed * 2.4) * 2.6;

  if (hero.cape) {
    const back = -facing;
    const grad = ctx.createLinearGradient(back * 6, -10, back * 26, 24);
    grad.addColorStop(0, hero.cape);
    grad.addColorStop(1, '#4a0a0a');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#1b0a0a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(back * 5, -10);
    ctx.quadraticCurveTo(back * (17 + sway), -4, back * (20 + sway), 14);
    ctx.quadraticCurveTo(back * (15 + sway * 0.6), 24, back * (8 + sway * 0.4), 26);
    ctx.quadraticCurveTo(back * 4, 18, back * 3, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lining highlight and fold lines.
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.moveTo(back * 6, -8);
    ctx.quadraticCurveTo(back * 13, 2, back * 12, 20);
    ctx.quadraticCurveTo(back * 8, 15, back * 5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.30)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(back * 10, -2);
    ctx.quadraticCurveTo(back * 14, 10, back * 12, 22);
    ctx.stroke();
  }

  if (heroId === 'ghostrider') {
    // Hellfire aura behind the skull and shoulders.
    for (let i = 0; i < 9; i++) {
      const bx = -12 + i * 3.1;
      const h = 6 + ((i * 5) % 7) + Math.sin(elapsed * 10 + i) * 2.2;
      const g2 = ctx.createLinearGradient(0, -18, 0, -18 - h);
      g2.addColorStop(0, 'rgba(249, 115, 22, 0.55)');
      g2.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.moveTo(bx - 2, -18);
      ctx.quadraticCurveTo(bx - 0.6, -22 - h * 0.5, bx + 0.4, -18 - h);
      ctx.quadraticCurveTo(bx + 1.5, -22 - h * 0.4, bx + 2, -18);
      ctx.closePath();
      ctx.fill();
    }
  } else if (heroId === 'flash') {
    // Speed-force streaks trailing the suit.
    const back = -facing;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = i % 2 ? 'rgba(250, 204, 21, 0.55)' : 'rgba(248, 250, 252, 0.30)';
      ctx.lineWidth = 1.4 + (i % 2) * 0.8;
      const y = -8 + i * 6 + Math.sin(elapsed * 14 + i) * 1.4;
      ctx.beginPath();
      ctx.moveTo(back * 8, y);
      ctx.lineTo(back * (22 + i * 2.5), y + 1.5);
      ctx.stroke();
    }
  } else if (heroId === 'ironman') {
    // Subtle repulsor glow at the palms.
    ctx.fillStyle = 'rgba(103, 232, 249, 0.22)';
    ctx.beginPath(); ctx.ellipse(facing * 14, 2, 5.2, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  } else if (heroId === 'thor' || heroId === 'drstrange') {
    // Embroidered cape trim sparkle.
    ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(-facing * (8 + i * 3), 6 + i * 4, 0.9, 0, Math.PI * 2);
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
    landSquash = 0,
  } = opts;

  const hero = avatar.hero && HERO_PRESETS[avatar.hero] ? HERO_PRESETS[avatar.hero] : null;
  const suit = hero ? (SUIT_PRESETS[hero.suit] || SUIT_PRESETS.olive) : (SUIT_PRESETS[avatar.suit] || SUIT_PRESETS.olive);
  const skin = SKIN_TONES[avatar.skin] || SKIN_TONES.peach;
  const packId = avatar.pack || 'twin';
  const facing = Math.cos(aimAngle) >= 0 ? 1 : -1;
  const glove = GLOVE_STYLES[avatar.gloves || 'tactical'] || GLOVE_STYLES.tactical;
  let boot = BOOT_STYLES[avatar.boots || 'combat'] || BOOT_STYLES.combat;
  if (hero && avatar.boots === 'hero') boot = { fill: suit.dark, accent: suit.helmet, sole: '#0b0d11' };
  const handSkin = SKIN_TONES[avatar.skin] || SKIN_TONES.peach;
  const crouchShift = 0;
  const breathe = grounded && Math.abs(vx) < 10 ? Math.sin(elapsed * 4) * 1.1 : 0;
  const runAmount = grounded ? Math.min(1, Math.abs(vx) / 190) : 0;
  const bob = runAmount > 0.08 ? -Math.abs(Math.sin(walkPhase ?? elapsed * 18)) * 1.7 * runAmount : 0;

  ctx.save();
  ctx.translate(x, y + crouchShift);

  if (grounded) {
    const squashW = 1 + (landSquash || 0) * 0.22;
    ctx.fillStyle = `rgba(0,0,0,${0.32 + (landSquash || 0) * 0.12})`;
    ctx.beginPath();
    ctx.ellipse(0, crouching ? 15.5 : 27, (crouching ? 13 : 16) * squashW, 4.2 * squashW, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (crouching) {
    ctx.scale(0.95, 0.85);
  }

  if (leanAngle) {
    ctx.rotate(leanAngle);
  }

  if (landSquash > 0) {
    // Absorb the impact: body compresses toward the feet.
    ctx.translate(0, landSquash * 2.6);
    ctx.scale(1 + landSquash * 0.07, 1 - landSquash * 0.13);
  }

  ctx.translate(0, bob);

  drawHeroBack(ctx, avatar.hero || 'none', facing, elapsed, avatar);

  drawJetpack(ctx, facing, breathe, hero ? 'none' : packId, jetActive, fuel, maxFuel, empTimer);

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
      if (hero) {
        // Seamless hero suit: suit-coloured knee panel with a subtle highlight.
        ctx.fillStyle = shade;
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(kneeX - 2.6, kneeY - 2, 5.2, 4, 1.6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(kneeX - 1.6, kneeY - 1.3, 3.2, 1);
      } else {
        // Hard-shell tactical knee pad
        ctx.fillStyle = '#252a33';
        ctx.strokeStyle = '#12151b';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(kneeX - 3, kneeY - 2.2, 6, 4.4, 1.5);
        ctx.fill();
        ctx.stroke();
      }

      const fx = footX - (facing > 0 ? 4 : 8.5);
      const by = footY;
      ctx.fillStyle = boot.fill;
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
      ctx.fillStyle = boot.accent;
      ctx.fillRect(fx + 1, by + 3.2, 3, 2);
      ctx.fillRect(fx + 5.2, by + 3.2, 2.5, 2);
      ctx.fillRect(fx + 8.8, by + 3.2, 3, 2);
      ctx.restore();
      return;
    }

    const bx = crouching ? facing * 1.5 : (!grounded ? -facing * 2 : 0);
    const by = crouching ? 10.5 : 16;
    const fx = bx - (facing > 0 ? 4 : 8.5);
    // Trapezoidal boot with a contrasting sole/cleat accent.
    ctx.fillStyle = boot.fill;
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
    // Sole / cleat accent
    ctx.fillStyle = boot.sole;
    ctx.fillRect(fx, by + 3.1, 12.5, 1.6);
    ctx.fillStyle = boot.accent;
    ctx.fillRect(fx + 1, by + 4.6, 3, 1.6);
    ctx.fillRect(fx + 5.2, by + 4.6, 2.5, 1.6);
    ctx.fillRect(fx + 8.8, by + 4.6, 3, 1.6);
    ctx.restore();
  };

  drawLeg(-4, crouching ? 5 : 8, -runAng, suit.dark, Math.PI);
  drawLeg(4, crouching ? 5 : 8, runAng, suit.pants, 0);

  drawCommandoTorso(ctx, facing, breathe, suit, avatar);

  const armCol = suit.style === 'tank' ? skin.fill : suit.body;
  const backArmCol = suit.style === 'tank' ? skin.shade : suit.dark;

  // Support / Dual Arm
  const wpnStats = WEAPONS[weaponId];
  const isOneHand = !dualId && wpnStats && (wpnStats.dualWield || weaponId === 'machete' || weaponId === 'riot');
  if (dualId) {
    drawArmAndGun(ctx, dualId, 0, -5 + breathe, aimAngle + 0.05, facing, backArmCol, recoilAnim * 0.7, 0.94, elapsed, muzzleFlash, avatar);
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
    ctx.fillStyle = glove.fill || handSkin.fill;
    ctx.strokeStyle = '#12151b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(19, 3, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (glove.accent) {
      ctx.fillStyle = glove.accent;
      ctx.fillRect(17.5, 1.6, 3, 1);
    }
    ctx.restore();
  }

  drawCommandoHead(ctx, facing, breathe, suit, avatar, elapsed);

  // Primary Arm + Weapon
  if (weaponId) {
    drawArmAndGun(ctx, weaponId, 0, -2 + breathe, aimAngle, facing, armCol, recoilAnim, 1.0, elapsed, muzzleFlash, avatar);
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

function drawArmAndGun(ctx, weaponId, ox, oy, angle, facing, armColor, kick, scale, elapsed, muzzleFlash, avatar = {}) {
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

  // Gloved or bare hand with a wrist cuff and knuckle plate.
  const glove = GLOVE_STYLES[avatar.gloves || 'tactical'] || GLOVE_STYLES.tactical;
  const handSkin = SKIN_TONES[avatar.skin] || SKIN_TONES.peach;
  const gloveFill = glove.fill || handSkin.fill;
  if (glove.glow) {
    const hg = ctx.createRadialGradient(8, 3, 0.5, 8, 3, 7);
    hg.addColorStop(0, 'rgba(224,255,255,0.9)');
    hg.addColorStop(1, 'rgba(14,116,144,0)');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(8, 3, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = gloveFill;
  ctx.strokeStyle = '#12151b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(8, 3, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (glove.accent) {
    ctx.fillStyle = glove.accent;
    ctx.beginPath();
    ctx.roundRect(6, 1.2, 4.2, 1.3, 0.6);
    ctx.fill();
  }
  if (glove.fingers) {
    ctx.fillStyle = handSkin.fill;
    ctx.fillRect(9.2, 1.5, 2.2, 2.6);
  }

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

function makePropRng(seed) {
  let t = (seed >>> 0) + 0x6D2B79F5;
  return () => {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function polyTopAt(poly, lx) {
  let top = Infinity;
  for (let k = 0; k < poly.length; k++) {
    const a = poly[k];
    const b = poly[(k + 1) % poly.length];
    if (a[0] === b[0]) {
      if (Math.abs(lx - a[0]) < 0.001) top = Math.min(top, a[1], b[1]);
      continue;
    }
    if (lx < Math.min(a[0], b[0]) || lx > Math.max(a[0], b[0])) continue;
    const t = (lx - a[0]) / (b[0] - a[0]);
    const y = a[1] + (b[1] - a[1]) * t;
    if (y < top) top = y;
  }
  return Number.isFinite(top) ? top : null;
}

function propGroundY(map, prop) {
  if (!Number.isFinite(prop.x) || !Number.isFinite(prop.y)) return prop.y;
  const ts = map.tileSize;
  const tx = Math.max(0, Math.min(map.width - 1, Math.floor(prop.x / ts)));
  const startRow = Math.max(0, Math.floor(prop.y / ts) - 1);
  for (let ty = startRow; ty < map.height; ty++) {
    const type = map.tiles[ty * map.width + tx];
    if (!type) continue;
    const poly = TILE_POLYGONS[type];
    const top = poly ? Math.min(...poly.map((pt) => pt[1])) : 0;
    const surf = ty * ts + top;
    if (surf + 2 < prop.y) continue;
    // Only pull a prop down when it hovers above the ground it belongs to.
    if (surf - prop.y <= ts * 2.2) return surf;
    return prop.y;
  }
  return prop.y;
}

function drawGroundDecor(g, map) {
  const ts = map.tileSize;
  const theme = map.theme || 'jungle';
  const rand = makePropRng(((map.width || 1) * 2654435761) ^ ((map.height || 1) * 40503));

  const bladeSets = {
    jungle: ['#3f7a32', '#549a3d', '#6fb84c', '#84c95c'],
    desert: ['#9c8443', '#bba15c', '#d6c078', '#e6d494'],
    snow: ['#82968b', '#9db0a1', '#b8c9b8', '#d9e6dc'],
    moon: ['#5b6478', '#6e7890', '#828da6', '#98a3bb'],
  };
  const blades = bladeSets[theme] || bladeSets.jungle;

  const tuft = (cx, cy, scale) => {
    // Grounded contact shadow.
    g.fillStyle = 'rgba(0, 0, 0, 0.16)';
    g.beginPath();
    g.ellipse(cx, cy, 7 * scale, 1.8 * scale, 0, 0, Math.PI * 2);
    g.fill();
    const n = 7 + Math.floor(rand() * 5);
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * 1.9 * scale + (rand() - 0.5) * 2.2;
      const h = (7 + rand() * 11) * scale;
      const bend = (rand() - 0.5) * 9 * scale;
      const tipX = cx + off + bend;
      const tipY = cy - h;
      g.lineCap = 'round';
      // Dark backing stroke then a slimmer lit stroke = lush volume.
      g.strokeStyle = blades[0];
      g.lineWidth = Math.max(1.2, 2.2 * scale);
      g.beginPath();
      g.moveTo(cx + off, cy);
      g.quadraticCurveTo(cx + off + bend * 0.32, cy - h * 0.6, tipX, tipY);
      g.stroke();
      g.strokeStyle = blades[1 + (i % 3)];
      g.lineWidth = Math.max(0.8, 1.25 * scale);
      g.beginPath();
      g.moveTo(cx + off, cy);
      g.quadraticCurveTo(cx + off + bend * 0.34, cy - h * 0.62, tipX, tipY);
      g.stroke();
      // Seed head on a few tall blades.
      if (i % 4 === 0 && h > 11 * scale) {
        g.fillStyle = 'rgba(224, 232, 180, 0.55)';
        g.beginPath();
        g.ellipse(tipX, tipY - 1, 0.85 * scale, 2.1 * scale, bend * 0.03, 0, Math.PI * 2);
        g.fill();
      }
    }
  };

  const rocks = (cx, cy, count) => {
    for (let i = 0; i < count; i++) {
      const rx = cx + (rand() - 0.5) * 26;
      const ry = cy - rand() * 2;
      const rw = 2.4 + rand() * 4.6;
      const rh = rw * (0.6 + rand() * 0.4);
      const base = theme === 'snow' ? '#8b9aa6' : theme === 'moon' ? '#69728a' : theme === 'desert' ? '#a99060' : '#7f8378';
      g.fillStyle = base;
      g.strokeStyle = 'rgba(15, 20, 26, 0.55)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(rx - rw, ry);
      g.lineTo(rx - rw * 0.6, ry - rh);
      g.lineTo(rx + rw * 0.25, ry - rh * 1.05);
      g.lineTo(rx + rw, ry - rh * 0.35);
      g.lineTo(rx + rw * 0.7, ry);
      g.closePath();
      g.fill();
      g.stroke();
      // Lit top facet.
      g.fillStyle = 'rgba(255, 255, 255, 0.30)';
      g.beginPath();
      g.moveTo(rx - rw * 0.45, ry - rh * 0.72);
      g.lineTo(rx + rw * 0.05, ry - rh * 0.86);
      g.lineTo(rx + rw * 0.42, ry - rh * 0.4);
      g.closePath();
      g.fill();
      // Shaded side facet.
      g.fillStyle = 'rgba(20, 24, 30, 0.22)';
      g.beginPath();
      g.moveTo(rx + rw * 0.42, ry - rh * 0.4);
      g.lineTo(rx + rw, ry - rh * 0.35);
      g.lineTo(rx + rw * 0.7, ry);
      g.lineTo(rx + rw * 0.2, ry);
      g.closePath();
      g.fill();
      // Hairline crack.
      if (rw > 4.4) {
        g.strokeStyle = 'rgba(20, 24, 30, 0.35)';
        g.lineWidth = 0.7;
        g.beginPath();
        g.moveTo(rx - rw * 0.15, ry - rh * 0.7);
        g.lineTo(rx + rw * 0.05, ry - rh * 0.3);
        g.lineTo(rx - rw * 0.1, ry - 0.5);
        g.stroke();
      }
      // Moss cap on the shaded shoulder.
      if (theme === 'jungle' && rand() > 0.55) {
        g.fillStyle = 'rgba(88, 138, 62, 0.6)';
        g.beginPath();
        g.ellipse(rx - rw * 0.3, ry - rh * 0.82, rw * 0.42, rh * 0.24, -0.3, 0, Math.PI * 2);
        g.fill();
      }
    }
  };

  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) {
      const i = ty * map.width + tx;
      if (!map.tiles[i]) continue;
      const above = ty > 0 ? map.tiles[(ty - 1) * map.width + tx] : 0;
      if (above) continue;
      if (map.bgTiles && map.bgTiles[i] === 1) continue;

      const bx = tx * ts;
      const poly = TILE_POLYGONS[map.tiles[i]] || TILE_POLYGONS[1];
      const baseY = ty * ts;

      const tuftAt = (lx, scale) => {
        const top = polyTopAt(poly, lx);
        if (top === null) return;
        tuft(bx + lx, baseY + top + 1.5, scale);
      };

      // Sparse organic scatter so terrain never reads as flat blocks.
      const grassChance = theme === 'snow' ? 0.7 : 0.5;
      if (theme !== 'moon' && rand() > grassChance) {
        tuftAt(6 + rand() * (ts - 12), 1.35 + rand() * 0.75);
      }
      if (theme !== 'moon' && rand() > 0.38) {
        tuftAt(4 + rand() * (ts - 8), 1.0 + rand() * 0.6);
      }
      if (theme !== 'moon' && rand() > 0.6) {
        tuftAt(3 + rand() * (ts - 6), 0.8 + rand() * 0.5);
      }
      if (theme === 'jungle' || theme === 'desert') {
        const flowerCount = rand() > 0.66 ? 1 + Math.floor(rand() * 3) : 0;
        for (let f = 0; f < flowerCount; f++) {
          const flx = 5 + rand() * (ts - 10);
          const fTop = polyTopAt(poly, flx);
          if (fTop === null) continue;
          const fx = bx + flx;
          const fy = baseY + fTop - 5 - rand() * 10;
          const fc = theme === 'desert'
            ? (rand() > 0.5 ? '#f6e3a1' : '#f2b6b6')
            : (rand() > 0.5 ? '#f7e26b' : rand() > 0.5 ? '#f6f7f1' : '#e08ad0');
          g.fillStyle = 'rgba(35, 55, 28, 0.5)';
          g.fillRect(fx, fy, 1.2, 5);
          g.fillStyle = fc;
          g.beginPath();
          g.arc(fx + 0.6, fy, 2.2, 0, Math.PI * 2);
          g.fill();
        }
      }
      if (rand() > 0.55) {
        const rlx = 6 + rand() * (ts - 12);
        const rTop = polyTopAt(poly, rlx);
        if (rTop !== null) rocks(bx + rlx, baseY + rTop + 2, 1 + Math.floor(rand() * 3));
      }
      // Wet moss band on shady jungle ledges.
      if (theme === 'jungle' && rand() > 0.60) {
        const mlx = 10 + rand() * (ts - 20);
        const mTop = polyTopAt(poly, mlx);
        if (mTop !== null) {
          g.fillStyle = 'rgba(70, 120, 52, 0.35)';
          g.beginPath();
          g.ellipse(bx + mlx, baseY + mTop + 3, 8 + rand() * 8, 2.6, 0, 0, Math.PI * 2);
          g.fill();
        }
      }
      // Cratered regolith on moon ledges.
      if (theme === 'moon' && rand() > 0.82) {
        const clx = 16 + rand() * (ts - 32);
        const cTop = polyTopAt(poly, clx);
        if (cTop !== null) {
          const cx = bx + clx;
          const cy = baseY + cTop + 3;
          const cr = 8 + rand() * 12;
          g.fillStyle = 'rgba(10, 14, 24, 0.35)';
          g.beginPath();
          g.ellipse(cx, cy, cr, cr * 0.4, 0, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = 'rgba(190, 205, 235, 0.28)';
          g.lineWidth = 1.4;
          g.beginPath();
          g.ellipse(cx, cy - 1, cr, cr * 0.42, 0, Math.PI * 0.05, Math.PI * 0.95);
          g.stroke();
          g.strokeStyle = 'rgba(10, 14, 24, 0.5)';
          g.beginPath();
          g.ellipse(cx, cy + 1, cr * 0.94, cr * 0.38, 0, Math.PI * 1.05, Math.PI * 1.95);
          g.stroke();
        }
      }
    }
  }
}

function drawMapProp(g, prop, theme = 'jungle') {
  const { kind, x, y } = prop;
  const rnd = makePropRng((x * 73856093) ^ (y * 19349663) ^ (kind.length * 83492791));
  const desert = theme === 'desert';
  const snow = theme === 'snow';
  const moon = theme === 'moon';
  const ink = 'rgba(11, 15, 20, 0.7)';
  g.save();
  g.translate(x, y);
  g.lineJoin = 'round';
  g.lineCap = 'round';

  // Soft contact shadow keeps every prop grounded.
  g.fillStyle = 'rgba(0, 0, 0, 0.2)';
  g.beginPath();
  g.ellipse(0, 2, kind === 'obelisk' ? 30 : 21, 5, 0, 0, Math.PI * 2);
  g.fill();

  if (kind === 'palmTree' || kind === 'fanTree') {
    const isFan = kind === 'fanTree';
    const segs = isFan ? 7 : 10;
    let cx = 0;
    for (let i = 0; i < segs; i++) {
      const sy = -i * 17 - 8;
      const w = (isFan ? 8.4 : 9.4) - i * 0.48;
      cx += Math.sin(i * 0.42) * 0.9;
      // Trunk body with a lit left edge and shaded right edge.
      g.fillStyle = i % 2 === 0 ? '#6f5636' : '#7f6542';
      g.strokeStyle = ink;
      g.lineWidth = 1.2;
      g.beginPath();
      g.ellipse(cx, sy, w, 10.5, 0.07, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = 'rgba(226, 198, 150, 0.24)';
      g.beginPath();
      g.ellipse(cx - w * 0.34, sy - 1.2, w * 0.34, 7.4, 0.08, 0, Math.PI * 2);
      g.fill();
      // Bark ring seam.
      g.strokeStyle = 'rgba(48, 35, 20, 0.35)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(cx - w * 0.82, sy + 3.5);
      g.quadraticCurveTo(cx, sy + 6.2, cx + w * 0.82, sy + 3.2);
      g.stroke();
    }
    const topX = cx;
    const topY = -segs * 17 + 2;
    const fronds = isFan ? 10 : 7;
    for (let i = 0; i < fronds; i++) {
      const a = -Math.PI + (i / (fronds - 1)) * Math.PI * 1.18 - 0.08;
      const len = (isFan ? 58 : 68) + rnd() * 9;
      g.save();
      g.translate(topX, topY);
      g.rotate(a);
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(len * 0.42, -13 - rnd() * 5, len, -2 + rnd() * 3);
      g.quadraticCurveTo(len * 0.46, 3.5, 0, 7);
      g.closePath();
      g.fillStyle = i % 3 === 1 ? '#3f7a36' : i % 3 === 2 ? '#4f9142' : '#467f3a';
      g.fill();
      g.strokeStyle = ink;
      g.lineWidth = 1.1;
      g.stroke();
      // Leaf rib + individual leaflets.
      g.strokeStyle = 'rgba(219, 238, 185, 0.34)';
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(2, 3);
      g.quadraticCurveTo(len * 0.42, -5.5, len - 2, -1.5);
      g.stroke();
      g.strokeStyle = 'rgba(30, 58, 28, 0.4)';
      g.lineWidth = 0.8;
      for (let t = 0.22; t < 0.9; t += 0.12) {
        const lx = len * t;
        const ly = -5.5 * t + 3 * (1 - t);
        const spread = (1 - t) * 9 + 2.5;
        g.beginPath();
        g.moveTo(lx, ly);
        g.lineTo(lx + 5, ly - spread);
        g.moveTo(lx + 5, ly + spread * 0.9);
        g.lineTo(lx + 9, ly + 1);
        g.stroke();
      }
      g.restore();
    }
    // Coconuts tucked under the crown.
    g.fillStyle = '#5b4429';
    g.strokeStyle = ink;
    g.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc(topX - 6 + i * 6, topY + 9 + (i % 2) * 3, 3.4, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
  } else if (kind === 'everTree') {
    // Flared root base anchors the trunk to the soil.
    g.fillStyle = '#3c2a1a';
    g.strokeStyle = ink;
    g.lineWidth = 1.1;
    g.beginPath();
    g.ellipse(0, -2, 14, 5.5, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#4e3823';
    g.beginPath();
    g.ellipse(-8, -3, 5.5, 3.4, -0.35, 0, Math.PI * 2);
    g.ellipse(8, -3, 5.5, 3.4, 0.35, 0, Math.PI * 2);
    g.fill();
    // Bark trunk with split tone + grain.
    g.fillStyle = '#4e3823';
    g.strokeStyle = ink;
    g.lineWidth = 1.2;
    g.beginPath();
    g.roundRect(-8, -44, 16, 44, 3);
    g.fill();
    g.stroke();
    g.fillStyle = 'rgba(214, 184, 136, 0.22)';
    g.fillRect(-6.5, -43, 4, 42);
    g.strokeStyle = 'rgba(30, 22, 14, 0.45)';
    g.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.moveTo(-5 + (i % 2) * 7, -38 + i * 7);
      g.lineTo(-2 + (i % 2) * 7, -34 + i * 7);
      g.stroke();
    }
    for (let tier = 0; tier < 4; tier++) {
      const ty = -36 - tier * 32;
      const w = 50 - tier * 9;
      // Dark under-layer.
      g.fillStyle = tier % 2 === 0 ? '#2c4a37' : '#33573e';
      g.strokeStyle = ink;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(0, ty - 48);
      g.lineTo(w, ty);
      g.quadraticCurveTo(w * 0.55, ty + 7, w * 0.25, ty + 2);
      g.quadraticCurveTo(0, ty + 10, -w * 0.25, ty + 2);
      g.quadraticCurveTo(-w * 0.55, ty + 7, -w, ty);
      g.closePath();
      g.fill();
      g.stroke();
      // Lit crown.
      g.fillStyle = 'rgba(126, 190, 126, 0.18)';
      g.beginPath();
      g.moveTo(0, ty - 46);
      g.lineTo(w * 0.72, ty - 10);
      g.lineTo(0, ty - 2);
      g.lineTo(-w * 0.72, ty - 10);
      g.closePath();
      g.fill();
      // Dappled light on the canopy edge.
      g.strokeStyle = 'rgba(168, 220, 150, 0.35)';
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(-w * 0.62, ty - 8);
      g.quadraticCurveTo(-w * 0.2, ty - 42, w * 0.34, ty - 34);
      g.stroke();
      if (snow) {
        g.fillStyle = '#f4f9ff';
        g.strokeStyle = 'rgba(120, 150, 175, 0.7)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(0, ty - 48);
        g.lineTo(w * 0.5, ty - 22);
        g.quadraticCurveTo(w * 0.22, ty - 18, 0, ty - 24);
        g.quadraticCurveTo(-w * 0.22, ty - 18, -w * 0.5, ty - 22);
        g.closePath();
        g.fill();
        g.stroke();
      }
    }
  } else if (kind === 'obelisk') {
    // Stone plinth.
    g.fillStyle = moon ? '#4b5266' : desert ? '#b49b63' : '#8d897c';
    g.strokeStyle = ink;
    g.lineWidth = 1.4;
    g.beginPath();
    g.roundRect(-24, -15, 48, 16, 3);
    g.fill();
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.fillRect(-22, -14, 44, 3);
    // Tapered rune stone with split lighting.
    const stone = moon ? '#6d7488' : desert ? '#ceb77e' : '#b6ac90';
    g.fillStyle = stone;
    g.beginPath();
    g.moveTo(-19, -15);
    g.lineTo(-11, -138);
    g.lineTo(0, -164);
    g.lineTo(11, -138);
    g.lineTo(19, -15);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.beginPath();
    g.moveTo(-19, -15);
    g.lineTo(-11, -138);
    g.lineTo(0, -164);
    g.lineTo(0, -15);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.14)';
    g.beginPath();
    g.moveTo(0, -15);
    g.lineTo(0, -164);
    g.lineTo(11, -138);
    g.lineTo(19, -15);
    g.closePath();
    g.fill();
    // Weathering cracks + carved bands.
    g.strokeStyle = 'rgba(40, 36, 28, 0.45)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-10, -34); g.lineTo(-4, -50); g.lineTo(-7, -66);
    g.moveTo(6, -86); g.lineTo(10, -102); g.lineTo(5, -118);
    g.moveTo(-14, -60); g.lineTo(14, -60);
    g.moveTo(-13, -112); g.lineTo(13, -112);
    g.stroke();
    // Moss / mineral glow at the base.
    g.fillStyle = moon ? 'rgba(93, 240, 255, 0.5)' : 'rgba(92, 148, 79, 0.55)';
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.ellipse(-14 + rnd() * 28, -8 - rnd() * 10, 3 + rnd() * 4, 1.6 + rnd() * 2, rnd(), 0, Math.PI * 2);
      g.fill();
    }
  } else {
    // Bush clusters with layered leaves, berries and a lit crown.
    const base = kind === 'bushLeaf' ? '#48704e' : '#4f8542';
    const dark = kind === 'bushLeaf' ? '#2d4a34' : '#35602f';
    const lit = kind === 'bushLeaf' ? '#6b9b6f' : '#7ab15c';
    const clumps = [];
    for (let i = -2; i <= 2; i++) {
      const bx = i * 11 + (rnd() - 0.5) * 3;
      const by = -10 - Math.abs(i % 2) * 7 - rnd() * 4;
      const rx = 12 + rnd() * 4;
      const ry = 16 + rnd() * 6;
      clumps.push({ bx, by, rx, ry, rot: i * 0.32 });
      g.fillStyle = dark;
      g.strokeStyle = ink;
      g.lineWidth = 1.1;
      g.beginPath();
      g.ellipse(bx, by + 2.5, rx, ry, i * 0.32, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = base;
      g.beginPath();
      g.ellipse(bx - 1, by - 1, rx * 0.9, ry * 0.87, i * 0.32, 0, Math.PI * 2);
      g.fill();
    }
    // Individual leaf lobes break the smooth blob silhouette.
    for (const c of clumps) {
      for (let leaf = 0; leaf < 16; leaf++) {
        const a = rnd() * Math.PI * 2;
        const rad = rnd();
        const lx = c.bx + Math.cos(a) * c.rx * 0.92 * rad;
        const ly = c.by + Math.sin(a) * c.ry * 0.86 * rad;
        const lw = 2.2 + rnd() * 3.2;
        const lh = lw * (0.5 + rnd() * 0.35);
        g.fillStyle = rnd() > 0.55 ? lit : base;
        g.globalAlpha = 0.5 + rnd() * 0.45;
        g.beginPath();
        g.ellipse(lx, ly, lw, lh, a + Math.PI * 0.25, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.globalAlpha = 1;
    // Sunlit crown wash.
    g.fillStyle = 'rgba(176, 224, 138, 0.16)';
    g.beginPath();
    g.ellipse(-14, -28, 30, 13, -0.1, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? 'rgba(228, 78, 78, 0.9)' : 'rgba(245, 200, 80, 0.9)';
      g.beginPath();
      g.arc(-16 + rnd() * 32, -14 - rnd() * 16, 1.5 + rnd() * 1.2, 0, Math.PI * 2);
      g.fill();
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
    this.fgGrass = [];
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
        drawHeroBack,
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
      if (!pr.fg) drawMapProp(g, { ...pr, y: propGroundY(map, pr) }, map.theme);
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

          // Fine dirt/stone grain so large ground masses never look like flat blocks.
          {
            const rnd = makePropRng((tx * 374761393) ^ (ty * 668265263));
            const grainDark = map.theme === 'snow' ? 'rgba(52, 70, 88, 0.12)'
              : map.theme === 'moon' ? 'rgba(8, 12, 24, 0.22)'
                : map.theme === 'desert' ? 'rgba(120, 88, 38, 0.13)' : 'rgba(38, 28, 16, 0.14)';
            const grainLight = map.theme === 'snow' ? 'rgba(255, 255, 255, 0.34)'
              : map.theme === 'moon' ? 'rgba(180, 200, 255, 0.10)'
                : map.theme === 'desert' ? 'rgba(255, 240, 190, 0.20)' : 'rgba(235, 220, 190, 0.13)';
            for (let i = 0; i < 2; i++) {
              g.fillStyle = i % 2 ? grainDark : grainLight;
              g.beginPath();
              g.ellipse(ox + rnd() * ts, oy + rnd() * ts, 8 + rnd() * 20, 5 + rnd() * 13, rnd() * 3, 0, Math.PI * 2);
              g.fill();
            }
            for (let i = 0; i < 13; i++) {
              const px = ox + rnd() * ts;
              const py = oy + rnd() * ts;
              g.fillStyle = rnd() > 0.5 ? grainDark : grainLight;
              g.beginPath();
              g.arc(px, py, 0.6 + rnd() * 1.5, 0, Math.PI * 2);
              g.fill();
            }
            // Angular mineral flecks / buried stones.
            if (rnd() > 0.45) {
              const px = ox + 8 + rnd() * (ts - 16);
              const py = oy + 10 + rnd() * (ts - 20);
              const rw = 2.5 + rnd() * 4;
              g.fillStyle = map.theme === 'snow' ? 'rgba(190, 225, 245, 0.55)' : th.pebble;
              g.strokeStyle = 'rgba(25, 22, 16, 0.35)';
              g.lineWidth = 1;
              g.beginPath();
              g.moveTo(px - rw, py);
              g.lineTo(px - rw * 0.3, py - rw * 0.9);
              g.lineTo(px + rw * 0.8, py - rw * 0.4);
              g.lineTo(px + rw * 0.4, py + rw * 0.6);
              g.closePath();
              g.fill();
              g.stroke();
            }
            // Thin weathering cracks.
            if (rnd() > 0.68) {
              g.strokeStyle = grainDark;
              g.lineWidth = 1;
              g.beginPath();
              let cx0 = ox + rnd() * ts;
              let cy0 = oy + rnd() * ts;
              g.moveTo(cx0, cy0);
              for (let s = 0; s < 3; s++) {
                cx0 += (rnd() - 0.5) * 16;
                cy0 += 4 + rnd() * 10;
                g.lineTo(cx0, cy0);
              }
              g.stroke();
            }
          }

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
        const buried = !topEmpty && !botEmpty && !leftEmpty && !rightEmpty;

        // Interior seams make big terrain masses look like tiles; only outline
        // exposed silhouettes. Buried tiles are already fully painted.
        if (buried) continue;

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

    // 4. Ground scatter (grass tufts, flowers, pebbles) for natural terrain
    drawGroundDecor(g, map);
    // Tall grass clusters are kept as data and drawn *in front* of soldiers so
    // players can actually break line of sight by crouching in them.
    this.buildForegroundGrass(map);

    // 5. Foreground Props (Bushes / Rocks)
    for (const pr of map.props || []) {
      if (pr.fg) drawMapProp(g, { ...pr, y: propGroundY(map, pr) }, map.theme);
    }

    this.tileCache = off;
    this.cachedMapId = map.id + '_' + map.width;
  }

  buildForegroundGrass(map) {
    const ts = map.tileSize;
    const theme = map.theme || 'jungle';
    const palettes = {
      jungle: ['#2f5f25', '#3f7a32', '#549a3d', '#6fb84c'],
      desert: ['#7d6a34', '#9c8443', '#bba15c', '#d6c078'],
      snow: ['#6d8176', '#82968b', '#9db0a1', '#b8c9b8'],
    };
    const colors = palettes[theme] || palettes.jungle;
    const clusters = [];
    this.fgGrassColors = colors;
    if (theme === 'moon') { this.fgGrass = clusters; return; }

    const rand = makePropRng(((map.width || 1) * 2246822519) ^ ((map.height || 1) * 3266489917) ^ 0x9e3779b9);
    const avoid = [];
    for (const p of map.spawns || []) avoid.push(p);
    for (const p of map.pickups || []) avoid.push(p);
    const tooCloseToGameplay = (x, y) => {
      for (const a of avoid) if (Math.abs(a.x - x) < 46 && Math.abs(a.y - y) < 58) return true;
      return false;
    };
    const chance = theme === 'jungle' ? 0.44 : theme === 'desert' ? 0.18 : 0.13;

    for (let ty = 0; ty < map.height; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        const i = ty * map.width + tx;
        if (!map.tiles[i]) continue;
        const above = ty > 0 ? map.tiles[(ty - 1) * map.width + tx] : 0;
        if (above) continue;
        if (map.bgTiles && map.bgTiles[i] === 1) continue;
        if (rand() > chance) continue;
        const lx = 12 + rand() * (ts - 24);
        const poly = TILE_POLYGONS[map.tiles[i]] || TILE_POLYGONS[1];
        const top = polyTopAt(poly, lx);
        if (top === null) continue;
        const x = tx * ts + lx;
        const y = ty * ts + top + 3;
        if (tooCloseToGameplay(x, y)) continue;

        const scale = 0.9 + rand() * 0.75;
        const blades = [];
        const count = 13 + Math.floor(rand() * 11);
        for (let b = 0; b < count; b++) {
          blades.push({
            dx: (b - (count - 1) / 2) * 2.6 + (rand() - 0.5) * 3.4,
            h: (30 + rand() * 32) * scale,
            bend: (rand() - 0.5) * 17,
            w: (1.15 + rand() * 1.35) * scale,
            c: b % colors.length,
          });
        }
        clusters.push({ x, y, scale, blades, seed: rand() * 6.28 });
      }
    }
    this.fgGrass = clusters;
  }

  drawForegroundGrass(ctx, game, camX, camY, halfViewW, halfViewH) {
    const list = this.fgGrass;
    if (!list || !list.length) return;
    const colors = this.fgGrassColors || ['#2f5f25', '#3f7a32', '#549a3d', '#6fb84c'];
    const px = game.player ? game.player.x : null;
    const py = game.player ? game.player.y : null;
    const left = camX - halfViewW - 90;
    const right = camX + halfViewW + 90;
    const top = camY - halfViewH - 90;
    const bottom = camY + halfViewH + 90;

    for (const cl of list) {
      if (cl.x < left || cl.x > right || cl.y < top || cl.y > bottom) continue;
      const nearPlayer = px !== null && Math.abs(cl.x - px) < 54 && Math.abs(cl.y - py) < 34;
      ctx.save();
      ctx.translate(cl.x, cl.y);
      ctx.globalAlpha = nearPlayer ? 0.42 : 0.95;
      ctx.lineCap = 'round';
      // Base shadow.
      ctx.fillStyle = 'rgba(8, 14, 8, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 19 * cl.scale, 4 * cl.scale, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const b of cl.blades) {
        ctx.strokeStyle = colors[b.c];
        ctx.lineWidth = b.w;
        ctx.beginPath();
        ctx.moveTo(b.dx, 0);
        ctx.quadraticCurveTo(b.dx + b.bend * 0.33, -b.h * 0.6, b.dx + b.bend, -b.h);
        ctx.stroke();
      }
      ctx.restore();
    }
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

    // Tall foreground grass breaks line of sight and sells the jungle depth.
    // Rendered BEFORE the character roster so blades sit under soldier feet.
    this.drawForegroundGrass(ctx, game, camX, camY, halfViewW, halfViewH);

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
        landSquash: s.landSquash || 0,
      });

      // Name & Health Bar (show player callsign visibly to everyone)
      if (s.name) {
        const barW = 44;
        const bx = sx - barW / 2;
        const by = s.crouching ? sy - 38 : sy - 49;
        ctx.font = '900 11px "Noto Sans", "Noto Sans Bengali", "Noto Sans Devanagari", system-ui, sans-serif';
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

    ctx.font = '900 13px "Noto Sans", "Noto Sans Bengali", "Noto Sans Devanagari", system-ui, sans-serif';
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

import { TILE_POLYGONS, WEAPONS } from '../data/gameData.js';
import { drawDetailedGrenade, drawDetailedWeapon } from './weaponArt.js';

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

export const SUIT_PRESETS = {
  olive:   { name: 'Ranger Olive',  body: '#517a43', dark: '#37542d', helmet: '#426636', pants: '#3e5936' },
  desert:  { name: 'Desert Tan',    body: '#b89458', dark: '#8a6c3c', helmet: '#9e7c44', pants: '#7d633a' },
  arctic:  { name: 'Arctic Slate',  body: '#6e87a1', dark: '#4c6178', helmet: '#57708a', pants: '#45576b' },
  shadow:  { name: 'Shadow Ops',    body: '#3b4252', dark: '#242933', helmet: '#2e3440', pants: '#272c36' },
  crimson: { name: 'Crimson Recon', body: '#b84239', dark: '#822b24', helmet: '#96322b', pants: '#4a3030' },
};

const THEMES = {
  jungle: {
    skyTop: '#3e78a8',
    skyMid: '#7cb5d6',
    skyBot: '#d7ebe9',
    hill1: '#446e57',
    hill2: '#2a4d3a',
    bgTile: '#3b332a',
    bgTileStroke: '#26201a',
    tileFill: '#6e5238',
    tileDark: '#4f3a27',
    tileLight: '#8a6849',
    crust: '#4a9641',
    crustDark: '#336e2d',
    crustHighlight: '#79cc62',
    ink: '#13161c',
  },
  desert: {
    skyTop: '#c46431',
    skyMid: '#eb9d54',
    skyBot: '#fce3b1',
    hill1: '#ba7741',
    hill2: '#8a5126',
    bgTile: '#4a3220',
    bgTileStroke: '#322014',
    tileFill: '#c28d51',
    tileDark: '#966936',
    tileLight: '#dea86a',
    crust: '#e8bc72',
    crustDark: '#c49449',
    crustHighlight: '#fae0a5',
    ink: '#1f140b',
  },
  snow: {
    skyTop: '#375c80',
    skyMid: '#7aa2c4',
    skyBot: '#e3f1fa',
    hill1: '#7e9fb8',
    hill2: '#52738f',
    bgTile: '#2b394a',
    bgTileStroke: '#1c2633',
    tileFill: '#5a738c',
    tileDark: '#40556b',
    tileLight: '#7b97b3',
    crust: '#f0f8ff',
    crustDark: '#bed6eb',
    crustHighlight: '#ffffff',
    ink: '#131c26',
  },
  moon: {
    skyTop: '#060a14',
    skyMid: '#101a33',
    skyBot: '#213157',
    hill1: '#2a334d',
    hill2: '#1a2136',
    bgTile: '#1f2538',
    bgTileStroke: '#131724',
    tileFill: '#606880',
    tileDark: '#41475c',
    tileLight: '#818aa6',
    crust: '#959eb8',
    crustDark: '#6b738a',
    crustHighlight: '#c4cce3',
    ink: '#0a0d14',
  },
};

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
  } = opts;

  const suit = SUIT_PRESETS[avatar.suit] || SUIT_PRESETS.olive;
  const hat = avatar.hat || 'helmet';
  const eyewear = avatar.eyewear || 'aviators';
  const beard = avatar.beard || 'stubble';

  const facing = Math.cos(aimAngle) >= 0 ? 1 : -1;
  const crouchShift = crouching ? 7 : 0;
  const breathe = grounded && Math.abs(vx) < 10 ? Math.sin(elapsed * 4) * 1.1 : 0;

  ctx.save();
  ctx.translate(x, y + crouchShift);

  // Soft ground shadow
  if (grounded) {
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(0, crouching ? 20 : 27, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Jetpack flames
  if (jetActive && fuel > 0 && !empTimer) {
    const flicker = 16 + Math.random() * 14;
    const isBoost = maxFuel > 110;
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

  // Twin-tank Jetpack backpack
  const jpX = facing > 0 ? -18 : 8;
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#12151b';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(jpX, -11 + breathe * 0.5, 10, 20, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(jpX + 2, -8 + breathe * 0.5, 3, 13);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(jpX + 2, 8 + breathe * 0.5, 6, 4);

  // Articulated 2-segment legs + tactical knee pads + boots
  const speedRatio = Math.min(1, Math.abs(vx) / 180);
  const runAng = grounded && speedRatio > 0.1 ? Math.sin(elapsed * 18) * 0.65 * speedRatio : 0;

  const drawLeg = (hipX, hipY, swing, shade) => {
    ctx.save();
    ctx.translate(hipX, hipY);
    if (crouching) {
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(facing * 8, 6);
      ctx.lineTo(facing * 2, 14);
      ctx.stroke();
      ctx.strokeStyle = shade;
      ctx.lineWidth = 4.6;
      ctx.stroke();
    } else if (!grounded) {
      ctx.rotate(-facing * 0.24 + swing * 0.18);
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(facing * 4, 8);
      ctx.lineTo(-facing * 2, 16);
      ctx.stroke();
      ctx.strokeStyle = shade;
      ctx.lineWidth = 4.6;
      ctx.stroke();
    } else {
      ctx.rotate(swing);
      ctx.strokeStyle = '#12151b';
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 16);
      ctx.stroke();
      ctx.strokeStyle = shade;
      ctx.lineWidth = 4.6;
      ctx.stroke();
      // Knee pad
      ctx.fillStyle = '#252a33';
      ctx.fillRect(-3.2, 6, 6.4, 4);
    }

    const bx = crouching ? facing * 2 : (!grounded ? -facing * 2 : 0);
    const by = crouching ? 14 : 16;
    ctx.fillStyle = '#22262e';
    ctx.strokeStyle = '#12151b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx - (facing > 0 ? 3.5 : 7.5), by - 2, 11, 6, 2.2);
    ctx.fill();
    ctx.stroke();
    // Boot sole
    ctx.fillStyle = '#11141a';
    ctx.fillRect(bx - (facing > 0 ? 3.5 : 7.5), by + 2.5, 11, 2);
    ctx.restore();
  };

  drawLeg(-4, 8, -runAng, suit.dark);
  drawLeg(4, 8, runAng, suit.pants);

  // Stocky Chibi Torso + Tactical Vest + Belt + Pouches
  ctx.save();
  ctx.translate(0, breathe);
  ctx.fillStyle = suit.body;
  ctx.strokeStyle = '#12151b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-11, -11, 22, 21, 5.5);
  ctx.fill();
  ctx.stroke();

  // Armor Vest & Shoulder Straps
  ctx.fillStyle = suit.dark;
  ctx.beginPath();
  ctx.roundRect(-9.5, -8.5, 19, 13.5, 3);
  ctx.fill();
  ctx.stroke();
  // Vest pockets
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(-7, -5, 6, 6);
  ctx.fillRect(1, -5, 6, 6);
  // Utility belt & brass buckle
  ctx.fillStyle = '#22262e';
  ctx.fillRect(-11, 4.5, 22, 4.5);
  ctx.fillStyle = '#e5b94c';
  ctx.fillRect(facing > 0 ? 2 : -6, 4.5, 4, 4.5);
  ctx.restore();

  // Back/Support Arm (two-handed grip on rifles/heavies, or dual gun!)
  const wpnStats = WEAPONS[weaponId];
  const isOneHand = !dualId && wpnStats && (wpnStats.dualWield || weaponId === 'machete' || weaponId === 'riot');
  if (dualId) {
    drawArmAndGun(ctx, dualId, 0, -5 + breathe, aimAngle + 0.05, facing, suit, recoilAnim * 0.7, 0.94, elapsed, muzzleFlash);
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
    ctx.strokeStyle = suit.dark;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#1f242c';
    ctx.beginPath();
    ctx.arc(19, 3, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Expressive Chibi Head (bigger comic proportion!)
  ctx.save();
  ctx.translate(0, breathe);
  // Head circle with subtle shadow
  ctx.fillStyle = '#f4c69d';
  ctx.strokeStyle = '#12151b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, -20.5, 12.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Chin/neck shading
  ctx.fillStyle = 'rgba(180, 110, 65, 0.25)';
  ctx.beginPath();
  ctx.arc(0, -20.5, 11.5, 0.2, Math.PI - 0.2);
  ctx.fill();

  // Ear
  ctx.fillStyle = '#eab68a';
  ctx.beginPath();
  ctx.arc(-facing * 10.5, -19.5, 3.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Facial hair (beard / mustache / stubble)
  if (beard === 'beard') {
    ctx.fillStyle = '#3b291d';
    ctx.beginPath();
    ctx.arc(facing * 1.5, -19, 12, 0.15, Math.PI - 0.15);
    ctx.fill();
    ctx.stroke();
  } else if (beard === 'stubble') {
    ctx.fillStyle = 'rgba(65, 48, 36, 0.28)';
    ctx.beginPath();
    ctx.arc(facing * 1, -19.2, 11.5, 0.2, Math.PI - 0.2);
    ctx.fill();
  }

  // Eyes / Eyewear
  const eyeCx = facing > 0 ? 5.5 : -5.5;
  if (eyewear === 'aviators') {
    ctx.fillStyle = '#181c24';
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(facing > 0 ? -1 : -11.5, -24, 12.5, 6.2, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(120, 210, 255, 0.35)';
    ctx.fillRect(facing > 0 ? 1 : -9.5, -23, 5, 2);
  } else if (eyewear === 'visor') {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(facing > 0 ? -1.5 : -11.5, -24.5, 13, 6.5, 2.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(facing > 0 ? 2 : -9, -22.5, 7, 2);
  } else if (eyewear === 'scouter') {
    // Classic eye + glowing cyber lens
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
  } else {
    // Classic bold comic eyes + determined brow
    ctx.fillStyle = '#fff';
    ctx.fillRect(eyeCx - 3, -24, 5.5, 5);
    ctx.fillStyle = '#12151b';
    ctx.fillRect(eyeCx + (facing > 0 ? 0 : -2), -23, 2.8, 3);
    ctx.strokeStyle = '#12151b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(eyeCx - 3.5, -25.5);
    ctx.lineTo(eyeCx + 4, facing > 0 ? -24 : -26);
    ctx.stroke();
  }

  if (beard === 'mustache') {
    ctx.fillStyle = '#3b291d';
    ctx.strokeStyle = '#12151b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(facing * 5.5, -14.8, 5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (beard !== 'beard') {
    ctx.strokeStyle = '#12151b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(facing > 0 ? 2 : -7, -14.2);
    ctx.lineTo(facing > 0 ? 7.5 : -1.5, -14.8);
    ctx.stroke();
  }

  // Headgear (Helmet / Beret / Bandana / NVG / Cap)
  ctx.strokeStyle = '#12151b';
  ctx.lineWidth = 2.4;
  if (hat === 'beret') {
    ctx.fillStyle = '#a82323';
    ctx.beginPath();
    ctx.ellipse(-facing * 2, -29.5, 14, 7, -facing * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1e222b';
    ctx.fillRect(-11.5, -26.5, 23, 3);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(facing * 6, -29, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'bandana') {
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.roundRect(-12.5, -30, 25, 8, 3);
    ctx.fill();
    ctx.stroke();
    // Trailing bandana tails
    ctx.beginPath();
    ctx.moveTo(-facing * 12, -27);
    ctx.lineTo(-facing * 21, -24 + Math.sin(elapsed * 12) * 2);
    ctx.lineTo(-facing * 18, -20 + Math.sin(elapsed * 12) * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'cap') {
    ctx.fillStyle = suit.helmet;
    ctx.beginPath();
    ctx.arc(0, -24, 12.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = suit.dark;
    ctx.fillRect(facing > 0 ? 2 : -18, -25.5, 16, 3.5);
    ctx.strokeRect(facing > 0 ? 2 : -18, -25.5, 16, 3.5);
  } else {
    // Classic wide M1 Steel Helmet (with NVG option)
    ctx.fillStyle = suit.helmet;
    ctx.beginPath();
    ctx.arc(0, -22.5, 13.8, Math.PI * 0.9, Math.PI * 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Rim highlight + camo band
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.arc(-2, -25, 9, Math.PI * 1.1, Math.PI * 1.85);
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

  // Primary Arm + Weapon
  if (weaponId) {
    drawArmAndGun(ctx, weaponId, 0, -2 + breathe, aimAngle, facing, suit, recoilAnim, 1.0, elapsed, muzzleFlash);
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

  // EMP aura
  if (empTimer > 0) {
    ctx.strokeStyle = '#4de8ff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -8, 24 + Math.sin(elapsed * 32) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawArmAndGun(ctx, weaponId, ox, oy, angle, facing, suit, kick, scale, elapsed, muzzleFlash) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(angle);
  if (facing < 0) ctx.scale(1, -1);
  ctx.translate(-kick * 4, 0);
  ctx.scale(scale, scale);

  // Muscular sleeved arm + gloved grip hand
  ctx.strokeStyle = '#12151b';
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, 0);
  ctx.lineTo(8, 3);
  ctx.stroke();
  ctx.strokeStyle = suit.body;
  ctx.lineWidth = 4.4;
  ctx.stroke();

  ctx.fillStyle = '#20242c';
  ctx.strokeStyle = '#12151b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(8, 3, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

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

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tileCache = null;
    this.cachedMapId = null;
    this.viewW = 960;
    this.viewH = 540;
    this.stars = Array.from({ length: 90 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.78,
      r: 0.6 + Math.random() * 1.6,
      a: 0.35 + Math.random() * 0.65,
    }));
    this.clouds = Array.from({ length: 9 }, (_, i) => ({
      x: (i / 9) * 1.2,
      y: 0.08 + (i % 3) * 0.09,
      w: 95 + (i % 4) * 35,
      s: 0.008 + (i % 3) * 0.004,
    }));
    this.snowflakes = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 2.5,
      s: 0.04 + Math.random() * 0.07,
    }));
  }

  buildMapCache(map) {
    const ts = map.tileSize;
    const off = document.createElement('canvas');
    off.width = map.width * ts;
    off.height = map.height * ts;
    const g = off.getContext('2d');
    const th = THEMES[map.theme] || THEMES.jungle;

    // 1. Background cave/bunker masonry
    for (let ty = 0; ty < map.height; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        const bg = map.bgTiles[ty * map.width + tx];
        if (!bg) continue;
        const x = tx * ts;
        const y = ty * ts;
        g.fillStyle = bg === 2 ? th.bgTileStroke : th.bgTile;
        g.fillRect(x, y, ts, ts);
        g.strokeStyle = th.bgTileStroke;
        g.lineWidth = 1.6;
        g.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);
        g.beginPath();
        g.moveTo(x, y + 32); g.lineTo(x + ts, y + 32);
        g.moveTo(x + 32, y); g.lineTo(x + 32, y + 32);
        g.moveTo(x + 16, y + 32); g.lineTo(x + 16, y + 64);
        g.moveTo(x + 48, y + 32); g.lineTo(x + 48, y + 64);
        g.stroke();

        if ((tx * 7 + ty * 13) % 19 === 0 && map.theme === 'desert') {
          g.fillStyle = 'rgba(255, 175, 65, 0.28)';
          g.beginPath();
          g.arc(x + 32, y + 26, 15, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#ffae38';
          g.beginPath();
          g.arc(x + 32, y + 26, 4.5, 0, Math.PI * 2);
          g.fill();
        }
      }
    }

    // 2. Ambient drop shadows under platforms
    for (let ty = 0; ty < map.height - 1; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        if (map.tiles[ty * map.width + tx] && !map.tiles[(ty + 1) * map.width + tx]) {
          g.fillStyle = 'rgba(0,0,0,0.24)';
          g.fillRect(tx * ts, (ty + 1) * ts, ts, 9);
        }
      }
    }

    // 3. Solid collision tiles
    for (let ty = 0; ty < map.height; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        const type = map.tiles[ty * map.width + tx];
        if (!type) continue;
        const poly = TILE_POLYGONS[type];
        if (!poly) continue;
        const ox = tx * ts;
        const oy = ty * ts;

        g.save();
        g.beginPath();
        g.moveTo(ox + poly[0][0], oy + poly[0][1]);
        for (let i = 1; i < poly.length; i++) g.lineTo(ox + poly[i][0], oy + poly[i][1]);
        g.closePath();
        g.fillStyle = th.tileFill;
        g.fill();
        g.clip();

        // Stratified rock texture & pebbles
        g.fillStyle = th.tileDark;
        g.fillRect(ox, oy + 36, ts, 28);
        g.fillStyle = th.tileLight;
        g.fillRect(ox + ((tx * 17) % 24), oy + 14, 18, 6);
        g.fillStyle = 'rgba(0,0,0,0.14)';
        g.beginPath();
        g.roundRect(ox + 8 + ((tx * 11) % 16), oy + 22, 16, 10, 4);
        g.roundRect(ox + 34, oy + 42, 18, 11, 4);
        g.fill();

        // Top crust if exposed
        const above = ty > 0 ? map.tiles[(ty - 1) * map.width + tx] : 0;
        if (!above || type === 19 || type === 2 || type === 3) {
          const minY = Math.min(...poly.map((p) => p[1]));
          g.fillStyle = th.crustDark;
          g.fillRect(ox, oy + minY, ts, 13);
          g.fillStyle = th.crust;
          g.fillRect(ox, oy + minY, ts, 9);
          g.fillStyle = th.crustHighlight;
          g.fillRect(ox, oy + minY, ts, 3);
          if (map.theme === 'jungle') {
            g.fillStyle = th.crustHighlight;
            for (let b = 4; b < ts; b += 14) {
              g.beginPath();
              g.moveTo(ox + b, oy + minY);
              g.lineTo(ox + b + 3, oy + minY - 4);
              g.lineTo(ox + b + 6, oy + minY);
              g.fill();
            }
          }
        }
        g.restore();

        const topEmpty = ty === 0 || !map.tiles[(ty - 1) * map.width + tx];
        const botEmpty = ty === map.height - 1 || !map.tiles[(ty + 1) * map.width + tx];
        const leftEmpty = tx === 0 || !map.tiles[ty * map.width + (tx - 1)];
        const rightEmpty = tx === map.width - 1 || !map.tiles[ty * map.width + (tx + 1)];

        g.strokeStyle = th.ink;
        g.lineWidth = 2.5;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        if (type !== 1 || topEmpty || botEmpty || leftEmpty || rightEmpty) {
          g.beginPath();
          for (let i = 0; i < poly.length; i++) {
            const p1 = poly[i];
            const p2 = poly[(i + 1) % poly.length];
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

    this.tileCache = off;
    this.cachedMapId = map.id + '_' + map.width;
  }

  render(game) {
    const { canvas, ctx } = this;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.viewW;
    const h = this.viewH;
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const map = game.map;
    if (!this.tileCache || this.cachedMapId !== map.id + '_' + map.width) {
      this.buildMapCache(map);
    }

    const th = THEMES[map.theme] || THEMES.jungle;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, th.skyTop);
    skyGrad.addColorStop(0.55, th.skyMid);
    skyGrad.addColorStop(1, th.skyBot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    const cam = game.camera;

    if (map.theme === 'moon') {
      for (const s of this.stars) {
        ctx.fillStyle = `rgba(255,255,255,${s.a})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#336fd1';
      ctx.beginPath();
      ctx.arc(w * 0.82, h * 0.22, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4ea854';
      ctx.beginPath();
      ctx.arc(w * 0.81, h * 0.21, 14, 0, Math.PI * 2);
      ctx.fill();
    } else {
      if (map.theme === 'desert') {
        ctx.fillStyle = 'rgba(255, 240, 175, 0.88)';
        ctx.beginPath();
        ctx.arc(w * 0.78, h * 0.2, 40, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = map.theme === 'desert' ? 'rgba(255,220,180,0.28)' : 'rgba(255,255,255,0.34)';
      for (const cl of this.clouds) {
        const cx = (((cl.x + game.elapsed * cl.s) % 1.3) - 0.15) * w - (cam.x * 0.04) % w;
        const wrappedX = ((cx % (w + 180)) + (w + 180)) % (w + 180) - 90;
        const cy = cl.y * h;
        ctx.beginPath();
        ctx.ellipse(wrappedX, cy, cl.w * 0.5, 16, 0, 0, Math.PI * 2);
        ctx.ellipse(wrappedX - 24, cy + 5, cl.w * 0.32, 12, 0, 0, Math.PI * 2);
        ctx.ellipse(wrappedX + 26, cy + 5, cl.w * 0.3, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (map.theme === 'desert') {
      this.drawParallaxPyramids(ctx, w, h, cam.x * 0.14, th.hill1);
    }
    this.drawParallaxHills(ctx, w, h, cam.x * 0.16, th.hill1, h * 0.64, 58, 0.0024);
    this.drawParallaxHills(ctx, w, h, cam.x * 0.32, th.hill2, h * 0.77, 46, 0.0042);

    // 2. World Transform
    ctx.save();
    const shakeX = game.shake > 0.2 ? (Math.random() - 0.5) * game.shake : 0;
    const shakeY = game.shake > 0.2 ? (Math.random() - 0.5) * game.shake : 0;
    ctx.translate(w * 0.5 + shakeX, h * 0.5 + shakeY);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    ctx.drawImage(this.tileCache, 0, 0);

    for (const pk of game.pickups) {
      if (!pk.active) continue;
      this.drawPickup(ctx, pk, game.elapsed);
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
      drawDetailedGrenade(ctx, gr.type, gr.x, gr.y, gr.angle, gr.age, game.elapsed, 1);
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
      drawCommandoFigure(ctx, {
        x: s.x,
        y: s.y,
        aimAngle: s.aimAngle,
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
      });

      // Name & Health Bar
      if (!s.isPlayer || s.hp < s.maxHp) {
        const crouchShift = s.crouching ? 7 : 0;
        const barW = 42;
        const bx = s.x - barW / 2;
        const by = s.y - 49 + crouchShift;
        if (!s.isPlayer) {
          ctx.font = '900 11px Impact, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#0d1016';
          ctx.lineWidth = 3.2;
          ctx.strokeText(s.name, s.x, by - 5);
          ctx.fillStyle = '#fff';
          ctx.fillText(s.name, s.x, by - 5);
        }
        ctx.fillStyle = 'rgba(10, 13, 20, 0.78)';
        ctx.fillRect(bx - 1, by - 1, barW + 2, 6);
        const pct = Math.max(0, s.hp / s.maxHp);
        ctx.fillStyle = pct > 0.5 ? '#43d96b' : pct > 0.25 ? '#f5b324' : '#ff3b3b';
        ctx.fillRect(bx, by, barW * pct, 4);
      }
    }

    for (const p of game.projectiles) {
      this.drawProjectile(ctx, p);
    }

    for (const pt of game.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = a;
      if (pt.ring) {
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
    if (player && player.alive) {
      const wpn = player.weapons[player.activeSlot];
      const hasLaser = wpn && (wpn.id === 'm93ba' || wpn.id === 'phasr' || wpn.id === 'm14');
      if (hasLaser) {
        const startX = player.x + Math.cos(player.aimAngle) * 28;
        const startY = player.y - 4 + Math.sin(player.aimAngle) * 28;
        ctx.save();
        ctx.strokeStyle = wpn.id === 'phasr' ? 'rgba(65, 240, 255, 0.55)' : 'rgba(255, 45, 45, 0.5)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(startX + Math.cos(player.aimAngle) * 850, startY + Math.sin(player.aimAngle) * 850);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore(); // end world transform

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

    // Off-screen Enemy Directional Arrow Alerts (classic Mini Militia!)
    if (game.state === 'playing' && player?.alive) {
      this.drawEnemyAlerts(ctx, game, w, h);
      this.drawRadar(ctx, game, 14, 70);
    }

    if (!game.useTouchControls && game.state === 'playing' && player?.alive) {
      this.drawCrosshair(ctx, game.input.mouseX, game.input.mouseY, game.hitmarkerTimer > 0);
    }

    if (game.useTouchControls && game.state === 'playing') {
      this.drawTouchSticks(ctx, game.touch, w, h);
    }

    ctx.restore();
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
      const size = 140 + ((i + 4) % 2) * 50;
      ctx.beginPath();
      ctx.moveTo(px - size, base);
      ctx.lineTo(px, base - size * 0.75);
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

  drawPickup(ctx, pk, elapsed) {
    const bob = Math.sin(elapsed * 4.2 + pk.x * 0.02) * 4;
    const x = pk.x;
    const y = pk.y + bob;
    const isHealth = pk.itemId === 'healthpack';
    const isBoost = pk.itemId === 'boosttank';
    const ringColor = isHealth ? '#4ade80' : isBoost ? '#38bdf8' : '#facc15';

    ctx.save();
    ctx.fillStyle = ringColor + '30';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.stroke();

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

  drawTouchSticks(ctx, touch, w, h) {
    const restLeftX = 90;
    const restLeftY = h - 84;
    const restRightX = w - 90;
    const restRightY = h - 84;

    const drawPad = (st, rx, ry, isRight) => {
      const bx = st.active ? st.baseX : rx;
      const by = st.active ? st.baseY : ry;
      const cx = st.active ? st.curX : rx;
      const cy = st.active ? st.curY : ry;
      const maxR = st.maxR;

      ctx.save();
      // Beveled base ring (authentic movePad / firePad look)
      ctx.fillStyle = 'rgba(15, 22, 32, 0.36)';
      ctx.strokeStyle = isRight && touch.rightFiring
        ? 'rgba(239, 68, 68, 0.92)'
        : 'rgba(226, 232, 240, 0.42)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by, maxR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (isRight) {
        // Outer firing band vs inner aim zone
        ctx.strokeStyle = touch.rightFiring ? 'rgba(239, 68, 68, 0.7)' : 'rgba(248, 113, 113, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(bx, by, maxR * 0.48, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.font = '900 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('▲ JET', bx, by - maxR + 14);
        ctx.fillText('◄', bx - maxR + 12, by + 4);
        ctx.fillText('►', bx + maxR - 12, by + 4);
      }

      // Thumb knob (authentic textured circle)
      const knobGrad = ctx.createRadialGradient(cx - 5, cy - 5, 3, cx, cy, 24);
      if (isRight) {
        knobGrad.addColorStop(0, touch.rightFiring ? '#fca5a5' : '#fde047');
        knobGrad.addColorStop(1, touch.rightFiring ? '#dc2626' : '#d97706');
      } else {
        knobGrad.addColorStop(0, '#bae6fd');
        knobGrad.addColorStop(1, '#0284c7');
      }
      ctx.fillStyle = knobGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    drawPad(touch.left, restLeftX, restLeftY, false);
    drawPad(touch.right, restRightX, restRightY, true);
  }
}

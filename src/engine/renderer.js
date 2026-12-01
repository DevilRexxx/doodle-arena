import { TILE_POLYGONS, WEAPONS } from '../data/gameData.js';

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

const THEMES = {
  jungle: {
    skyTop: '#5b8fb9',
    skyBot: '#c6dfea',
    hill1: '#4d7762',
    hill2: '#355947',
    bgTile: '#3a342c',
    bgTileStroke: '#2a251f',
    tileFill: '#6b533b',
    tileInner: '#57422e',
    crust: '#4a8f45',
    crustHighlight: '#67b357',
    ink: '#171a21',
  },
  desert: {
    skyTop: '#d4824a',
    skyBot: '#f5d29c',
    hill1: '#b87b48',
    hill2: '#8c5a32',
    bgTile: '#4a3525',
    bgTileStroke: '#38271b',
    tileFill: '#b58752',
    tileInner: '#966d3e',
    crust: '#e2b673',
    crustHighlight: '#f2ce91',
    ink: '#241810',
  },
  snow: {
    skyTop: '#507294',
    skyBot: '#d3e5f3',
    hill1: '#86a6be',
    hill2: '#63839c',
    bgTile: '#364454',
    bgTileStroke: '#283340',
    tileFill: '#5d738a',
    tileInner: '#4c6075',
    crust: '#eef6fc',
    crustHighlight: '#ffffff',
    ink: '#18222e',
  },
  moon: {
    skyTop: '#0b0f1d',
    skyBot: '#1d2742',
    hill1: '#2a324b',
    hill2: '#1d2336',
    bgTile: '#232838',
    bgTileStroke: '#191d29',
    tileFill: '#5c6378',
    tileInner: '#484e61',
    crust: '#8c94ab',
    crustHighlight: '#b0b8cf',
    ink: '#0d1018',
  },
};

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tileCache = null;
    this.cachedMapId = null;
    this.stars = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.75,
      r: 0.7 + Math.random() * 1.5,
      a: 0.35 + Math.random() * 0.65,
    }));
    this.snowflakes = Array.from({ length: 55 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 2.5,
      s: 0.04 + Math.random() * 0.06,
    }));
  }

  buildMapCache(map) {
    const ts = map.tileSize;
    const off = document.createElement('canvas');
    off.width = map.width * ts;
    off.height = map.height * ts;
    const g = off.getContext('2d');
    const th = THEMES[map.theme] || THEMES.jungle;

    // 1. Background cave/wall tiles
    for (let ty = 0; ty < map.height; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        const bg = map.bgTiles[ty * map.width + tx];
        if (!bg) continue;
        const x = tx * ts;
        const y = ty * ts;
        g.fillStyle = bg === 2 ? th.bgTileStroke : th.bgTile;
        g.fillRect(x, y, ts, ts);
        g.strokeStyle = th.bgTileStroke;
        g.lineWidth = 1.5;
        g.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);
        // Subtle doodle masonry hatching
        g.beginPath();
        g.moveTo(x + 10, y + 22);
        g.lineTo(x + 28, y + 22);
        g.moveTo(x + 36, y + 46);
        g.lineTo(x + 54, y + 46);
        g.stroke();
      }
    }

    // 2. Solid collision tiles with exact polygons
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
        for (let i = 1; i < poly.length; i++) {
          g.lineTo(ox + poly[i][0], oy + poly[i][1]);
        }
        g.closePath();
        g.fillStyle = th.tileFill;
        g.fill();
        g.clip();

        // Inner bevel / rock grain
        g.fillStyle = th.tileInner;
        g.fillRect(ox + 6, oy + 10, ts - 12, ts - 16);
        g.fillStyle = 'rgba(0,0,0,0.12)';
        g.fillRect(ox + 12, oy + 20, 12, 8);
        g.fillRect(ox + 38, oy + 40, 14, 9);

        // Top surface crust if air above
        const above = ty > 0 ? map.tiles[(ty - 1) * map.width + tx] : 0;
        if (!above || type === 19 || type === 2 || type === 3) {
          const minY = Math.min(...poly.map((p) => p[1]));
          g.fillStyle = th.crust;
          g.fillRect(ox, oy + minY, ts, 10);
          g.fillStyle = th.crustHighlight;
          g.fillRect(ox, oy + minY, ts, 3);
        }
        g.restore();

        // Crisp doodle ink outline along polygon
        g.beginPath();
        g.moveTo(ox + poly[0][0], oy + poly[0][1]);
        for (let i = 1; i < poly.length; i++) {
          g.lineTo(ox + poly[i][0], oy + poly[i][1]);
        }
        g.closePath();
        g.strokeStyle = th.ink;
        g.lineWidth = 2;
        g.stroke();
      }
    }

    this.tileCache = off;
    this.cachedMapId = map.id + '_' + map.width;
  }

  render(game) {
    const { canvas, ctx } = this;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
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

    // 1. Sky backdrop
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, th.skyTop);
    skyGrad.addColorStop(1, th.skyBot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Moon stars or Desert sun
    if (map.theme === 'moon') {
      for (const s of this.stars) {
        ctx.fillStyle = `rgba(255,255,255,${s.a})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Distant Earth
      ctx.fillStyle = '#3e77c9';
      ctx.beginPath();
      ctx.arc(w * 0.82, h * 0.22, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#57a65b';
      ctx.beginPath();
      ctx.arc(w * 0.81, h * 0.21, 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (map.theme === 'desert') {
      ctx.fillStyle = 'rgba(255,240,185,0.85)';
      ctx.beginPath();
      ctx.arc(w * 0.78, h * 0.2, 42, 0, Math.PI * 2);
      ctx.fill();
    }

    // Parallax hills
    const cam = game.camera;
    this.drawParallaxHills(ctx, w, h, cam.x * 0.15, th.hill1, h * 0.62, 70, 0.0022);
    this.drawParallaxHills(ctx, w, h, cam.x * 0.3, th.hill2, h * 0.75, 55, 0.0038);

    // 2. World transform
    ctx.save();
    const shakeX = game.shake > 0.2 ? (Math.random() - 0.5) * game.shake : 0;
    const shakeY = game.shake > 0.2 ? (Math.random() - 0.5) * game.shake : 0;
    ctx.translate(w * 0.5 + shakeX, h * 0.5 + shakeY);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    // Draw cached map terrain
    ctx.drawImage(this.tileCache, 0, 0);

    // Draw weapon/item pickups
    for (const pk of game.pickups) {
      if (!pk.active) continue;
      this.drawPickup(ctx, pk, game.elapsed);
    }

    // Draw toxic gas clouds
    for (const cloud of game.gasClouds) {
      const alpha = Math.min(1, cloud.life / 1.5) * 0.42;
      const grad = ctx.createRadialGradient(cloud.x, cloud.y, 10, cloud.x, cloud.y, cloud.radius);
      grad.addColorStop(0, `rgba(118, 224, 58, ${alpha})`);
      grad.addColorStop(0.7, `rgba(82, 185, 45, ${alpha * 0.75})`);
      grad.addColorStop(1, 'rgba(60, 140, 30, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cloud.x, cloud.y, cloud.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw grenades & proximity mines
    for (const gr of game.grenades) {
      this.drawGrenade(ctx, gr, game.elapsed);
    }

    // Draw soldiers
    for (const s of game.soldiers) {
      if (!s.alive) continue;
      this.drawSoldier(ctx, s, game.elapsed);
    }

    // Draw bullets & beams & rockets & flames & saws
    for (const p of game.projectiles) {
      this.drawProjectile(ctx, p);
    }

    // Draw particles
    for (const pt of game.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      if (pt.ring) {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1.8 - a * 0.8), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Floating damage numbers
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const fn of game.floatTexts) {
      const a = Math.min(1, fn.life / 0.5);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#000';
      ctx.fillText(fn.text, fn.x + 1, fn.y + 1);
      ctx.fillStyle = fn.color;
      ctx.fillText(fn.text, fn.x, fn.y);
    }
    ctx.globalAlpha = 1;

    // Player laser sight (when sniper/phasr/aiming) & crosshair in world or screen
    const player = game.player;
    if (player && player.alive && game.showWorldAim) {
      const wpn = player.weapons[player.activeSlot];
      const hasLaser = wpn && (wpn.id === 'm93ba' || wpn.id === 'phasr' || wpn.id === 'm14');
      if (hasLaser) {
        ctx.save();
        ctx.strokeStyle = wpn.id === 'phasr' ? 'rgba(56, 232, 255, 0.45)' : 'rgba(255, 58, 58, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(player.x, player.y - 6);
        ctx.lineTo(
          player.x + Math.cos(player.aimAngle) * 750,
          player.y - 6 + Math.sin(player.aimAngle) * 750,
        );
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore(); // end world transform

    // Snowfall overlay
    if (map.theme === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (const sf of this.snowflakes) {
        const sx = ((sf.x + game.elapsed * 0.02) % 1) * w;
        const sy = ((sf.y + game.elapsed * sf.s) % 1) * h;
        ctx.beginPath();
        ctx.arc(sx, sy, sf.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Screen-space damage vignette
    if (player && player.damageFlash > 0) {
      ctx.fillStyle = `rgba(220, 30, 30, ${player.damageFlash * 0.35})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Desktop Crosshair
    if (!game.useTouchControls && game.state === 'playing' && player?.alive) {
      this.drawCrosshair(ctx, game.input.mouseX, game.input.mouseY, game.hitmarkerTimer > 0);
    }

    // Mobile Touch Virtual Dual-Sticks
    if (game.useTouchControls && game.state === 'playing') {
      this.drawTouchSticks(ctx, game.touch);
    }

    ctx.restore();
  }

  drawParallaxHills(ctx, w, h, scrollX, color, baseY, amp, freq) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 40; x += 32) {
      const wx = x + scrollX;
      const y = baseY + Math.sin(wx * freq) * amp + Math.cos(wx * freq * 2.1) * (amp * 0.4);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  drawPickup(ctx, pk, elapsed) {
    const bob = Math.sin(elapsed * 4 + pk.x * 0.02) * 4;
    const x = pk.x;
    const y = pk.y + bob;

    // Glow pad
    const isHealth = pk.itemId === 'healthpack';
    const isBoost = pk.itemId === 'boosttank';
    const ringColor = isHealth ? '#38d96b' : isBoost ? '#38b6ff' : '#ffd147';

    ctx.save();
    ctx.fillStyle = ringColor + '33';
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.stroke();

    if (isHealth) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(x - 10, y - 9, 20, 18);
      ctx.strokeStyle = '#181c22';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 10, y - 9, 20, 18);
      ctx.fillStyle = '#e63946';
      ctx.fillRect(x - 2.5, y - 6, 5, 12);
      ctx.fillRect(x - 6, y - 2.5, 12, 5);
    } else if (isBoost) {
      ctx.fillStyle = '#38b6ff';
      ctx.fillRect(x - 8, y - 10, 16, 20);
      ctx.strokeStyle = '#181c22';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 8, y - 10, 16, 20);
      ctx.fillStyle = '#fff';
      ctx.font = '800 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('JET', x, y + 4);
    } else {
      this.drawWeaponShape(ctx, pk.itemId, x, y, 0, 1, 0.9);
    }

    ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    const label = isHealth ? '+HP' : isBoost ? '+JET' : (WEAPONS[pk.itemId]?.name || pk.itemId);
    ctx.strokeText(label, x, y - 22);
    ctx.fillText(label, x, y - 22);
    ctx.restore();
  }

  drawGrenade(ctx, gr, elapsed) {
    ctx.save();
    ctx.translate(gr.x, gr.y);
    ctx.rotate(gr.angle);
    if (gr.type === 'proxynade') {
      const armed = gr.age > 0.7;
      const blink = armed && Math.floor(elapsed * 6) % 2 === 0;
      ctx.fillStyle = '#474f5e';
      ctx.strokeStyle = '#14171f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = blink ? '#ff3344' : '#7a1c24';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = gr.type === 'gasnade' ? '#6cd442' : gr.type === 'empnade' ? '#38d2ff' : '#4a6b3d';
      ctx.strokeStyle = '#14171f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d9a441';
      ctx.fillRect(-3, -9, 6, 3);
    }
    ctx.restore();
  }

  drawSoldier(ctx, s, elapsed) {
    const facing = Math.cos(s.aimAngle) >= 0 ? 1 : -1;
    const crouchShift = s.crouching ? 6 : 0;

    ctx.save();
    ctx.translate(s.x, s.y + crouchShift);

    // Jetpack flame
    if (s.jetActive && s.fuel > 0 && !s.empTimer) {
      const flicker = 12 + Math.random() * 10;
      ctx.save();
      ctx.fillStyle = s.maxFuel > 110 ? '#38d2ff' : '#ff8c2b';
      ctx.beginPath();
      ctx.moveTo(-facing * 12, 4);
      ctx.lineTo(-facing * (17 + flicker * 0.35), 14 + flicker);
      ctx.lineTo(-facing * 5, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff59d';
      ctx.beginPath();
      ctx.arc(-facing * 10, 9, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Backpack / Jetpack canister
    ctx.fillStyle = '#48505e';
    ctx.strokeStyle = '#171a21';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-facing * 15 - (facing > 0 ? 0 : 8), -10, 9, 18, 3);
    ctx.fill();
    ctx.stroke();

    // Legs (animated run or tucked flight)
    const walkPhase = s.grounded && Math.abs(s.vx) > 15 ? Math.sin(elapsed * 16) * 8 : 0;
    ctx.strokeStyle = '#171a21';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    // Back leg
    ctx.beginPath();
    ctx.moveTo(-3, 8);
    ctx.lineTo(-5 - walkPhase, s.crouching ? 16 : 22);
    ctx.stroke();
    // Front leg
    ctx.beginPath();
    ctx.moveTo(3, 8);
    ctx.lineTo(5 + walkPhase, s.crouching ? 16 : 22);
    ctx.stroke();

    // Torso
    ctx.fillStyle = s.color;
    ctx.strokeStyle = '#171a21';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-10, -10, 20, 20, 6);
    ctx.fill();
    ctx.stroke();

    // Head + Doodle Helmet
    ctx.fillStyle = '#f2c6a0';
    ctx.beginPath();
    ctx.arc(0, -17, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Helmet dome
    ctx.fillStyle = s.helmetColor;
    ctx.beginPath();
    ctx.arc(0, -19, 11.2, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tactical visor / eyes
    ctx.fillStyle = '#1c2330';
    ctx.beginPath();
    ctx.roundRect(facing > 0 ? 1 : -10, -20, 9, 5, 2);
    ctx.fill();
    ctx.fillStyle = '#8ef5ff';
    ctx.fillRect(facing > 0 ? 5 : -8, -19, 3, 2);

    // Weapon(s) + Aiming arm
    const wpn = s.weapons[s.activeSlot];
    const dual = s.dualWeapon;
    if (wpn) {
      if (dual) {
        this.drawWeaponShape(ctx, dual.id, 0, -6, s.aimAngle + 0.06, facing, 0.92);
      }
      this.drawWeaponShape(ctx, wpn.id, 0, -2, s.aimAngle, facing, 1.0);
    }

    // Melee slash arc
    if (s.meleeSwingTimer > 0) {
      ctx.save();
      ctx.rotate(s.aimAngle);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(16, 0, 26, -0.9, 0.9);
      ctx.stroke();
      ctx.restore();
    }

    // EMP stun sparks
    if (s.empTimer > 0) {
      ctx.strokeStyle = '#4de8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -4, 21 + Math.sin(elapsed * 30) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // Name & Health bar above soldier (for bots or hurt player)
    if (!s.isPlayer || s.hp < s.maxHp) {
      const barW = 36;
      const bx = s.x - barW / 2;
      const by = s.y - 42 + crouchShift;
      if (!s.isPlayer) {
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000';
        ctx.fillText(s.name, s.x + 1, by - 4);
        ctx.fillStyle = '#fff';
        ctx.fillText(s.name, s.x, by - 5);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(bx - 1, by - 1, barW + 2, 6);
      const pct = Math.max(0, s.hp / s.maxHp);
      ctx.fillStyle = pct > 0.5 ? '#43d96b' : pct > 0.25 ? '#f5b324' : '#ff4040';
      ctx.fillRect(bx, by, barW * pct, 4);
    }
  }

  drawWeaponShape(ctx, weaponId, ox, oy, angle, facing, scale = 1) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(angle);
    if (facing < 0) ctx.scale(1, -1);
    ctx.scale(scale, scale);

    ctx.strokeStyle = '#14171f';
    ctx.lineWidth = 1.8;

    if (weaponId === 'riot') {
      ctx.fillStyle = '#3b4a62';
      ctx.fillRect(14, -18, 7, 36);
      ctx.strokeRect(14, -18, 7, 36);
      ctx.fillStyle = '#8ad8ff';
      ctx.fillRect(15, -10, 4, 10);
    } else if (weaponId === 'machete') {
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(4, -2, 8, 4);
      ctx.fillStyle = '#cfd8e3';
      ctx.beginPath();
      ctx.moveTo(12, -3);
      ctx.lineTo(30, -4);
      ctx.lineTo(33, 1);
      ctx.lineTo(12, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (weaponId === 'smaw' || weaponId === 'rg6') {
      ctx.fillStyle = weaponId === 'smaw' ? '#4f6d43' : '#525866';
      ctx.fillRect(-4, -5, 32, 9);
      ctx.strokeRect(-4, -5, 32, 9);
      ctx.fillStyle = '#2d333d';
      ctx.fillRect(24, -6, 5, 11);
    } else if (weaponId === 'm93ba' || weaponId === 'm14') {
      ctx.fillStyle = weaponId === 'm93ba' ? '#3d4554' : '#6f4e37';
      ctx.fillRect(0, -3, 32, 5.5);
      ctx.strokeRect(0, -3, 32, 5.5);
      ctx.fillStyle = '#222';
      ctx.fillRect(7, -7, 11, 3.5); // scope
      ctx.fillRect(28, -2, 8, 2.5); // long barrel
    } else if (weaponId === 'minigun') {
      ctx.fillStyle = '#383e4a';
      ctx.fillRect(0, -6, 16, 12);
      ctx.strokeRect(0, -6, 16, 12);
      ctx.fillStyle = '#7b8494';
      ctx.fillRect(16, -4.5, 16, 2.5);
      ctx.fillRect(16, -1, 16, 2.5);
      ctx.fillRect(16, 2.5, 16, 2.5);
    } else if (weaponId === 'flame' || weaponId === 'phasr' || weaponId === 'emp') {
      ctx.fillStyle = weaponId === 'flame' ? '#d9532f' : weaponId === 'phasr' ? '#2c78b8' : '#35a3b8';
      ctx.fillRect(2, -4, 24, 8);
      ctx.strokeRect(2, -4, 24, 8);
      ctx.fillStyle = '#ffd147';
      ctx.fillRect(24, -2.5, 5, 5);
    } else if (weaponId === 'sawgun') {
      ctx.fillStyle = '#6e4e37';
      ctx.fillRect(2, -4, 20, 8);
      ctx.strokeRect(2, -4, 20, 8);
      ctx.fillStyle = '#dce3ec';
      ctx.beginPath();
      ctx.arc(24, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (weaponId === 'shotgun' || weaponId === 'aa12') {
      ctx.fillStyle = weaponId === 'shotgun' ? '#7a4d2b' : '#383c44';
      ctx.fillRect(0, -3.5, 26, 6.5);
      ctx.strokeRect(0, -3.5, 26, 6.5);
    } else if (weaponId === 'uzi' || weaponId === 'tec9' || weaponId === 'deagle' || weaponId === 'gdeagle' || weaponId === 'magnum' || weaponId === 'huntingpistol') {
      ctx.fillStyle = weaponId === 'gdeagle' ? '#e6b835' : weaponId === 'magnum' ? '#9ba4b5' : '#393f4a';
      ctx.fillRect(4, -3.5, 14, 5.5);
      ctx.strokeRect(4, -3.5, 14, 5.5);
      ctx.fillRect(5, 1, 4, 6);
    } else {
      // Assault rifles / SMGs (ak47, m16, mp5, xm8, tavor)
      ctx.fillStyle = weaponId === 'ak47' ? '#8c552b' : '#323740';
      ctx.fillRect(0, -3.5, 25, 6);
      ctx.strokeRect(0, -3.5, 25, 6);
      ctx.fillStyle = '#222';
      ctx.fillRect(10, 2, 4, 7); // magazine
    }

    ctx.restore();
  }

  drawProjectile(ctx, p) {
    ctx.save();
    if (p.kind === 'saw') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin || 0);
      ctx.fillStyle = '#e1e8f0';
      ctx.strokeStyle = '#171a21';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const r = i % 2 === 0 ? 11 : 7;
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
      ctx.fillStyle = '#d93829';
      ctx.strokeStyle = '#14171f';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-8, -3.5, 16, 7);
      ctx.strokeRect(-8, -3.5, 16, 7);
      ctx.fillStyle = '#ffd147';
      ctx.beginPath();
      ctx.arc(-9, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'flame') {
      const a = Math.max(0.15, p.life / p.maxLife);
      ctx.globalAlpha = a * 0.85;
      ctx.fillStyle = a > 0.5 ? '#ffdf4d' : '#ff5e1a';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7 + (1 - a) * 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'emp') {
      ctx.strokeStyle = '#48e8ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'beam') {
      ctx.strokeStyle = p.color || '#48f0ff';
      ctx.lineWidth = p.width || 3;
      ctx.beginPath();
      ctx.moveTo(p.prevX, p.prevY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    } else {
      // Standard bullet tracer
      ctx.strokeStyle = p.color || '#ffe169';
      ctx.lineWidth = 2.6;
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
    ctx.strokeStyle = hitActive ? '#ff4040' : '#ffffff';
    ctx.lineWidth = 2;
    const g = 5, l = 12;
    ctx.beginPath();
    ctx.moveTo(-l, 0); ctx.lineTo(-g, 0);
    ctx.moveTo(g, 0); ctx.lineTo(l, 0);
    ctx.moveTo(0, -l); ctx.lineTo(0, -g);
    ctx.moveTo(0, g); ctx.lineTo(0, l);
    ctx.stroke();
    if (hitActive) {
      ctx.beginPath();
      ctx.moveTo(-7, -7); ctx.lineTo(-3, -3);
      ctx.moveTo(7, -7); ctx.lineTo(3, -3);
      ctx.moveTo(-7, 7); ctx.lineTo(-3, 3);
      ctx.moveTo(7, 7); ctx.lineTo(3, 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawTouchSticks(ctx, touch) {
    const drawStick = (st, color, label) => {
      if (!st.active) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.38)';
      ctx.fillStyle = 'rgba(15,20,30,0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(st.baseX, st.baseY, st.maxR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(st.curX, st.curY, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, st.baseX, st.baseY + st.maxR + 14);
      ctx.restore();
    };

    drawStick(touch.left, 'rgba(90, 200, 255, 0.72)', 'MOVE / JET');
    drawStick(touch.right, touch.rightFiring ? 'rgba(255, 95, 75, 0.85)' : 'rgba(255, 215, 90, 0.75)', 'AIM / SHOOT');
  }
}

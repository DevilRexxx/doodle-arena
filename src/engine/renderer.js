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
    skyTop: '#4c86b5',
    skyMid: '#86b8d8',
    skyBot: '#d3e8f0',
    hill1: '#49735d',
    hill2: '#2e523f',
    bgTile: '#383129',
    bgTileStroke: '#26211b',
    tileFill: '#6b5139',
    tileDark: '#4f3a27',
    tileLight: '#826448',
    crust: '#4a9341',
    crustDark: '#367030',
    crustHighlight: '#74c45e',
    ink: '#15181e',
  },
  desert: {
    skyTop: '#c96d38',
    skyMid: '#e89d58',
    skyBot: '#fae0ad',
    hill1: '#b87642',
    hill2: '#8a5228',
    bgTile: '#4a3322',
    bgTileStroke: '#332216',
    tileFill: '#be8b52',
    tileDark: '#946838',
    tileLight: '#d9a468',
    crust: '#e6ba73',
    crustDark: '#c4964d',
    crustHighlight: '#f7d89c',
    ink: '#21150d',
  },
  snow: {
    skyTop: '#3e6285',
    skyMid: '#7fa4c4',
    skyBot: '#dcecf7',
    hill1: '#7e9fb8',
    hill2: '#557691',
    bgTile: '#2e3c4d',
    bgTileStroke: '#1f2936',
    tileFill: '#5a728a',
    tileDark: '#42566b',
    tileLight: '#7792ad',
    crust: '#edf6fc',
    crustDark: '#c2d8ea',
    crustHighlight: '#ffffff',
    ink: '#151f2b',
  },
  moon: {
    skyTop: '#080c17',
    skyMid: '#121b33',
    skyBot: '#1f2d4f',
    hill1: '#2b334d',
    hill2: '#1b2236',
    bgTile: '#202638',
    bgTileStroke: '#141824',
    tileFill: '#5e667d',
    tileDark: '#41485c',
    tileLight: '#7c859e',
    crust: '#929bb3',
    crustDark: '#6c748a',
    crustHighlight: '#bcc4db',
    ink: '#0c0f17',
  },
};

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tileCache = null;
    this.cachedMapId = null;
    this.viewW = 960;
    this.viewH = 540;
    this.stars = Array.from({ length: 85 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.78,
      r: 0.6 + Math.random() * 1.6,
      a: 0.35 + Math.random() * 0.65,
    }));
    this.clouds = Array.from({ length: 9 }, (_, i) => ({
      x: (i / 9) * 1.2,
      y: 0.08 + (i % 3) * 0.09,
      w: 90 + (i % 4) * 35,
      s: 0.008 + (i % 3) * 0.004,
    }));
    this.snowflakes = Array.from({ length: 65 }, () => ({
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

    // 1. Background cave/bunker masonry tiles
    for (let ty = 0; ty < map.height; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        const bg = map.bgTiles[ty * map.width + tx];
        if (!bg) continue;
        const x = tx * ts;
        const y = ty * ts;
        g.fillStyle = bg === 2 ? th.bgTileStroke : th.bgTile;
        g.fillRect(x, y, ts, ts);

        // Staggered stone brick lines
        g.strokeStyle = th.bgTileStroke;
        g.lineWidth = 1.6;
        g.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);
        g.beginPath();
        g.moveTo(x, y + 32); g.lineTo(x + ts, y + 32);
        g.moveTo(x + 32, y); g.lineTo(x + 32, y + 32);
        g.moveTo(x + 16, y + 32); g.lineTo(x + 16, y + 64);
        g.moveTo(x + 48, y + 32); g.lineTo(x + 48, y + 64);
        g.stroke();

        // Subtle torch / panel detail occasionally
        if ((tx * 7 + ty * 13) % 19 === 0 && map.theme === 'desert') {
          g.fillStyle = 'rgba(255, 175, 65, 0.25)';
          g.beginPath();
          g.arc(x + 32, y + 26, 14, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#ffae38';
          g.beginPath();
          g.arc(x + 32, y + 26, 4, 0, Math.PI * 2);
          g.fill();
        }
      }
    }

    // 2. Drop shadows under solid ledges
    for (let ty = 0; ty < map.height - 1; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        const t = map.tiles[ty * map.width + tx];
        const below = map.tiles[(ty + 1) * map.width + tx];
        if (t && !below) {
          g.fillStyle = 'rgba(0,0,0,0.22)';
          g.fillRect(tx * ts, (ty + 1) * ts, ts, 9);
        }
      }
    }

    // 3. Solid collision tiles with exact polygons + layered rock/crust details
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

        // Top grass/sand/snow/lunar crust if open above
        const above = ty > 0 ? map.tiles[(ty - 1) * map.width + tx] : 0;
        if (!above || type === 19 || type === 2 || type === 3) {
          const minY = Math.min(...poly.map((p) => p[1]));
          g.fillStyle = th.crustDark;
          g.fillRect(ox, oy + minY, ts, 13);
          g.fillStyle = th.crust;
          g.fillRect(ox, oy + minY, ts, 9);
          g.fillStyle = th.crustHighlight;
          g.fillRect(ox, oy + minY, ts, 3);
          // Grass blades / surface tufts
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

        // Draw ink outline ONLY on exposed edges (not internal seam between two full tiles!)
        const topEmpty = ty === 0 || !map.tiles[(ty - 1) * map.width + tx];
        const botEmpty = ty === map.height - 1 || !map.tiles[(ty + 1) * map.width + tx];
        const leftEmpty = tx === 0 || !map.tiles[ty * map.width + (tx - 1)];
        const rightEmpty = tx === map.width - 1 || !map.tiles[ty * map.width + (tx + 1)];

        g.strokeStyle = th.ink;
        g.lineWidth = 2.4;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        if (type !== 1 || topEmpty || botEmpty || leftEmpty || rightEmpty) {
          g.beginPath();
          for (let i = 0; i < poly.length; i++) {
            const p1 = poly[i];
            const p2 = poly[(i + 1) % poly.length];
            // Skip internal seams on full 64x64 tiles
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

    // 1. Multi-stop Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, th.skyTop);
    skyGrad.addColorStop(0.55, th.skyMid);
    skyGrad.addColorStop(1, th.skyBot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    const cam = game.camera;

    // Distant celestial / clouds / landmarks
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
      // Parallax drifting clouds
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

    // Parallax ridges / Pyramids / Trees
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

    // Map Terrain
    ctx.drawImage(this.tileCache, 0, 0);

    // Weapon/Item Pickups
    for (const pk of game.pickups) {
      if (!pk.active) continue;
      this.drawPickup(ctx, pk, game.elapsed);
    }

    // Toxic Gas Clouds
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

    // Grenades & Proximity Mines
    for (const gr of game.grenades) {
      this.drawGrenade(ctx, gr, game.elapsed);
    }

    // Shell Casings
    for (const sh of game.shells || []) {
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.angle);
      ctx.fillStyle = '#e5b94c';
      ctx.strokeStyle = '#3d2c0b';
      ctx.lineWidth = 0.8;
      ctx.fillRect(-3, -1.3, 6, 2.6);
      ctx.strokeRect(-3, -1.3, 6, 2.6);
      ctx.restore();
    }

    // Soldiers
    for (const s of game.soldiers) {
      if (!s.alive) continue;
      this.drawSoldier(ctx, s, game.elapsed);
    }

    // Projectiles
    for (const p of game.projectiles) {
      this.drawProjectile(ctx, p);
    }

    // Particles (smoke, sparks, fireballs, shockwaves)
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

    // Floating Damage Numbers
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const fn of game.floatTexts) {
      const a = Math.min(1, fn.life / 0.45);
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 3;
      ctx.strokeText(fn.text, fn.x, fn.y);
      ctx.fillStyle = fn.color;
      ctx.fillText(fn.text, fn.x, fn.y);
    }
    ctx.globalAlpha = 1;

    // Sniper / Laser Sight Line
    const player = game.player;
    if (player && player.alive) {
      const wpn = player.weapons[player.activeSlot];
      const hasLaser = wpn && (wpn.id === 'm93ba' || wpn.id === 'phasr' || wpn.id === 'm14');
      if (hasLaser) {
        const startX = player.x + Math.cos(player.aimAngle) * 26;
        const startY = player.y - 4 + Math.sin(player.aimAngle) * 26;
        ctx.save();
        ctx.strokeStyle = wpn.id === 'phasr' ? 'rgba(65, 240, 255, 0.5)' : 'rgba(255, 50, 50, 0.48)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(startX + Math.cos(player.aimAngle) * 820, startY + Math.sin(player.aimAngle) * 820);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore(); // end world transform

    // Snowflakes
    if (map.theme === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (const sf of this.snowflakes) {
        const sx = ((sf.x + game.elapsed * 0.025) % 1) * w;
        const sy = ((sf.y + game.elapsed * sf.s) % 1) * h;
        ctx.beginPath();
        ctx.arc(sx, sy, sf.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Damage vignette
    if (player && player.damageFlash > 0) {
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.28, w * 0.5, h * 0.5, w * 0.72);
      vig.addColorStop(0, 'rgba(200,20,20,0)');
      vig.addColorStop(1, `rgba(210,20,20,${player.damageFlash * 0.48})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    // Tactical Radar Minimap (top-left beside HP/Jet)
    if (game.state === 'playing' && player) {
      this.drawRadar(ctx, game, 14, 72);
    }

    // Desktop Crosshair
    if (!game.useTouchControls && game.state === 'playing' && player?.alive) {
      this.drawCrosshair(ctx, game.input.mouseX, game.input.mouseY, game.hitmarkerTimer > 0);
    }

    // Dual Virtual Joysticks (always visible in Touch mode!)
    if (game.useTouchControls && game.state === 'playing') {
      this.drawTouchSticks(ctx, game.touch, w, h);
    }

    ctx.restore();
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
    const rw = 118;
    const rh = 56;
    const map = game.map;
    const sx = rw / (map.width * map.tileSize);
    const sy = rh / (map.height * map.tileSize);

    ctx.save();
    ctx.fillStyle = 'rgba(10, 15, 22, 0.72)';
    ctx.strokeStyle = 'rgba(130, 175, 210, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, 6);
    ctx.fill();
    ctx.stroke();

    // Terrain footprint
    ctx.fillStyle = 'rgba(135, 165, 190, 0.28)';
    for (let ty = 0; ty < map.height; ty += 2) {
      for (let tx = 0; tx < map.width; tx += 2) {
        if (map.tiles[ty * map.width + tx]) {
          ctx.fillRect(rx + tx * map.tileSize * sx, ry + ty * map.tileSize * sy, 3, 2);
        }
      }
    }

    // Pickups
    ctx.fillStyle = '#ffd147';
    for (const pk of game.pickups) {
      if (!pk.active) continue;
      ctx.fillRect(rx + pk.x * sx - 1, ry + pk.y * sy - 1, 2, 2);
    }

    // Soldiers
    for (const s of game.soldiers) {
      if (!s.alive) continue;
      ctx.fillStyle = s.isPlayer ? '#43ff78' : '#ff4747';
      ctx.beginPath();
      ctx.arc(rx + s.x * sx, ry + s.y * sy, s.isPlayer ? 3 : 2.3, 0, Math.PI * 2);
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
    const ringColor = isHealth ? '#3fe672' : isBoost ? '#38c4ff' : '#ffd147';

    ctx.save();
    ctx.fillStyle = ringColor + '2e';
    ctx.beginPath();
    ctx.arc(x, y, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.stroke();

    if (isHealth) {
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#15181e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x - 11, y - 9, 22, 18, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e63946';
      ctx.fillRect(x - 2.5, y - 6, 5, 12);
      ctx.fillRect(x - 6, y - 2.5, 12, 5);
    } else if (isBoost) {
      ctx.fillStyle = '#29a8eb';
      ctx.strokeStyle = '#15181e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x - 9, y - 11, 8, 22, 3);
      ctx.roundRect(x + 1, y - 11, 8, 22, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fillRect(x - 6, y - 7, 2, 10);
      ctx.fillRect(x + 4, y - 7, 2, 10);
    } else if (WEAPONS[pk.itemId]?.category === 'nade') {
      this.drawGrenade(ctx, { type: pk.itemId, x, y, angle: 0, age: 0 }, elapsed);
    } else {
      this.drawWeaponShape(ctx, pk.itemId, x - 11, y, 0, 1, 0.95);
    }

    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#0d1016';
    ctx.lineWidth = 3;
    const label = isHealth ? 'MEDKIT' : isBoost ? 'BOOST' : (WEAPONS[pk.itemId]?.name || pk.itemId);
    ctx.strokeText(label, x, y - 22);
    ctx.fillStyle = '#fff';
    ctx.fillText(label, x, y - 22);
    ctx.restore();
  }

  drawGrenade(ctx, gr, elapsed) {
    ctx.save();
    ctx.translate(gr.x, gr.y);
    ctx.rotate(gr.angle || 0);

    if (gr.type === 'proxynade') {
      const armed = gr.age > 0.7;
      const blink = armed && Math.floor(elapsed * 7) % 2 === 0;
      ctx.fillStyle = '#474f5e';
      ctx.strokeStyle = '#14171f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-9, 5);
      ctx.lineTo(-5, -6);
      ctx.lineTo(5, -6);
      ctx.lineTo(9, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = blink ? '#ff2a3c' : '#63171f';
      ctx.beginPath();
      ctx.arc(0, -3, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (gr.type === 'gasnade') {
      ctx.fillStyle = '#539e37';
      ctx.strokeStyle = '#14171f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-5.5, -8, 11, 16, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d9f250';
      ctx.fillRect(-5, -2, 10, 4);
      ctx.fillStyle = '#8b95a5';
      ctx.fillRect(-3, -11, 6, 3);
    } else if (gr.type === 'empnade') {
      ctx.fillStyle = '#247ba0';
      ctx.strokeStyle = '#14171f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#6cf0ff';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // M61 Frag grenade
      ctx.fillStyle = '#4a6b38';
      ctx.strokeStyle = '#14171f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 1, 6.5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Texture bands & lever
      ctx.strokeStyle = '#2e4422';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-6, 1); ctx.lineTo(6, 1);
      ctx.moveTo(0, -6); ctx.lineTo(0, 8);
      ctx.stroke();
      ctx.fillStyle = '#b9c2cf';
      ctx.fillRect(-3, -10, 6, 3);
      ctx.beginPath();
      ctx.arc(4, -9, 2.5, 0, Math.PI * 2);
      ctx.strokeStyle = '#d8dee9';
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSoldier(ctx, s, elapsed) {
    const facing = Math.cos(s.aimAngle) >= 0 ? 1 : -1;
    const crouchShift = s.crouching ? 7 : 0;
    const kick = s.recoilAnim || 0;

    ctx.save();
    ctx.translate(s.x, s.y + crouchShift);

    // Ground shadow if standing
    if (s.grounded) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, s.crouching ? 19 : 25, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Jetpack exhaust flames
    if (s.jetActive && s.fuel > 0 && !s.empTimer) {
      const flicker = 14 + Math.random() * 12;
      const isBoost = s.maxFuel > 110;
      ctx.save();
      ctx.fillStyle = isBoost ? '#38dcff' : '#ff8c24';
      ctx.beginPath();
      ctx.moveTo(-facing * 15, 5);
      ctx.lineTo(-facing * (14 + flicker * 0.25), 14 + flicker);
      ctx.lineTo(-facing * 6, 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff9b0';
      ctx.beginPath();
      ctx.arc(-facing * 11, 10, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Twin-tank Jetpack on back
    ctx.fillStyle = '#535d6e';
    ctx.strokeStyle = '#15181e';
    ctx.lineWidth = 2;
    const jpX = facing > 0 ? -17 : 8;
    ctx.beginPath();
    ctx.roundRect(jpX, -11, 9, 19, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7d889c';
    ctx.fillRect(jpX + 2, -8, 3, 12);
    // Nozzle
    ctx.fillStyle = '#2d333d';
    ctx.fillRect(jpX + 2, 7, 5, 4);

    // Articulated Legs + Combat Boots
    const speedRatio = Math.min(1, Math.abs(s.vx) / 180);
    const runAng = s.grounded && speedRatio > 0.1 ? Math.sin(elapsed * 18) * 0.65 * speedRatio : 0;
    const drawLeg = (hipX, hipY, swing, shade) => {
      ctx.save();
      ctx.translate(hipX, hipY);
      if (s.crouching) {
        // Kneeling crouch
        ctx.strokeStyle = '#15181e';
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(facing * 7, 7);
        ctx.lineTo(facing * 2, 14);
        ctx.stroke();
        ctx.strokeStyle = shade;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      } else if (!s.grounded) {
        // Flight tucked pose
        ctx.rotate(-facing * 0.22 + swing * 0.2);
        ctx.strokeStyle = '#15181e';
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(facing * 4, 8);
        ctx.lineTo(-facing * 2, 16);
        ctx.stroke();
        ctx.strokeStyle = shade;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      } else {
        ctx.rotate(swing);
        ctx.strokeStyle = '#15181e';
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 15);
        ctx.stroke();
        ctx.strokeStyle = shade;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }
      // Boot
      const bx = s.crouching ? facing * 2 : (!s.grounded ? -facing * 2 : 0);
      const by = s.crouching ? 14 : 15;
      ctx.fillStyle = '#252932';
      ctx.strokeStyle = '#15181e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(bx - (facing > 0 ? 3 : 6), by - 2, 9, 5, 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    drawLeg(-3.5, 7, -runAng, '#363f4d');
    drawLeg(3.5, 7, runAng, '#485466');

    // Torso + Tactical Vest + Belt
    ctx.fillStyle = s.color;
    ctx.strokeStyle = '#15181e';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.roundRect(-10, -11, 20, 20, 5);
    ctx.fill();
    ctx.stroke();

    // Vest & pouches
    ctx.fillStyle = 'rgba(20, 24, 32, 0.35)';
    ctx.beginPath();
    ctx.roundRect(-8, -8, 16, 13, 3);
    ctx.fill();
    ctx.fillStyle = '#2b303a';
    ctx.fillRect(-10, 4, 20, 4);
    ctx.fillStyle = '#d4a638';
    ctx.fillRect(facing > 0 ? 2 : -5, 4, 3, 4);

    // Head (with skin tone + jaw/mouth + tactical eyes + helmet)
    ctx.save();
    ctx.fillStyle = '#f2c7a2';
    ctx.strokeStyle = '#15181e';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(0, -19, 11.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Expressive eyes / brow
    const eyeX = facing > 0 ? 4 : -6.5;
    ctx.fillStyle = '#fff';
    ctx.fillRect(eyeX - 1, -21, 5, 4);
    ctx.fillStyle = '#15181e';
    ctx.fillRect(eyeX + (facing > 0 ? 1.5 : -0.5), -20, 2.5, 2.5);
    // Determined brow
    ctx.strokeStyle = '#15181e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(eyeX - 1, -22.5);
    ctx.lineTo(eyeX + 5, facing > 0 ? -21.5 : -23);
    ctx.stroke();
    // Mouth line
    ctx.beginPath();
    ctx.moveTo(facing > 0 ? 2 : -6, -13.5);
    ctx.lineTo(facing > 0 ? 7 : -1, -13.5);
    ctx.stroke();

    // Military Helmet + Band + Goggles
    ctx.fillStyle = s.helmetColor;
    ctx.strokeStyle = '#15181e';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(0, -21, 12.2, Math.PI * 0.92, Math.PI * 2.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Helmet strap / band
    ctx.fillStyle = '#262b34';
    ctx.fillRect(-11.5, -23.5, 23, 3.2);
    // Goggles perched on helmet
    ctx.fillStyle = '#38c4ff';
    ctx.strokeStyle = '#15181e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(facing > 0 ? 1 : -10, -26, 9, 4.5, 1.8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Weapon(s) + Articulated Arm + Glove
    const wpn = s.weapons[s.activeSlot];
    const dual = s.dualWeapon;
    if (dual) {
      this.drawHeldWeapon(ctx, dual.id, 0, -6, s.aimAngle + 0.05, facing, s.color, kick * 0.7, 0.94);
    }
    if (wpn) {
      this.drawHeldWeapon(ctx, wpn.id, 0, -2, s.aimAngle, facing, s.color, kick, 1.0);
    }

    // Melee slash arc
    if (s.meleeSwingTimer > 0) {
      ctx.save();
      ctx.rotate(s.aimAngle);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(16, 0, 28, -0.95, 0.95);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(130, 220, 255, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(19, 0, 24, -0.75, 0.75);
      ctx.stroke();
      ctx.restore();
    }

    // EMP disruptor aura
    if (s.empTimer > 0) {
      ctx.strokeStyle = '#4de8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -6, 22 + Math.sin(elapsed * 32) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // Name & Health Bar
    if (!s.isPlayer || s.hp < s.maxHp) {
      const barW = 40;
      const bx = s.x - barW / 2;
      const by = s.y - 46 + crouchShift;
      if (!s.isPlayer) {
        ctx.font = '800 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#0d1016';
        ctx.lineWidth = 3;
        ctx.strokeText(s.name, s.x, by - 5);
        ctx.fillStyle = '#fff';
        ctx.fillText(s.name, s.x, by - 5);
      }
      ctx.fillStyle = 'rgba(10, 13, 20, 0.75)';
      ctx.fillRect(bx - 1, by - 1, barW + 2, 6);
      const pct = Math.max(0, s.hp / s.maxHp);
      ctx.fillStyle = pct > 0.5 ? '#43d96b' : pct > 0.25 ? '#f5b324' : '#ff3b3b';
      ctx.fillRect(bx, by, barW * pct, 4);
    }
  }

  drawHeldWeapon(ctx, weaponId, ox, oy, angle, facing, sleeveColor, kick, scale) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(angle);
    if (facing < 0) ctx.scale(1, -1);
    ctx.translate(-kick * 4, 0);
    ctx.scale(scale, scale);

    // Sleeve / Arm + Tactical Glove
    ctx.strokeStyle = '#15181e';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(9, 2);
    ctx.stroke();
    ctx.strokeStyle = sleeveColor;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.fillStyle = '#252932';
    ctx.strokeStyle = '#15181e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(9, 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    this.drawWeaponShape(ctx, weaponId, 0, 0, 0, 1, 1);
    ctx.restore();
  }

  drawWeaponShape(ctx, weaponId, ox, oy, angle, facing, scale = 1) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(angle);
    if (facing < 0) ctx.scale(1, -1);
    ctx.scale(scale, scale);
    ctx.strokeStyle = '#14171f';
    ctx.lineWidth = 1.6;

    if (weaponId === 'riot') {
      ctx.fillStyle = '#36455c';
      ctx.beginPath();
      ctx.roundRect(13, -19, 8, 38, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#89dcff';
      ctx.fillRect(15, -12, 4, 11);
      ctx.strokeRect(15, -12, 4, 11);
    } else if (weaponId === 'machete') {
      ctx.fillStyle = '#754822';
      ctx.fillRect(4, -2, 8, 4.5);
      ctx.strokeRect(4, -2, 8, 4.5);
      ctx.fillStyle = '#d6e0eb';
      ctx.beginPath();
      ctx.moveTo(12, -3);
      ctx.lineTo(31, -4.5);
      ctx.lineTo(34, 1.5);
      ctx.lineTo(12, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (weaponId === 'smaw' || weaponId === 'rg6') {
      ctx.fillStyle = weaponId === 'smaw' ? '#4a6b3d' : '#4a5260';
      ctx.fillRect(-5, -5, 33, 9);
      ctx.strokeRect(-5, -5, 33, 9);
      if (weaponId === 'rg6') {
        ctx.fillStyle = '#2d333d';
        ctx.beginPath();
        ctx.arc(12, 1, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#2d333d';
        ctx.fillRect(25, -6, 5, 11);
        ctx.fillStyle = '#e5a93c';
        ctx.fillRect(14, -5, 4, 9);
      }
    } else if (weaponId === 'm93ba' || weaponId === 'm14') {
      ctx.fillStyle = weaponId === 'm93ba' ? '#363e4d' : '#734d2c';
      ctx.fillRect(-2, -3, 28, 6);
      ctx.strokeRect(-2, -3, 28, 6);
      ctx.fillStyle = '#242933';
      ctx.fillRect(26, -2, 11, 2.5); // long sniper barrel
      ctx.fillRect(7, -7.5, 13, 3.8); // scope
      ctx.fillStyle = '#48d1ff';
      ctx.fillRect(18, -7, 2, 2.8);
    } else if (weaponId === 'minigun') {
      ctx.fillStyle = '#333845';
      ctx.beginPath();
      ctx.roundRect(0, -6.5, 16, 13, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8b95a6';
      ctx.fillRect(16, -5, 17, 2.5);
      ctx.fillRect(16, -1.2, 17, 2.5);
      ctx.fillRect(16, 2.5, 17, 2.5);
      ctx.fillStyle = '#4f5766';
      ctx.fillRect(27, -5.5, 3, 11);
    } else if (weaponId === 'flame' || weaponId === 'phasr' || weaponId === 'emp') {
      ctx.fillStyle = weaponId === 'flame' ? '#d44b2a' : weaponId === 'phasr' ? '#256fb0' : '#2694ab';
      ctx.beginPath();
      ctx.roundRect(1, -4.5, 24, 9, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = weaponId === 'flame' ? '#ffae38' : '#7af3ff';
      ctx.fillRect(25, -2.5, 6, 5);
      ctx.strokeRect(25, -2.5, 6, 5);
    } else if (weaponId === 'sawgun') {
      ctx.fillStyle = '#6b4b32';
      ctx.fillRect(2, -4, 20, 8);
      ctx.strokeRect(2, -4, 20, 8);
      ctx.fillStyle = '#dce5ef';
      ctx.beginPath();
      ctx.arc(24, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (weaponId === 'shotgun' || weaponId === 'aa12') {
      ctx.fillStyle = weaponId === 'shotgun' ? '#7a4a28' : '#353a44';
      ctx.fillRect(-1, -3.5, 27, 6.5);
      ctx.strokeRect(-1, -3.5, 27, 6.5);
      ctx.fillStyle = '#20242c';
      ctx.fillRect(12, 2.5, 8, 3);
    } else if (weaponId === 'uzi' || weaponId === 'tec9' || weaponId === 'deagle' || weaponId === 'gdeagle' || weaponId === 'magnum' || weaponId === 'huntingpistol') {
      ctx.fillStyle = weaponId === 'gdeagle' ? '#ecc039' : weaponId === 'magnum' ? '#a6b0c2' : '#363c48';
      ctx.fillRect(3, -3.5, 16, 5.2);
      ctx.strokeRect(3, -3.5, 16, 5.2);
      ctx.fillRect(5, 1.5, 4.5, 6);
      if (weaponId === 'uzi' || weaponId === 'tec9') {
        ctx.fillStyle = '#22262e';
        ctx.fillRect(10, 1.5, 3.5, 8);
      }
    } else {
      // Assault rifles & SMGs (ak47, m16, mp5, xm8, tavor)
      ctx.fillStyle = weaponId === 'ak47' ? '#8c5328' : '#323742';
      ctx.fillRect(-1, -3.5, 25, 6);
      ctx.strokeRect(-1, -3.5, 25, 6);
      ctx.fillStyle = '#20242c';
      ctx.fillRect(24, -2.2, 6, 2.5);
      ctx.beginPath();
      ctx.moveTo(10, 2.5);
      ctx.lineTo(14, 2.5);
      ctx.lineTo(16, 9.5);
      ctx.lineTo(12, 9.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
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
        const r = i % 2 === 0 ? 11.5 : 7;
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
      ctx.lineWidth = 1.6;
      ctx.fillRect(-9, -3.5, 18, 7);
      ctx.strokeRect(-9, -3.5, 18, 7);
      ctx.fillStyle = '#ffdf5e';
      ctx.beginPath();
      ctx.arc(-10, 0, 4.5, 0, Math.PI * 2);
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
    const restLeftX = 88;
    const restLeftY = h - 82;
    const restRightX = w - 88;
    const restRightY = h - 82;

    const drawPad = (st, rx, ry, isRight) => {
      const bx = st.active ? st.baseX : rx;
      const by = st.active ? st.baseY : ry;
      const cx = st.active ? st.curX : rx;
      const cy = st.active ? st.curY : ry;
      const maxR = st.maxR;

      ctx.save();
      // Outer tactical pad ring
      ctx.fillStyle = 'rgba(15, 22, 32, 0.32)';
      ctx.strokeStyle = isRight && touch.rightFiring
        ? 'rgba(255, 75, 65, 0.85)'
        : 'rgba(220, 235, 250, 0.36)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bx, by, maxR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (isRight) {
        // Inner aim vs outer fire ring (classic Mini Militia firePad)
        ctx.strokeStyle = 'rgba(255, 100, 75, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(bx, by, maxR * 0.48, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Directional chevron hints on movePad
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.font = '800 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('▲ JET', bx, by - maxR + 13);
        ctx.fillText('◄', bx - maxR + 11, by + 4);
        ctx.fillText('►', bx + maxR - 11, by + 4);
      }

      // Thumb stick knob
      ctx.fillStyle = isRight
        ? (touch.rightFiring ? 'rgba(255, 75, 60, 0.88)' : 'rgba(255, 195, 65, 0.78)')
        : 'rgba(90, 200, 255, 0.78)';
      ctx.strokeStyle = 'rgba(15, 20, 30, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner grip dot
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    drawPad(touch.left, restLeftX, restLeftY, false);
    drawPad(touch.right, restRightX, restRightY, true);
  }
}

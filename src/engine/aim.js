// Shared aim-laser geometry for both the Phaser GPU path and the 2D fallback.
// The beam is visible during a match, starts at the muzzle, follows the aim
// angle, and its length is driven by the equipped weapon's effective range.
import { WEAPONS } from '../data/gameData.js';
import { raycastMap } from './physics.js';
import { getMuzzleWorld } from './avatarRig.js';

const LASER_STYLES = {
  phasr: { hex: 0x54f7ff, css: '84, 247, 255' },
  emp: { hex: 0x54f7ff, css: '84, 247, 255' },
  flame: { hex: 0xff9a3d, css: '255, 154, 61' },
  m93ba: { hex: 0xff4d5e, css: '255, 77, 94' },
  m14: { hex: 0xff4d5e, css: '255, 77, 94' },
  huntingpistol: { hex: 0xff4d5e, css: '255, 77, 94' },
  sawgun: { hex: 0xffd166, css: '255, 209, 102' },
};

const DEFAULT_STYLE = { hex: 0xff4242, css: '255, 66, 66' };

function lerpAngle(a, b, t) {
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + diff * t;
}

export function computeAimLaser(game, alpha = 1) {
  if (!game || game.state !== 'playing') return null;
  const s = game.player;
  if (!s || !s.alive) return null;
  const wpn = s.weapons && s.weapons[s.activeSlot];
  const st = wpn && WEAPONS[wpn.id];
  // Melee, grenades and shields have no ballistic range worth drawing.
  if (!st || st.isMelee || st.category === 'melee' || st.category === 'nade') return null;
  if ((st.ammoCapacity || 0) <= 0 && (st.range || 0) <= 20) return null;

  const aim = lerpAngle(s.prevAimAngle ?? s.aimAngle, s.aimAngle ?? 0, alpha);
  const px = (s.prevX ?? s.x) + (s.x - (s.prevX ?? s.x)) * alpha;
  const py = (s.prevY ?? s.y) + (s.y - (s.prevY ?? s.y)) * alpha;

  // Start the beam at the exact weapon muzzle, not at the body centre. The
  // same helper is used by bullets and the muzzle flash, so all three agree.
  const muzzle = getMuzzleWorld(s, {
    x: px,
    y: py,
    aimAngle: aim,
    elapsed: game.elapsed,
    vx: s.vx,
    grounded: s.grounded,
    crouching: s.crouching,
    walkPhase: (s.prevWalkPhase ?? s.walkPhase ?? 0) + ((s.walkPhase ?? 0) - (s.prevWalkPhase ?? s.walkPhase ?? 0)) * alpha,
  });
  const cx = muzzle.x;
  const cy = muzzle.y;
  const baseRange = (st.range || 0) > 40 ? st.range : 760;
  const range = Math.min(4000, baseRange * (game.mods && game.mods.longRange ? 3.2 : 1));
  const cos = Math.cos(aim);
  const sin = Math.sin(aim);

  const hit = game.map ? raycastMap(game.map, cx, cy, cx + cos * range, cy + sin * range) : null;
  const wallDist = hit ? Math.hypot(hit.x - cx, hit.y - cy) : range;
  if (wallDist <= 4) return null;

  const endDist = Math.max(4, wallDist);
  const x1 = cx;
  const y1 = cy;
  const x2 = cx + cos * endDist;
  const y2 = cy + sin * endDist;
  const style = LASER_STYLES[wpn.id] || DEFAULT_STYLE;

  return {
    x1,
    y1,
    x2,
    y2,
    hex: style.hex,
    css: style.css,
    range: endDist,
    hitWall: Boolean(hit),
    weaponId: wpn.id,
  };
}

export function drawAimLaser2D(ctx, game, alpha = 1) {
  const laser = computeAimLaser(game, alpha);
  if (!laser) return;
  const t = game.elapsed || 0;
  const pulse = 0.75 + 0.25 * Math.sin(t * 9.5);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(laser.x1, laser.y1);
  ctx.lineTo(laser.x2, laser.y2);

  // Soft bloom, hot beam, then a thin white core.
  ctx.strokeStyle = `rgba(${laser.css}, ${0.07 + 0.05 * pulse})`;
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.strokeStyle = `rgba(${laser.css}, ${0.32 + 0.18 * pulse})`;
  ctx.lineWidth = 2.1;
  ctx.stroke();

  ctx.strokeStyle = `rgba(255, 255, 255, ${0.45 + 0.3 * pulse})`;
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Glowing dot where the aim line lands.
  ctx.fillStyle = `rgba(${laser.css}, 0.95)`;
  ctx.beginPath();
  ctx.arc(laser.x2, laser.y2, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(${laser.css}, 0.35)`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(laser.x2, laser.y2, 5.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

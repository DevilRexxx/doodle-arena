import { hasLineOfSight, raycastMap } from './physics.js';
import { WEAPONS } from '../data/gameData.js';

const DIFFICULTY_CFG = {
  recruit: { aimJitter: 0.36, fireIntervalMult: 1.85, reaction: 0.56, grenadeChance: 0.05, jetSkill: 0.52, speedScale: 0.72, turnRate: 5.5 },
  veteran: { aimJitter: 0.22, fireIntervalMult: 1.38, reaction: 0.34, grenadeChance: 0.14, jetSkill: 0.74, speedScale: 0.84, turnRate: 7.5 },
  elite:   { aimJitter: 0.11, fireIntervalMult: 1.08, reaction: 0.18, grenadeChance: 0.24, jetSkill: 0.86, speedScale: 0.92, turnRate: 10.5 },
};

const WEAPON_SCORE = {
  m93ba: 9, minigun: 9.5, smaw: 9, xm8: 8.5, ak47: 8.2, m16: 8, phasr: 8.2,
  aa12: 7.8, tavor: 7.6, mp5: 7.4, rg6: 7.5, sawgun: 7.2, flame: 7, m14: 7.8,
  shotgun: 6.8, tec9: 6.2, uzi: 6, gdeagle: 5.5, magnum: 5.8, huntingpistol: 6.2,
  emp: 6.5, machete: 5.2, riot: 4.5, deagle: 4,
};

export function createAIState() {
  return {
    thinkTimer: 0,
    moveDir: Math.random() < 0.5 ? -1 : 1,
    jet: false,
    crouch: false,
    aimAngle: 0,
    shoot: false,
    melee: false,
    throwNade: false,
    switchWeapon: false,
    targetId: null,
    strafeTimer: 1 + Math.random() * 2,
    stuckTimer: 0,
    lastX: 0,
    lastY: 0,
    aimNoise: 0,
  };
}

// Tall grass only hides a soldier who is actually crouching inside a cluster.
// Crouching keeps the movement slug slow, so stealth is a real trade-off.
function isConcealed(game, soldier) {
  if (!soldier.crouching) return false;
  const list = game?.renderer?.fgGrass;
  if (!list || !list.length) return false;
  for (const cl of list) {
    if (Math.abs(cl.x - soldier.x) < 30 * cl.scale && Math.abs(cl.y - soldier.y) < 20) return true;
  }
  return false;
}

export function updateAIController(bot, dt, game) {
  const ai = bot.ai;
  const cfg = DIFFICULTY_CFG[game.difficulty] || DIFFICULTY_CFG.veteran;
  const map = game.map;

  ai.thinkTimer -= dt;
  ai.strafeTimer -= dt;
  ai.melee = false;
  ai.throwNade = false;
  ai.switchWeapon = false;

  // Stuck detection
  const moved = Math.hypot(bot.x - ai.lastX, bot.y - ai.lastY);
  if (moved < 25 * dt) {
    ai.stuckTimer += dt;
  } else {
    ai.stuckTimer = Math.max(0, ai.stuckTimer - dt * 2);
  }
  ai.lastX = bot.x;
  ai.lastY = bot.y;

  if (ai.stuckTimer > 0.65) {
    ai.moveDir = -ai.moveDir || (Math.random() < 0.5 ? 1 : -1);
    ai.jet = bot.fuel > 15;
    ai.stuckTimer = 0;
  }

  // Find closest alive enemy
  let target = null;
  let targetDist = Infinity;
  let targetVisible = false;

  let targetConcealed = false;
  for (const other of game.soldiers) {
    if (!other.alive || other.id === bot.id) continue;
    if (game.mode === 'survival' && !other.isPlayer) continue;
    const d = Math.hypot(other.x - bot.x, other.y - bot.y);
    const concealed = isConcealed(game, other);
    // Hidden soldiers are only noticed at close range; beyond that bots lose the trail.
    const sightRange = concealed ? 185 : 950;
    const vis = d < sightRange && hasLineOfSight(map, bot.x, bot.y - 8, other.x, other.y - 8);
    const scoreDist = vis ? d * 0.65 : d + (concealed ? 420 : 0);
    if (!target || scoreDist < targetDist) {
      target = other;
      targetDist = scoreDist;
      targetVisible = vis;
      targetConcealed = concealed;
    }
  }

  if (target) {
    ai.targetId = target.id;
    targetDist = Math.hypot(target.x - bot.x, target.y - bot.y);
  }

  const activeWeapon = bot.weapons[bot.activeSlot];
  const activeStats = activeWeapon ? WEAPONS[activeWeapon.id] : WEAPONS.deagle;
  const curScore = activeWeapon ? (WEAPON_SCORE[activeWeapon.id] || 4) : 0;

  // Check if we should switch to better slot
  const otherSlot = 1 - bot.activeSlot;
  const otherWeapon = bot.weapons[otherSlot];
  if (activeWeapon && activeWeapon.ammo === 0 && activeWeapon.reserve === 0 && otherWeapon && (otherWeapon.ammo > 0 || otherWeapon.reserve > 0)) {
    ai.switchWeapon = true;
  }

  // Pickup seeking (health if low, or better weapon)
  let seekPoint = null;
  let bestPickupScore = 0;
  for (const pk of game.pickups) {
    if (!pk.active) continue;
    const d = Math.hypot(pk.x - bot.x, pk.y - bot.y);
    if (d > 750) continue;
    let pScore = 0;
    if (pk.itemId === 'healthpack' && bot.hp < 60) {
      pScore = (100 - bot.hp) * 14 - d;
    } else if (pk.itemId === 'boosttank' && bot.maxFuel < 150) {
      pScore = 450 - d;
    } else if (WEAPONS[pk.itemId]) {
      const wScore = WEAPON_SCORE[pk.itemId] || 4;
      if (wScore > curScore + 1.2) {
        pScore = (wScore - curScore) * 110 - d;
      }
    }
    if (pScore > bestPickupScore) {
      bestPickupScore = pScore;
      seekPoint = { x: pk.x, y: pk.y };
    }
  }

  // Reaction tick: update movement, aim noise, grenades
  if (ai.thinkTimer <= 0) {
    ai.thinkTimer = cfg.reaction * (0.75 + Math.random() * 0.5);
    ai.aimNoise = (Math.random() - 0.5) * 2 * cfg.aimJitter;
    if (targetConcealed) ai.aimNoise += (Math.random() - 0.5) * cfg.aimJitter * 1.6;

    if (seekPoint && (!targetVisible || bot.hp < 45)) {
      ai.moveDir = seekPoint.x > bot.x + 18 ? 1 : seekPoint.x < bot.x - 18 ? -1 : 0;
      ai.jet = seekPoint.y < bot.y - 35 && bot.fuel > 12;
    } else if (target) {
      const dx = target.x - bot.x;
      const dy = target.y - bot.y;
      const idealRange = activeWeapon?.id === 'flame' || activeWeapon?.id === 'machete'
        ? 95
        : activeWeapon?.id === 'shotgun' || activeWeapon?.id === 'aa12'
          ? 210
          : activeWeapon?.id === 'm93ba' || activeWeapon?.id === 'm14'
            ? 520
            : 320;

      if (targetVisible) {
        if (targetDist > idealRange + 75) {
          ai.moveDir = dx > 0 ? 1 : -1;
        } else if (targetDist < idealRange - 75) {
          ai.moveDir = dx > 0 ? -1 : 1;
        } else if (ai.strafeTimer <= 0) {
          ai.moveDir = Math.random() < 0.4 ? 0 : (Math.random() < 0.5 ? 1 : -1);
          ai.strafeTimer = 1.1 + Math.random() * 1.4;
        }
        ai.jet = (dy < -55 || (!bot.grounded && bot.vy > 105 && Math.random() < cfg.jetSkill)) && bot.fuel > 16;
      } else {
        ai.moveDir = dx > 25 ? 1 : dx < -25 ? -1 : ai.moveDir;
        ai.jet = (dy < -25 || Math.random() < 0.45) && bot.fuel > 18;
      }

      // Grenade throw check
      if (bot.grenadeTimer <= 0 && targetDist > 110 && targetDist < 480 && bot.grenades[bot.activeGrenade] > 0) {
        if (Math.random() < cfg.grenadeChance) {
          ai.throwNade = true;
        }
      }
    } else if (ai.strafeTimer <= 0) {
      ai.moveDir = Math.random() < 0.5 ? 1 : -1;
      ai.strafeTimer = 1.4 + Math.random() * 1.5;
      ai.jet = Math.random() < 0.3 && bot.fuel > 30;
    }

    // Obstacle avoidance raycast ahead
    if (ai.moveDir !== 0) {
      const ahead = raycastMap(map, bot.x, bot.y, bot.x + ai.moveDir * 58, bot.y);
      if (ahead) {
        const upClear = !raycastMap(map, bot.x, bot.y, bot.x, bot.y - 72);
        if (upClear && bot.fuel > 12) {
          ai.jet = true;
        } else {
          ai.moveDir = -ai.moveDir;
        }
      }
    }
    // Ceiling & Sky/Abyss boundary avoidance so bots stay inside combat zone
    const maxMapH = map.height * map.tileSize;
    const ceil = raycastMap(map, bot.x, bot.y, bot.x, bot.y - 46);
    if ((ceil && bot.vy < 0) || bot.y < 24) {
      ai.jet = false;
    } else if (bot.y > maxMapH - 72 && bot.fuel > 6) {
      ai.jet = true;
    }
  }

  // Aim & shoot
  ai.shoot = false;
  if (target) {
    const leadT = Math.min(0.4, targetDist / Math.max(400, activeStats?.bulletSpeed || 1300));
    const tx = target.x + target.vx * leadT * 0.55;
    const ty = target.y - 6 + target.vy * leadT * 0.45;
    const desiredAngle = Math.atan2(ty - (bot.y - 6), tx - bot.x) + ai.aimNoise;
    const da = Math.atan2(Math.sin(desiredAngle - ai.aimAngle), Math.cos(desiredAngle - ai.aimAngle));
    ai.aimAngle += da * Math.min(1, dt * cfg.turnRate);

    if (targetVisible) {
      if (targetDist < 48 && bot.meleeTimer <= 0) {
        ai.melee = true;
      } else if (targetDist <= (activeStats?.range || 650) + 80) {
        // Respect bot burst cadence cleanly (including sniper/shotgun so bots never instant-snipe)
        const cycle = (game.elapsed + bot.id * 0.37) % (0.95 * cfg.fireIntervalMult);
        ai.shoot = Math.abs(da) < 0.35 && cycle < 0.58;
      }
    }
  }

  ai.crouch = false;
  return {
    moveX: ai.moveDir * cfg.speedScale,
    jet: ai.jet && bot.fuel > 2 && !bot.empTimer,
    crouch: ai.crouch,
    aimAngle: ai.aimAngle,
    shoot: ai.shoot,
    melee: ai.melee,
    throwNade: ai.throwNade,
    switchWeapon: ai.switchWeapon,
    pickup: false,
    reload: activeWeapon && activeWeapon.ammo === 0 && activeWeapon.reserve > 0,
  };
}

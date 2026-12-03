// Modular avatar rig: seven transparent PNG parts driven by a hierarchical
// joint layout. The root player entity still owns movement, physics, HP and
// aim; this module only turns those values into local part transforms.
import {
  AVATAR_PART_KEYS,
  CLASSIC_CHARACTER_RENDERING,
  DEFAULT_RIG_JOINTS,
  getAvatarSkin,
  resolveSkinConfig,
} from '../config/avatarSkins.js';

const RIG_IMAGES = new Map();
const OVERRIDE_STORAGE_KEY = 'doodle_arena_rig_overrides_v1';
let RIG_OVERRIDES = {};

// The support (far) arm is drawn behind the torso, so its shoulder socket can
// hide a little inside the body. Pulling it toward the spine shortens the
// shoulder -> foregrip distance and keeps the sleeve from over-stretching when
// the gun sweeps up or down. Dual-wield keeps the true shoulder because that
// arm then carries its own gun.
const SUPPORT_SHOULDER_FACTOR = 0.5;
const SHOULDER_OVERLAP_FACTOR = 0.12;

function canUseImage() {
  return typeof Image !== 'undefined';
}

export function getAvatarRigImage(src) {
  if (!src || !canUseImage()) return null;
  let img = RIG_IMAGES.get(src);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = src;
    RIG_IMAGES.set(src, img);
  }
  return img;
}

export function preloadAvatarSkin(skinId) {
  const skin = getAvatarSkin(skinId);
  if (!skin) return;
  for (const key of AVATAR_PART_KEYS) {
    const part = skin.parts[key];
    if (part && part.src) getAvatarRigImage(part.src);
  }
}

export function isAvatarRigReady(skinId) {
  const skin = getAvatarSkin(skinId);
  if (!skin) return false;
  for (const key of AVATAR_PART_KEYS) {
    const part = skin.parts[key];
    if (!part) return false;
    if (!part.src) continue; // optional part (e.g. jetpack uses vector fallback)
    const img = getAvatarRigImage(part.src);
    if (!img || !img.complete || !img.naturalWidth) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Live tuner overrides (persisted in localStorage by the UI layer)
// ---------------------------------------------------------------------------
export function loadRigOverrides() {
  if (typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(OVERRIDE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') RIG_OVERRIDES = parsed;
    }
  } catch {
    RIG_OVERRIDES = {};
  }
}

export function saveRigOverrides() {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(OVERRIDE_STORAGE_KEY, JSON.stringify(RIG_OVERRIDES));
  } catch {
    /* storage can be full or blocked; tuning still works in-memory */
  }
}

export function getRigOverrides(skinId) {
  return RIG_OVERRIDES[skinId] || null;
}

export function getAvatarRigConfig(skinId) {
  return resolveSkinConfig(skinId, getRigOverrides(skinId));
}

export function getAllRigOverrides() {
  return RIG_OVERRIDES;
}

export function setRigPartOverride(skinId, partKey, patch) {
  if (!skinId || !partKey || !patch) return;
  const entry = RIG_OVERRIDES[skinId] || (RIG_OVERRIDES[skinId] = {});
  const parts = entry.parts || (entry.parts = {});
  parts[partKey] = { ...(parts[partKey] || {}), ...patch };
}

export function setRigBaseScaleOverride(skinId, value) {
  if (!skinId) return;
  const skin = getAvatarSkin(skinId);
  const entry = RIG_OVERRIDES[skinId] || (RIG_OVERRIDES[skinId] = {});
  if (Number.isFinite(value)) entry.baseScale = (skin ? skin.baseScale : 1) * value;
}

export function resetRigPartOverride(skinId, partKey) {
  const entry = RIG_OVERRIDES[skinId];
  if (!entry || !entry.parts) return;
  delete entry.parts[partKey];
  const partsEmpty = !entry.parts || Object.keys(entry.parts).length === 0;
  if (partsEmpty) delete entry.parts;
  const nowBare = !entry.parts && !Number.isFinite(entry.baseScale) && !entry.joints;
  if (nowBare) delete RIG_OVERRIDES[skinId];
}

export function resetRigSkinOverride(skinId) {
  delete RIG_OVERRIDES[skinId];
}

export function exportRigConfig(skinId) {
  const cfg = resolveSkinConfig(skinId, getRigOverrides(skinId));
  if (!cfg) return null;
  const out = {
    skin: skinId,
    name: cfg.name,
    baseScale: Number(cfg.baseScale.toFixed(5)),
    joints: { ...cfg.joints },
    parts: {},
  };
  for (const key of AVATAR_PART_KEYS) {
    const p = cfg.parts[key];
    out.parts[key] = {
      pivotX: Number(p.pivotX.toFixed(4)),
      pivotY: Number(p.pivotY.toFixed(4)),
      offsetX: Number((p.offsetX || 0).toFixed(3)),
      offsetY: Number((p.offsetY || 0).toFixed(3)),
      scale: Number((p.scale || 1).toFixed(4)),
      rotation: Number((p.rotation || 0).toFixed(4)),
      ...(Number.isFinite(p.handX) ? { handX: Number(p.handX.toFixed(4)) } : {}),
      ...(Number.isFinite(p.handY) ? { handY: Number(p.handY.toFixed(4)) } : {}),
      muzzleX: p.muzzleX == null ? null : Number(p.muzzleX.toFixed(3)),
      muzzleY: p.muzzleY == null ? null : Number(p.muzzleY.toFixed(3)),
      muzzleAngle: Number((p.muzzleAngle || 0).toFixed(4)),
    };
  }
  return out;
}

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
function partMetrics(part, baseScale) {
  const scale = baseScale * (part.scale || 1);
  return {
    scale,
    w: part.w * scale,
    h: part.h * scale,
  };
}

// The vector weapon art draws its muzzle glow at (38, -2) in weapon-local
// space (see drawDetailedWeapon). PNG weapon parts use the barrel tip near
// x=0.97, y=0.40 of the image. These are the single source of truth for every
// consumer: laser, bullets, flash, Phaser orb and the rig preview.
const VECTOR_MUZZLE = { forward: 38, side: -2 };
const SKIN_TIP_X = 0.97;
const SKIN_TIP_Y = 0.40;

export function resolveMuzzleOffset(cfg, opts = {}) {
  const wp = cfg?.parts?.weapon;
  if (!wp) {
    return {
      forward: VECTOR_MUZZLE.forward - (Number(opts.recoil) || 0) * 4,
      side: VECTOR_MUZZLE.side,
      angle: 0,
    };
  }
  const useSkin = Boolean(opts.useSkinWeapon);
  const isDual = Boolean(opts.dualId);
  const scale = cfg.baseScale * (wp.scale || 1) * (isDual ? 0.94 : 1);
  let forward = useSkin
    ? wp.w * scale * (SKIN_TIP_X - wp.pivotX)
    : VECTOR_MUZZLE.forward * (isDual ? 0.94 : 1) - (Number(opts.recoil) || 0) * 4;
  let side = useSkin
    ? wp.h * scale * (SKIN_TIP_Y - wp.pivotY)
    : VECTOR_MUZZLE.side * (isDual ? 0.94 : 1);
  if (Number.isFinite(wp.muzzleX)) forward = wp.muzzleX;
  if (Number.isFinite(wp.muzzleY)) side = wp.muzzleY;
  return { forward, side, angle: Number(wp.muzzleAngle) || 0 };
}

/** Auto (tuner-free) muzzle values for a skin, used to seed the live sliders. */
export function getMuzzleAuto(skinId, opts = {}) {
  const cfg = resolveSkinConfig(skinId);
  if (!cfg) return { forward: VECTOR_MUZZLE.forward, side: VECTOR_MUZZLE.side };
  const m = resolveMuzzleOffset(cfg, opts);
  return { forward: m.forward, side: m.side };
}

/**
 * Exact muzzle tip in WORLD coordinates, derived from the same hand/shoulder
 * joint and weapon transform that the renderer uses. `aimAngle` is the bullet
 * direction; the returned `dir` also includes the visual weapon/tuner rotation.
 */
export function getMuzzleWorld(soldier, opts = {}) {
  const s = soldier || {};
  const aim = Number(opts.aimAngle ?? s.aimAngle) || 0;
  const px = Number(opts.x ?? s.x) || 0;
  const py = Number(opts.y ?? s.y) || 0;
  const avatar = opts.avatar || s.avatar || {};
  const skinId = !CLASSIC_CHARACTER_RENDERING && getAvatarSkin(avatar.rig) ? avatar.rig : null;
  const cfg = skinId ? resolveSkinConfig(skinId, getRigOverrides(skinId)) : null;
  const useSkin = Boolean(opts.useSkinWeapon ?? avatar.useSkinWeapon);
  const isDual = Boolean(opts.dualId);
  const facing = Math.cos(aim) >= 0 ? 1 : -1;
  const recoil = Number(opts.recoil ?? s.recoilAnim ?? 0) || 0;

  let handX = 0;
  let handY = isDual ? -5 : -2;
  let visualOffset = isDual ? 0.05 : 0;
  if (cfg) {
    const layout = computeAvatarLayout(cfg, {
      aimAngle: aim,
      vx: opts.vx ?? s.vx ?? 0,
      grounded: opts.grounded ?? s.grounded,
      crouching: opts.crouching ?? s.crouching,
      walkPhase: opts.walkPhase ?? s.walkPhase ?? null,
      elapsed: opts.elapsed ?? 0,
      breathe: opts.breathe ?? 0,
      dualId: isDual ? (opts.dualId || s.dualWeapon?.id) : null,
      useSkinWeapon: useSkin,
    });
    if (layout) {
      const joint = isDual && layout.parts.dualWeapon ? layout.parts.dualWeapon : layout.parts.weapon;
      handX = joint.x;
      handY = joint.y;
      visualOffset = isDual ? 0.08 * facing : 0;
    }
  }

  const m = resolveMuzzleOffset(cfg, { useSkinWeapon: useSkin, dualId: isDual, recoil });
  const dir = aim + (cfg ? (cfg.parts.weapon.rotation || 0) : 0) + visualOffset + m.angle;
  const c = Math.cos(dir);
  const sn = Math.sin(dir);
  const side = m.side * facing; // flip the lateral offset so left-facing guns stay aligned
  return {
    x: px + handX + c * m.forward - sn * side,
    y: py + handY + sn * m.forward + c * side,
    angle: aim,
    dir,
    facing,
    forward: m.forward,
    side,
    handWorldX: px + handX,
    handWorldY: py + handY,
  };
}

/**
 * Build every part transform for one frame. All positions are local to the
 * player's root (the same origin drawCommandoFigure already uses), so movement,
 * camera, collision and hitboxes stay completely untouched.
 */
export function computeAvatarLayout(cfg, state = {}) {
  if (!cfg) return null;
  const joints = { ...DEFAULT_RIG_JOINTS, ...(cfg.joints || {}) };
  const baseScale = cfg.baseScale;
  const aim = Number(state.aimAngle) || 0;
  const facing = Math.cos(aim) >= 0 ? 1 : -1;
  const vx = Number(state.vx) || 0;
  const grounded = state.grounded !== false;
  const crouching = Boolean(state.crouching);
  const breathe = Number(state.breathe) || 0;
  const elapsed = Number(state.elapsed) || 0;

  const legL = partMetrics(cfg.parts.legLeft, baseScale);
  const legR = partMetrics(cfg.parts.legRight, baseScale);
  const torso = partMetrics(cfg.parts.torso, baseScale);
  const head = partMetrics(cfg.parts.head, baseScale);
  const armB = partMetrics(cfg.parts.armBack, baseScale);
  const armF = partMetrics(cfg.parts.armFront, baseScale);
  const weapon = partMetrics(cfg.parts.weapon, baseScale);

  const legH = Math.max(legL.h, legR.h);
  const hipY = joints.footY - legH * joints.legAnchor;
  const torsoBottomY = hipY + joints.torsoOverlap;
  const torsoTopY = torsoBottomY - torso.h;
  const headNeckY = torsoTopY + joints.headOverlap;
  const shoulderY = torsoTopY + torso.h * joints.shoulderInset;
  // Joint spreads live in torso-width units so a skin drawn at any source
  // resolution keeps the same shoulder/hip width in the shared local space.
  const hipSpread = torso.w * joints.hipSpread;
  const shoulderSpread = torso.w * joints.shoulderSpread;
  const shoulderOverlap = torso.w * SHOULDER_OVERLAP_FACTOR;

  const speedRatio = Math.min(1, Math.abs(vx) / 180);
  const stridePhase = grounded && state.walkPhase != null
    ? state.walkPhase
    : (speedRatio > 0.1 ? elapsed * 18 : 0);
  const runAng = grounded ? Math.sin(stridePhase) * 0.68 * Math.min(1, 0.35 + speedRatio) : 0;
  const bob = Math.sin(stridePhase * 2) * 0.45 * speedRatio;
  const headBob = Math.sin(stridePhase * 2 + 0.4) * 0.7 * speedRatio;

  let legLeftSwing = 0;
  let legRightSwing = 0;
  if (crouching) {
    legLeftSwing = -0.45;
    legRightSwing = 0.45;
  } else if (!grounded) {
    legLeftSwing = -0.25;
    legRightSwing = -0.12;
  } else if (Math.abs(vx) > 8) {
    legLeftSwing = -runAng;
    legRightSwing = runAng;
  }

  const p = cfg.parts;
  const legLeft = {
    key: 'legLeft',
    x: (-hipSpread + (p.legLeft.offsetX || 0)) * facing,
    y: hipY + (p.legLeft.offsetY || 0),
    rotation: (p.legLeft.rotation || 0) + legLeftSwing * facing,
    scaleX: facing * legL.scale,
    scaleY: legL.scale,
    pivotX: p.legLeft.pivotX,
    pivotY: p.legLeft.pivotY,
    w: legL.w,
    h: legL.h,
    src: p.legLeft.src,
  };
  const legRight = {
    key: 'legRight',
    x: (hipSpread + (p.legRight.offsetX || 0)) * facing,
    y: hipY + (p.legRight.offsetY || 0),
    rotation: (p.legRight.rotation || 0) + legRightSwing * facing,
    scaleX: facing * legR.scale,
    scaleY: legR.scale,
    pivotX: p.legRight.pivotX,
    pivotY: p.legRight.pivotY,
    w: legR.w,
    h: legR.h,
    src: p.legRight.src,
  };

  const torsoPart = {
    key: 'torso',
    x: (p.torso.offsetX || 0),
    y: torsoBottomY + (p.torso.offsetY || 0) + bob * 0.35,
    rotation: (p.torso.rotation || 0) - runAng * 0.035 * facing,
    scaleX: facing * torso.scale,
    scaleY: torso.scale,
    pivotX: p.torso.pivotX,
    pivotY: p.torso.pivotY,
    w: torso.w,
    h: torso.h,
    src: p.torso.src,
  };

  const jetpackPart = {
    key: 'jetpack',
    x: (p.jetpack.offsetX || 0) * facing,
    y: torsoBottomY - torso.h * 0.55 + (p.jetpack.offsetY || 0) + bob * 0.35,
    rotation: (p.jetpack.rotation || 0),
    scaleX: facing * (p.jetpack.scale || 1),
    scaleY: (p.jetpack.scale || 1),
    pivotX: p.jetpack.pivotX ?? 0.5,
    pivotY: p.jetpack.pivotY ?? 0.5,
    w: (p.jetpack.w || 64) * (p.jetpack.scale || 1),
    h: (p.jetpack.h || 64) * (p.jetpack.scale || 1),
    src: p.jetpack.src || null,
  };

  const headPart = {
    key: 'head',
    x: (p.head.offsetX || 0) + Math.sin(stridePhase * 2) * 0.35 * speedRatio,
    y: headNeckY + (p.head.offsetY || 0) + breathe * 0.5 + headBob,
    rotation: (p.head.rotation || 0) - runAng * 0.05 * facing,
    scaleX: facing * head.scale,
    scaleY: head.scale,
    pivotX: p.head.pivotX,
    pivotY: p.head.pivotY,
    w: head.w,
    h: head.h,
    src: p.head.src,
  };

  // The fist anchor is defined in normalized image space. We rotate the arm
  // so that the shoulder -> fist vector lands on the exact aim angle, then use
  // the same rotated vector to place the weapon. This works for both the bent
  // "aiming" arm and the straight "support" arm.
  const armSwing = Math.sin(stridePhase) * 0.16 * speedRatio;
  const armBase = (part, metrics) => {
    const handX = part.handX ?? 0.5;
    const handY = part.handY ?? 0.9;
    const lx = (handX - part.pivotX) * metrics.w;
    const ly = (handY - part.pivotY) * metrics.h;
    const base = Math.atan2(ly, lx * facing);
    return { lx, ly, base };
  };
  const armHand = (part, metrics, pos, extraRotation = 0) => {
    const a = armBase(part, metrics);
    const rot = aim - a.base + (part.rotation || 0) + extraRotation;
    const vx = facing * a.lx;
    const vy = a.ly;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    return {
      rot,
      x: pos.x + vx * c - vy * s,
      y: pos.y + vx * s + vy * c,
    };
  };

  const supportSpread = state.dualId ? shoulderSpread : shoulderSpread * SUPPORT_SHOULDER_FACTOR;
  const armBackPos = {
    x: (-(supportSpread - shoulderOverlap) + (p.armBack.offsetX || 0)) * facing,
    y: shoulderY + (p.armBack.offsetY || 0) + breathe * 0.25,
  };
  const armFrontPos = {
    x: (shoulderSpread - shoulderOverlap + (p.armFront.offsetX || 0)) * facing,
    y: shoulderY + (p.armFront.offsetY || 0) + breathe * 0.25,
  };
  const frontArm = armHand(p.armFront, armF, armFrontPos);
  const frontHand = { x: frontArm.x, y: frontArm.y };

  const weaponPart = {
    key: 'weapon',
    x: frontHand.x + (p.weapon.offsetX || 0),
    y: frontHand.y + (p.weapon.offsetY || 0),
    rotation: aim + (p.weapon.rotation || 0),
    scaleX: weapon.scale,
    scaleY: facing * weapon.scale,
    pivotX: p.weapon.pivotX,
    pivotY: p.weapon.pivotY,
    w: weapon.w,
    h: weapon.h,
    src: p.weapon.src,
  };

  // Keep the support hand on the foregrip, separated from the trigger hand.
  // Skin weapons use their authored grip anchor; vector weapons share a compact
  // grip offset. Pulling the far shoulder toward the spine keeps every skin's
  // shorter arm within its natural reach.
  const SUPPORT_HAND_AHEAD = 8.5; // local px in front of the trigger hand
  const SUPPORT_MAX_STRETCH = 1.5;
  let backArmRot;
  let backArmScale = 1;
  let backHand;
  if (state.dualId) {
    const backArm = armHand(p.armBack, armB, armBackPos, armSwing * facing);
    backArmRot = backArm.rot;
    backHand = { x: backArm.x, y: backArm.y };
  } else {
    const gripLocalX = state.useSkinWeapon
      ? ((p.weapon.foregripX ?? 0.62) - p.weapon.pivotX) * weapon.w
      : SUPPORT_HAND_AHEAD;
    const gripLocalY = state.useSkinWeapon
      ? ((p.weapon.foregripY ?? p.weapon.pivotY) - p.weapon.pivotY) * weapon.h * facing
      : 0;
    const weaponCos = Math.cos(weaponPart.rotation);
    const weaponSin = Math.sin(weaponPart.rotation);
    const grip = {
      x: weaponPart.x + gripLocalX * weaponCos - gripLocalY * weaponSin,
      y: weaponPart.y + gripLocalX * weaponSin + gripLocalY * weaponCos,
    };
    const dx = grip.x - armBackPos.x;
    const dy = grip.y - armBackPos.y;
    const reachTarget = Math.hypot(dx, dy) || 1;
    const a = armBase(p.armBack, armB);
    const reachArt = Math.hypot(a.lx, a.ly) || 1;
    const reachClamped = Math.max(reachArt * 0.86, Math.min(reachArt * SUPPORT_MAX_STRETCH, reachTarget));
    backArmScale = reachClamped / reachArt;
    backArmRot = Math.atan2(dy, dx) - a.base;
    backHand = {
      x: armBackPos.x + (dx / reachTarget) * reachClamped,
      y: armBackPos.y + (dy / reachTarget) * reachClamped,
    };
  }

  const armBack = {
    key: 'armBack',
    x: armBackPos.x,
    y: armBackPos.y,
    rotation: backArmRot,
    scaleX: facing * armB.scale * backArmScale,
    scaleY: armB.scale * backArmScale,
    pivotX: p.armBack.pivotX,
    pivotY: p.armBack.pivotY,
    w: armB.w,
    h: armB.h,
    src: p.armBack.src,
    // When the gun sweeps up/down the far arm would have to reach across the
    // neck; a straight one-piece sprite then reads as a floating sleeve. Fade
    // it out with the aim and let the near arm + weapon carry the pose.
    alpha: state.dualId ? 1 : Math.max(0, Math.min(1, (0.62 - Math.abs(Math.sin(aim))) / 0.22)),
  };
  const armFront = {
    key: 'armFront',
    x: armFrontPos.x,
    y: armFrontPos.y,
    rotation: frontArm.rot,
    scaleX: facing * armF.scale,
    scaleY: armF.scale,
    pivotX: p.armFront.pivotX,
    pivotY: p.armFront.pivotY,
    w: armF.w,
    h: armF.h,
    src: p.armFront.src,
  };

  const dualWeapon = {
    key: 'dualWeapon',
    x: backHand.x + (p.weapon.offsetX || 0),
    y: backHand.y + (p.weapon.offsetY || 0),
    rotation: aim + 0.08 * facing + (p.weapon.rotation || 0),
    scaleX: weapon.scale * 0.94,
    scaleY: facing * weapon.scale * 0.94,
    pivotX: p.weapon.pivotX,
    pivotY: p.weapon.pivotY,
    w: weapon.w,
    h: weapon.h,
    src: p.weapon.src,
  };

  // Draw order: back arm/weapon -> far leg -> near leg -> torso -> head ->
  // weapon -> front arm. Positions are mirrored by `facing`, so the far leg is
  // always the left part and the near leg always the right part. The front arm
  // is intentionally painted after the gun: its hand grips the receiver, and
  // its forearm crosses the stock instead of disappearing behind it.
  const order = [jetpackPart, armBack];
  if (state.dualId) order.push(dualWeapon);
  order.push(legLeft, legRight, torsoPart, headPart, weaponPart, armFront);

  const m = resolveMuzzleOffset(cfg, {
    useSkinWeapon: Boolean(state.useSkinWeapon || state.avatar?.useSkinWeapon),
    dualId: state.dualId,
    recoil: state.recoilAnim,
  });
  const muzzleDir = aim + (p.weapon.rotation || 0) + m.angle;
  const mc = Math.cos(muzzleDir);
  const ms = Math.sin(muzzleDir);
  const muzzleSide = m.side * facing;
  const muzzleDist = m.forward;
  const muzzle = {
    x: weaponPart.x + mc * m.forward - ms * muzzleSide,
    y: weaponPart.y + ms * m.forward + mc * muzzleSide,
    dir: muzzleDir,
  };

  return {
    facing,
    aim,
    parts: {
      jetpack: jetpackPart,
      legLeft,
      legRight,
      torso: torsoPart,
      head: headPart,
      armBack,
      armFront,
      weapon: weaponPart,
      dualWeapon,
    },
    order,
    backHand,
    frontHand,
    muzzle,
    muzzleDist,
    hipY,
    torsoTopY,
    torsoBottomY,
    headNeckY,
    shoulderY,
    baseScale,
  };
}

/**
 * Mount point for the vector (non-PNG) jetpack. Both the 2D canvas renderer and
 * the GPU bridge use this so the pack always sits against the back of the rig
 * torso instead of floating beside the hip. The vector art is authored for a
 * ~22px wide torso, so scale it with the torso and pin its inner edge behind the
 * spine.
 */
export function getJetpackMount(layout) {
  const torso = layout?.parts?.torso;
  if (!torso) return null;
  const facing = layout.facing || 1;
  const scale = torso.w / 22;
  const torsoTop = torso.y - torso.h;
  return {
    x: -facing * torso.w * 0.32 + facing * 7.75 * scale,
    y: torsoTop + torso.h * 0.14 + 11 * scale,
    scale,
    facing,
  };
}

function drawPart(ctx, img, part) {
  if (!img || !img.complete || !img.naturalWidth) return;
  const alpha = part.alpha == null ? 1 : part.alpha;
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(part.x, part.y);
  ctx.rotate(part.rotation || 0);
  ctx.scale(part.scaleX, part.scaleY);
  ctx.drawImage(img, -img.width * part.pivotX, -img.height * part.pivotY, img.width, img.height);
  ctx.restore();
}

/**
 * Draw the seven-part rig. Returns the layout (so the caller can place muzzle
 * flash / melee arc effects) or null when the skin textures are not ready yet.
 */
export function drawAvatarRig(ctx, opts, helpers = {}) {
  if (CLASSIC_CHARACTER_RENDERING) return null;
  const skinId = opts.skinId || opts.avatar?.rig;
  const cfg = resolveSkinConfig(skinId, getRigOverrides(skinId));
  if (!cfg) return null;
  if (!isAvatarRigReady(skinId)) {
    preloadAvatarSkin(skinId);
    return null;
  }

  const layout = computeAvatarLayout(cfg, opts);
  if (!layout) return null;

  const drawDetailedWeapon = helpers.drawDetailedWeapon;
  const drawArmAndGun = helpers.drawArmAndGun;
  const useSkinWeapon = opts.useSkinWeapon === true;
  const recoil = opts.recoilAnim || 0;

  for (const part of layout.order) {
    if (part.key === 'jetpack') {
      if (part.src) {
        drawPart(ctx, getAvatarRigImage(part.src), part);
      } else if (helpers.drawJetpack) {
        // The vector pack art was drawn for the short classic torso. Rescale it
        // to the rig torso and pin its inner edge to the back so it reads as a
        // backpack instead of a floating canister beside the hip.
        const mount = getJetpackMount(layout);
        ctx.save();
        ctx.translate(mount.x, mount.y);
        ctx.scale(mount.scale, mount.scale);
        helpers.drawJetpack(ctx, layout.facing, 0, opts.packId || 'twin', opts.jetActive, opts.fuel || 100, opts.maxFuel || 100, opts.empTimer || 0);
        ctx.restore();
      }
      continue;
    }
    if (part.key === 'weapon' || part.key === 'dualWeapon') {
      if (useSkinWeapon) {
        drawPart(ctx, getAvatarRigImage(part.src), part);
        if (part.key === 'weapon' && (opts.muzzleFlash || 0) > 0.15) {
          const mz = layout.muzzle;
          const mx = mz.x;
          const my = mz.y;
          const g = ctx.createRadialGradient(mx, my, 1, mx, my, 13);
          g.addColorStop(0, `rgba(255,250,210,${0.95 * (opts.muzzleFlash || 0)})`);
          g.addColorStop(0.4, `rgba(255,193,64,${0.7 * (opts.muzzleFlash || 0)})`);
          g.addColorStop(1, 'rgba(255,120,20,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(mx, my, 13, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (drawArmAndGun) {
        // Identical weapon / recoil / muzzle behaviour to the vector commando.
        drawArmAndGun(
          ctx,
          part.key === 'weapon' ? opts.weaponId : opts.dualId,
          part.x,
          part.y,
          part.key === 'weapon' ? part.rotation : layout.aim + 0.08 * layout.facing,
          layout.facing,
          opts.armColor || '#8b93a1',
          part.key === 'weapon' ? recoil : recoil * 0.7,
          part.key === 'weapon' ? 1.0 : 0.94,
          opts.elapsed || 0,
          opts.muzzleFlash || 0,
        );
      }
      continue;
    }
    if (!part.src) continue; // optional part without image
    drawPart(ctx, getAvatarRigImage(part.src), part);
  }

  return layout;
}

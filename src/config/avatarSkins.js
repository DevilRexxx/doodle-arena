// Data-driven modular avatar skin registry.
// Each skin maps the seven rig slots to transparent PNG parts and stores
// the default pivot / offset / scale values used by the joint rig.
// Part images live in assets/custom/avatar/<skinId>/<part>.png

export const AVATAR_PART_KEYS = ['jetpack', 'head', 'torso', 'legLeft', 'legRight', 'armBack', 'armFront', 'weapon'];

export const AVATAR_PART_LABELS = {
  jetpack: 'Jetpack',
  head: 'Head',
  torso: 'Torso',
  legLeft: 'Leg Left (far)',
  legRight: 'Leg Right (near)',
  armBack: 'Arm Back',
  armFront: 'Arm Front',
  weapon: 'Weapon',
};

// Joint defaults are in world pixels / normalized image units.
export const DEFAULT_RIG_JOINTS = {
  footY: 27,          // ground contact in the player's local space
  legAnchor: 0.94,    // how much of the leg hangs below the hip
  hipSpread: 3,       // half-distance between the two hip joints
  torsoOverlap: 2,    // torso sinks into the hips
  headOverlap: 2,     // head neck sinks into the torso
  shoulderInset: 0.18,// shoulder height as a fraction of torso height
  shoulderSpread: 2,  // half-distance between the two shoulder joints
};

// Per-part defaults. pivotX/pivotY are normalized (0..1) image anchors;
// offsetX/offsetY are world-pixel offsets from the joint; scale is a
// multiplier on top of the skin's baseScale; rotation is in radians.
// handX / handY mark the fist centre inside the part image. The rig rotates
// each arm so that this anchor points along the exact aim angle, then attaches
// the weapon to it. That keeps bent arms and hanging arms equally correct.
const PART_DEFAULTS = {
  jetpack:  { pivotX: 0.50, pivotY: 0.50, offsetX: -11, offsetY: 3, scale: 1, rotation: 0, optional: true },
  head:     { pivotX: 0.50, pivotY: 0.97, offsetX: 0, offsetY: 0, scale: 1, rotation: 0 },
  torso:    { pivotX: 0.50, pivotY: 0.97, offsetX: 0, offsetY: 0, scale: 1, rotation: 0 },
  legLeft:  { pivotX: 0.50, pivotY: 0.03, offsetX: 0, offsetY: 0, scale: 1, rotation: 0 },
  legRight: { pivotX: 0.50, pivotY: 0.03, offsetX: 0, offsetY: 0, scale: 1, rotation: 0 },
  armBack:  { pivotX: 0.50, pivotY: 0.03, offsetX: 0, offsetY: 0, scale: 1, rotation: 0, handX: 0.50, handY: 0.92 },
  armFront: { pivotX: 0.12, pivotY: 0.05, offsetX: 0, offsetY: 0, scale: 1, rotation: 0, handX: 0.80, handY: 0.82 },
  // muzzleX / muzzleY are world-pixel offsets in the weapon's own rotated
  // space: X along the barrel, Y lateral (+y down before facing flip). null
  // means "auto-detect from the weapon art" so every skin aligns by default.
  // muzzleAngle is an extra rotation applied only to the muzzle anchor.
  weapon:   {
    pivotX: 0.35, pivotY: 0.72, offsetX: 0, offsetY: 0, scale: 1, rotation: 0,
    muzzleX: null, muzzleY: null, muzzleAngle: 0,
  },
};

export const AVATAR_SKINS = {
  soldier: {
    id: 'soldier',
    name: 'Default Soldier',
    baseScale: 0.09,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/soldier/head.png', w: 246, h: 258 },
      torso: { src: 'assets/custom/avatar/soldier/torso.png', w: 219, h: 356 },
      legLeft: { src: 'assets/custom/avatar/soldier/legLeft.png', w: 115, h: 299 },
      legRight: { src: 'assets/custom/avatar/soldier/legRight.png', w: 148, h: 290 },
      armBack: { src: 'assets/custom/avatar/soldier/armBack.png', w: 135, h: 320 },
      armFront: { src: 'assets/custom/avatar/soldier/armFront.png', w: 169, h: 180 },
      weapon: { src: 'assets/custom/avatar/soldier/weapon.png', w: 390, h: 152 },
    },
    // Soldier is the default, so no overrides needed. (এটি আগে থেকেই ঠিক আছে)
  },
  army: {
    id: 'army',
    name: 'Desert Army',
    baseScale: 0.1692,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/army/head.png', w: 151, h: 154 },
      torso: { src: 'assets/custom/avatar/army/torso.png', w: 120, h: 144 },
      legLeft: { src: 'assets/custom/avatar/army/legLeft.png', w: 74, h: 190 },
      legRight: { src: 'assets/custom/avatar/army/legRight.png', w: 93, h: 182 },
      armBack: { src: 'assets/custom/avatar/army/armBack.png', w: 70, h: 163 },
      armFront: { src: 'assets/custom/avatar/army/armFront.png', w: 113, h: 155 },
      weapon: { src: 'assets/custom/avatar/army/weapon.png', w: 194, h: 79 },
    },
    overrides: {
      baseScale: 0.85, 
      joints: { footY: 24, hipSpread: 2.5, torsoOverlap: 4, headOverlap: 3 },
      parts: {
        head: { pivotY: 0.85, offsetY: 1 },
        torso: { pivotY: 0.88 },
        armFront: { pivotX: 0.30, pivotY: 0.15 },
        armBack: { pivotX: 0.30, pivotY: 0.15 },
        legLeft: { pivotY: 0.10 },
        legRight: { pivotY: 0.10 }
      }
    }
  },
  swat: {
    id: 'swat',
    name: 'SWAT Breacher',
    baseScale: 0.1472,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/swat/head.png', w: 160, h: 166 },
      torso: { src: 'assets/custom/avatar/swat/torso.png', w: 147, h: 177 },
      legLeft: { src: 'assets/custom/avatar/swat/legLeft.png', w: 83, h: 218 },
      legRight: { src: 'assets/custom/avatar/swat/legRight.png', w: 104, h: 206 },
      armBack: { src: 'assets/custom/avatar/swat/armBack.png', w: 92, h: 204 },
      armFront: { src: 'assets/custom/avatar/swat/armFront.png', w: 111, h: 118 },
      weapon: { src: 'assets/custom/avatar/swat/weapon.png', w: 197, h: 83 },
    },
    overrides: {
      joints: { footY: 25, hipSpread: 2.5, torsoOverlap: 3 },
      parts: { head: { pivotY: 0.88 }, torso: { pivotY: 0.90 }, armFront: { pivotX: 0.35 } }
    }
  },
  ghost: {
    id: 'ghost',
    name: 'Ghost Skull',
    baseScale: 0.1452,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/ghost/head.png', w: 153, h: 171 },
      torso: { src: 'assets/custom/avatar/ghost/torso.png', w: 148, h: 183 },
      legLeft: { src: 'assets/custom/avatar/ghost/legLeft.png', w: 81, h: 214 },
      legRight: { src: 'assets/custom/avatar/ghost/legRight.png', w: 105, h: 204 },
      armBack: { src: 'assets/custom/avatar/ghost/armBack.png', w: 91, h: 206 },
      armFront: { src: 'assets/custom/avatar/ghost/armFront.png', w: 115, h: 121 },
      weapon: { src: 'assets/custom/avatar/ghost/weapon.png', w: 212, h: 86 },
    },
    overrides: {
      joints: { footY: 25, hipSpread: 2.5 },
      parts: { head: { pivotY: 0.88 }, torso: { pivotY: 0.90 }, armFront: { pivotX: 0.35 } }
    }
  },
  cowboy: {
    id: 'cowboy',
    name: 'Cowboy Ranger',
    baseScale: 0.1419,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/cowboy/head.png', w: 203, h: 183 },
      torso: { src: 'assets/custom/avatar/cowboy/torso.png', w: 148, h: 185 },
      legLeft: { src: 'assets/custom/avatar/cowboy/legLeft.png', w: 82, h: 213 },
      legRight: { src: 'assets/custom/avatar/cowboy/legRight.png', w: 105, h: 207 },
      armBack: { src: 'assets/custom/avatar/cowboy/armBack.png', w: 90, h: 205 },
      armFront: { src: 'assets/custom/avatar/cowboy/armFront.png', w: 90, h: 205 },
      weapon: { src: 'assets/custom/avatar/cowboy/weapon.png', w: 208, h: 87 },
    },
    overrides: {
      joints: { footY: 24, hipSpread: 2.5 },
      parts: { head: { pivotY: 0.85, offsetY: 1 }, torso: { pivotY: 0.90 } }
    }
  },
  ninja: {
    id: 'ninja',
    name: 'Crimson Ninja',
    baseScale: 0.1438,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/ninja/head.png', w: 186, h: 152 },
      torso: { src: 'assets/custom/avatar/ninja/torso.png', w: 143, h: 201 },
      legLeft: { src: 'assets/custom/avatar/ninja/legLeft.png', w: 82, h: 221 },
      legRight: { src: 'assets/custom/avatar/ninja/legRight.png', w: 110, h: 214 },
      armBack: { src: 'assets/custom/avatar/ninja/armBack.png', w: 89, h: 204 },
      armFront: { src: 'assets/custom/avatar/ninja/armFront.png', w: 89, h: 204 },
      weapon: { src: 'assets/custom/avatar/ninja/weapon.png', w: 215, h: 87 },
    },
    overrides: {
      joints: { footY: 25, hipSpread: 2.5 },
      parts: { head: { pivotY: 0.85 }, torso: { pivotY: 0.90 } }
    }
  },
  santa: {
    id: 'santa',
    name: 'Santa Ops',
    baseScale: 0.1402,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/santa/head.png', w: 174, h: 156 },
      torso: { src: 'assets/custom/avatar/santa/torso.png', w: 149, h: 213 },
      legLeft: { src: 'assets/custom/avatar/santa/legLeft.png', w: 85, h: 219 },
      legRight: { src: 'assets/custom/avatar/santa/legRight.png', w: 108, h: 208 },
      armBack: { src: 'assets/custom/avatar/santa/armBack.png', w: 86, h: 203 },
      armFront: { src: 'assets/custom/avatar/santa/armFront.png', w: 101, h: 197 },
      weapon: { src: 'assets/custom/avatar/santa/weapon.png', w: 235, h: 97 },
    },
    overrides: {
      joints: { footY: 26, hipSpread: 2.5 },
      parts: { head: { pivotY: 0.86 }, torso: { pivotY: 0.90 } }
    }
  },
  pirate: {
    id: 'pirate',
    name: 'Pirate Captain',
    baseScale: 0.1378,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/pirate/head.png', w: 182, h: 158 },
      torso: { src: 'assets/custom/avatar/pirate/torso.png', w: 141, h: 212 },
      legLeft: { src: 'assets/custom/avatar/pirate/legLeft.png', w: 89, h: 229 },
      legRight: { src: 'assets/custom/avatar/pirate/legRight.png', w: 111, h: 218 },
      armBack: { src: 'assets/custom/avatar/pirate/armBack.png', w: 90, h: 202 },
      armFront: { src: 'assets/custom/avatar/pirate/armFront.png', w: 118, h: 193 },
      weapon: { src: 'assets/custom/avatar/pirate/weapon.png', w: 236, h: 98 },
    },
    overrides: {
      baseScale: 1.05, 
      joints: { footY: 22, hipSpread: 2, torsoOverlap: 5, headOverlap: 4 },
      parts: {
        head: { pivotY: 0.80, offsetY: 2 },
        torso: { pivotY: 0.85 },
        armFront: { pivotX: 0.40, pivotY: 0.15 },
        armBack: { pivotX: 0.40, pivotY: 0.15 },
        legLeft: { pivotY: 0.10 },
        legRight: { pivotY: 0.10 }
      }
    }
  },
  india: {
    id: 'india',
    name: 'Tricolor Trooper',
    baseScale: 0.1372,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/india/head.png', w: 128, h: 153 },
      torso: { src: 'assets/custom/avatar/india/torso.png', w: 133, h: 224 },
      legLeft: { src: 'assets/custom/avatar/india/legLeft.png', w: 85, h: 224 },
      legRight: { src: 'assets/custom/avatar/india/legRight.png', w: 109, h: 215 },
      armBack: { src: 'assets/custom/avatar/india/armBack.png', w: 83, h: 203 },
      armFront: { src: 'assets/custom/avatar/india/armFront.png', w: 128, h: 186 },
      weapon: { src: 'assets/custom/avatar/india/weapon.png', w: 237, h: 99 },
    },
    overrides: {
      joints: { footY: 25, hipSpread: 2.5, torsoOverlap: 3 },
      parts: { head: { pivotY: 0.85 }, torso: { pivotY: 0.90 }, armFront: { pivotX: 0.40 } }
    }
  },
  wolf: {
    id: 'wolf',
    name: 'Wolf Pack',
    baseScale: 0.1498,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/wolf/head.png', w: 154, h: 169 },
      torso: { src: 'assets/custom/avatar/wolf/torso.png', w: 119, h: 194 },
      legLeft: { src: 'assets/custom/avatar/wolf/legLeft.png', w: 77, h: 186 },
      legRight: { src: 'assets/custom/avatar/wolf/legRight.png', w: 104, h: 181 },
      armBack: { src: 'assets/custom/avatar/wolf/armBack.png', w: 76, h: 181 },
      armFront: { src: 'assets/custom/avatar/wolf/armFront.png', w: 105, h: 175 },
      weapon: { src: 'assets/custom/avatar/wolf/weapon.png', w: 228, h: 94 },
    },
    overrides: {
      joints: { footY: 24, hipSpread: 2.5 },
      parts: { head: { pivotY: 0.85 }, torso: { pivotY: 0.90 } }
    }
  },
  tiger: {
    id: 'tiger',
    name: 'Tiger Stripe',
    baseScale: 0.1538,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/tiger/head.png', w: 154, h: 157 },
      torso: { src: 'assets/custom/avatar/tiger/torso.png', w: 123, h: 193 },
      legLeft: { src: 'assets/custom/avatar/tiger/legLeft.png', w: 77, h: 185 },
      legRight: { src: 'assets/custom/avatar/tiger/legRight.png', w: 103, h: 178 },
      armBack: { src: 'assets/custom/avatar/tiger/armBack.png', w: 74, h: 179 },
      armFront: { src: 'assets/custom/avatar/tiger/armFront.png', w: 109, h: 168 },
      weapon: { src: 'assets/custom/avatar/tiger/weapon.png', w: 223, h: 88 },
    },
    overrides: {
      joints: { footY: 23, hipSpread: 2.5 },
      parts: { head: { pivotY: 0.85 }, torso: { pivotY: 0.90 } }
    }
  },
  dino: {
    id: 'dino',
    name: 'Dino Trooper',
    baseScale: 0.1518,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/dino/head.png', w: 166, h: 173 },
      torso: { src: 'assets/custom/avatar/dino/torso.png', w: 128, h: 183 },
      legLeft: { src: 'assets/custom/avatar/dino/legLeft.png', w: 77, h: 186 },
      legRight: { src: 'assets/custom/avatar/dino/legRight.png', w: 102, h: 181 },
      armBack: { src: 'assets/custom/avatar/dino/armBack.png', w: 75, h: 179 },
      armFront: { src: 'assets/custom/avatar/dino/armFront.png', w: 105, h: 170 },
      weapon: { src: 'assets/custom/avatar/dino/weapon.png', w: 223, h: 89 },
    },
    overrides: {
      joints: { footY: 23, hipSpread: 2.5 },
      parts: { head: { pivotY: 0.85 }, torso: { pivotY: 0.90 } }
    }
  },
  panda: {
    id: 'panda',
    name: 'Panda Commando',
    baseScale: 0.1535,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/panda/head.png', w: 155, h: 156 },
      torso: { src: 'assets/custom/avatar/panda/torso.png', w: 128, h: 195 },
      legLeft: { src: 'assets/custom/avatar/panda/legLeft.png', w: 75, h: 185 },
      legRight: { src: 'assets/custom/avatar/panda/legRight.png', w: 106, h: 180 },
      armBack: { src: 'assets/custom/avatar/panda/armBack.png', w: 105, h: 181 },
      armFront: { src: 'assets/custom/avatar/panda/armFront.png', w: 105, h: 181 },
      weapon: { src: 'assets/custom/avatar/panda/weapon.png', w: 228, h: 94 },
    },
    overrides: {
      joints: { footY: 24, hipSpread: 2.5 },
      parts: { head: { pivotY: 0.85 }, torso: { pivotY: 0.90 } }
    }
  },
  zombie: {
    id: 'zombie',
    name: 'Zombie Grunt',
    baseScale: 0.1361,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/zombie/head.png', w: 133, h: 154 },
      torso: { src: 'assets/custom/avatar/zombie/torso.png', w: 147, h: 227 },
      legLeft: { src: 'assets/custom/avatar/zombie/legLeft.png', w: 94, h: 225 },
      legRight: { src: 'assets/custom/avatar/zombie/legRight.png', w: 114, h: 218 },
      armBack: { src: 'assets/custom/avatar/zombie/armBack.png', w: 98, h: 217 },
      armFront: { src: 'assets/custom/avatar/zombie/armFront.png', w: 88, h: 103 },
      weapon: { src: 'assets/custom/avatar/zombie/weapon.png', w: 390, h: 152 },
    },
    overrides: {
      joints: { footY: 25, hipSpread: 2.5 },
      parts: { head: { pivotY: 0.85 }, torso: { pivotY: 0.90 } }
    }
  },
};

export const AVATAR_SKIN_IDS = Object.keys(AVATAR_SKINS);

export const CLASSIC_SKIN_ID = 'classic';

export function getAvatarSkin(skinId) {
  return AVATAR_SKINS[skinId] || null;
}

export function hasAvatarSkin(skinId) {
  return Boolean(AVATAR_SKINS[skinId]);
}

export function getPartDefaults(partKey) {
  return { ...(PART_DEFAULTS[partKey] || {}) };
}

// Merge the registry defaults with any live tuner overrides. Overrides are
// stored as { baseScale, joints, parts: { partKey: {...} } } and never
// mutate the registry itself.
export function resolveSkinConfig(skinId, overrides = null) {
  const skin = getAvatarSkin(skinId);
  if (!skin) return null;
  const cfg = {
    ...skin,
    baseScale: skin.baseScale,
    joints: { ...DEFAULT_RIG_JOINTS },
    parts: {},
  };
  for (const key of AVATAR_PART_KEYS) {
    cfg.parts[key] = {
      ...skin.parts[key],
      ...PART_DEFAULTS[key],
    };
  }
  if (!overrides) return cfg;
  if (Number.isFinite(overrides.baseScale)) cfg.baseScale = skin.baseScale * overrides.baseScale;
  if (overrides.joints) cfg.joints = { ...cfg.joints, ...overrides.joints };
  if (overrides.parts) {
    for (const key of AVATAR_PART_KEYS) {
      if (overrides.parts[key]) cfg.parts[key] = { ...cfg.parts[key], ...overrides.parts[key] };
    }
  }
  return cfg;
}

// Data-driven modular avatar skin registry.
// Each skin maps the seven rig slots to transparent PNG parts and stores
// its own pivot / offset / scale values, measured from the part artwork so
// every limb lands exactly on its neck, shoulder or hip joint.
// Part images live in assets/custom/avatar/<skinId>/<part>.png

export const AVATAR_PART_KEYS = ['jetpack', 'head', 'torso', 'legLeft', 'legRight', 'armBack', 'armFront', 'weapon'];
export const CLASSIC_CHARACTER_RENDERING = true;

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

// Joint defaults are in the player's local pixel space. hipSpread and
// shoulderSpread are fractions of the rendered torso width, so every skin
// keeps the same human silhouette regardless of source-art resolution.
export const DEFAULT_RIG_JOINTS = {
  footY: 27,           // ground contact in local space
  legAnchor: 0.94,     // hip position as a fraction of leg length
  hipSpread: 0.24,     // half-distance between hips (x torso width)
  torsoOverlap: 2.5,   // torso sinks into the hips (px)
  headOverlap: 2.5,    // head neck sinks into the torso (px)
  shoulderInset: 0.22, // shoulder height as a fraction of torso height
  shoulderSpread: 0.34,// half-distance between shoulders (x torso width)
};

// Per-part fallbacks. Published skin values below override these.
// pivotX/pivotY are normalized image anchors; offsetX/offsetY are local
// pixel offsets from the joint; scale multiplies the skin baseScale.
// handX/handY mark the fist inside arm images; foregripX marks the support
// hand position along the weapon barrel.
const PART_DEFAULTS = {
  jetpack:  { pivotX: 0.50, pivotY: 0.50, offsetX: -11, offsetY: 3, scale: 1, rotation: 0, optional: true },
  head:     { pivotX: 0.55, pivotY: 0.97, offsetX: 0, offsetY: 0, scale: 1, rotation: 0 },
  torso:    { pivotX: 0.50, pivotY: 0.97, offsetX: 0, offsetY: 0, scale: 1, rotation: 0 },
  legLeft:  { pivotX: 0.50, pivotY: 0.03, offsetX: 0, offsetY: 0, scale: 1, rotation: 0 },
  legRight: { pivotX: 0.50, pivotY: 0.03, offsetX: 0, offsetY: 0, scale: 1, rotation: 0 },
  armBack:  { pivotX: 0.72, pivotY: 0.02, offsetX: 0, offsetY: 0, scale: 1, rotation: 0, handX: 0.36, handY: 0.93 },
  armFront: { pivotX: 0.15, pivotY: 0.17, offsetX: 0, offsetY: 0, scale: 1, rotation: 0, handX: 0.77, handY: 0.74 },
  weapon:   { pivotX: 0.35, pivotY: 0.72, offsetX: 0, offsetY: 0, scale: 1, rotation: 0, muzzleX: null, muzzleY: null, muzzleAngle: 0, foregripX: 0.62 },
};

export const AVATAR_SKINS = {
  soldier: {
    id: 'soldier',
    name: 'Default Soldier',
    baseScale: 0.0911,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/soldier/head.png', w: 246, h: 258, pivotX: 0.555, pivotY: 0.97 },
      torso: { src: 'assets/custom/avatar/soldier/torso.png', w: 219, h: 356, pivotX: 0.498, pivotY: 0.97, neckX: 0.468 },
      legLeft: { src: 'assets/custom/avatar/soldier/legLeft.png', w: 115, h: 299, pivotX: 0.565, pivotY: 0.03 },
      legRight: { src: 'assets/custom/avatar/soldier/legRight.png', w: 148, h: 290, pivotX: 0.35, pivotY: 0.03 },
      armBack: { src: 'assets/custom/avatar/soldier/armBack.png', w: 135, h: 320, pivotX: 0.7, pivotY: 0.02, handX: 0.363, handY: 0.936 },
      armFront: { src: 'assets/custom/avatar/soldier/armFront.png', w: 169, h: 180, pivotX: 0.148, pivotY: 0.172, handX: 0.766, handY: 0.744 },
      weapon: { src: 'assets/custom/avatar/soldier/weapon.png', w: 390, h: 152, scale: 0.957 },
    },
  },
  army: {
    id: 'army',
    name: 'Desert Army',
    baseScale: 0.171,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/army/head.png', w: 151, h: 154, pivotX: 0.5, pivotY: 0.97 },
      torso: { src: 'assets/custom/avatar/army/torso.png', w: 120, h: 144, pivotX: 0.496, pivotY: 0.97, neckX: 0.467 },
      legLeft: { src: 'assets/custom/avatar/army/legLeft.png', w: 74, h: 190, pivotX: 0.588, pivotY: 0.03 },
      legRight: { src: 'assets/custom/avatar/army/legRight.png', w: 93, h: 182, pivotX: 0.35, pivotY: 0.03 },
      armBack: { src: 'assets/custom/avatar/army/armBack.png', w: 70, h: 163, pivotX: 0.707, pivotY: 0.02, handX: 0.357, handY: 0.933 },
      armFront: { src: 'assets/custom/avatar/army/armFront.png', w: 113, h: 155, pivotX: 0.155, pivotY: 0.181, handX: 0.765, handY: 0.742 },
      weapon: { src: 'assets/custom/avatar/army/weapon.png', w: 194, h: 79, scale: 1.025 },
    },
  },
  swat: {
    id: 'swat',
    name: 'SWAT Breacher',
    baseScale: 0.1487,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/swat/head.png', w: 160, h: 166, pivotX: 0.578, pivotY: 0.97 },
      torso: { src: 'assets/custom/avatar/swat/torso.png', w: 147, h: 177, pivotX: 0.507, pivotY: 0.97, neckX: 0.456 },
      legLeft: { src: 'assets/custom/avatar/swat/legLeft.png', w: 83, h: 218, pivotX: 0.56, pivotY: 0.03 },
      legRight: { src: 'assets/custom/avatar/swat/legRight.png', w: 104, h: 206, pivotX: 0.35, pivotY: 0.03 },
      armBack: { src: 'assets/custom/avatar/swat/armBack.png', w: 92, h: 204, pivotX: 0.723, pivotY: 0.02, handX: 0.315, handY: 0.934 },
      armFront: { src: 'assets/custom/avatar/swat/armFront.png', w: 111, h: 118, pivotX: 0.149, pivotY: 0.174, handX: 0.766, handY: 0.742 },
      weapon: { src: 'assets/custom/avatar/swat/weapon.png', w: 197, h: 83, scale: 1.161 },
    },
  },
  ghost: {
    id: 'ghost',
    name: 'Ghost Skull',
    baseScale: 0.1468,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/ghost/head.png', w: 153, h: 171, pivotX: 0.542, pivotY: 0.97 },
      torso: { src: 'assets/custom/avatar/ghost/torso.png', w: 148, h: 183, pivotX: 0.49, pivotY: 0.97, neckX: 0.47 },
      legLeft: { src: 'assets/custom/avatar/ghost/legLeft.png', w: 81, h: 214, pivotX: 0.562, pivotY: 0.03 },
      legRight: { src: 'assets/custom/avatar/ghost/legRight.png', w: 105, h: 204, pivotX: 0.35, pivotY: 0.03 },
      armBack: { src: 'assets/custom/avatar/ghost/armBack.png', w: 91, h: 206, pivotX: 0.714, pivotY: 0.02, handX: 0.33, handY: 0.934 },
      armFront: { src: 'assets/custom/avatar/ghost/armFront.png', w: 115, h: 121, pivotX: 0.148, pivotY: 0.174, handX: 0.765, handY: 0.74 },
      weapon: { src: 'assets/custom/avatar/ghost/weapon.png', w: 212, h: 86, scale: 1.092 },
    },
  },
  cowboy: {
    id: 'cowboy',
    name: 'Cowboy Ranger',
    baseScale: 0.1434,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/cowboy/head.png', w: 203, h: 183, pivotX: 0.613, pivotY: 0.97 },
      torso: { src: 'assets/custom/avatar/cowboy/torso.png', w: 148, h: 185, pivotX: 0.51, pivotY: 0.97, neckX: 0.473 },
      legLeft: { src: 'assets/custom/avatar/cowboy/legLeft.png', w: 82, h: 213, pivotX: 0.555, pivotY: 0.03 },
      legRight: { src: 'assets/custom/avatar/cowboy/legRight.png', w: 105, h: 207, pivotX: 0.35, pivotY: 0.03 },
      armBack: { src: 'assets/custom/avatar/cowboy/armBack.png', w: 90, h: 205, pivotX: 0.711, pivotY: 0.02, handX: 0.344, handY: 0.934 },
      armFront: { src: 'assets/custom/avatar/cowboy/armFront.png', w: 90, h: 205, pivotX: 0.206, pivotY: 0.278, handX: 0.6, handY: 0.693 },
      weapon: { src: 'assets/custom/avatar/cowboy/weapon.png', w: 208, h: 87, scale: 1.14 },
    },
  },
  ninja: {
    id: 'ninja',
    name: 'Crimson Ninja',
    baseScale: 0.1453,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/ninja/head.png', w: 186, h: 152, pivotX: 0.62, pivotY: 0.97 },
      torso: { src: 'assets/custom/avatar/ninja/torso.png', w: 143, h: 201, pivotX: 0.517, pivotY: 0.97, neckX: 0.507 },
      legLeft: { src: 'assets/custom/avatar/ninja/legLeft.png', w: 82, h: 221, pivotX: 0.555, pivotY: 0.03 },
      legRight: { src: 'assets/custom/avatar/ninja/legRight.png', w: 110, h: 214, pivotX: 0.35, pivotY: 0.03 },
      armBack: { src: 'assets/custom/avatar/ninja/armBack.png', w: 89, h: 204, pivotX: 0.725, pivotY: 0.02, handX: 0.427, handY: 0.934 },
      armFront: { src: 'assets/custom/avatar/ninja/armFront.png', w: 89, h: 204, pivotX: 0.208, pivotY: 0.282, handX: 0.663, handY: 0.743 },
      weapon: { src: 'assets/custom/avatar/ninja/weapon.png', w: 215, h: 87, scale: 1.088 },
    },
  },
  santa: {
    id: 'santa',
    name: 'Santa Ops',
    baseScale: 0.1418,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/santa/head.png', w: 174, h: 156, pivotX: 0.62, pivotY: 0.97 },
      torso: { src: 'assets/custom/avatar/santa/torso.png', w: 149, h: 213, pivotX: 0.5, pivotY: 0.97, neckX: 0.5 },
      legLeft: { src: 'assets/custom/avatar/santa/legLeft.png', w: 85, h: 219, pivotX: 0.518, pivotY: 0.03 },
      legRight: { src: 'assets/custom/avatar/santa/legRight.png', w: 108, h: 208, pivotX: 0.35, pivotY: 0.03 },
      armBack: { src: 'assets/custom/avatar/santa/armBack.png', w: 86, h: 203, pivotX: 0.703, pivotY: 0.02, handX: 0.378, handY: 0.933 },
      armFront: { src: 'assets/custom/avatar/santa/armFront.png', w: 101, h: 197, pivotX: 0.158, pivotY: 0.178, handX: 0.762, handY: 0.744 },
      weapon: { src: 'assets/custom/avatar/santa/weapon.png', w: 235, h: 97, scale: 1.02 },
    },
  },
  pirate: {
    id: 'pirate',
    name: 'Pirate Captain',
    baseScale: 0.1393,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/pirate/head.png', w: 182, h: 158, pivotX: 0.5, pivotY: 0.97 },
      torso: { src: 'assets/custom/avatar/pirate/torso.png', w: 141, h: 212, pivotX: 0.5, pivotY: 0.97, neckX: 0.482 },
      legLeft: { src: 'assets/custom/avatar/pirate/legLeft.png', w: 89, h: 229, pivotX: 0.59, pivotY: 0.03 },
      legRight: { src: 'assets/custom/avatar/pirate/legRight.png', w: 111, h: 218, pivotX: 0.35, pivotY: 0.03 },
      armBack: { src: 'assets/custom/avatar/pirate/armBack.png', w: 90, h: 202, pivotX: 0.711, pivotY: 0.02, handX: 0.45, handY: 0.933 },
      armFront: { src: 'assets/custom/avatar/pirate/armFront.png', w: 118, h: 193, pivotX: 0.157, pivotY: 0.179, handX: 0.763, handY: 0.744 },
      weapon: { src: 'assets/custom/avatar/pirate/weapon.png', w: 236, h: 98, scale: 1.034 },
    },
  },
  india: {
    id: 'india',
    name: 'Tricolor Trooper',
    baseScale: 0.1387,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/india/head.png', w: 128, h: 153, pivotX: 0.559, pivotY: 0.97 },
      torso: { src: 'assets/custom/avatar/india/torso.png', w: 133, h: 224, pivotX: 0.545, pivotY: 0.97, neckX: 0.496 },
      legLeft: { src: 'assets/custom/avatar/india/legLeft.png', w: 85, h: 224, pivotX: 0.559, pivotY: 0.03 },
      legRight: { src: 'assets/custom/avatar/india/legRight.png', w: 109, h: 215, pivotX: 0.35, pivotY: 0.03 },
      armBack: { src: 'assets/custom/avatar/india/armBack.png', w: 83, h: 203, pivotX: 0.693, pivotY: 0.02, handX: 0.404, handY: 0.933 },
      armFront: { src: 'assets/custom/avatar/india/armFront.png', w: 128, h: 186, pivotX: 0.156, pivotY: 0.18, handX: 0.766, handY: 0.745 },
      weapon: { src: 'assets/custom/avatar/india/weapon.png', w: 237, h: 99, scale: 1.034 },
    },
  },
  wolf: {
    id: 'wolf',
    name: 'Wolf Pack',
    baseScale: 0.1515,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/wolf/head.png', w: 154, h: 169, pivotX: 0.506, pivotY: 0.97 },
      torso: { src: 'assets/custom/avatar/wolf/torso.png', w: 119, h: 194, pivotX: 0.534, pivotY: 0.97, neckX: 0.5 },
      legLeft: { src: 'assets/custom/avatar/wolf/legLeft.png', w: 77, h: 186, pivotX: 0.409, pivotY: 0.03 },
      legRight: { src: 'assets/custom/avatar/wolf/legRight.png', w: 104, h: 181, pivotX: 0.35, pivotY: 0.03 },
      armBack: { src: 'assets/custom/avatar/wolf/armBack.png', w: 76, h: 181, pivotX: 0.691, pivotY: 0.02, handX: 0.368, handY: 0.934 },
      armFront: { src: 'assets/custom/avatar/wolf/armFront.png', w: 105, h: 175, pivotX: 0.157, pivotY: 0.18, handX: 0.762, handY: 0.743 },
      weapon: { src: 'assets/custom/avatar/wolf/weapon.png', w: 228, h: 94, scale: 0.984 },
    },
  },
  tiger: {
    id: 'tiger',
    name: 'Tiger Stripe',
    baseScale: 0.1556,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/tiger/head.png', w: 154, h: 157, pivotX: 0.5, pivotY: 0.97 },
      torso: { src: 'assets/custom/avatar/tiger/torso.png', w: 123, h: 193, pivotX: 0.533, pivotY: 0.97, neckX: 0.504 },
      legLeft: { src: 'assets/custom/avatar/tiger/legLeft.png', w: 77, h: 185, pivotX: 0.429, pivotY: 0.03 },
      legRight: { src: 'assets/custom/avatar/tiger/legRight.png', w: 103, h: 178, pivotX: 0.35, pivotY: 0.03 },
      armBack: { src: 'assets/custom/avatar/tiger/armBack.png', w: 74, h: 179, pivotX: 0.689, pivotY: 0.02, handX: 0.392, handY: 0.933 },
      armFront: { src: 'assets/custom/avatar/tiger/armFront.png', w: 109, h: 168, pivotX: 0.156, pivotY: 0.179, handX: 0.761, handY: 0.744 },
      weapon: { src: 'assets/custom/avatar/tiger/weapon.png', w: 223, h: 88, scale: 0.98 },
    },
  },
  dino: {
    id: 'dino',
    name: 'Dino Trooper',
    baseScale: 0.1535,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/dino/head.png', w: 166, h: 173, pivotX: 0.503, pivotY: 0.97 },
      torso: { src: 'assets/custom/avatar/dino/torso.png', w: 128, h: 183, pivotX: 0.52, pivotY: 0.97, neckX: 0.496 },
      legLeft: { src: 'assets/custom/avatar/dino/legLeft.png', w: 77, h: 186, pivotX: 0.468, pivotY: 0.03 },
      legRight: { src: 'assets/custom/avatar/dino/legRight.png', w: 102, h: 181, pivotX: 0.35, pivotY: 0.03 },
      armBack: { src: 'assets/custom/avatar/dino/armBack.png', w: 75, h: 179, pivotX: 0.68, pivotY: 0.02, handX: 0.367, handY: 0.933 },
      armFront: { src: 'assets/custom/avatar/dino/armFront.png', w: 105, h: 170, pivotX: 0.157, pivotY: 0.179, handX: 0.762, handY: 0.744 },
      weapon: { src: 'assets/custom/avatar/dino/weapon.png', w: 223, h: 89, scale: 0.993 },
    },
  },
  panda: {
    id: 'panda',
    name: 'Panda Commando',
    baseScale: 0.1553,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/panda/head.png', w: 155, h: 156, pivotX: 0.539, pivotY: 0.97 },
      torso: { src: 'assets/custom/avatar/panda/torso.png', w: 128, h: 195, pivotX: 0.508, pivotY: 0.97, neckX: 0.484 },
      legLeft: { src: 'assets/custom/avatar/panda/legLeft.png', w: 75, h: 185, pivotX: 0.447, pivotY: 0.03 },
      legRight: { src: 'assets/custom/avatar/panda/legRight.png', w: 106, h: 180, pivotX: 0.35, pivotY: 0.03 },
      armBack: { src: 'assets/custom/avatar/panda/armBack.png', w: 105, h: 181, pivotX: 0.6, pivotY: 0.02, handX: 0.729, handY: 0.934 },
      armFront: { src: 'assets/custom/avatar/panda/armFront.png', w: 105, h: 181, pivotX: 0.167, pivotY: 0.188, handX: 0.762, handY: 0.754 },
      weapon: { src: 'assets/custom/avatar/panda/weapon.png', w: 228, h: 94, scale: 0.96 },
    },
  },
  zombie: {
    id: 'zombie',
    name: 'Zombie Grunt',
    baseScale: 0.1376,
    parts: {
      jetpack: { src: null, w: 64, h: 64 },
      head: { src: 'assets/custom/avatar/zombie/head.png', w: 133, h: 154, pivotX: 0.571, pivotY: 0.97 },
      torso: { src: 'assets/custom/avatar/zombie/torso.png', w: 147, h: 227, pivotX: 0.514, pivotY: 0.97, neckX: 0.493 },
      legLeft: { src: 'assets/custom/avatar/zombie/legLeft.png', w: 94, h: 225, pivotX: 0.574, pivotY: 0.03 },
      legRight: { src: 'assets/custom/avatar/zombie/legRight.png', w: 114, h: 218, pivotX: 0.35, pivotY: 0.03 },
      armBack: { src: 'assets/custom/avatar/zombie/armBack.png', w: 98, h: 217, pivotX: 0.724, pivotY: 0.02, handX: 0.352, handY: 0.933 },
      armFront: { src: 'assets/custom/avatar/zombie/armFront.png', w: 88, h: 103, pivotX: 0.159, pivotY: 0.184, handX: 0.773, handY: 0.748 },
      weapon: { src: 'assets/custom/avatar/zombie/weapon.png', w: 390, h: 152, scale: 0.634 },
    },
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

// Merge registry defaults, the skin's measured anchors and live overrides.
export function resolveSkinConfig(skinId, externalOverrides = null) {
  const skin = getAvatarSkin(skinId);
  if (!skin) return null;

  const skinOverrides = skin.overrides || {};
  const activeOverrides = {
    ...skinOverrides,
    ...externalOverrides,
    joints: { ...(skinOverrides.joints || {}), ...(externalOverrides?.joints || {}) },
    parts: { ...(skinOverrides.parts || {}), ...(externalOverrides?.parts || {}) },
  };

  const cfg = {
    ...skin,
    baseScale: skin.baseScale,
    joints: { ...DEFAULT_RIG_JOINTS },
    parts: {},
  };

  for (const key of AVATAR_PART_KEYS) {
    cfg.parts[key] = { ...PART_DEFAULTS[key], ...skin.parts[key] };
  }

  if (Number.isFinite(activeOverrides.baseScale)) {
    cfg.baseScale = skin.baseScale * activeOverrides.baseScale;
  }
  if (activeOverrides.joints) {
    cfg.joints = { ...cfg.joints, ...activeOverrides.joints };
  }
  if (activeOverrides.parts) {
    for (const key of AVATAR_PART_KEYS) {
      if (activeOverrides.parts[key]) {
        cfg.parts[key] = { ...cfg.parts[key], ...activeOverrides.parts[key] };
      }
    }
  }
  return cfg;
}

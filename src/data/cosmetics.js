// Cosmetic-only catalog. Nothing in here may change weapon or movement stats.
// Items are bought with coins earned from matches, missions and achievements.

export const COSMETIC_SLOTS = ['trail', 'weapon', 'nameColor', 'banner'];

export const DEFAULT_EQUIPPED = {
  trail: 'trail_standard',
  weapon: 'weapon_standard',
  nameColor: 'name_standard',
  banner: 'banner_standard',
};

export const COSMETICS = [
  // ----- Jetpack trails -----
  {
    id: 'trail_standard', slot: 'trail', name: 'Standard Thruster', rarity: 'common', price: 0,
    desc: 'The factory-issue orange exhaust.', color: '#ff7b1c', core: '#fff59e',
  },
  {
    id: 'trail_cryo', slot: 'trail', name: 'Cryo Thruster', rarity: 'rare', price: 180,
    desc: 'Freezing blue-white jet plume.', color: '#38bdf8', core: '#e0f7ff',
  },
  {
    id: 'trail_toxic', slot: 'trail', name: 'Toxic Plume', rarity: 'rare', price: 220,
    desc: 'Radioactive green burn trail.', color: '#4ade80', core: '#ecfccb',
  },
  {
    id: 'trail_gold', slot: 'trail', name: 'Golden Jet', rarity: 'epic', price: 320,
    desc: 'Pure gold exhaust for the top brass.', color: '#fbbf24', core: '#fffbeb',
  },

  // ----- Weapon skins (visual filter only) -----
  {
    id: 'weapon_standard', slot: 'weapon', name: 'Standard Issue', rarity: 'common', price: 0,
    desc: 'Original gunmetal finish.', filter: '',
  },
  {
    id: 'weapon_gold', slot: 'weapon', name: 'Gold Plate', rarity: 'epic', price: 400,
    desc: 'Polished gold weapon plating.', filter: 'sepia(0.9) saturate(2.1) hue-rotate(-12deg) brightness(1.08)',
  },
  {
    id: 'weapon_neon', slot: 'weapon', name: 'Neon Circuit', rarity: 'epic', price: 450,
    desc: 'Cyberpunk neon energy finish.', filter: 'hue-rotate(155deg) saturate(2.4) brightness(1.12)',
  },
  {
    id: 'weapon_crimson', slot: 'weapon', name: 'Crimson Ops', rarity: 'rare', price: 380,
    desc: 'Deep red special-operations paint.', filter: 'hue-rotate(320deg) saturate(1.7) brightness(0.98)',
  },

  // ----- Callsign colours -----
  {
    id: 'name_standard', slot: 'nameColor', name: 'Field White', rarity: 'common', price: 0,
    desc: 'Classic white callsign.', color: '#ffffff',
  },
  {
    id: 'name_gold', slot: 'nameColor', name: 'Golden Callsign', rarity: 'rare', price: 150,
    desc: 'Gold letters on every leaderboard.', color: '#fde047',
  },
  {
    id: 'name_cyan', slot: 'nameColor', name: 'Cyber Callsign', rarity: 'rare', price: 150,
    desc: 'Electric cyan name tag.', color: '#67e8f9',
  },
  {
    id: 'name_red', slot: 'nameColor', name: 'Crimson Callsign', rarity: 'rare', price: 150,
    desc: 'Blood-red name tag.', color: '#f87171',
  },

  // ----- Banners (home rank card + result MVP frame) -----
  {
    id: 'banner_standard', slot: 'banner', name: 'Olive Drab', rarity: 'common', price: 0,
    desc: 'Standard command deck finish.', from: 'rgba(35,42,36,0.92)', to: 'rgba(18,22,19,0.92)', accent: '#0e1116',
  },
  {
    id: 'banner_emerald', slot: 'banner', name: 'Emerald Ops', rarity: 'rare', price: 200,
    desc: 'Jungle-green command banner.', from: 'rgba(26,61,40,0.94)', to: 'rgba(10,26,18,0.94)', accent: '#4ade80',
  },
  {
    id: 'banner_sunset', slot: 'banner', name: 'Sunset Raid', rarity: 'epic', price: 260,
    desc: 'Amber-to-crimson raid banner.', from: 'rgba(80,40,16,0.94)', to: 'rgba(30,12,10,0.94)', accent: '#fb923c',
  },
  {
    id: 'banner_ice', slot: 'banner', name: 'Arctic Ghost', rarity: 'epic', price: 260,
    desc: 'Frozen blue ghost banner.', from: 'rgba(20,46,66,0.94)', to: 'rgba(8,18,30,0.94)', accent: '#67e8f9',
  },
];

export const COSMETIC_BY_ID = Object.fromEntries(COSMETICS.map((item) => [item.id, item]));

export function getCosmetic(id, slot) {
  const item = COSMETIC_BY_ID[id];
  if (!item || (slot && item.slot !== slot)) return null;
  return item;
}

export function equippedCosmetic(avatar, slot) {
  const equipped = avatar?.cosmetics || {};
  return getCosmetic(equipped[slot] || DEFAULT_EQUIPPED[slot], slot);
}

export function callsignColor(avatar, fallback = '#ffffff') {
  return equippedCosmetic(avatar, 'nameColor')?.color || fallback;
}

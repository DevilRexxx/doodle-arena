// Cosmetic-only catalog. Nothing in here may change weapon, movement or
// damage stats. Items are bought with coins earned from matches, missions and
// achievements; a few legendary items also require career milestones.

export const COSMETIC_SLOTS = ['outfit', 'trail', 'weapon', 'nameColor', 'banner', 'killEffect'];

export const DEFAULT_EQUIPPED = {
  outfit: 'outfit_standard',
  trail: 'trail_standard',
  weapon: 'weapon_standard',
  nameColor: 'name_standard',
  banner: 'banner_standard',
  killEffect: 'kill_standard',
};

export const RARITIES = ['common', 'rare', 'epic', 'legendary'];

export const COSMETICS = [
  // ================= FULL-BODY OUTFITS =================
  {
    id: 'outfit_standard', slot: 'outfit', name: 'Standard BDU', rarity: 'common', price: 0,
    desc: 'Your chosen dress-studio uniform.', suit: null, glow: null,
  },
  {
    id: 'outfit_shadow', slot: 'outfit', name: 'Shadow Ops', rarity: 'epic', price: 600,
    desc: 'Blacked-out armour with a red visor glow.',
    suit: { name: 'Shadow Ops', body: '#2a2f3a', dark: '#161a22', helmet: '#20252f', pants: '#1c2028', style: 'armor' },
    glow: '#ef4444',
  },
  {
    id: 'outfit_golden', slot: 'outfit', name: 'Golden Commander', rarity: 'legendary', price: 900,
    desc: 'Full gold plating and a royal aura.',
    suit: { name: 'Golden Commander', body: '#d4a017', dark: '#8a6508', helmet: '#b8860b', pants: '#6b4f08', style: 'armor' },
    glow: '#fbbf24',
  },
  {
    id: 'outfit_cyber', slot: 'outfit', name: 'Cyber Phantom', rarity: 'epic', price: 850,
    desc: 'Neon cyan circuits under dark armour.',
    suit: { name: 'Cyber Phantom', body: '#0f3b4a', dark: '#071f28', helmet: '#0e7490', pants: '#0b2a33', style: 'armor' },
    glow: '#22d3ee',
  },
  {
    id: 'outfit_inferno', slot: 'outfit', name: 'Inferno Trooper', rarity: 'epic', price: 800,
    desc: 'Charred armour with a burning ember aura.',
    suit: { name: 'Inferno Trooper', body: '#4a1c16', dark: '#2a0f0b', helmet: '#7f1d1d', pants: '#31100c', style: 'bdu' },
    glow: '#fb923c',
  },
  {
    id: 'outfit_frost', slot: 'outfit', name: 'Frost Monarch', rarity: 'epic', price: 800,
    desc: 'Frozen white armour wrapped in cold mist.',
    suit: { name: 'Frost Monarch', body: '#cfe8f5', dark: '#7aa7c7', helmet: '#a8d4ea', pants: '#8fb8d4', style: 'camo' },
    glow: '#67e8f9',
  },
  {
    id: 'outfit_jungle', slot: 'outfit', name: 'Jungle Ghost', rarity: 'rare', price: 550,
    desc: 'Deep-camo armour with a toxic-green aura.',
    suit: { name: 'Jungle Ghost', body: '#2f5d3a', dark: '#1b3a24', helmet: '#244a2d', pants: '#254c2e', style: 'camo' },
    glow: '#4ade80',
  },
  {
    id: 'outfit_warlord', slot: 'outfit', name: 'Warlord', rarity: 'legendary', price: 1200,
    desc: 'Blood-red command armour for true killers.',
    unlock: { type: 'kills', value: 500, label: '500 CAREER KILLS' },
    suit: { name: 'Warlord', body: '#5b1a1a', dark: '#2f0c0c', helmet: '#b91c1c', pants: '#3b0f0f', style: 'armor' },
    glow: '#ef4444',
  },
  {
    id: 'outfit_legend', slot: 'outfit', name: 'Legend Aura', rarity: 'legendary', price: 1500,
    desc: 'Radiant gold armour reserved for generals.',
    unlock: { type: 'rank', value: 'GENERAL', label: 'GENERAL RANK' },
    suit: { name: 'Legend Aura', body: '#eab308', dark: '#a16207', helmet: '#facc15', pants: '#854d0e', style: 'armor' },
    glow: '#fde047',
  },

  // ================= JETPACK TRAILS =================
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
  {
    id: 'trail_plasma', slot: 'trail', name: 'Purple Plasma', rarity: 'rare', price: 300,
    desc: 'Superheated violet plasma stream.', color: '#a855f7', core: '#f3e8ff',
  },
  {
    id: 'trail_electric', slot: 'trail', name: 'Electric Blue', rarity: 'rare', price: 280,
    desc: 'Crackling electric-blue thrust.', color: '#3b82f6', core: '#dbeafe',
  },
  {
    id: 'trail_blood', slot: 'trail', name: 'Blood Trail', rarity: 'epic', price: 350,
    desc: 'Crimson exhaust that stains the sky.', color: '#dc2626', core: '#fee2e2',
  },
  {
    id: 'trail_void', slot: 'trail', name: 'Void Black', rarity: 'epic', price: 450,
    desc: 'A dark-matter plume with violet sparks.', color: '#6d28d9', core: '#1e1b4b',
  },
  {
    id: 'trail_shamrock', slot: 'trail', name: 'Shamrock', rarity: 'rare', price: 250,
    desc: 'Lucky clover-green jet flame.', color: '#22c55e', core: '#dcfce7',
  },
  {
    id: 'trail_rainbow', slot: 'trail', name: 'Rainbow Trail', rarity: 'legendary', price: 500,
    desc: 'A jet plume that cycles every colour.', color: '#f472b6', core: '#ffffff', rainbow: true,
  },

  // ================= WEAPON SKINS (visual only) =================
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
  {
    id: 'weapon_platinum', slot: 'weapon', name: 'Platinum', rarity: 'epic', price: 420,
    desc: 'Bright mirror-polished platinum.', filter: 'grayscale(0.65) brightness(1.35) contrast(1.12)',
  },
  {
    id: 'weapon_obsidian', slot: 'weapon', name: 'Obsidian', rarity: 'epic', price: 420,
    desc: 'Black volcanic glass finish.', filter: 'grayscale(1) brightness(0.55) contrast(1.3)',
  },
  {
    id: 'weapon_toxic', slot: 'weapon', name: 'Toxic Waste', rarity: 'rare', price: 380,
    desc: 'Radioactive green hazard paint.', filter: 'hue-rotate(85deg) saturate(2.6) brightness(1.05)',
  },
  {
    id: 'weapon_digital', slot: 'weapon', name: 'Digital Camo', rarity: 'rare', price: 350,
    desc: 'Modern pixel-camo finish.', filter: 'hue-rotate(195deg) saturate(0.8) brightness(0.95)',
  },
  {
    id: 'weapon_bloodgold', slot: 'weapon', name: 'Blood & Gold', rarity: 'legendary', price: 500,
    desc: 'Royal gold with blood-red accents.', filter: 'sepia(0.55) saturate(2.4) hue-rotate(325deg) brightness(1.04)',
  },
  {
    id: 'weapon_rainbow', slot: 'weapon', name: 'Rainbow Riot', rarity: 'legendary', price: 600,
    desc: 'A shifting rainbow gun finish.', filter: 'hue-rotate(120deg) saturate(2.8) brightness(1.16)', rainbow: true,
  },

  // ================= CALLSIGN COLOURS =================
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
  {
    id: 'name_purple', slot: 'nameColor', name: 'Royal Purple', rarity: 'rare', price: 180,
    desc: 'Violet callsign for royalty.', color: '#c084fc',
  },
  {
    id: 'name_green', slot: 'nameColor', name: 'Toxic Green', rarity: 'rare', price: 180,
    desc: 'Acid-green callsign.', color: '#4ade80',
  },
  {
    id: 'name_orange', slot: 'nameColor', name: 'Blaze Orange', rarity: 'rare', price: 180,
    desc: 'High-visibility orange tag.', color: '#fb923c',
  },
  {
    id: 'name_rainbow', slot: 'nameColor', name: 'Rainbow Callsign', rarity: 'legendary', price: 400,
    desc: 'A callsign that cycles every colour.', color: '#f472b6', rainbow: true,
  },

  // ================= BANNERS =================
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
  {
    id: 'banner_bloodmoon', slot: 'banner', name: 'Blood Moon', rarity: 'epic', price: 350,
    desc: 'Crimson night-ops banner.', from: 'rgba(70,14,20,0.94)', to: 'rgba(20,6,10,0.94)', accent: '#ef4444',
  },
  {
    id: 'banner_toxic', slot: 'banner', name: 'Toxic Hazard', rarity: 'rare', price: 300,
    desc: 'Hazard-yellow and acid-green.', from: 'rgba(46,56,18,0.94)', to: 'rgba(14,20,8,0.94)', accent: '#a3e635',
  },
  {
    id: 'banner_champion', slot: 'banner', name: 'Champion', rarity: 'legendary', price: 700,
    desc: 'Proof of ten match victories.', unlock: { type: 'wins', value: 10, label: '10 MATCH WINS' },
    from: 'rgba(92,64,10,0.94)', to: 'rgba(30,20,4,0.94)', accent: '#fde047',
  },
  {
    id: 'banner_legend', slot: 'banner', name: 'Legend', rarity: 'legendary', price: 500,
    desc: 'A radiant banner for living legends.', animated: true,
    from: 'rgba(66,32,90,0.94)', to: 'rgba(16,10,34,0.94)', accent: '#c084fc',
  },
  {
    id: 'banner_founder', slot: 'banner', name: "Founder's Banner", rarity: 'legendary', price: 0,
    desc: 'One-time gift for founding players. Never sold again.', founderOnly: true,
    from: 'rgba(18,52,44,0.95)', to: 'rgba(6,18,16,0.95)', accent: '#2dd4bf',
  },

  // ================= KILL EFFECTS =================
  {
    id: 'kill_standard', slot: 'killEffect', name: 'Standard Burst', rarity: 'common', price: 0,
    desc: 'The default elimination burst.', color: '#ffae38', color2: '#fff8d6', style: 'burst', icon: '💥',
  },
  {
    id: 'kill_skull', slot: 'killEffect', name: 'Skull Burst', rarity: 'epic', price: 400,
    desc: 'Skulls erupt from every elimination.', color: '#e2e8f0', color2: '#0f172a', style: 'skull', icon: '💀',
  },
  {
    id: 'kill_lightning', slot: 'killEffect', name: 'Lightning Strike', rarity: 'epic', price: 450,
    desc: 'A violent blue lightning blast.', color: '#60a5fa', color2: '#e0f2fe', style: 'bolt', icon: '⚡',
  },
  {
    id: 'kill_flame', slot: 'killEffect', name: 'Flame Nova', rarity: 'legendary', price: 500,
    desc: 'A roaring ring of fire on every kill.', color: '#f97316', color2: '#fde047', style: 'flame', icon: '🔥',
  },
  {
    id: 'kill_frost', slot: 'killEffect', name: 'Frost Shatter', rarity: 'epic', price: 450,
    desc: 'Ice shards explode from the target.', color: '#7dd3fc', color2: '#ffffff', style: 'frost', icon: '❄',
  },
  {
    id: 'kill_toxic', slot: 'killEffect', name: 'Toxic Cloud', rarity: 'epic', price: 400,
    desc: 'A lingering green hazard cloud.', color: '#4ade80', color2: '#bbf7d0', style: 'toxic', icon: '☣',
  },
  {
    id: 'kill_star', slot: 'killEffect', name: 'Golden Star', rarity: 'legendary', price: 550,
    desc: 'A shower of golden stars on elimination.', color: '#fbbf24', color2: '#fffbeb', style: 'star', icon: '⭐',
  },
];

export const BUNDLES = [
  {
    id: 'bundle_inferno', name: 'Inferno Bundle', rarity: 'legendary', price: 1850,
    desc: 'Everything a fire trooper needs.',
    includes: ['outfit_inferno', 'trail_blood', 'weapon_crimson', 'kill_flame', 'name_red', 'banner_sunset'],
  },
  {
    id: 'bundle_frost', name: 'Frost Bundle', rarity: 'epic', price: 1750,
    desc: 'Freeze the arena in style.',
    includes: ['outfit_frost', 'trail_cryo', 'weapon_platinum', 'kill_frost', 'name_cyan', 'banner_ice'],
  },
  {
    id: 'bundle_golden', name: 'Golden Bundle', rarity: 'legendary', price: 2100,
    desc: 'The complete gold commander set.',
    includes: ['outfit_golden', 'trail_gold', 'weapon_gold', 'kill_star', 'name_gold', 'banner_legend'],
  },
  {
    id: 'bundle_rainbow', name: 'Rainbow Bundle', rarity: 'legendary', price: 1900,
    desc: 'Colour-shifting gear for the bold.',
    includes: ['trail_rainbow', 'weapon_rainbow', 'name_rainbow', 'kill_star', 'banner_legend'],
  },
];

export const COSMETIC_BY_ID = Object.fromEntries(COSMETICS.map((item) => [item.id, item]));
export const BUNDLE_BY_ID = Object.fromEntries(BUNDLES.map((item) => [item.id, item]));

export function getCosmetic(id, slot) {
  const item = COSMETIC_BY_ID[id];
  if (!item || (slot && item.slot !== slot)) return null;
  return item;
}

export function equippedCosmetic(avatar, slot) {
  const equipped = avatar?.cosmetics || {};
  return getCosmetic(equipped[slot] || DEFAULT_EQUIPPED[slot], slot);
}

export function callsignColor(avatar, fallback = '#ffffff', elapsed = 0) {
  const item = equippedCosmetic(avatar, 'nameColor');
  if (!item) return fallback;
  if (item.rainbow) {
    return `hsl(${Math.round((elapsed * 110) % 360)}, 100%, 66%)`;
  }
  return item.color || fallback;
}

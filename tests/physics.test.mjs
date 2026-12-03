import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { MAPS, TILE_POLYGONS, WEAPONS } from '../src/data/gameData.js';
import { AVATAR_SKIN_IDS, CLASSIC_CHARACTER_RENDERING } from '../src/config/avatarSkins.js';
import { computeAvatarLayout, drawAvatarRig, getAvatarRigConfig, getMuzzleWorld } from '../src/engine/avatarRig.js';
import {
  canSoldierStand,
  collideCirclePoly,
  findClearPoint,
  raycastMap,
  resolveSoldierMap,
} from '../src/engine/physics.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 1. Verify maps & tile polygons
assert.equal(MAPS.length, 10);
for (const map of MAPS) {
  assert.ok(map.width > 0 && map.height > 0, `${map.id} dimensions`);
  assert.equal(map.tiles.length, map.width * map.height, `${map.id} tile count`);
  assert.equal(map.fgMats.length, map.width * map.height, `${map.id} fgMats count`);
  assert.equal(map.bgTiles.length, map.width * map.height, `${map.id} bgTiles count`);
  assert.ok(map.spawns.length >= 4, `${map.id} spawns`);
  assert.ok(map.pickups.length >= 4, `${map.id} pickups`);
  for (const t of map.tiles) {
    if (t !== 0) {
      assert.ok(Array.isArray(TILE_POLYGONS[t]) && TILE_POLYGONS[t].length >= 3, `Invalid polygon type ${t} in ${map.id}`);
    }
  }
}

// 2. Verify weapons catalog
const requiredWeapons = ['uzi', 'tec9', 'deagle', 'magnum', 'ak47', 'm16', 'mp5', 'shotgun', 'm93ba', 'smaw', 'flame', 'phasr', 'sawgun', 'emp', 'machete', 'riot', 'fragnade', 'gasnade', 'proxynade', 'empnade'];
for (const id of requiredWeapons) {
  assert.ok(WEAPONS[id], `Missing weapon ${id}`);
  assert.ok(WEAPONS[id].name, `Missing name for ${id}`);
}

// 2a. Verify classic 2D characters stay enabled and ignore saved PNG rig choices
assert.equal(CLASSIC_CHARACTER_RENDERING, true);
assert.equal(drawAvatarRig(null, { skinId: AVATAR_SKIN_IDS[0] }), null,
  'Classic character mode bypasses the modular PNG renderer');
const classicMuzzle = getMuzzleWorld({
  x: 100,
  y: 200,
  aimAngle: 0,
  avatar: { rig: AVATAR_SKIN_IDS[0], useSkinWeapon: true },
});
assert.equal(classicMuzzle.handWorldX, 100, 'Classic avatar uses the vector weapon origin');
assert.equal(classicMuzzle.handWorldY, 198, 'Classic avatar keeps the vector weapon muzzle height');

// 2b. Verify support hands land on the grip for every avatar facing either way
for (const skinId of AVATAR_SKIN_IDS) {
  const cfg = getAvatarRigConfig(skinId);
  for (const aimAngle of [0, Math.PI]) {
    for (const useSkinWeapon of [false, true]) {
      const layout = computeAvatarLayout(cfg, { aimAngle, useSkinWeapon });
      const shoulderSpread = cfg.parts.torso.w * cfg.baseScale * cfg.joints.shoulderSpread;
      assert.ok(Math.abs(layout.parts.armFront.x) < shoulderSpread
        && Math.sign(layout.parts.armFront.x) === layout.facing,
      `${skinId} front shoulder overlaps the torso while facing ${layout.facing}`);
      assert.ok(Math.abs(layout.parts.armBack.x) < shoulderSpread * 0.5
        && Math.sign(layout.parts.armBack.x) === -layout.facing,
      `${skinId} back shoulder overlaps the torso while facing ${layout.facing}`);
      const weapon = layout.parts.weapon;
      const foregripX = useSkinWeapon
        ? ((cfg.parts.weapon.foregripX ?? 0.62) - cfg.parts.weapon.pivotX)
          * cfg.parts.weapon.w * cfg.baseScale * (cfg.parts.weapon.scale || 1)
        : 8.5;
      const foregripY = useSkinWeapon
        ? ((cfg.parts.weapon.foregripY ?? cfg.parts.weapon.pivotY) - cfg.parts.weapon.pivotY)
          * cfg.parts.weapon.h * cfg.baseScale * (cfg.parts.weapon.scale || 1) * layout.facing
        : 0;
      const gripX = weapon.x + foregripX * Math.cos(weapon.rotation) - foregripY * Math.sin(weapon.rotation);
      const gripY = weapon.y + foregripX * Math.sin(weapon.rotation) + foregripY * Math.cos(weapon.rotation);
      assert.ok(Math.hypot(layout.backHand.x - gripX, layout.backHand.y - gripY) < 0.1,
        `${skinId} support hand misses ${useSkinWeapon ? 'skin' : 'vector'} foregrip while facing ${layout.facing}`);
    }
  }
}

// 3. Verify circle vs polygon & raycast on Outpost
const outpost = MAPS[0];
const fullHit = collideCirclePoly(32, 32, 16, TILE_POLYGONS[1]);
assert.ok(fullHit && fullHit.depth >= 16, 'Circle inside full tile should collide');

const slopePoly = TILE_POLYGONS[6]; // triangle
const outsideSlope = collideCirclePoly(5, 58, 4, slopePoly);
assert.equal(outsideSlope, null, 'Bottom-left outside upper-right slope should not collide');

// Find a solid tile in Outpost and raycast into it
let solidTx = -1, solidTy = -1;
for (let ty = 1; ty < outpost.height; ty++) {
  for (let tx = 1; tx < outpost.width; tx++) {
    if (outpost.tiles[ty * outpost.width + tx] === 1 && outpost.tiles[(ty - 1) * outpost.width + tx] === 0) {
      solidTx = tx;
      solidTy = ty;
      break;
    }
  }
  if (solidTx !== -1) break;
}
assert.ok(solidTx !== -1, 'Should find exposed solid tile in Outpost');
const hit = raycastMap(outpost, solidTx * 64 + 32, solidTy * 64 - 20, solidTx * 64 + 32, solidTy * 64 + 32);
assert.ok(hit !== null, 'Raycast into solid tile should hit');
assert.ok(Math.abs(hit.y - solidTy * 64) < 1.5, 'Raycast hit should stop at top face');

// 4. Verify soldier landing & spawn clear point
const soldier = { x: solidTx * 64 + 32, y: solidTy * 64 - 36, vx: 0, vy: 0, crouching: false };
let grounded = false;
for (let i = 0; i < 20; i++) {
  soldier.vy += 1000 * 0.016;
  soldier.y += soldier.vy * 0.016;
  grounded = resolveSoldierMap(outpost, soldier);
}
assert.equal(grounded, true, 'Soldier falling onto tile should become grounded');

for (const map of MAPS) {
  for (const sp of map.spawns) {
    const clear = findClearPoint(map, sp.x, sp.y, 18);
    assert.ok(Number.isFinite(clear.x) && Number.isFinite(clear.y));
  }
}

// 5. Verify GameEngine simulation across all maps without DOM
globalThis.window = {
  innerWidth: 1280,
  innerHeight: 720,
};
const { GameEngine } = await import('../src/engine/game.js');
const mockRenderer = { viewW: 1280, viewH: 720, canvas: { clientWidth: 1280, clientHeight: 720 } };
let lastHud = null;
const sim = new GameEngine(mockRenderer, (h) => { lastHud = h; }, () => {});
for (const m of MAPS) {
  sim.startMatch({
    mapId: m.id,
    mode: m.id === 'survival' ? 'survival' : 'deathmatch',
    difficulty: 'veteran',
    botCount: 3,
    starterWeapon: 'uzi',
    playerName: 'Tester99',
    avatar: { skin: 'tan', suit: 'tuxedo', hat: 'ghost', hair: 'spiky', hairColor: 'blonde', eyewear: 'visor', beard: 'cigar', pack: 'nitro' },
  });
  assert.equal(sim.player.name, 'Tester99');
  sim.input.mouseDown = true;
  sim.input.wantGrenade = true;
  sim.input.wantMelee = true;
  for (let f = 0; f < 60; f++) {
    sim.step(1 / 60);
  }
  assert.ok(sim.soldiers.length >= 4, `${m.id} should have soldiers`);
  assert.ok(lastHud !== null, `${m.id} should emit HUD`);
}

// 5b. Verify Default Mod = ONLY Unlimited Ammo & Nitro ON (Bombs/God/etc OFF unless enabled in Private Mod Vault)
sim.startMatch({
  mapId: 'outpost',
  mode: 'deathmatch',
  difficulty: 'veteran',
  botCount: 2,
  starterWeapon: 'uzi',
  playerName: 'ModTest',
});
assert.equal(sim.mods.unlimitedAmmo, true);
assert.equal(sim.mods.unlimitedNitro, true);
assert.equal(sim.mods.unlimitedBombs, false);
const startAmmo = sim.player.weapons[0].ammo;
const startNades = sim.player.grenades.fragnade;
sim.input.mouseDown = true;
sim.input.keys.add('KeyW');
sim.input.wantGrenade = true;
for (let f = 0; f < 45; f++) sim.step(1 / 60);
assert.equal(sim.player.weapons[0].ammo, startAmmo, 'Default Unlimited Ammo keeps clip full');
assert.equal(sim.player.fuel, sim.player.maxFuel, 'Default Unlimited Nitro keeps fuel full');
assert.ok(sim.player.grenades.fragnade < startNades, 'Default Bombs are limited unless hidden Unlimited Bombs enabled');

sim.setMods({ unlimitedAmmo: false, unlimitedNitro: false, unlimitedBombs: true });
sim.input.wantGrenade = true;
for (let f = 0; f < 25; f++) sim.step(1 / 60);
assert.ok(sim.player.weapons[0].ammo < startAmmo, 'Classic Ammo decrements when mod is OFF');
assert.ok(sim.player.fuel < sim.player.maxFuel, 'Classic Nitro consumes fuel when mod is OFF');
assert.equal(sim.player.grenades.fragnade, startNades - 1, 'Hidden Unlimited Bombs preserves bomb count when ON');
sim.setMods({ unlimitedAmmo: true, unlimitedNitro: true, unlimitedBombs: false });

// 5c. Verify 120Hz fixed-timestep accumulator, renderAlpha, flight lean, and starburst explosion
sim.input.keys.add('KeyD');
sim.step(1 / 90);
assert.ok(sim.renderAlpha >= 0 && sim.renderAlpha <= 1, 'renderAlpha stays in [0, 1]');
sim.explode(sim.player.x + 80, sim.player.y, 120, 60, sim.player, 'fragnade');
assert.ok(sim.particles.some((pt) => pt.starburst), 'Explosion emits HDR starburst flare');

// 5d. Verify Hidden Mods (God HP, WallHack penetrate, LongRange, MagicBullet, AutoAim, Equip, Spoof, Zoom)
sim.setMods({ godMode: true, rapidFire: true, superSpeed: true, wallHack: true, longRange: true, magicBullet: true, autoAim: true, zoomBoost: 2 });
sim.player.hp = sim.player.maxHp;
sim.damageSoldier(sim.player, 80, sim.soldiers[1], 'ak47', 0);
assert.equal(sim.player.hp, sim.player.maxHp, 'God Mode prevents damage');
sim.equipCustomWeapon('m93ba');
assert.equal(sim.player.weapons[sim.player.activeSlot].id, 'm93ba', 'Hidden Mod weapon spawn works');
sim.impersonateSoldier('CloneGhost', { hat: 'ghost' });
assert.equal(sim.player.name, 'CloneGhost', 'Hidden Mod name & avatar spoof works');
// Verify AutoAim locks & WallHack beam shoots through tiles
const targetEnemy = sim.soldiers[1];
for (const other of sim.soldiers) if (!other.isPlayer && other !== targetEnemy) other.alive = false;
sim.player.alive = true;
sim.player.x = 300; sim.player.y = 200;
targetEnemy.alive = true;
targetEnemy.hp = 100;
targetEnemy.x = 580; targetEnemy.y = 200;
sim.input.mouseDown = true;
sim.step(1 / 60);
assert.ok(targetEnemy.hp < 100, 'Hidden AutoAim + WallHack M93BA hits enemy');
sim.input.mouseDown = false;
sim.setMods({ godMode: false, rapidFire: false, superSpeed: false, wallHack: false, longRange: false, magicBullet: false, autoAim: false, zoomBoost: 1 });
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
assert.equal(manifest.display, 'fullscreen');
assert.ok(fs.existsSync(path.join(root, 'icon-192.png')) && fs.existsSync(path.join(root, 'icon-512.png')));
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
new vm.Script(swSrc);
for (const m of swSrc.matchAll(/'\.\/([^']+)'/g)) {
  assert.ok(fs.existsSync(path.join(root, m[1])), `Missing precache asset ${m[1]}`);
}

// 5e. Verify tight-gap crouch, mid-air crouch, ceiling auto-crouch clearance & touch stick threshold
const tunnelMap = {
  width: 6,
  height: 5,
  tileSize: 64,
  gravityFactor: 1,
  tiles: [
    0, 0, 0, 0, 0, 0,
    0, 1, 1, 1, 1, 0, // ceiling bottom y = 128
    0, 0, 0, 0, 0, 0, // corridor y = 128..192
    1, 1, 1, 1, 1, 1, // floor top y = 192
    1, 1, 1, 1, 1, 1,
  ],
};
// Verify compact crouched capsule (30x22) fits inside a 36px vertical slot cleanly
assert.equal(collideCirclePoly(160, 177 - 4, 11, [{ x: 128, y: 128 }, { x: 192, y: 128 }, { x: 192, y: 156 }, { x: 128, y: 156 }]), null);
assert.equal(canSoldierStand(tunnelMap, { x: 160, y: 177, grounded: true }), true, '64px tunnel allows standing');
assert.equal(canSoldierStand(tunnelMap, { x: 160, y: 150, grounded: true }), false, 'Low overhead ceiling prevents standing prematurely inside tight gap');

// Check crouch & mid-air crouch & touch threshold in GameEngine
sim.startMatch({
  mapId: 'outpost',
  mode: 'deathmatch',
  difficulty: 'veteran',
  botCount: 1,
  starterWeapon: 'uzi',
  playerName: 'CrouchPro',
});
sim.setControlMode('touch');
sim.player.grounded = false;
sim.touch.left.active = true;
sim.touch.left.dx = 0.72;
sim.touch.left.dy = 0.38; // Pull stick down-right past 0.30 threshold while airborne
sim.step(1 / 60);
assert.equal(sim.player.crouching, true, 'Pulling left joystick down >0.30 crouches even in mid-air');
assert.ok(sim.player.vx > 0, 'Pulling left joystick down-right moves horizontally while crouching');
sim.touch.left.active = false;
sim.touch.left.dx = 0;
sim.touch.left.dy = 0;
sim.input.touchCrouch = true;
sim.step(1 / 60);
assert.equal(sim.player.crouching, true, 'Touch crouch toggle keeps soldier crouched');
sim.input.touchCrouch = false;

// 5f. Verify wider map weapon pickup (55px) + manual buffer + bot speed balance + PvP multiplayer snapshot sync
const gunPk = sim.pickups.find((p) => WEAPONS[p.itemId] && WEAPONS[p.itemId].category !== 'nade');
assert.ok(gunPk, 'Outpost must have a spawned firearm pickup');
gunPk.active = true;
gunPk.itemId = 'ak47';
sim.player.x = gunPk.x + 54;
sim.player.y = gunPk.y;
sim.player.vx = 0;
sim.player.vy = 0;
sim.input.wantPickup = true;
sim.step(1 / 60);
assert.equal(sim.player.weapons[sim.player.activeSlot].id, 'ak47', 'Player picks up map weapon cleanly within 64px via GET/[E]');

// Verify bot speed scale never exceeds player max speed
const { updateAIController } = await import('../src/engine/ai.js');
sim.difficulty = 'elite';
const botSoldier = sim.soldiers.find((s) => !s.isPlayer);
const botOut = updateAIController(botSoldier, 1 / 60, sim);
assert.ok(Math.abs(botOut.moveX) <= 0.93, 'Bot speed stays capped below full 1.0 player speed');

// Verify Online / LAN PvP Multiplayer setup (No Bots) & Snapshot Sync
const netMock = { sendSnapshot() {}, sendInput() {}, sendAudioCue() {} };
sim.startMultiplayerMatch({
  mapId: 'outpost',
  mode: 'deathmatch',
  players: [
    { peerId: 'host_1', name: 'HostAce' },
    { peerId: 'peer_2', name: 'LanBro' },
  ],
  starterWeapon: 'uzi',
  isHost: true,
  localPeerId: 'host_1',
  net: netMock,
});
assert.equal(sim.soldiers.length, 2, 'Multiplayer PvP room has only real players (no bots)');
assert.equal(sim.botCount, 0);
sim.setRemoteInput('peer_2', { moveX: 1, jet: false, crouch: false, aimAngle: 0.2, shoot: false });
for (let f = 0; f < 10; f++) sim.step(1 / 60);
const snap = sim.serializeSnapshot();
const clientSim = new GameEngine(mockRenderer, () => {}, () => {});
clientSim.startMultiplayerMatch({
  mapId: 'outpost',
  mode: 'deathmatch',
  players: [
    { peerId: 'host_1', name: 'HostAce' },
    { peerId: 'peer_2', name: 'LanBro' },
  ],
  starterWeapon: 'uzi',
  isHost: false,
  localPeerId: 'peer_2',
  net: netMock,
});
clientSim.applySnapshot(snap);
assert.equal(clientSim.soldiers.find((s) => s.peerId === 'peer_2').targetX, Math.round(sim.soldiers[1].x));

// 5g. Verify Expanded Free Sky (-480) & Abyss (+420) movement + Out-of-Bounds auto health drain & elimination + Zoom button fix
sim.startMatch({ mapId: 'outpost', mode: 'deathmatch', difficulty: 'veteran', botCount: 1, starterWeapon: 'uzi', playerName: 'SkyTest' });
const zUzi = sim.getZoomConfig('uzi');
assert.deepEqual(zUzi.labels, [1, 2, 3], 'SMG zoom-out is capped at 3x by weapon range');
assert.equal(zUzi.scales[0], 1, '1x keeps the normal camera scale');
assert.ok(Math.abs(zUzi.scales[2] - (1 - (2 / 3) * (2 / 5))) < 1e-3, 'SMG 3x only zooms out to ~0.73 scale');
assert.deepEqual(sim.getZoomConfig('shotgun').labels, [1, 2], 'Shotgun is capped at 2x zoom-out');
assert.deepEqual(sim.getZoomConfig('m93ba').labels, [1, 2, 3, 4, 5, 6], 'Sniper range allows the full 6x zoom-out');
assert.ok(Math.abs(sim.getZoomConfig('m93ba').scales[5] - 1 / 3) < 1e-3, '6x reaches one-third scale (the old 3x amount), not one-sixth');
sim.camera.zoomIdx = 0;
sim.camera.zoomDir = 1;
for (let z = 0; z < 2; z++) sim.cycleZoom();
assert.equal(sim.camera.zoomIdx, 2, 'Uzi reaches its 3x range cap');
sim.cycleZoom();
assert.equal(sim.camera.zoomIdx, 1, 'Zoom bounces back down at the weapon range cap');
sim.player.y = -260;
sim.player.hp = 100;
for (let f = 0; f < 15; f++) sim.step(1 / 60);
assert.equal(sim.player.outOfBounds, false, 'Within -480px sky zone stays safe');
sim.player.y = -680;
sim.player.vy = -80;
for (let f = 0; f < 24; f++) sim.step(1 / 60);
assert.ok(sim.player.y < -480, 'Player can fly freely above sky boundary without invisible wall clamp');
assert.equal(sim.player.outOfBounds, true);
assert.ok(sim.player.hp < 100, 'Being too high above arena drains HP');
sim.player.y = sim.map.height * sim.map.tileSize + 600;
sim.player.vy = 0;
sim.player.hp = 10;
for (let f = 0; f < 30; f++) sim.step(1 / 60);
assert.equal(sim.player.alive, false, 'Staying too far below/above arena eliminates soldier automatically');

// Verify no Mini Militia string remains in index.html
const idxHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert.ok(!/mini militia/i.test(idxHtml), 'index.html must not contain Mini Militia name');

// 6. Verify built dist/index.html parses cleanly in JS VM
const distHtml = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const scriptMatch = distHtml.match(/<script>([\s\S]*)<\/script>/);
assert.ok(scriptMatch, 'dist/index.html must contain inline script');
new vm.Script(scriptMatch[1]); // throws SyntaxError if invalid

console.log('ALL TESTS PASSED:', {
  maps: MAPS.length,
  weapons: Object.keys(WEAPONS).length,
  polygonTypes: Object.keys(TILE_POLYGONS).length,
  bundleKB: (Buffer.byteLength(distHtml) / 1024).toFixed(1),
});

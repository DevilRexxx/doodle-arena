globalThis.window = { devicePixelRatio: 1, addEventListener() {}, removeEventListener() {} };
globalThis.document = { addEventListener() {}, getElementById: () => null, createElement: () => ({ getContext: () => null }) };
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };

const { GameEngine } = await import('../src/engine/game.js');
const { MAPS } = await import('../src/data/gameData.js');

const renderer = { viewW: 960, viewH: 540, fgGrass: [] };
let hud = 0;
const game = new GameEngine(renderer, () => { hud++; }, () => {});
game.startMatch({
  mapId: 'outpost', mode: 'deathmatch', difficulty: 'veteran', botCount: 5,
  starterWeapon: 'ak47', avatar: { skin: 'tan', gender: 'male', suit: 'olive', hair: 'short', hat: 'none' },
  playerName: 'Tester', mods: {},
});

// Place a gun pickup next to the player to exercise the rewritten pickup flow.
const gun = game.pickups.find((p) => p.itemId !== 'healthpack') || game.pickups[0];
gun.active = true;
gun.x = game.player.x + 20;
gun.y = game.player.y;
game.player.weapons[0].reserve = 0;
game.player.weapons[0].ammo = 0;

for (let i = 0; i < 60 * 12; i++) {
  if (i === 30) game.input.wantPickup = true;
  game.step(1 / 60);
}
console.log('state', game.state, 'soldiers', game.soldiers.length, 'pickups', game.pickups.filter((p) => p.active).length, 'hud', hud);
console.log('player weapon', game.player.weapons[0].id, 'ammo', game.player.weapons[0].ammo, 'reserve', game.player.weapons[0].reserve);
console.log('nearPickup', game.player.nearPickup?.itemId ?? null);
console.log('projectiles', game.projectiles.length, 'particles', game.particles.length);

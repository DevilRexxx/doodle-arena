import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';

// Minimal DOM shim so the renderer's offscreen caches work under Node.
globalThis.document = { createElement: () => createCanvas(1, 1), getElementById: () => null };
globalThis.window = globalThis;

const { GameRenderer, drawCommandoFigure } = await import('../src/engine/renderer.js');
const { MAPS } = await import('../src/data/gameData.js');

const map = MAPS[Number(process.argv[2] ?? 0)] || MAPS[0];
const canvas = createCanvas(960, 540);
const r = new GameRenderer(canvas);
r.viewW = 960;
r.viewH = 540;
r.buildMapCache(map);

const clusters = r.fgGrass || [];
console.log('map', map.id, 'fg clusters', clusters.length);
const c0 = clusters[Math.floor(clusters.length * 0.5)] || { x: r.tileCache.width / 2, y: r.tileCache.height / 2 };

const g = canvas.getContext('2d');
const camX = c0.x;
const camY = c0.y;
const sx = Math.max(0, Math.min(r.tileCache.width - 960, camX - 480));
const sy = Math.max(0, Math.min(r.tileCache.height - 540, camY - 270));
g.drawImage(r.tileCache, sx, sy, 960, 540, 0, 0, 960, 540);

// A soldier standing in the grass to verify the foreground layer covers the legs.
g.save();
g.translate(c0.x - sx, c0.y - sy);
g.translate(0, -2);
g.scale(1.9, 1.9);
drawCommandoFigure(g, {
  x: 0, y: 0, aimAngle: -0.1, grounded: true, elapsed: 1.2,
  avatar: { skin: 'tan', gender: 'male', hair: 'short', hat: 'none', suit: 'olive', beard: 'stubble' },
  weaponId: 'ak47',
});
g.restore();

r.drawForegroundGrass(g, { player: null }, camX, camY, 480, 270);
writeFileSync(`/data/user/0/ai.antigem/files/usr/tmp/opencode/terrain-${map.id}.png`, canvas.toBuffer('image/png'));
console.log('ok');

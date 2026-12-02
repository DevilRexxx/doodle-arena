import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import { drawCommandoFigure } from '../src/engine/renderer.js';

const cells = [
  { label: 'MALE HERO FACE', avatar: { skin: 'peach', gender: 'male', hair: 'short', hat: 'none', suit: 'olive', beard: 'clean' }, zoom: 9 },
  { label: 'MALE STUBBLE', avatar: { skin: 'tan', gender: 'male', hair: 'fade', hat: 'none', suit: 'crimson', beard: 'stubble' }, zoom: 9 },
  { label: 'FEMALE', avatar: { skin: 'fair', gender: 'female', hair: 'ponytail', hat: 'none', suit: 'hoodie', beard: 'clean' }, zoom: 9 },
  { label: 'FEMALE BOB', avatar: { skin: 'brown', gender: 'female', hair: 'bob', hat: 'none', suit: 'leather', beard: 'clean' }, zoom: 9 },
];
const cw = 460, ch = 400;
const c = createCanvas(cw * 2, ch * 2);
const g = c.getContext('2d');
const bg = g.createLinearGradient(0, 0, 0, c.height);
bg.addColorStop(0, '#9fb7c4'); bg.addColorStop(1, '#5d7658');
g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
cells.forEach((it, i) => {
  const x = (i % 2) * cw, y = Math.floor(i / 2) * ch;
  g.save();
  g.beginPath(); g.rect(x, y, cw, ch); g.clip();
  g.translate(x + cw / 2, y + ch - 40);
  g.scale(it.zoom, it.zoom);
  drawCommandoFigure(g, { x: 0, y: 0, aimAngle: -0.03, grounded: true, elapsed: 1.2, avatar: it.avatar, weaponId: null });
  g.restore();
  g.fillStyle = '#0b1220'; g.font = 'bold 18px sans-serif'; g.textAlign = 'center';
  g.fillText(it.label, x + cw / 2, y + 28);
});
writeFileSync('/data/user/0/ai.antigem/files/usr/tmp/opencode/faces.png', c.toBuffer('image/png'));
console.log('ok');

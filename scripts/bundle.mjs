import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');
fs.mkdirSync(distDir, { recursive: true });

// Topological bundle of ES modules in src/ into a single self-contained dist/index.html
const moduleOrder = [
  'src/data/gameData.js',
  'src/data/cosmetics.js',
  'src/audio/sfx.js',
  'src/audio/voiceLines.js',
  'src/audio/voiceManifest.js',
  'src/audio/voice.js',
  'src/engine/physics.js',
  'src/engine/ai.js',
  'src/engine/weaponArt.js',
  'src/engine/aim.js',
  'src/engine/phaserEngine.js',
  'src/engine/renderer.js',
  'src/engine/game.js',
  'src/net/roomNet.js',
  'src/main.js',
];

function stripImportsExports(code) {
  return code
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*export\s+(?=const|let|var|function|class|async\s+function)/gm, '')
    .replace(/^\s*export\s+\{[^}]*\};?\s*$/gm, '');
}

const css = fs.readFileSync(path.join(root, 'src/style.css'), 'utf8');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const jsParts = moduleOrder.map((rel) => {
  const raw = fs.readFileSync(path.join(root, rel), 'utf8');
  return `// === ${rel} ===\n${stripImportsExports(raw)}`;
});

const bundledJs = `(() => {\n'use strict';\n${jsParts.join('\n\n')}\n})();`;

html = html
  .replace(/<link[^>]*href=["']src\/style\.css["'][^>]*>/i, `<style>\n${css}\n</style>`)
  .replace(/<script[^>]*src=["']src\/main\.js["'][^>]*><\/script>/i, `<script>\n${bundledJs}\n</script>`);

const outPath = path.join(distDir, 'index.html');
fs.writeFileSync(outPath, html, 'utf8');
console.log(`Built single-file bundle: ${outPath} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);

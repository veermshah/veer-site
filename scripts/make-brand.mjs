// Draws the Lumvar mark: the name in Spectral with its last letter over a round
// glass dish of red ink, as in the last shot of the film. ink-mark.json holds
// the pale threads: straight lines of ink wound up by one whirl in the water.
// Writes src/assets/lockup.json, src/assets/lockup-{light,dark}.svg,
// public/favicon.svg and public/apple-touch-icon.png.
// Run: node scripts/make-brand.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import opentype from 'opentype.js';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const ink = JSON.parse(readFileSync(join(root, 'scripts/ink-mark.json'), 'utf8'));
const file = readFileSync(require.resolve('@fontsource/spectral/files/spectral-latin-400-normal.woff'));
const font = opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));

const n = (v) => (Math.round(v * 10) / 10).toString();
const outline = (path) =>
	path.commands
		.map((c) => {
			if (c.type === 'M' || c.type === 'L') return `${c.type}${n(c.x)} ${n(c.y)}`;
			if (c.type === 'Q') return `Q${n(c.x1)} ${n(c.y1)} ${n(c.x)} ${n(c.y)}`;
			if (c.type === 'C') return `C${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)} ${n(c.x)} ${n(c.y)}`;
			return 'Z';
		})
		.join('');

// The name, 100 units to the em, baseline at y = 0.
const SIZE = 100;
const scale = SIZE / font.unitsPerEm;
let pen = 0;
let prev = null;
let word = '';
let rAt = 0;
for (const ch of 'Lumvar') {
	const glyph = font.charToGlyph(ch);
	const kern = prev ? font.getKerningValue(prev, glyph) : 0;
	if (Number.isFinite(kern)) pen += kern * scale;
	rAt = pen;
	word += outline(glyph.getPath(pen, 0, SIZE));
	pen += glyph.advanceWidth * scale;
	prev = glyph;
}

/** The dish: `detail` picks the fine or the small ink outline. */
const dish = (cx, cy, r, detail, dark = false) => {
	const k = n(r * 0.0086 * 100) / 100;
	return `<g transform="translate(${n(cx)} ${n(cy)})"><circle r="${n(r)}" fill="${dark ? '#2a2c2e' : '#fbfcfc'}"/><g transform="scale(${k})"><circle r="97" fill="#c0102b"/><path d="${ink[detail]}" fill="#ea8494" fill-rule="evenodd"/></g><circle r="${n(r * 0.93)}" fill="none" stroke="${dark ? '#6d7674' : '#aeb7b4'}" stroke-width="${n(r * 0.1)}"/><path d="M${n(-r * 0.93 * 0.94)} ${n(-r * 0.93 * 0.34)}A${n(r * 0.93)} ${n(r * 0.93)} 0 0 1 ${n(-r * 0.93 * 0.2)} ${n(-r * 0.93 * 0.98)}" fill="none" stroke="#fff" stroke-width="${n(r * 0.075)}" stroke-linecap="round"/></g>`;
};

const R = 46;
const cx = rAt + 45;
const cy = -31;
const box = [-2, cy - R - 2, cx + R + 4, 2 * R + 4].map((v) => Math.round(v));
const lockup = (dark, color) => `${dish(cx, cy, R, 'fine', dark)}<path d="${word}" fill="${color}"/>`;

writeFileSync(join(root, 'src/assets/lockup.json'), JSON.stringify({ viewBox: box.join(' '), width: box[2], height: box[3], light: dish(cx, cy, R, 'small'), dark: dish(cx, cy, R, 'small', true), word }, null, '\t') + '\n');
for (const [name, dark, color] of [['light', false, '#1b1b1d'], ['dark', true, '#eceeed']]) {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" width="${box[2]}" height="${box[3]}" role="img" aria-label="Lumvar">${lockup(dark, color)}</svg>\n`;
	writeFileSync(join(root, `src/assets/lockup-${name}.svg`), svg);
}

const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Lumvar">${dish(32, 32, 31, 'small')}</svg>\n`;
writeFileSync(join(root, 'public/favicon.svg'), icon);

const touch = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" width="180" height="180"><rect width="180" height="180" fill="#f2f4f3"/><ellipse cx="96" cy="98" rx="70" ry="69" fill="#c5ccc9"/>${dish(90, 90, 70, 'fine')}</svg>`;
await sharp(Buffer.from(touch)).png().toFile(join(root, 'public/apple-touch-icon.png'));
console.log('wrote the lockups, favicon and touch icon');

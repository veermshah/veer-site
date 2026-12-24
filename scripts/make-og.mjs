// Renders public/og.png (1200x630 share image) and brand/readme-header.png from
// the same paper, ink and glass as the home page. Text is converted to SVG paths
// with opentype.js, so the output does not depend on fonts installed on the
// machine. Run: node scripts/make-og.mjs (after scripts/make-brand.mjs)
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import opentype from 'opentype.js';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const load = (w) => {
	const buf = readFileSync(require.resolve(`@fontsource/spectral/files/spectral-latin-${w}-normal.woff`));
	return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
};
const regular = load(400);
const medium = load(500);

// opentype.js's own toPathData can print NaN for some coordinates, so format here.
const n = (v) => (Math.round(v * 100) / 100).toString();
const pathData = (path) =>
	path.commands
		.map((c) => {
			if (c.type === 'M' || c.type === 'L') return `${c.type}${n(c.x)} ${n(c.y)}`;
			if (c.type === 'Q') return `Q${n(c.x1)} ${n(c.y1)} ${n(c.x)} ${n(c.y)}`;
			if (c.type === 'C') return `C${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)} ${n(c.x)} ${n(c.y)}`;
			return 'Z';
		})
		.join('');

// Lay out glyphs by hand (with kerning) so no OpenType substitution runs.
const layout = (font, str, x, y, size, tracking = 0) => {
	const scale = size / font.unitsPerEm;
	const parts = [];
	let prev = null;
	let pen = x;
	for (const ch of str) {
		const glyph = font.charToGlyph(ch);
		const kern = prev ? font.getKerningValue(prev, glyph) : 0;
		if (Number.isFinite(kern)) pen += kern * scale;
		parts.push(pathData(glyph.getPath(pen, y, size)));
		pen += glyph.advanceWidth * scale + tracking;
		prev = glyph;
	}
	return { d: parts.join(''), width: pen - x };
};
const text = (font, str, x, y, size, fill, tracking = 0) =>
	`<path d="${layout(font, str, x, y, size, tracking).d}" fill="${fill}"/>`;
const width = (font, str, size, tracking = 0) => layout(font, str, 0, 0, size, tracking).width;

const ink = (name) => join(root, 'public/ink', name);
const PRINT = '#1b1b1d';
const QUIET = '#3b3e41';

/** Paper with the light of the water on it, then the dish of ink, then `paths` in print. */
async function render(out, W, H, dish, extra, paths) {
	const inkSize = Math.round(dish.size * 0.8594);
	// Fade the shadow out before the edge of the picture.
	const fade = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${dish.size}" height="${dish.size}"><radialGradient id="f"><stop offset=".88"/><stop offset="1" stop-opacity="0"/></radialGradient><rect width="100%" height="100%" fill="url(#f)"/></svg>`);
	const ring = await sharp(ink('ring.webp')).resize(dish.size).composite([{ input: fade, blend: 'dest-in' }]).png().toBuffer();
	const swirl = await sharp(ink('ring-still.webp')).resize(inkSize).png().toBuffer();
	const inset = Math.round((dish.size - inkSize) / 2);
	/** A tile repeated over the whole canvas. */
	const cover = async (name, size) => {
		const input = await sharp(ink(name)).resize(size).extract({ left: 0, top: 0, width: Math.min(size, W), height: Math.min(size, H) }).png().toBuffer();
		return { input, tile: true, gravity: 'northwest' };
	};
	const words = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${paths}</svg>`;
	await sharp({ create: { width: W, height: H, channels: 3, background: '#f2f4f3' } })
		.composite([
			await cover('paper.webp', 768),
			await cover('light.webp', 900),
			{ input: swirl, left: dish.x + inset, top: dish.y + inset, blend: 'multiply' },
			{ input: ring, left: dish.x, top: dish.y },
			...extra,
			{ input: Buffer.from(words) },
		])
		.png({ compressionLevel: 9, palette: true, quality: 92 })
		.toFile(join(root, out));
	console.log('wrote', out);
}

// Share image: the headline of the home page.
{
	const size = 104;
	const x = 70;
	const base = 212;
	const headline = await sharp(ink('headline.webp')).resize(Math.round(size * 8)).png().toBuffer();
	const tagline = ['A programming language that checks', 'AI agents before they run.'];
	await render(
		'public/og.png', 1200, 630, { size: 560, x: 712, y: 118 },
		[{ input: headline, left: Math.round(x - size * 0.17), top: Math.round(base - size * 0.95) }],
		text(medium, 'is a compile error.', x, base + 108, size, PRINT, -2) +
			tagline.map((t, i) => text(regular, t, x, 446 + i * 42, 34, QUIET)).join('') +
			text(regular, 'Lumvar', x, 566, 50, PRINT),
	);
}

// README header: the film's last shot.
{
	mkdirSync(join(root, 'brand'), { recursive: true });
	const size = 250;
	const x = 110;
	const rAt = x + width(regular, 'Lumva', size);
	const dish = 440;
	await render(
		'brand/readme-header.png', 1600, 560, { size: dish, x: Math.round(rAt + size * 0.66 - dish / 2), y: Math.round(300 - size * 0.31 - dish / 2) },
		[],
		text(regular, 'Lumvar', x, 300, size, PRINT) + text(regular, 'A programming language that checks AI agents before they run.', x + 8, 476, 50, QUIET),
	);
}

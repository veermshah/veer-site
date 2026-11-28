// Renders public/og.png (1200x630 share image) and public/apple-touch-icon.png.
// Text is converted to SVG paths with opentype.js, so the output does not depend
// on fonts installed on the machine. Run: node scripts/make-og.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import opentype from 'opentype.js';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const fontFile = (w) =>
	require.resolve(`@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-${w}-normal.woff`);
const load = (w) => {
	const buf = readFileSync(fontFile(w));
	return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
};
const bold = load(800);
const medium = load(500);
const semi = load(600);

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

const W = 1200;
const H = 630;
const pad = 80;
const logo = (x, y, s) => `
  <g transform="translate(${x} ${y}) scale(${s / 64})">
    <rect width="64" height="64" rx="16" fill="#5B3CC4"/>
    <circle cx="42.5" cy="21.5" r="10" fill="#B9A4FF" fill-opacity=".45"/>
    <circle cx="42.5" cy="21.5" r="5.5" fill="#fff"/>
    <path d="M21 15v30h23" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  </g>`;

const errLabel = 'error[L0400]';
const errText = 'untrusted data reaches a trusted position';
const errSize = 30;
const errLabelW = width(semi, errLabel, errSize);

const tagline = 'A programming language for LLM agents, with safety and cost proven up front.';
for (const [font, str, size] of [[medium, tagline, 27], [bold, 'is a compile error.', 104]]) {
	if (width(font, str, size) > W - 2 * pad) throw new Error(`text too wide for the share image: ${str}`);
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <radialGradient id="glow" cx="0.85" cy="0.1" r="0.7">
      <stop offset="0" stop-color="#B9A4FF" stop-opacity="0.34"/>
      <stop offset="1" stop-color="#B9A4FF" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="#17132E"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  ${logo(pad, 70, 64)}
  ${text(bold, 'Lumvar', pad + 84, 120, 46, '#EEEAFB', -0.5)}
  ${text(bold, 'Prompt injection', pad, 285, 104, '#EEEAFB', -3)}
  ${text(bold, 'is a compile error.', pad, 392, 104, '#EEEAFB', -3)}
  <rect x="${pad}" y="452" width="${errLabelW + 36}" height="52" rx="10" fill="#FF6F8E" fill-opacity="0.14"/>
  ${text(semi, errLabel, pad + 18, 488, errSize, '#FF6F8E')}
  ${text(medium, errText, pad + errLabelW + 56, 488, errSize, '#AAA3CA')}
  ${text(medium, tagline, pad, 570, 27, '#AAA3CA')}
</svg>`;

await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(join(root, 'public/og.png'));

const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180">
  <rect width="180" height="180" fill="#5B3CC4"/>
  ${logo(18, 18, 144)}
</svg>`;
await sharp(Buffer.from(icon)).png().toFile(join(root, 'public/apple-touch-icon.png'));
writeFileSync(join(root, 'public/.og-source.svg'), svg);
console.log('wrote public/og.png and public/apple-touch-icon.png');

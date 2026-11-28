// A small build-time highlighter for Lumvar. It emits spans with classes that
// the site stylesheet colors, so both themes work without inline colors.

const KEYWORDS =
	'model|prefix|schema|fn|let|return|if|else|for|in|tool|open|gen|fork|splice|speculate|commit|rollback|drop|max|as|at|with|const|choice|json|endorse|declassify';
const TOKEN = new RegExp(
	`(\\/\\/[^\\n]*)|("(?:\\\\.|[^"\\\\])*")|(@[a-z_]+)|(#\\[[a-z_]+\\])|\\b(${KEYWORDS})\\b|\\b(\\d+(?:\\.\\d+)?(?:GiB|MiB|KiB|bits)?)\\b`,
	'g',
);

export function escapeHtml(s: string): string {
	return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function tokenize(src: string): string {
	let out = '';
	let last = 0;
	for (const m of src.matchAll(TOKEN)) {
		const i = m.index ?? 0;
		out += escapeHtml(src.slice(last, i));
		const cls = m[1] ? 'c' : m[2] ? 's' : m[3] || m[4] ? 'a' : m[5] ? 'k' : 'n';
		out += `<span class="tok-${cls}">${escapeHtml(m[0])}</span>`;
		last = i + m[0].length;
	}
	return out + escapeHtml(src.slice(last));
}

export interface Mark {
	/** 1-based line number */
	line: number;
	/** exact text on that line to wrap */
	text: string;
	/** class for the <mark> element */
	cls: string;
	/** optional accessible description appended after the mark */
	note?: string;
}

/** Highlight a Lumvar program; `marks` wraps exact substrings on given lines. */
export function highlightLumvar(src: string, marks: Mark[] = []): string {
	return src
		.replace(/\n$/, '')
		.split('\n')
		.map((line, idx) => {
			const n = idx + 1;
			const lineMarks = marks.filter((m) => m.line === n);
			if (lineMarks.length === 0) return tokenize(line);
			let html = '';
			let rest = line;
			for (const m of lineMarks) {
				const at = rest.indexOf(m.text);
				if (at < 0) throw new Error(`highlight mark not found on line ${n}: ${m.text}`);
				html += tokenize(rest.slice(0, at));
				html += `<mark class="${m.cls}">${tokenize(m.text)}</mark>`;
				if (m.note) html += `<span class="sr-only"> (${escapeHtml(m.note)})</span>`;
				rest = rest.slice(at + m.text.length);
			}
			return html + tokenize(rest);
		})
		.join('\n');
}

/** Color real compiler output: errors, carets, labels, check marks. */
export function formatOutput(text: string): string {
	return text
		.replace(/\n$/, '')
		.split('\n')
		.map((raw) => {
			let line = escapeHtml(raw);
			line = line.replace(/^(error\[[A-Z]\d{4}\])/, '<span class="out-err">$1</span>');
			line = line.replace(/^(warning\[[A-Z]\d{4}\])/, '<span class="out-taint">$1</span>');
			line = line.replace(/^(\d+ error\(s\))$/, '<span class="out-err">$1</span>');
			line = line.replace(/^(ok:)/, '<span class="out-ok">$1</span>');
			line = line.replace(/(\^+)( untrusted data enters here| secret data enters here)?/, (_m, c, t) =>
				t ? `<span class="out-taint">${c}${t}</span>` : `<span class="out-err">${c}</span>`,
			);
			line = line.replace(/(✓)/g, '<span class="out-ok">$1</span>');
			line = line.replace(/(✗)/g, '<span class="out-err">$1</span>');
			line = line.replace(/^(\s+= (?:note|help):)/, '<span class="out-dim">$1</span>');
			line = line.replace(/^(\$ .*)$/, '<span class="out-dim">$1</span>');
			line = line.replace(/^(\s+… .*)$/, '<span class="out-dim out-trim">$1</span>');
			return line;
		})
		.join('\n');
}

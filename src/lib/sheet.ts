// Code set on the page the way the film sets it: every row has a line number, a
// baseline and a first column, in units of the code size. Words the ink reaches
// are written as {{seconds|word}} and turn red at that moment of the ink film.
import { escapeHtml } from './highlight';

export interface Row {
	n?: number;
	y: number;
	col?: number;
	text: string;
}

const plain = (t: string) => t.replace(/\{\{[^|]*\|(.*?)\}\}/g, '$1');

export function rowHtml(text: string): string {
	return text
		.split(/(\{\{.*?\}\})/)
		.map((part) => {
			const m = /^\{\{(u?)([\d.]+)\|(.*)\}\}$/.exec(part);
			if (!m) return escapeHtml(part);
			return `<span class="${m[1] ? 'rule' : 'red'}" data-at="${m[2]}">${escapeHtml(m[3])}</span>`;
		})
		.join('');
}

/** Fails the build if the rows are not the program, character for character (spaces aside). */
export function assertRows(rows: Row[], source: string, from: number, to: number) {
	const squash = (s: string) => s.replace(/\s+/g, '');
	const want = squash(source.split('\n').slice(from - 1, to).join(''));
	const got = squash(rows.map((r) => plain(r.text)).join(''));
	if (want !== got) throw new Error(`the page shows code that is not in the program:\n${got}\n${want}`);
}

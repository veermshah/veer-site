// Runs the ink films. Each [data-sheet] waits for its cue, plays the film that
// fits the screen, and switches on [data-at] parts as the ink reaches them.
// With reduced motion, or if a film cannot play, the finished picture shows.

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 47.99rem)');

class Sheet {
	private frame = 0;
	private over = 0;
	private watch = 0;
	started = false;
	onend: (() => void) | null = null;

	constructor(readonly el: HTMLElement) {
		el.classList.add('waiting');
		el.querySelector('[data-again]')?.addEventListener('click', () => this.play());
		// Turning a phone or resizing swaps the layout; show the finished sheet in the new one.
		small.addEventListener('change', () => this.started && this.finish());
	}
	private get layout() {
		return this.el.querySelector<HTMLElement>(`[data-layout="${small.matches ? 'phone' : 'wide'}"]`) ?? this.el;
	}
	private get video() {
		return this.layout.querySelector('video');
	}
	private cue(t: number) {
		this.el.querySelectorAll<HTMLElement>('[data-at]').forEach((x) => x.classList.toggle('on', Number(x.dataset.at) <= t));
	}
	/** Fetch the film before it is needed. */
	load() {
		const v = this.video;
		if (v && !v.src) {
			v.src = v.dataset.src ?? '';
			v.preload = 'auto';
			v.load();
		}
	}
	play() {
		if (still()) return this.finish();
		this.load();
		const v = this.video;
		if (!v) return this.finish();
		cancelAnimationFrame(this.frame);
		clearTimeout(this.watch);
		this.started = true;
		this.over = 0;
		this.cue(-1);
		this.el.classList.remove('waiting', 'done', 'over', 'lifted');
		v.currentTime = 0;
		v.playbackRate = Number(this.el.dataset.rate) || 1;
		const step = (now: number) => {
			if (v.currentTime > 0) this.el.classList.add('playing');
			if (v.ended && !this.over) {
				this.over = now;
				this.el.classList.add('over');
			}
			const t = v.currentTime + (this.over ? (now - this.over) / 1000 : 0);
			this.cue(t);
			if (this.over && now - this.over > 900) return this.end();
			this.frame = requestAnimationFrame(step);
		};
		v.play().then(() => (this.frame = requestAnimationFrame(step)), () => this.finish());
		// A film that never starts must not leave the story untold.
		this.watch = window.setTimeout(() => v.currentTime === 0 && this.finish(), 5000);
	}
	private end() {
		cancelAnimationFrame(this.frame);
		clearTimeout(this.watch);
		this.cue(1e9);
		this.el.classList.add('done');
		this.onend?.();
	}
	/** The last picture, without the film. */
	finish() {
		this.started = true;
		this.el.classList.remove('waiting', 'playing', 'over', 'lifted');
		this.video?.pause();
		this.end();
	}
}

/** Calls back once, when enough of the element is on screen. */
function seen(el: Element, share: number, then: () => void, margin = '0px') {
	const io = new IntersectionObserver((entries) => {
		if (!entries.some((e) => e.isIntersecting)) return;
		io.disconnect();
		then();
	}, { threshold: share, rootMargin: margin });
	io.observe(el);
}

export function initStory() {
	const sheets = new Map([...document.querySelectorAll<HTMLElement>('[data-sheet]')].map((el) => [el.dataset.sheet, new Sheet(el)]));
	const email = sheets.get('email'), path = sheets.get('path'), dish = sheets.get('dish');
	for (const s of sheets.values()) {
		if (still()) s.finish();
		else seen(s.el, 0, () => s.load(), '900px');
	}
	if (still()) return;
	if (email) seen(email.el, 0.55, () => email.play());
	if (dish) seen(dish.el, 0.5, () => dish.play());

	// The drop: once the email has run together into one bead, it travels down the
	// page with the reader and lands on read_email, which starts the next film.
	const story = document.querySelector<HTMLElement>('[data-story]');
	const bead = story?.querySelector<HTMLElement>('[data-bead]');
	const from = story?.querySelector<HTMLElement>('[data-bead-from]');
	if (!path) return;
	if (!story || !bead || !from) return seen(path.el, 0.4, () => path.play());

	let landed = false, ready = false, frame = 0, pull = 0;
	// Someone who stops scrolling with the program in view should not have to nudge the drop home.
	seen(path.el, 0.8, () => {
		const t0 = performance.now();
		const fall = (now: number) => {
			pull = Math.min(1, (now - t0) / 900) ** 2;
			place();
			if (!landed) requestAnimationFrame(fall);
		};
		requestAnimationFrame(fall);
	});
	if (email) email.onend = () => ((ready = true), ask());
	email?.el.querySelector('[data-again]')?.addEventListener('click', () => {
		// Let the drop fall again too.
		ready = landed = false;
		bead.classList.remove('landed', 'on');
	});
	const place = () => {
		frame = 0;
		if (landed) return;
		const to = [...story.querySelectorAll<HTMLElement>('[data-bead-to]')].find((x) => x.offsetParent);
		if (!to) return;
		const s = story.getBoundingClientRect(), a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
		const mid = innerHeight * 0.62;
		const scrolled = Math.max(0, Math.min(1, (mid - a.top) / (b.top - a.top)));
		const p = scrolled + (1 - scrolled) * pull;
		const size = from.offsetWidth;
		const lift = Math.sin(Math.PI * Math.min(1, p));
		const x = a.left + (b.left - a.left) * p * p * (3 - 2 * p) + (size / 2) * (1 - p) - s.left;
		const y = a.top + (b.top - a.top) * p + (size / 2) * (1 - p) - s.top;
		bead.style.width = `${size}px`;
		bead.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${1 + 0.9 * lift})`;
		bead.style.setProperty('--lift', lift.toFixed(3));
		const on = ready || p > 0.12;
		bead.classList.toggle('on', on);
		email?.el.classList.toggle('lifted', on && email.el.classList.contains('playing') && ready);
		if (p >= 1) {
			landed = true;
			bead.classList.add('landed');
			path.play();
		}
	};
	const ask = () => (frame ||= requestAnimationFrame(place));
	addEventListener('scroll', ask, { passive: true });
	addEventListener('resize', ask);
	ask();
}

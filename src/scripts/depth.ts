// Depth: the paper lies deepest, the light on the water moves over it, and parts
// marked [data-depth] float a little above the page. Scrolling and the pointer
// both move the eye. Transforms only, so nothing is laid out again.

export function initDepth() {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	const paper = document.querySelector<HTMLElement>('.tray .sheet-paper');
	const lights = [...document.querySelectorAll<HTMLElement>('.tray .light')];
	const floats = [...document.querySelectorAll<HTMLElement>('[data-depth]')].map((el) => ({ el, depth: Number(el.dataset.depth), turn: Number(el.dataset.turn ?? 0) }));
	const fine = matchMedia('(pointer: fine)').matches;
	let mx = 0, my = 0, x = 0, y = 0, frame = 0, last = 0, drift = 0, rest = 0;

	const wrap = (v: number, tile: number) => ((v % tile) + tile) % tile;
	const draw = (now: number) => {
		frame = 0;
		const dt = Math.min(0.05, (now - last) / 1000 || 0);
		last = now;
		x += (mx - x) * Math.min(1, dt * 5);
		y += (my - y) * Math.min(1, dt * 5);
		drift += dt;
		const s = scrollY;
		if (paper) paper.style.transform = `translate3d(${-x * 8}px, ${wrap(-s - y * 8, 768)}px, 0)`;
		if (lights[0]) lights[0].style.transform = `translate3d(${wrap(drift * 7 - x * 22, 640)}px, ${wrap(-s * 0.72 + drift * 4 - y * 22, 640)}px, 0)`;
		if (lights[1]) lights[1].style.transform = `translate3d(${wrap(-drift * 9 - x * 34, 1010)}px, ${wrap(-s * 0.55 + drift * 6 - y * 34, 1010)}px, 0)`;
		for (const f of floats) {
			const b = f.el.parentElement!.getBoundingClientRect();
			if (b.bottom < -200 || b.top > innerHeight + 200) continue;
			const away = (b.top + b.height / 2 - innerHeight / 2) * f.depth;
			f.el.style.transform = `translate3d(${x * f.depth * -120}px, ${away + y * f.depth * -120}px, 0)${f.turn ? ` rotate(${s * f.turn}deg)` : ''}`;
		}
		// The light keeps moving while someone is here, and rests when they are not.
		if (now < rest) frame = requestAnimationFrame(draw);
	};
	const wake = () => {
		rest = performance.now() + 20000;
		if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
	};
	addEventListener('scroll', wake, { passive: true });
	addEventListener('resize', wake);
	document.addEventListener('visibilitychange', wake);
	if (fine) addEventListener('pointermove', (e) => {
		mx = e.clientX / innerWidth - 0.5;
		my = e.clientY / innerHeight - 0.5;
		wake();
	}, { passive: true });
	wake();
}

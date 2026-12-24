// The red ink behind the page. A small fluid simulation (WebGL2) that the pointer
// stirs: it drops ink where it moves, the ink curls away in the water, soaks a
// little into the paper and fades. Anything marked [data-glass] is a solid block
// that ink cannot enter, which is the same thing Lumvar's compiler does to
// untrusted text. The canvas sits behind the text and never takes input.

const VERT = `#version 300 es
out vec2 uv; void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); uv = p; gl_Position = vec4(p*2.-1.,0.,1.); }`;

const MAX = 20;
// Every field is stored with y pointing down, like the page. Only the last pass flips.
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 uv;
uniform vec2 uSize;   // the window in CSS pixels
uniform vec2 uCell;   // one texel of the field being read
uniform float uDt, uTime;`;
const NOISE = `
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }`;
const BLOCKS = `
uniform vec4 uBox[${MAX}]; uniform float uRound[${MAX}]; uniform int uBoxes;
float glass(vec2 p){ float d = 1e4; for(int i=0;i<uBoxes;i++){ vec2 q = abs(p-uBox[i].xy)-uBox[i].zw+uRound[i]; d = min(d, length(max(q,0.))+min(max(q.x,q.y),0.)-uRound[i]); } return d; }`;
const STROKE = `
uniform vec4 uPen; uniform vec2 uPenV; uniform float uPenOn;
float pen(vec2 p, float r){ vec2 a=uPen.xy, b=uPen.zw, d=b-a; float t=clamp(dot(p-a,d)/max(dot(d,d),1e-4),0.,1.); vec2 q=p-a-d*t; return exp(-dot(q,q)/(r*r)); }`;

const SOLID = `${HEAD}${BLOCKS} out float o; void main(){ o = clamp(glass(uv*uSize), -40., 40.); }`;

const MOVE = `${HEAD}${NOISE}${STROKE} out vec2 o;
uniform sampler2D uVel, uSolid; uniform float uSlide, uPush;
float psi(vec2 p){ return noise(p*.0052+vec2(uTime*.10,3.)) + .45*noise(p*.0135+vec2(9.,uTime*.17)); }
void main(){
  if(texture(uSolid,uv).r < 0.){ o = vec2(0., uPush); return; }
  vec2 v = texture(uVel, uv).xy; vec2 back = uv - uDt*v/uSize + vec2(0., uSlide/uSize.y); v = texture(uVel, back).xy;
  vec2 p = uv*uSize; const float e = 2.; float a = psi(p);
  vec2 swirl = vec2(psi(p+vec2(0,e))-a, a-psi(p+vec2(e,0)))/e; v += swirl*uDt*5200.;
  float w = pen(p, 30.)*uPenOn; v = mix(v, uPenV, clamp(w*.55,0.,1.));
  o = v*exp(-uDt*1.15);
}`;

const CURL = `${HEAD} out vec2 o; uniform sampler2D uVel;
float w(vec2 q){ return (texture(uVel,q+vec2(uCell.x,0)).y-texture(uVel,q-vec2(uCell.x,0)).y) - (texture(uVel,q+vec2(0,uCell.y)).x-texture(uVel,q-vec2(0,uCell.y)).x); }
void main(){ float c=w(uv); vec2 g = vec2(abs(w(uv+vec2(uCell.x,0)))-abs(w(uv-vec2(uCell.x,0))), abs(w(uv+vec2(0,uCell.y)))-abs(w(uv-vec2(0,uCell.y)))); g /= length(g)+1e-3; o = texture(uVel,uv).xy + clamp(vec2(g.y,-g.x)*c*uDt*7., -60., 60.); }`;

const DIV = `${HEAD} out float o; uniform sampler2D uVel, uSolid; uniform vec4 uDrop[4];
void main(){ vec2 x=vec2(uCell.x,0), y=vec2(0,uCell.y); float d = .5*(texture(uVel,uv+x).x-texture(uVel,uv-x).x + texture(uVel,uv+y).y-texture(uVel,uv-y).y);
  vec2 p = uv*uSize; for(int i=0;i<4;i++){ vec2 q=p-uDrop[i].xy; float a=atan(q.y,q.x); d -= uDrop[i].z*exp(-dot(q,q)/(uDrop[i].w*uDrop[i].w))*(1.+.55*sin(a*5.+uDrop[i].x)+.3*sin(a*8.+uDrop[i].y)); }
  o = texture(uSolid,uv).r<0. ? 0. : d; }`;

const PRESS = `${HEAD} out float o; uniform sampler2D uP, uDiv, uSolid;
void main(){ float c=texture(uP,uv).r; vec2 x=vec2(uCell.x,0), y=vec2(0,uCell.y);
  #define N(q) (texture(uSolid,q).r<0. ? c : texture(uP,q).r)
  o = (N(uv+x)+N(uv-x)+N(uv+y)+N(uv-y)-texture(uDiv,uv).r)*.25; }`;

const FLOW = `${HEAD} out vec2 o; uniform sampler2D uP, uVel, uSolid;
void main(){ vec2 v=texture(uVel,uv).xy; if(texture(uSolid,uv).r<0.){ o=v; return; } float c=texture(uP,uv).r; vec2 x=vec2(uCell.x,0), y=vec2(0,uCell.y);
  o = v - .5*vec2(N(uv+x)-N(uv-x), N(uv+y)-N(uv-y)); }`.replace('void main', '#define N(q) (texture(uSolid,q).r<0. ? c : texture(uP,q).r)\nvoid main');

// r: ink in the water, carried by the flow. g: ink soaked into the paper, which moves with the page.
const DYE = `${HEAD}${NOISE}${STROKE} out vec2 o; uniform sampler2D uVel, uDye, uSolid; uniform float uSlide, uScroll, uFlowRate; uniform vec4 uBead[4];
float sharp(vec2 q){ vec2 s=1./uCell, p=q*s-.5, f=fract(p), i=floor(p)+.5; vec2 w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w12=w1+w2; vec2 a=(i-1.)*uCell, b=(i+w2/w12)*uCell, c=(i+2.)*uCell;
  float r = texture(uDye,vec2(b.x,a.y)).r*w12.x*w0.y + texture(uDye,vec2(a.x,b.y)).r*w0.x*w12.y + texture(uDye,b).r*w12.x*w12.y + texture(uDye,vec2(c.x,b.y)).r*w3.x*w12.y + texture(uDye,vec2(b.x,c.y)).r*w12.x*w3.y; float k = w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y; return max(r/k,0.); }
void main(){ vec2 p=uv*uSize; vec2 v=texture(uVel,uv).xy; float ink = sharp(uv - uDt*v/uSize + vec2(0.,uSlide/uSize.y)); float soak = texture(uDye, uv+vec2(0.,uScroll/uSize.y)).g;
  float grain = noise(p*.05+uTime)*.7+noise(p*.16)*.5; ink += pen(p, 9.+7.*grain)*uFlowRate*(.35+grain);
  for(int i=0;i<4;i++){ vec2 q=p-uBead[i].xy; ink = max(ink, uBead[i].z*(1.-smoothstep(uBead[i].w*.82,uBead[i].w,length(q)))); }
  float wide=0.; for(int i=0;i<6;i++){ float a=float(i)*1.047; wide += texture(uDye, uv+vec2(cos(a),sin(a))*7./uSize).r; } wide/=6.;
  soak += max(wide*.42*(.6+.8*noise(p*.35))-soak,0.)*uDt*2.2; soak *= exp(-uDt/3.4); ink *= exp(-uDt/2.7); ink = max(ink-uDt*.004,0.);
  if(texture(uSolid,uv).r < -1.5){ ink*=.6; soak*=.8; } o = vec2(min(ink,2.5), soak); }`;

const SHOW = `${HEAD}${BLOCKS} out vec4 o; uniform sampler2D uDye; uniform float uCap;
vec3 enc(vec3 x){ return mix(12.92*x, 1.055*pow(x,vec3(1./2.4))-.055, step(.0031308,x)); }
void main(){ vec2 q=vec2(uv.x,1.-uv.y); vec2 d=texture(uDye,q).rg; float t = d.r+d.g; t = uCap*(1.-exp(-t/uCap)); t *= smoothstep(-.5,1.,glass(q*uSize));
  vec3 s = enc(exp(-vec3(.60,5.0,4.15)*t)); float m = min(s.r,min(s.g,s.b)); o = vec4(s-m, 1.-m); }`;

type Tex = { t: WebGLTexture; f: WebGLFramebuffer; w: number; h: number };

function start(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
	const coarse = matchMedia('(pointer: coarse)').matches;
	const compile = (type: number, src: string) => {
		const s = gl.createShader(type)!;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
		return s;
	};
	const vert = compile(gl.VERTEX_SHADER, VERT);
	const program = (src: string) => {
		const p = gl.createProgram()!;
		gl.attachShader(p, vert);
		gl.attachShader(p, compile(gl.FRAGMENT_SHADER, src));
		gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
		const at = new Map<string, WebGLUniformLocation | null>();
		return { p, u: (n: string) => (at.has(n) ? at.get(n)! : (at.set(n, gl.getUniformLocation(p, n)), at.get(n)!)) };
	};
	const P = { solid: program(SOLID), move: program(MOVE), curl: program(CURL), div: program(DIV), press: program(PRESS), flow: program(FLOW), dye: program(DYE), show: program(SHOW) };
	type Prog = (typeof P)['solid'];
	gl.bindVertexArray(gl.createVertexArray());

	const make = (w: number, h: number, two: boolean): Tex => {
		const t = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.texImage2D(gl.TEXTURE_2D, 0, two ? gl.RG16F : gl.R16F, w, h, 0, two ? gl.RG : gl.RED, gl.HALF_FLOAT, null);
		for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
		const f = gl.createFramebuffer()!;
		gl.bindFramebuffer(gl.FRAMEBUFFER, f);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
		if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('no float targets');
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		return { t, f, w, h };
	};
	const free = (x?: Tex) => x && (gl.deleteTexture(x.t), gl.deleteFramebuffer(x.f));

	let W = 0, H = 0, quality = 1;
	let vel: Tex[] = [], prs: Tex[] = [], dye: Tex[] = [], solid: Tex, div: Tex;
	const resize = () => {
		const w = innerWidth, h = innerHeight;
		// Phones resize the window while the address bar slides away; that is not worth starting over.
		if (w === W && Math.abs(h - H) < 140 && vel.length) return;
		W = w;
		H = h;
		[...vel, ...prs, ...dye, solid, div].forEach(free);
		const grid = (cell: number): [number, number] => [Math.max(24, Math.round(W / cell)), Math.max(24, Math.round(H / cell))];
		const [a, b] = grid(coarse ? 9 : 8);
		const [c, d] = grid((coarse ? 1.7 : Math.max(1.25, W / 1300)) / quality);
		vel = [make(a, b, true), make(a, b, true)];
		prs = [make(a, b, false), make(a, b, false)];
		dye = [make(c, d, true), make(c, d, true)];
		solid = make(a, b, false);
		div = make(a, b, false);
		canvas.width = c;
		canvas.height = d;
	};

	const run = (p: Prog, target: Tex | null, tex: Record<string, Tex>, set?: (u: Prog['u']) => void, cell?: Tex) => {
		gl.useProgram(p.p);
		gl.bindFramebuffer(gl.FRAMEBUFFER, target?.f ?? null);
		gl.viewport(0, 0, target?.w ?? canvas.width, target?.h ?? canvas.height);
		gl.uniform2f(p.u('uSize'), W, H);
		const c = cell ?? target;
		if (c) gl.uniform2f(p.u('uCell'), 1 / c.w, 1 / c.h);
		gl.uniform1f(p.u('uDt'), dt);
		gl.uniform1f(p.u('uTime'), time);
		Object.entries(tex).forEach(([n, x], i) => {
			gl.activeTexture(gl.TEXTURE0 + i);
			gl.bindTexture(gl.TEXTURE_2D, x.t);
			gl.uniform1i(p.u(n), i);
		});
		set?.(p.u);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	};

	// Glass on the page: every visible [data-glass] element, as a rounded box.
	let blocks: { el: Element; r: number }[] = [];
	const boxes = new Float32Array(MAX * 4), rounds = new Float32Array(MAX);
	let count = 0;
	const findBlocks = () => {
		blocks = [...document.querySelectorAll('[data-glass]')].map((el) => ({ el, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 }));
	};
	const measure = () => {
		count = 0;
		for (const { el, r } of blocks) {
			const b = el.getBoundingClientRect();
			if (b.width === 0 || b.bottom < -60 || b.top > H + 60 || count === MAX) continue;
			const pct = getComputedStyle(el).borderTopLeftRadius.endsWith('%');
			boxes.set([b.left + b.width / 2, b.top + b.height / 2, b.width / 2, b.height / 2], count * 4);
			rounds[count++] = Math.min(pct ? 1e4 : r, b.width / 2, b.height / 2);
		}
	};
	const setBlocks = (u: Prog['u']) => {
		gl.uniform1i(u('uBoxes'), count);
		gl.uniform4fv(u('uBox'), boxes);
		gl.uniform1fv(u('uRound'), rounds);
	};

	const pen = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, seen: false, moved: 0 };
	type Drop = { x: number; y: number; age: number; r: number };
	let drops: Drop[] = [];
	let dt = 1 / 60, time = Math.random() * 50, last = 0, frame = 0, scroll = scrollY, awake = 0, slow = 0, frames = 0, dead = false;

	const setPen = (u: Prog['u']) => {
		gl.uniform4f(u('uPen'), pen.px, pen.py, pen.x, pen.y);
		gl.uniform2f(u('uPenV'), pen.vx, pen.vy);
		gl.uniform1f(u('uPenOn'), pen.moved > 0 ? 1 : 0);
	};

	const tick = (now: number) => {
		frame = 0;
		if (dead) return;
		const raw = (now - last) / 1000;
		last = now;
		dt = Math.min(raw || 1 / 60, 1 / 30);
		// If the machine can't keep up, draw the ink coarser, then give up quietly.
		if (raw < 0.25 && ++frames > 20) {
			slow = slow * 0.96 + raw * 0.04;
			if (frames > 90 && slow > 0.027) {
				frames = slow = 0;
				quality *= 0.62;
				if (quality < 0.35) return stop();
				W = 0;
				resize();
			}
		}
		time += dt;
		const y = scrollY, moved = Math.max(-H, Math.min(H, y - scroll));
		scroll = y;
		const slide = moved * 0.62; // the water lags behind the page, so the ink has depth
		const push = Math.max(-900, Math.min(900, (-(moved - slide) / dt)));

		const dist = Math.hypot(pen.x - pen.px, pen.y - pen.py);
		pen.moved = pen.seen ? dist : 0;
		const k = Math.min(1, 700 / (dist / dt + 1));
		pen.vx = ((pen.x - pen.px) / dt) * k;
		pen.vy = ((pen.y - pen.py) / dt) * k;
		const flowRate = Math.min(dist / 26, 1) * 0.3;

		drops.forEach((d) => (d.age += dt));
		drops = drops.filter((d) => d.age < 0.9).slice(-4);
		const src = new Float32Array(16), bead = new Float32Array(16);
		drops.forEach((d, i) => {
			const s = 150 * Math.exp(-d.age / 0.16) + 14 * Math.max(0, 1 - d.age / 0.9);
			src.set([d.x, d.y, s, d.r * 1.25], i * 4);
			bead.set([d.x, d.y, d.age < 0.05 ? 1.5 : 0, d.r], i * 4);
		});

		measure();
		run(P.solid, solid, {}, setBlocks);
		run(P.move, vel[1], { uVel: vel[0], uSolid: solid }, (u) => {
			setPen(u);
			gl.uniform1f(u('uSlide'), slide);
			gl.uniform1f(u('uPush'), push);
		});
		run(P.curl, vel[0], { uVel: vel[1] });
		run(P.div, div, { uVel: vel[0], uSolid: solid }, (u) => gl.uniform4fv(u('uDrop'), src));
		for (let i = 0; i < (coarse ? 16 : 24); i++) {
			run(P.press, prs[1], { uP: prs[0], uDiv: div, uSolid: solid });
			prs.reverse();
		}
		run(P.flow, vel[1], { uP: prs[0], uVel: vel[0], uSolid: solid });
		vel.reverse();
		run(P.dye, dye[1], { uVel: vel[0], uDye: dye[0], uSolid: solid }, (u) => {
			setPen(u);
			gl.uniform1f(u('uSlide'), slide);
			gl.uniform1f(u('uScroll'), moved);
			gl.uniform1f(u('uFlowRate'), pen.moved > 0 ? flowRate : 0);
			gl.uniform4fv(u('uBead'), bead);
		});
		dye.reverse();
		run(P.show, null, { uDye: dye[0] }, (u) => {
			setBlocks(u);
			gl.uniform1f(u('uCap'), 0.42);
		});
		pen.px = pen.x;
		pen.py = pen.y;
		if (moved || dist > 0.5) awake = Math.max(awake, now + (dist > 0.5 ? 12000 : 1500));
		if (now < awake || drops.length) schedule();
	};
	const schedule = () => {
		if (!frame && !dead && !document.hidden) frame = requestAnimationFrame(tick);
	};
	const wake = (ms: number) => {
		const now = performance.now();
		if (!frame) last = now - 16;
		awake = Math.max(awake, now + ms);
		schedule();
	};
	const drop = (x: number, y: number, r = 22) => {
		drops.push({ x, y, age: 0, r });
		wake(14000);
	};
	const stop = () => {
		dead = true;
		delete document.documentElement.dataset.live;
		canvas.remove();
	};

	resize();
	findBlocks();
	addEventListener('resize', () => (resize(), findBlocks(), wake(300)));
	addEventListener('load', findBlocks);
	new MutationObserver(findBlocks).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
	addEventListener('pointermove', (e) => {
		if (e.pointerType === 'touch') return;
		if (!pen.seen || !frame) (pen.px = e.clientX), (pen.py = e.clientY);
		pen.seen = true;
		pen.x = e.clientX;
		pen.y = e.clientY;
		// A jump across the page is not a stroke.
		if (Math.hypot(pen.x - pen.px, pen.y - pen.py) > 400) (pen.px = pen.x), (pen.py = pen.y);
		wake(12000);
	}, { passive: true });
	addEventListener('pointerdown', (e) => {
		if (e.target instanceof Element && e.target.closest('a,button,input,select,textarea,pre,[data-glass]')) return;
		drop(e.clientX, e.clientY, 18 + Math.random() * 10);
	}, { passive: true });
	document.documentElement.addEventListener('pointerleave', () => (pen.seen = false));
	addEventListener('scroll', () => { if (performance.now() < awake) schedule(); else scroll = scrollY; }, { passive: true });
	document.addEventListener('visibilitychange', () => wake(100));
	canvas.addEventListener('webglcontextlost', stop);
	// Other parts of the page can let a drop fall: dispatch 'ink-drop' with viewport coordinates.
	addEventListener('ink-drop', (e) => {
		const d = (e as CustomEvent<{ x: number; y: number; r?: number }>).detail;
		drop(d.x, d.y, d.r);
	});
	document.documentElement.dataset.live = '';
}

export function initInk() {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-ink]');
	const gl = canvas?.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
	if (!canvas || !gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return canvas?.remove();
	try {
		start(canvas, gl);
	} catch (err) {
		console.warn('ink background is off:', err);
		canvas.remove();
	}
}

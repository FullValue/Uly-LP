// Uly, vivant. Une sphère de verre bleu dessinée en Canvas 2D : elle regarde, se penche, s'étire quand elle bouge,
// sourit au survol, s'écrase au clic, sursaute. Elle ne dort jamais : Uly est toujours disponible.
import { offstage } from '../scenes';
import { eyeShape, springWeights, type Weights } from './eyes';

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (dt: number, r: number) => 1 - Math.exp(-dt * r);
const SPARKS = ['22,139,255', '125,202,251', '15,108,240', '169,246,251'];

export type Mood = 'auto' | 'read' | 'wait' | 'happy' | 'proud';
export type Options = {
  /** Rayon et centre, en px CSS dans le canvas. Appelés à chaque image : on peut les animer. */
  radius: (w: number, h: number) => number;
  center: (w: number, h: number) => [number, number];
  follow?: number; // déplacement vers le curseur, en rayons
  shadow?: boolean;
  white?: boolean; // Uly en blanc, yeux bleus
  onLight?: boolean; // fond clair (par défaut) ou bleu
  interactive?: boolean;
};

// Un seul pointeur pour toutes les mascottes de la page.
const P = { x: 0, y: 0, present: false, touch: false, down: false, last: 0, bound: false };
function bindPointer() {
  if (P.bound) return;
  P.bound = true;
  const set = (e: PointerEvent) => {
    P.x = e.clientX; P.y = e.clientY; P.present = true; P.touch = e.pointerType === 'touch'; P.last = performance.now();
  };
  addEventListener('pointermove', set, { passive: true });
  addEventListener('pointerdown', (e) => { set(e); P.down = true; }, { passive: true });
  addEventListener('pointerup', () => (P.down = false), { passive: true });
  addEventListener('pointercancel', () => (P.down = false), { passive: true });
  document.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') P.present = false; });
  addEventListener('blur', () => (P.present = false));
}

export class Mascot {
  mood: Mood = 'auto';
  alpha = 1;
  scale = 1;
  look: [number, number] | null = null; // force le regard, −1…1
  private ctx: CanvasRenderingContext2D;
  private W = 0; private H = 0; private dpr = 1;
  private t = 0; private last = 0; private raf = 0; private visible = true; private still = false;
  private g = {
    x: 0, y: 0, vx: 0, vy: 0, gx: 0, gy: 0, gvx: 0, gvy: 0, lean: 0, lv: 0, sq: 0, sqv: 0, lift: 0, liftv: 0,
    hover: false, glow: 0, surp: 0, press: 0, px: 0, py: 0, spd: 0, blink: 0, blinkT: -1, next: 1.6, double: false, init: false,
  };
  private w: Weights = { happy: 0, press: 0, surprise: 0, closed: 0 };
  private v: Weights = { happy: 0, press: 0, surprise: 0, closed: 0 };
  private parts: { x: number; y: number; vx: number; vy: number; t: number; life: number; s: number; c: string; r: number; vr: number; star: boolean }[] = [];
  private rips: { t: number }[] = [];
  private stop: (() => void)[] = [];

  constructor(private canvas: HTMLCanvasElement, private o: Options) {
    this.ctx = canvas.getContext('2d')!;
    bindPointer();
    this.resize();
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.play(); });
    io.observe(canvas);
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    this.still = mq.matches;
    const down = (e: PointerEvent) => {
      if (this.o.interactive === false || !this.visible) return;
      const [cx, cy] = this.screen();
      if (Math.hypot(e.clientX - cx, e.clientY - cy) < this.R() * 1.05) this.poke();
    };
    addEventListener('pointerdown', down, { passive: true });
    const vis = () => { if (!document.hidden) this.play(); };
    document.addEventListener('visibilitychange', vis);
    this.stop.push(() => { ro.disconnect(); io.disconnect(); removeEventListener('pointerdown', down); document.removeEventListener('visibilitychange', vis); });
    this.play();
  }

  destroy() { cancelAnimationFrame(this.raf); this.raf = 0; this.visible = false; this.stop.forEach((f) => f()); }
  poke() { const g = this.g; g.press = 1; g.sqv += 6.5; g.liftv += 150; g.surp = 0; this.burst(18); this.rips.push({ t: 0 }); }
  hop(v = 210) { this.g.liftv += v; }
  startle() { this.g.surp = 1; this.g.liftv += 190; this.burst(5); }
  squash(v = 5) { this.g.sqv += v; }

  private R() { return this.o.radius(this.W, this.H) * this.scale; }
  private screen(): [number, number] {
    const b = this.canvas.getBoundingClientRect();
    return [b.left + (this.g.x * b.width) / (this.W || 1), b.top + (this.g.y * b.height) / (this.H || 1)]; // juste même si le canvas est incliné
  }
  private resize() {
    const b = { width: this.canvas.clientWidth, height: this.canvas.clientHeight }; // taille réelle, sans les transformations
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (b.width === this.W && b.height === this.H && dpr === this.dpr && this.g.init) return;
    this.W = b.width; this.H = b.height; this.dpr = dpr;
    this.canvas.width = Math.round(b.width * dpr); this.canvas.height = Math.round(b.height * dpr);
    const [cx, cy] = this.o.center(this.W, this.H);
    this.g.x = cx; this.g.y = cy; this.g.init = this.W > 0;
  }
  private play() {
    if (this.raf) return;
    this.last = performance.now();
    const loop = (n: number) => {
      this.raf = 0;
      if (!this.visible || document.hidden) return;
      const dt = clamp((n - this.last) / 1000, 0.001, 0.033);
      this.last = n;
      if (this.W > 0 && !offstage(this.canvas)) { this.update(dt); this.draw(); }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  private burst(n: number) {
    if (this.still) return;
    const R = this.R(), k = R / 150;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = (200 + Math.random() * 420) * k;
      this.parts.push({
        x: this.g.x + Math.cos(a) * R * 0.8, y: this.g.y + Math.sin(a) * R * 0.8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * k,
        t: 0, life: 0.6 + Math.random() * 0.6, s: (4 + Math.random() * 7) * k + 1.5, c: SPARKS[i % 4], r: Math.random() * TAU,
        vr: (Math.random() - 0.5) * 8, star: Math.random() < 0.45,
      });
    }
  }

  private update(dt: number) {
    const g = this.g, R = this.R(), k = R / 150, still = this.still;
    this.t += dt;
    const t = this.t, [cx, cy] = this.o.center(this.W, this.H), [sx, sy] = this.screen();
    const auto = this.mood === 'auto' || this.mood === 'proud';
    // vitesse du curseur, lissée
    g.spd = lerp(g.spd, P.present ? Math.hypot(P.x - g.px, P.y - g.py) / dt : 0, 0.2); g.px = P.x; g.py = P.y;
    // où regarder
    let dx: number, dy: number, near = 1;
    if (this.look) { dx = this.look[0]; dy = this.look[1]; }
    else if (this.mood === 'read') { // suit des lignes, comme en lecture
      const s = (t * 0.55) % 1; dx = lerp(-0.75, 0.75, s < 0.86 ? s / 0.86 : 1 - (s - 0.86) / 0.14); dy = 0.3 + 0.18 * Math.sin(t * 0.4);
    } else if (P.present && !(P.touch && !P.down && performance.now() - P.last > 2500)) {
      const ex = P.x - sx, ey = P.y - sy, d = Math.hypot(ex, ey) || 1; near = Math.min(1, d / (R * 2.4));
      dx = (ex / d) * near; dy = (ey / d) * near;
    } else { dx = Math.cos(t * 0.5) * 0.65; dy = Math.sin(t * 0.7) * 0.35; }
    // corps : ressort vers sa place, attiré par le curseur, flottement
    const f = this.o.follow ?? 0.14;
    const tx = cx + clamp(dx, -1, 1) * R * f, ty = cy + clamp(dy, -1, 1) * R * f * 0.7 + (still ? 0 : Math.sin(t * 1.5) * R * 0.04) - g.lift;
    g.vx += ((tx - g.x) * 46 - g.vx * 10) * dt; g.vy += ((ty - g.y) * 46 - g.vy * 10) * dt;
    g.x += g.vx * dt; g.y += g.vy * dt;
    g.lv += (clamp((g.vx / R) * 0.05, -0.2, 0.2) + dx * 0.05 + (this.mood === 'wait' ? 0.14 : 0) - g.lean) * 60 * dt - g.lv * 9 * dt;
    g.lean += g.lv * dt;
    // survol, sursaut
    const hov = this.o.interactive !== false && P.present && (!P.touch || P.down) && Math.hypot(P.x - sx, P.y - sy) < R;
    g.hover = hov;
    g.glow = lerp(g.glow, hov ? 1 : 0, ease(dt, 4));
    if (auto && !still && P.present && !P.touch && g.spd > 3800 && !hov && g.surp < 0.2 && Math.hypot(P.x - sx, P.y - sy) < R * 3.2) this.startle();
    g.surp = Math.max(0, g.surp - dt * (hov ? 4 : 1.3)); g.press = Math.max(0, g.press - dt * 2.4);
    springWeights(this.w, this.v, {
      happy: hov || this.mood === 'happy' || this.mood === 'proud' ? 1 : 0, press: g.press > 0.4 ? 1 : 0,
      surprise: hov ? 0 : clamp(g.surp * 1.6, 0, 1), closed: g.blink,
    }, dt);
    g.gvx += ((dx - g.gx) * 150 - g.gvx * 19) * dt; g.gvy += ((dy - g.gy) * 150 - g.gvy * 19) * dt;
    g.gx += g.gvx * dt; g.gy += g.gvy * dt;
    // gelée et saut
    g.sqv += (-g.sq * 210 - g.sqv * 8.5) * dt; g.sq = clamp(g.sq + g.sqv * dt, -0.35, 0.4);
    g.liftv -= 1300 * dt; g.lift += g.liftv * k * dt;
    if (g.lift < 0) { if (g.liftv < -150) g.sqv += Math.min(4.5, -g.liftv * 0.011); g.lift = 0; g.liftv = 0; }
    // clignement, parfois double
    g.next -= dt;
    if (g.next <= 0 && g.surp < 0.2) { g.blinkT = 0; g.double = !g.double && Math.random() < 0.25; g.next = g.double ? 0.24 : 2.2 + Math.random() * 2.8; }
    if (g.blinkT >= 0) { g.blinkT += dt; const u = g.blinkT / 0.17; g.blink = u < 0.5 ? u * 2 : Math.max(0, 2 - u * 2); if (u >= 1) { g.blinkT = -1; g.blink = 0; } }
    for (const p of this.parts) { const d = Math.exp(-2.8 * dt); p.t += dt; p.vx *= d; p.vy = p.vy * d + 60 * k * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; }
    this.parts = this.parts.filter((p) => p.t < p.life);
    for (const r of this.rips) r.t += dt; this.rips = this.rips.filter((r) => r.t < 1.1);
  }

  private draw() {
    const { ctx: c, g, t } = this, R = this.R(), light = this.o.onLight !== false;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.W, this.H);
    if (this.alpha <= 0 || R < 0.5) return;
    c.globalAlpha = this.alpha;
    const rad = (x: number, y: number, r0: number, r: number, st: [number, string][]) => { const q = c.createRadialGradient(x, y, r0, x, y, r); st.forEach(([o, s]) => q.addColorStop(o, s)); return q; };
    // ombre au sol, qui s'efface quand il saute
    if (this.o.shadow !== false) {
      const [, cy] = this.o.center(this.W, this.H), a = 0.26 / (1 + g.lift / R);
      c.save(); c.translate(g.x, cy + R * 1.2); c.scale(1, 0.13);
      c.fillStyle = rad(0, 0, 0, R * 0.95, [[0, `rgba(10,63,168,${a})`], [0.5, `rgba(10,63,168,${a * 0.45})`], [1, 'rgba(10,63,168,0)']]);
      c.beginPath(); c.arc(0, 0, R * 0.95, 0, TAU); c.fill(); c.restore();
    }
    // ondes en pointillés, comme la police
    for (const r of this.rips) {
      const u = r.t / 1.1, q = R * (1.1 + 1.1 * (1 - Math.pow(1 - u, 3)));
      c.save(); c.lineCap = 'round'; c.lineWidth = Math.max(1.2, R * 0.035 * (1 - u)); c.setLineDash([0.01, Math.max(6, R * 0.11)]);
      c.strokeStyle = `rgba(${light ? '22,139,255' : '255,255,255'},${(1 - u) ** 1.5 * 0.8})`; c.beginPath(); c.arc(g.x, g.y, q, 0, TAU); c.stroke(); c.restore();
    }
    // halo
    const ha = (light ? 0.34 : 0.5) + 0.2 * g.glow, hr = R * (1.22 + 0.1 * g.glow);
    c.fillStyle = rad(g.x, g.y, R * 0.9, hr, [[0, `rgba(90,175,255,${ha})`], [0.4, `rgba(120,190,255,${ha * 0.35})`], [1, 'rgba(150,205,255,0)']]);
    c.beginPath(); c.arc(g.x, g.y, hr, 0, TAU); c.fill();

    c.save();
    c.translate(g.x, g.y); c.rotate(g.lean);
    // écrasement autour du point bas, étirement dans le sens du mouvement
    const v = Math.hypot(g.vx, g.vy) / R, st = clamp(v * 0.018, 0, 0.16), a = Math.atan2(g.vy, g.vx) - g.lean;
    const big = 1 + 0.035 * this.w.happy;
    c.translate(0, R); c.scale((1 + g.sq * 0.75) * big, (1 - g.sq * 0.7) * big); c.translate(0, -R);
    c.rotate(a); c.scale(1 + st, 1 - st * 0.7); c.rotate(-a);
    const wob = this.still ? 0 : 0.006 + Math.min(0.03, Math.abs(g.sqv) * 0.004);
    c.beginPath();
    for (let i = 0; i <= 72; i++) { const q = (i / 72) * TAU, r = R * (1 + wob * Math.sin(q * 3 + t * 2.1) + wob * 0.7 * Math.sin(q * 2 - t * 1.6)); c.lineTo(Math.cos(q) * r, Math.sin(q) * r); }
    c.closePath();
    const body = new Path2D(); body.arc(0, 0, R * 1.05, 0, TAU);
    c.save(); c.clip();
    // la matière : cœur bleu, bord cyan, mêmes teintes que le logo
    c.fillStyle = rad(0, R * 0.06, 0, R * 1.03, this.o.white ? [[0, '#fff'], [0.55, '#fbfdff'], [0.76, '#eaf5ff'], [0.88, '#cfe8ff'], [0.95, '#b4dcff'], [1, '#e9f7ff']] : [[0, '#1178fb'], [0.42, '#1781fc'], [0.62, '#2490fc'], [0.76, '#34a3fb'], [0.86, '#4dbbfb'], [0.925, '#7ddcfa'], [0.965, '#a9f6fb'], [0.99, '#8fd8fc'], [1, '#6cc0fb']]);
    c.fill(body);
    const top = c.createLinearGradient(0, -R, 0, R * 0.1); top.addColorStop(0, this.o.white ? 'rgba(255,255,255,.7)' : 'rgba(120,215,253,.55)'); top.addColorStop(1, 'rgba(120,215,253,0)');
    c.fillStyle = top; c.fill(body);
    // lumière interne qui glisse à l'opposé du regard : donne le volume
    const ix = -g.gx * R * 0.35, iy = R * 0.45 - g.gy * R * 0.2;
    c.fillStyle = rad(ix, iy, 0, R * 0.75, [[0, `rgba(120,205,255,${0.2 + 0.25 * g.glow})`], [1, 'rgba(120,205,255,0)']]); c.fill(body);
    c.restore();
    // reflets
    const px = -g.gx * R * 0.025, py = -g.gy * R * 0.02;
    c.save(); c.translate(px, py); c.scale(R / 100, R / 100);
    const gl = c.createLinearGradient(15, -80, 80, -28); gl.addColorStop(0, 'rgba(255,255,255,.34)'); gl.addColorStop(0.55, 'rgba(255,255,255,.62)'); gl.addColorStop(1, 'rgba(235,240,255,.88)');
    c.fillStyle = gl; c.fill(GLOSS);
    const ga = c.createLinearGradient(-87, -26, -56, -64); ga.addColorStop(0, 'rgba(255,255,255,.1)'); ga.addColorStop(1, 'rgba(215,255,255,.85)');
    c.fillStyle = ga; c.fill(ARC); c.restore();
    // yeux posés sur la sphère : ils tournent avec elle et se raccourcissent sur les côtés
    const yaw = clamp(g.gx, -1.1, 1.1) * 0.42, pitch = clamp(g.gy, -1.1, 1.1) * 0.34;
    for (const side of [-1, 1]) {
      const lon = side * 0.285 + yaw, ex = Math.sin(lon) * Math.cos(pitch) * R, ey = (Math.sin(pitch) + 0.01) * R;
      const s = eyeShape(this.w, side);
      c.save(); c.translate(ex, ey); c.scale(Math.cos(lon) ** 0.8 * R, Math.cos(pitch) * R);
      c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); s.p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      for (const [w, al] of [[0.15, 0.13], [0.09, 0.2], [0.04, 0.32]]) { c.lineWidth = s.w + w; c.strokeStyle = this.o.white ? `rgba(60,150,255,${al * 0.55})` : `rgba(120,230,255,${al})`; c.stroke(); }
      const eg = c.createLinearGradient(0, -0.2, 0, 0.2); (this.o.white ? ['#2b95fd', '#1580fb', '#0a5fe0'] : ['#fff', '#fafeff', '#cffafc']).forEach((k, i) => eg.addColorStop(i / 2, k));
      c.lineWidth = s.w; c.strokeStyle = eg; c.stroke(); c.restore();
    }
    c.restore();
    for (const p of this.parts) {
      const u = p.t / p.life; c.globalAlpha = this.alpha * (1 - u) ** 1.2; c.fillStyle = `rgb(${light ? p.c : '255,255,255'})`;
      c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.beginPath();
      if (p.star) for (let i = 0; i < 8; i++) { const r = i % 2 ? p.s * 0.32 : p.s, q = (i / 8) * TAU; c.lineTo(Math.cos(q) * r, Math.sin(q) * r); }
      else c.arc(0, 0, p.s * 0.42, 0, TAU);
      c.fill(); c.restore();
    }
    c.globalAlpha = 1;
  }
}

const GLOSS = typeof Path2D === 'undefined' ? (null as never) : new Path2D('M9.5-78C11-84 24-84.500 35-81.500C57-76 79-54 83-33C84-25 78-23.500 73-29C60-46 40-60 20-68C11-71.500 8.500-74 9.500-78Z');
const ARC = typeof Path2D === 'undefined' ? (null as never) : new Path2D('M-87-26C-84-44-72-58-56-64C-70-52-80-42-87-26Z');

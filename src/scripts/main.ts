import { boot } from './boot';
import { mountField, type Field } from './field';
import { liquidGlass } from './glass';
import { Mascot } from './mascot/mascot';
import { mountWave } from './wave';
import { cables } from './cables';
import { dotScreen } from './dots';
import { goTo, onScene, startScenes, offstage } from './scenes';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
(window as any).__uly = true;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const root = document.documentElement, logo = $('#logo')!;
let field: Field | null = null;
const hero = $<HTMLCanvasElement>('#field');
const prepared = (async () => { await document.fonts.ready; if (hero) field = mountField(hero, { veil: $('#hero-copy') }); })();
if (!root.classList.contains('is-booting')) logo.classList.add('landed');
boot(prepared, () => { root.classList.add('is-open'); prepared.then(() => field?.reveal()); });
new Mascot($<HTMLCanvasElement>('canvas', logo)!, { radius: () => 17, center: (w, h) => [w / 2, h / 2], follow: 0.05, shadow: false });

startScenes();
liquidGlass();

// menu mobile
const burger = $<HTMLButtonElement>('.nav-burger')!, menu = $('#menu')!;
const toggle = (o: boolean) => { burger.setAttribute('aria-expanded', `${o}`); menu.hidden = !o; };
burger.addEventListener('click', () => toggle(menu.hidden));
menu.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) toggle(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { toggle(false); burger.focus(); } });

// rubrique en cours dans le menu : la dernière scène dont le haut a dépassé le milieu de l'écran
const links = $$<HTMLAnchorElement>('.nav-pill a'), all = $$('[data-scene]');
const spy = () => { let cur = ''; for (const s of all) if (s.getBoundingClientRect().top < innerHeight * 0.45) cur = s.id; links.forEach((a) => a.classList.toggle('here', !!cur && a.hash === `#${cur}`)); };
let spying = 0; addEventListener('scroll', () => { if (!spying) spying = requestAnimationFrame(() => { spying = 0; spy(); }); }, { passive: true }); spy();

// les grandes animations ne sont créées qu'à l'approche
const near = (el: Element | null, f: () => void) => { if (!el) return; const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); f(); } }, { rootMargin: '600px' }); o.observe(el); };
const perch = $<HTMLCanvasElement>('[data-uly=perch]'), last = $<HTMLCanvasElement>('[data-uly=end]'), ask = $<HTMLCanvasElement>('[data-uly=faq]'), orb = $<HTMLCanvasElement>('#orb-field'), dots = $<HTMLCanvasElement>('[data-dots]'), board = $('[data-cables]');
near(perch, () => new Mascot(perch!, { radius: (w) => w * 0.185, center: (w, h) => [w / 2, h - w * 0.185 * 1.03], follow: 0.05, shadow: false }));
near(last, () => new Mascot(last!, { radius: (_, h) => h * 0.33, center: (w, h) => [w / 2, h * 0.52], onLight: false, white: true }));
let helper: Mascot | null = null;
near(ask, () => { helper = new Mascot(ask!, { radius: (w, h) => Math.min(w * 0.32, h * 0.36), center: (w, h) => [w * 0.46, h * 0.52], follow: 0.12 }); });
$$('.qs details').forEach((d) => d.addEventListener('toggle', () => { if ((d as HTMLDetailsElement).open) helper?.hop(240); }));
near(orb, () => mountWave(orb!));
near(dots, () => dotScreen(dots!));
near(board, () => cables(board!));

// phrase qui s'éclaire en défilant
const words = $$('[data-lit] .w');
onScene('[data-lit]', (p) => words.forEach((w, i) => w.classList.toggle('on', i / words.length < p * 1.12)));

// une mission, pilotée par le défilement
const demo = $('[data-demo]');
if (demo) {
  const steps = $$('.steps li:not(.rail)', demo), panes = $$('.pane', demo), rail = $('.rail', demo)!, typed = $('[data-type]', demo)!, full = typed.textContent!, said = $('.ok-r', demo)!;
  const MOODS = ['auto', 'auto', 'read', 'wait', 'proud'] as const;
  let step = -1, uly: Mascot | null = null, typing = 0;
  const type = () => { if (calm) return; clearInterval(typing); let i = 0; typed.textContent = ''; typing = window.setInterval(() => { typed.textContent = full.slice(0, ++i); if (i >= full.length) clearInterval(typing); }, 26); };
  const railTo = () => { const b = $('button', steps[step]); if (b) rail.style.setProperty('--y', `${b.offsetTop + 4}px`); };
  const set = (n: number) => {
    if (n === step) return; const was = step; step = n;
    steps.forEach((s, i) => { s.classList.toggle('on', i === n); const b = $('button', s)!; i === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
    panes.forEach((p, i) => { p.classList.toggle('on', i === n); p.inert = i !== n; });
    if (uly) { uly.mood = MOODS[n]; if (was >= 0) n === 4 ? uly.poke() : uly.hop(n === 1 ? 230 : 150); }
    if (n === 0 && was !== -1) type();
    railTo(); setTimeout(railTo, 560);
  };
  const go = (i: number) => { if (calm) set(i); else goTo('[data-demo]', (i + 0.5) / 5); };
  if (calm) set(0); else onScene('[data-demo]', (p) => set(Math.min(4, Math.floor(p * 5))));
  near(demo, () => { uly = new Mascot($<HTMLCanvasElement>('[data-uly=demo]', demo)!, { radius: (w) => w * 0.17, center: (w, h) => [w / 2, h - w * 0.17 * 1.42], follow: 0.08 }); uly.mood = MOODS[Math.max(0, step)]; type(); });
  demo.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-go]'); if (b) go(+b.dataset.go!); });
  $('#refuse')?.addEventListener('click', () => { said.textContent = said.dataset.text!; uly?.startle(); });
  $('#allow')?.addEventListener('click', () => { said.textContent = ''; setTimeout(() => step === 3 && go(4), 650); });
}

// galerie d'exemples
const gal = $('[data-gallery]');
if (gal) {
  const r = $('.rail', gal)!, [p, n] = $$<HTMLButtonElement>('[data-dir]', gal);
  const upd = () => { p.disabled = r.scrollLeft < 8; n.disabled = r.scrollLeft > r.scrollWidth - r.clientWidth - 8; };
  [p, n].forEach((b) => b.addEventListener('click', () => r.scrollBy({ left: +b.dataset.dir! * (r.firstElementChild as HTMLElement).offsetWidth * 2, behavior: calm ? 'auto' : 'smooth' })));
  r.addEventListener('scroll', upd, { passive: true }); new ResizeObserver(upd).observe(r);
}

// sources : extrait présent ou absent
const src = $('[data-src]');
src?.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-v]'); if (!b || b.dataset.v === src.dataset.state) return;
  src.classList.remove('scanning'); void src.offsetWidth; src.classList.add('scanning');
  $$('[data-v]', src).forEach((x) => x.setAttribute('aria-pressed', `${x === b}`)); src.dataset.state = b.dataset.v;
});

// confiance : ce qui passe de l'autre côté selon le modèle choisi
const trust = $('[data-trust]');
trust?.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-k]'); if (!b) return; trust.dataset.state = b.dataset.k; $$('[data-k]', trust).forEach((x) => x.setAttribute('aria-pressed', `${x === b}`)); });

/** Répète une action tant que l'élément est réellement visible. */
const whileSeen = (el: Element, ms: number, f: () => void) => { let id = 0; new IntersectionObserver(([e]) => { clearInterval(id); if (e.isIntersecting) id = window.setInterval(() => { if (!offstage(el) && !document.hidden) f(); }, ms); }).observe(el); };

// ce que voit le serveur relais : des signes sans sens
const ci = $('[data-cipher]');
if (ci) {
  const out = $('.ciph span', ci)!, n = ci.dataset.cipher!.length + 8, A = '0123456789#%*<>/=+&XKRZQ', any = () => A[Math.floor(Math.random() * A.length)], c = Array.from({ length: n }, any);
  out.textContent = c.join('');
  if (!calm) whileSeen(ci, 90, () => { for (let k = 0; k < 5; k++) c[Math.floor(Math.random() * n)] = any(); out.textContent = c.join(''); });
}

// télécommande : une commande touchée sur le téléphone traverse le relais et agit sur l'ordinateur
const remote = $('[data-remote]');
if (remote) {
  const now = $('.now', remote)!; let a = 0, b = 0;
  remote.addEventListener('click', (e) => {
    const k = (e.target as Element).closest<HTMLElement>('[data-act]'); if (!k) return;
    clearTimeout(a); clearTimeout(b); delete remote.dataset.got; remote.dataset.busy = '1';
    a = window.setTimeout(() => { delete remote.dataset.busy; remote.dataset.got = '1'; now.textContent = k.dataset.act!; b = window.setTimeout(() => { delete remote.dataset.got; now.textContent = remote.dataset.wait!; }, 2600); }, calm ? 0 : 750);
  });
}

// phrases à planifier, tapées l'une après l'autre
const says = $('[data-says]');
if (says && !calm) {
  const list: string[] = JSON.parse(says.dataset.says!); let k = 0, i = list[0].length, dir = -1, hold = 60;
  whileSeen(says, 38, () => { if (hold-- > 0) return; hold = 0; i += dir * (dir < 0 ? 2 : 1); if (i <= 0) { i = 0; k = (k + 1) % list.length; dir = 1; } else if (dir > 0 && i >= list[k].length) { i = list[k].length; dir = -1; hold = 70; } says.textContent = list[k].slice(0, i) || '\u200b'; });
}

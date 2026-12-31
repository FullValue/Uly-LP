// Une idée par écran, en défilement normal. Seule la section « under » reste fixe pendant que le pied de page monte dessus.
//   --e : entrée (0 → 1)   --p : progression dans la scène (0 → 1, adoucie)   --c : recouvrement par la suivante (0 → 1)
export type Scene = { el: HTMLElement; stage: HTMLElement; beats: number; p: number; t: number; e: number; c: number; on: (p: number) => void };
const scenes: Scene[] = [];
const c01 = (v: number) => Math.max(0, Math.min(1, v));
export const stacked = () => matchMedia('(min-width: 901px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)').matches;

/** Vrai quand la scène qui contient l'élément est cachée : inutile de dessiner. */
export const offstage = (el: Element) => (el.closest('[data-scene]') as HTMLElement | null)?.dataset.off === '1';
export const onScene = (sel: string, f: (p: number) => void) => { const s = scenes.find((x) => x.el.matches(sel)); if (s) { s.on = f; f(s.p); } };
/** Va à un moment précis d'une scène. */
export const goTo = (sel: string, p: number, smooth = true) => { const s = scenes.find((x) => x.el.matches(sel)); if (!s) return; const top = s.el.getBoundingClientRect().top + scrollY, run = stacked() ? (s.beats - 1) * innerHeight : Math.max(0, s.el.offsetHeight - innerHeight); scrollTo({ top: top + run * p, behavior: smooth ? 'smooth' : 'auto' }); };

export function startScenes() {
  document.querySelectorAll<HTMLElement>('[data-scene]').forEach((el) => scenes.push({ el, stage: el.querySelector<HTMLElement>('.stage')!, beats: parseFloat(getComputedStyle(el).getPropertyValue('--b')) || 1, p: 0, t: 0, e: 0, c: 0, on: () => {} }));
  let raf = 0, last = 0;
  const tick = (n: number) => {
    raf = 0; const d = Math.min(0.05, last ? (n - last) / 1000 : 0.016); last = n; const vh = innerHeight, st = stacked(); let moving = false;
    for (const s of scenes) {
      const pinned = s.beats > 1 || s.el.classList.contains('under'), top = (pinned ? s.el : s.stage).getBoundingClientRect().top; let e = 1, t = 1, c = 0;
      if (st) { e = c01((vh - top) / vh); t = s.beats > 1 ? c01(-top / ((s.beats - 1) * vh)) : c01((e - 0.2) / 0.62); c = s.el.classList.contains('under') ? c01((-top - (s.beats - 1) * vh) / vh) : 0; }
      else if (s.el.offsetHeight > vh * 1.8 && getComputedStyle(s.stage).position === 'sticky') t = c01(-top / (s.el.offsetHeight - vh)); // démo sur mobile
      s.t = t; const k = st ? 1 - Math.exp(-d * 11) : 1, p = Math.abs(t - s.p) < 0.0006 ? t : s.p + (t - s.p) * k;
      if (p !== t) moving = true;
      if (p !== s.p || !s.el.style.getPropertyValue('--p')) { s.p = p; s.el.style.setProperty('--p', p.toFixed(4)); s.on(p); }
      if (e !== s.e || !s.el.style.getPropertyValue('--e')) { s.e = e; s.el.style.setProperty('--e', e.toFixed(4)); }
      if (c !== s.c) { s.c = c; s.el.style.setProperty('--c', c.toFixed(4)); }
      const off = st && (e <= 0 || c >= 1 || top < -s.el.offsetHeight) ? '1' : '0'; if (s.el.dataset.off !== off) s.el.dataset.off = off;
      if (e > 0.35 && !s.el.classList.contains('seen')) s.el.classList.add('seen');
    }
    if (moving) raf = requestAnimationFrame(tick);
  };
  const ask = () => { if (!raf) { raf = requestAnimationFrame(tick); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); tick(performance.now());
  // au clavier, on ramène à l'écran la scène qui reçoit le focus
  document.addEventListener('focusin', (ev) => { const s = scenes.find((x) => x.stage.contains(ev.target as Node)); if (s && stacked() && (s.c > 0.25 || s.e < 0.75) && (ev.target as Element).matches(':focus-visible')) scrollTo({ top: s.el.getBoundingClientRect().top + scrollY + (s.c > 0.25 ? (s.beats - 1) * innerHeight : 0) }); });
}

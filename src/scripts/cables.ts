import { offstage } from './scenes';
// Le tableau de branchement : un câble souple relie chaque agent à son IA.
// Choisir un agent, puis une IA : le câble se décroche et se rebranche avec un ressort.
export function cables(board: HTMLElement) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ags = [...board.querySelectorAll<HTMLButtonElement>('[data-agent]')], provs = [...board.querySelectorAll<HTMLButtonElement>('[data-prov]')];
  const gs = [...board.querySelectorAll<SVGGElement>('.cables g')], say = board.querySelector<HTMLElement>('[data-say]')!;
  let cur = 0;
  const w = ags.map((a, k) => {
    const g = gs[k], dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); dot.setAttribute('r', '5.5'); dot.setAttribute('class', 'pulse'); g.append(dot);
    return { g, halo: g.children[0] as SVGPathElement, core: g.children[1] as SVGPathElement, a: g.children[2], b: g.children[3], dot, to: +a.dataset.to!, x: 0, y: 0, vx: 0, vy: 0, t: k * 0.27, init: false };
  });
  const rel = (el: Element, right: boolean) => { const b = board.getBoundingClientRect(), r = el.getBoundingClientRect(); return [(right ? r.right : r.left) - b.left, r.top - b.top + r.height / 2]; };
  // plusieurs agents sur la même IA : les prises se décalent un peu
  const goal = (k: number) => { const same = w.map((q, i) => (q.to === w[k].to ? i : -1)).filter((i) => i >= 0), [x, y] = rel(provs[w[k].to], false); return [x, y + (same.indexOf(k) - (same.length - 1) / 2) * 11]; };
  const frame = (dt: number) => {
    let moving = false;
    w.forEach((c, k) => {
      const [gx, gy] = goal(k), [sx, sy] = rel(ags[k], true);
      if (!c.init || calm) { c.x = gx; c.y = gy; c.init = true; }
      c.vx += ((gx - c.x) * 120 - c.vx * 14) * dt; c.vy += ((gy - c.y) * 120 - c.vy * 14) * dt; c.x += c.vx * dt; c.y += c.vy * dt;
      if (Math.abs(c.vx) + Math.abs(c.vy) > 2) moving = true;
      const d = Math.max(30, (c.x - sx) * 0.48), sag = Math.min(60, Math.abs(c.vy) * 0.05), p = `M${sx} ${sy}C${sx + d} ${sy + sag} ${c.x - d} ${c.y + sag} ${c.x} ${c.y}`;
      c.halo.setAttribute('d', p); c.core.setAttribute('d', p);
      for (const [e, x, y] of [[c.a, sx, sy], [c.b, c.x, c.y]] as const) { e.setAttribute('cx', `${x}`); e.setAttribute('cy', `${y}`); }
      c.t = (c.t + dt * 0.42) % 1.25; const u = Math.min(1, c.t), len = c.core.getTotalLength(), q = c.core.getPointAtLength(len * (u * u * (3 - 2 * u)));
      c.dot.setAttribute('cx', `${q.x}`); c.dot.setAttribute('cy', `${q.y}`); c.dot.style.opacity = calm ? '0' : `${Math.sin(Math.PI * u)}`;
    });
    return moving;
  };
  let raf = 0, last = 0, on = false;
  const loop = (n: number) => { raf = 0; if (!on || document.hidden) return; if (!offstage(board)) frame(Math.min(0.033, last ? (n - last) / 1000 : 0.016)); last = n; raf = requestAnimationFrame(loop); };
  const play = () => { if (calm) frame(0.016); else if (on && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; play(); }).observe(board);
  new ResizeObserver(() => { w.forEach((c) => (c.init = false)); frame(0.016); }).observe(board);
  document.addEventListener('visibilitychange', play);
  const pick = (k: number, focus = false) => { cur = k; ags.forEach((a, i) => { a.setAttribute('aria-checked', `${i === k}`); a.tabIndex = i === k ? 0 : -1; gs[i].classList.toggle('on', i === k); }); gs[k].parentElement!.append(gs[k]); if (focus) ags[k].focus(); };
  pick(0);
  ags.forEach((a, k) => { a.addEventListener('click', () => pick(k)); a.addEventListener('keydown', (e) => { const d = ({ ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 } as Record<string, number>)[e.key]; if (d) { e.preventDefault(); pick((cur + d + ags.length) % ags.length, true); } }); });
  provs.forEach((p, i) => p.addEventListener('click', () => { w[cur].to = i; w[cur].t = 0; say.textContent = `${ags[cur].textContent!.trim()} ${board.dataset.uses} ${p.dataset.name}`; play(); }));
}

// Écran de points de la scène Formic : trois mesures en direct (vitesse, mémoire, température). Illustration, sans chiffre.
import { offstage } from './scenes';
export function dotScreen(cv: HTMLCanvasElement) {
  const x = cv.getContext('2d')!, calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let W = 0, H = 0, d = 1, t = 3, last = 0, raf = 0, on = false; const m = { x: -999, y: -999 };
  const size = () => { W = cv.clientWidth; H = cv.clientHeight; d = Math.min(devicePixelRatio || 1, 2); cv.width = W * d; cv.height = H * d; draw(); };
  // hauteur (0…1) de chaque colonne : une onde rapide, un palier qui respire, une courbe lente
  const level = (u: number, k: number) => k === 0 ? 0.42 + 0.26 * Math.sin(u * 9 - t * 3.1) * Math.sin(u * 4 + t * 1.3) + 0.14 * Math.sin(u * 23 + t * 5)
    : k === 1 ? 0.66 + 0.035 * Math.sin(t * 1.1) + (Math.floor(u * 9 + t * 0.35) % 2 ? 0.05 : 0) : 0.34 + 0.13 * Math.sin(u * 3.4 - t * 0.7) + 0.03 * Math.sin(u * 11 + t);
  const draw = () => {
    if (!W) return; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); const s = W < 720 ? 10 : 16, nx = Math.floor(W / s), ny = Math.floor(H / s), ox = s / 2, third = nx / 3;
    for (let i = 0; i < nx; i++) { const k = Math.min(2, Math.floor(i / third)), u = (i - k * third) / third; if (u > 1 - 2.2 / third) continue; const l = level(u, k) * ny;
      for (let j = 0; j < ny; j++) { const px = ox + i * s, py = H - j * s - s / 2, lit = j < l, top = lit && j >= l - 1.2, md = Math.exp(-((px - m.x) ** 2 + (py - m.y) ** 2) / 9000);
        const a = top ? 1 : lit ? 0.34 + 0.5 * (j / l) : 0.13 + md * 0.5, r = (top ? 0.36 : lit ? 0.3 : 0.15 + md * 0.12) * s;
        x.fillStyle = `rgba(255,255,255,${a})`; x.beginPath(); x.arc(px, py, r, 0, 6.3); x.fill(); } }
  };
  const loop = (n: number) => { raf = 0; if (!on || document.hidden) return; const dt = Math.min(0.05, last ? (n - last) / 1000 : 0); last = n; t += dt; if (!offstage(cv)) draw(); raf = requestAnimationFrame(loop); };
  const play = () => { if (on && !calm && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
  new ResizeObserver(size).observe(cv); new IntersectionObserver(([e]) => { on = e.isIntersecting; play(); }).observe(cv); document.addEventListener('visibilitychange', play);
  cv.parentElement!.addEventListener('pointermove', (e) => { const b = cv.getBoundingClientRect(); m.x = e.clientX - b.left; m.y = e.clientY - b.top; });
}

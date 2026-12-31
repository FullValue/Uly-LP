// Ouverture du site : Uly suit la jauge des yeux, se réjouit quand tout est prêt, puis saute à sa place dans le menu.
import { Mascot } from './mascot/mascot';

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const io = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export async function boot(ready: Promise<unknown>, onOpen: () => void) {
  const root = document.documentElement, el = document.getElementById('boot'), logo = document.getElementById('logo');
  if (!el || !root.classList.contains('is-booting')) { el?.remove(); onOpen(); return; }
  const mc = el.querySelector<HTMLCanvasElement>('.boot-uly')!, dc = el.querySelector<HTMLCanvasElement>('.boot-grid')!, bar = [...el.querySelectorAll<HTMLElement>('.boot-bar i')];
  const base = () => Math.max(54, Math.min(104, Math.min(innerWidth, innerHeight) * 0.125));
  let fly = 0, k = 0, open = 0, wave = -1;
  const target = () => { const b = logo!.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, 17]; };
  const uly = new Mascot(mc, {
    radius: () => { const e = io(fly); return base() * (1 - e) + target()[2] * e; },
    center: (w, h) => { const e = io(fly), [x, y] = target(); return [w / 2 + (x - w / 2) * e, h * 0.46 + (y - h * 0.46) * e - Math.sin(Math.PI * e) * h * 0.05]; },
    follow: 0.06, interactive: false,
  });
  uly.scale = 0; uly.look = [-0.9, 0.75];

  // grille de points : respire pendant le chargement, s'ouvre en onde quand c'est prêt
  const g = dc.getContext('2d')!, d = Math.min(devicePixelRatio || 1, 2);
  const fit = () => { dc.width = innerWidth * d; dc.height = innerHeight * d; }; fit(); addEventListener('resize', fit);
  const t0 = performance.now(); let last = t0, raf = 0;
  const frame = (n: number) => {
    const dt = Math.min(0.05, (n - last) / 1000), t = (n - t0) / 1000; last = n;
    k += (1 - k) * (1 - Math.exp(-dt * 7)); uly.scale = k;
    if (wave >= 0) wave += dt; if (open > 0) open = Math.min(1, open + dt / 0.72), (fly = open);
    const W = innerWidth, H = innerHeight, cx = W / 2, cy = H * 0.46, st = W < 720 ? 20 : 24, R = base();
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    for (let y = (cy % st) - st; y < H + st; y += st) for (let x = (cx % st) - st; x < W + st; x += st) {
      const r = Math.hypot(x - cx, y - cy); if (r < R * 1.25 && fly < 0.1) continue;
      let a = 0.34 * Math.max(0, 1 - r / (Math.max(W, H) * 0.62)) * (0.6 + 0.4 * Math.sin(r * 0.016 - t * 2.4)), s = 1.35;
      if (wave >= 0) { const f = wave * 1250, w = Math.exp(-(((r - f) / 90) ** 2)); a += w * 0.95; s += w * 3.2; if (r < f) a *= Math.max(0, 1 - (f - r) / 700); }
      if (a < 0.012) continue;
      g.fillStyle = `rgba(22,139,255,${Math.min(1, a)})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  // jauge : temps minimum pour voir Uly, mais jamais pleine avant que la page soit prête
  let loaded = false; ready.then(() => (loaded = true)); setTimeout(() => (loaded = true), 3500);
  for (let i = 0; i < bar.length; i++) { await wait(95); while (i === bar.length - 2 && !loaded) await wait(60); bar[i].classList.add('on'); uly.look = [-0.9 + 1.8 * (i / (bar.length - 1)), 0.75]; }
  await wait(120);
  uly.look = [0, 0]; uly.mood = 'happy'; uly.hop(300); wave = 0; el.classList.add('awake');
  await wait(640);
  uly.mood = 'auto'; uly.look = [-0.7, -0.9]; await wait(230); uly.squash(4.5); await wait(150);
  open = 0.001; el.classList.add('leaving'); root.classList.remove('is-booting'); onOpen();
  await wait(760);
  logo!.classList.add('landed'); try { sessionStorage.setItem('uly-boot', '1'); } catch {}
  await wait(60); cancelAnimationFrame(raf); removeEventListener('resize', fit); uly.destroy(); el.remove();
}

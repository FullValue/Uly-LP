// Verre liquide. Dans Chromium, une carte de déplacement calculée à la taille de l'élément courbe réellement
// ce qui passe derrière, comme le bord d'une lentille. Ailleurs (Safari, Firefox), le CSS seul prend le relais.
const NS = 'http://www.w3.org/2000/svg';
const chromium = () => /Chrome\/\d+/.test(navigator.userAgent) && CSS.supports('backdrop-filter', 'url(#a)');

function map(w: number, h: number, r: number, bezel: number): string {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!, im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    // distance signée au rectangle arrondi, et sa normale
    const px = x + 0.5 - w / 2, py = y + 0.5 - h / 2, qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), l = Math.hypot(ox, oy);
    const dist = r - l - Math.min(Math.max(qx, qy), 0) - (l === 0 ? 0 : 0);
    let nx = 0, ny = 0;
    if (l > 0) { nx = (ox / l) * Math.sign(px); ny = (oy / l) * Math.sign(py); } else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
    const u = Math.max(0, Math.min(1, 1 - dist / bezel)), k = u * u * u * (u * (u * 6 - 15) + 10); // bord bombé
    const i = (y * w + x) * 4;
    d[i] = 128 - nx * k * 127; d[i + 1] = 128 - ny * k * 127; d[i + 2] = 128; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return c.toDataURL();
}

let n = 0;
export function liquidGlass() {
  if (!chromium()) return;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  document.body.append(svg);
  document.querySelectorAll<HTMLElement>('[data-refract]').forEach((el) => {
    const id = `lg${n++}`, strength = +(el.dataset.refract || 60), blur = el.dataset.blur || '2';
    const f = document.createElementNS(NS, 'filter'); f.id = id; svg.append(f);
    let last = '', timer = 0;
    const build = () => {
      const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
      if (!w || !h || last === `${w}x${h}`) return;
      last = `${w}x${h}`;
      const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2), bezel = Math.min(+(el.dataset.bezel || 26), h / 2);
      f.innerHTML = '';
      for (const [k, v] of Object.entries({ x: '0', y: '0', width: `${w}`, height: `${h}`, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(k, v);
      const im = document.createElementNS(NS, 'feImage');
      for (const [k, v] of Object.entries({ href: map(w, h, r, bezel), x: '0', y: '0', width: `${w}`, height: `${h}`, result: 'm', preserveAspectRatio: 'none' })) im.setAttribute(k, v);
      const dm = document.createElementNS(NS, 'feDisplacementMap');
      for (const [k, v] of Object.entries({ in: 'SourceGraphic', in2: 'm', scale: `${strength}`, xChannelSelector: 'R', yChannelSelector: 'G' })) dm.setAttribute(k, v);
      f.append(im, dm);
      el.style.backdropFilter = `url(#${id}) blur(${blur}px) saturate(1.5)`;
    };
    build();
    new ResizeObserver(() => { clearTimeout(timer); timer = window.setTimeout(build, 120); }).observe(el);
  });
}

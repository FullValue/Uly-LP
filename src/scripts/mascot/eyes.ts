// Les yeux d'Uly. Chaque expression est une ligne de PTS points avec une épaisseur et des bouts ronds :
// passer d'une expression à l'autre revient à mélanger des points, donc tout morphe sans à-coup.
export type Pt = [number, number];
export type Weights = { happy: number; press: number; surprise: number; closed: number };
type Shape = { p: Pt[]; w: number };

const PTS = 13;
const curve = (f: (t: number) => Pt): Pt[] => Array.from({ length: PTS }, (_, i) => f(i / (PTS - 1)));
const poly = (...k: Pt[]): Pt[] =>
  curve((t) => {
    const s = t * (k.length - 1), i = Math.min(k.length - 2, Math.floor(s)), u = s - i;
    return [k[i][0] + (k[i + 1][0] - k[i][0]) * u, k[i][1] + (k[i + 1][1] - k[i][1]) * u];
  });

// Unités : rayon de la sphère = 1. « pill » reprend les proportions du logo (0,20 × 0,41).
const SHAPES = {
  pill: { p: poly([0, -0.105], [0, 0.105]), w: 0.2 },
  closed: { p: curve((t) => [(t - 0.5) * 0.19, 0.03 * Math.sin(t * Math.PI)]), w: 0.07 },
  happy: { p: curve((t) => [(t - 0.5) * 0.25, 0.07 - 0.17 * Math.sin(t * Math.PI)]), w: 0.095 },
  surprise: { p: poly([0, -0.012], [0, 0.012]), w: 0.25 },
} satisfies Record<string, Shape>;
const pressShape = (side: number): Shape => ({ p: poly([side * 0.1, -0.11], [-side * 0.07, 0], [side * 0.1, 0.11]), w: 0.085 });

const c01 = (v: number) => Math.max(0, Math.min(1, v));

/** Forme d'un œil : priorité press > happy > surprise > blink > ouvert. */
export function eyeShape(W: Weights, side: number): Shape {
  let rest = 1;
  const mix: [Shape, number][] = [];
  const add = (s: Shape, w: number) => { mix.push([s, c01(w) * rest]); rest *= 1 - c01(w); };
  add(pressShape(side), W.press);
  add(SHAPES.happy, W.happy);
  add(SHAPES.surprise, W.surprise);
  add(SHAPES.closed, W.closed);
  mix.push([SHAPES.pill, rest]);
  const p: Pt[] = Array.from({ length: PTS }, () => [0, 0]);
  let w = 0;
  for (const [s, k] of mix) {
    if (!k) continue;
    w += s.w * k;
    for (let i = 0; i < PTS; i++) { p[i][0] += s.p[i][0] * k; p[i][1] += s.p[i][1] * k; }
  }
  return { p, w };
}

const STIFF: Weights = { happy: 170, press: 420, surprise: 220, closed: 900 };
/** Ressorts vers la cible, découpés en petits pas pour rester stables à 30 images/s. */
export function springWeights(W: Weights, V: Weights, T: Weights, dt: number) {
  const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
  for (let i = 0; i < n; i++)
    for (const k of Object.keys(STIFF) as (keyof Weights)[]) {
      const s = STIFF[k];
      V[k] += ((T[k] - W[k]) * s - V[k] * 1.84 * Math.sqrt(s)) * h;
      W[k] += V[k] * h;
    }
}

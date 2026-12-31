import { offstage } from './scenes';
// L'orbe du pied de page : le dégradé animé de la section CTA d'ulycom.vercel.app, accordé au bleu d'Uly.
const VERT = `#version 300 es
in vec2 p;out vec2 v_uv;void main(){v_uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FRAG = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 fragColor;
uniform float u_time;
uniform vec2 u_resolution;
uniform float u_seed;
uniform float u_waveSpeed;
uniform float u_waveFreqX;
uniform float u_waveFreqY;
uniform float u_waveAngle;
uniform float u_waveAmplitude;
uniform float u_maskSoftness;
uniform float u_blendAmount;
uniform vec4 u_colors[4];
uniform int u_colors_length;
uniform vec2 u_calm;

#define S(a,b,t) smoothstep(a,b,t)

mat2 Rot(float a) {
    float s = sin(a), c = cos(a);
    return mat2(c, -s, s, c);
}

vec2 hash(vec2 p) {
    float s = u_seed;
    vec2 k1 = vec2(2127.1 + s * 13.37, 81.17 + s * 7.31);
    vec2 k2 = vec2(1269.5 + s * 11.13, 283.37 + s * 5.79);
    p = vec2(dot(p, k1), dot(p, k2));
    return fract(sin(p) * (43758.5453 + s * 1.618));
}

float noise(in vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float n = mix(
        mix(dot(-1.0 + 2.0 * hash(i), f),
            dot(-1.0 + 2.0 * hash(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
        mix(dot(-1.0 + 2.0 * hash(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
            dot(-1.0 + 2.0 * hash(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
        u.y
    );
    return 0.5 + 0.5 * n;
}

vec3 getColor(int idx) {
    if (u_colors_length < 1) return vec3(0.0);
    int safeIdx = clamp(idx, 0, u_colors_length - 1);
    return u_colors[safeIdx].rgb;
}

float seedF(float base) {
    return base * (1.0 + 0.5 * sin(u_seed * 3.17 + base));
}

vec2 warpUV(vec2 uv) {
    float t = u_time * u_waveSpeed;

    float angleOffset = sin(u_seed * 2.73) * 30.0;
    mat2 dirRot = Rot(radians(u_waveAngle + angleOffset));
    vec2 ruv = dirRot * uv;

    float fxMod = seedF(u_waveFreqX);
    float fyMod = seedF(u_waveFreqY);

    float phaseX = fract(sin(u_seed * 7.19) * 437.58) * 6.2832;
    float phaseY = fract(cos(u_seed * 3.41) * 291.37) * 6.2832;

    float harmonic = sin(u_seed * 1.23) * 0.5;
    float a = fyMod * ruv.y - sin(ruv.x * fxMod + ruv.y - t + phaseX);
    a += harmonic * sin(ruv.x * fxMod * 2.0 + ruv.y * 0.5 + t * 0.7 + phaseY);

    a = smoothstep(
        cos(a) * u_maskSoftness,
        sin(a) * u_maskSoftness + 3.,
        cos(a - fyMod * ruv.y) - sin(a - fxMod * ruv.x)
    );

    a *= u_waveAmplitude;

    uv = cos(a) * uv + sin(a) * vec2(-uv.y, uv.x);
    return uv;
}

void main() {
    vec2 fragCoord = v_uv * u_resolution;
    vec2 uv = fragCoord / u_resolution.xy;
    float ratio = u_resolution.x / u_resolution.y;
    float t = u_time * u_waveSpeed;

    vec2 tuv = uv - 0.5;

    vec2 seedShift = vec2(sin(u_seed * 4.37), cos(u_seed * 5.91)) * 100.0;
    float degree = noise(vec2(t * 0.1, tuv.x * tuv.y) + seedShift);
    tuv.y *= 1.0 / ratio;
    tuv *= Rot(radians((degree - 0.5) * 720.0 + 180.0));
    tuv.y *= ratio;

    vec2 uv2 = (fragCoord * 2.0 - u_resolution.xy) / (u_resolution.x + u_resolution.y) * 2.0;
    float preRotAngle = fract(sin(u_seed * 5.63) * 173.29) * 6.2832;
    uv2 *= Rot(preRotAngle);
    vec2 warped = warpUV(uv2) * 0.5 + 0.5;

    vec2 blendUV = mix(tuv, warped - 0.5, u_blendAmount);

    float layerRot1 = -5.0 + sin(u_seed * 1.83) * 20.0;
    float layerRot2 = 10.0 + cos(u_seed * 2.47) * 20.0;

    vec3 c0 = getColor(0);
    vec3 c1 = getColor(1);
    vec3 c2 = getColor(2);
    vec3 c3 = getColor(3);

    vec3 layer1 = mix(c0, c2, S(-0.3, 0.3, (blendUV * Rot(radians(layerRot1))).x));
    vec3 layer2 = mix(c3, c1, S(-0.3, 0.3, (blendUV * Rot(radians(layerRot2))).x));
    vec3 col = mix(layer1, layer2, S(0.3, -0.3, blendUV.y));

    col = mix(col, col * col + 0.5 * sqrt(col), 0.3);

    float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
    vec2 q = (v_uv - vec2(0.5, 0.52)) / vec2(0.46, 0.60);
    float calm = u_calm.x * smoothstep(1.25, 0.35, length(q));
    vec3 deep = mix(vec3(0.02, 0.33, 0.88), vec3(0.08, 0.47, 0.98), smoothstep(0.1, 0.9, lum));
    col = mix(col, deep, calm);
    fragColor = vec4(col, 1.0);
}`;
const CFG = {
  colors: [[0.8, 0.92, 1, 0.9], [0.02, 0.43, 0.95, 1], [0.02, 0.43, 0.95, 1]],
  seed: 11, waveSpeed: 1.4, waveFreqX: 0.9, waveFreqY: 6, waveAngle: 105, waveAmplitude: 1.6, maskSoftness: 1.4, blendAmount: 0.5, scale: 0.5,
};

export function mountWave(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!g) return; // le dégradé CSS reste affiché
  const pr = g.createProgram()!;
  for (const [t, s] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) {
    const h = g.createShader(t)!; g.shaderSource(h, s); g.compileShader(h);
    if (!g.getShaderParameter(h, g.COMPILE_STATUS)) { console.warn('[uly] orbe indisponible', g.getShaderInfoLog(h)); return; }
    g.attachShader(pr, h);
  }
  g.linkProgram(pr); g.useProgram(pr);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const l = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
  const u = (n: string) => g.getUniformLocation(pr, n);
  for (const k of ['seed', 'waveSpeed', 'waveFreqX', 'waveFreqY', 'waveAngle', 'waveAmplitude', 'maskSoftness', 'blendAmount'] as const) g.uniform1f(u(`u_${k}`), CFG[k]);
  const c = new Float32Array(16); CFG.colors.forEach((x, i) => c.set(x, i * 4)); g.uniform4fv(u('u_colors'), c); g.uniform1i(u('u_colors_length'), CFG.colors.length); g.uniform2f(u('u_calm'), 0.72, 0);
  const uT = u('u_time'), uR = u('u_resolution'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t = 4, last = 0, raf = 0, on = false;
  const draw = () => { g.uniform1f(uT, t); g.drawArrays(g.TRIANGLES, 0, 3); };
  const size = () => { const s = Math.min(devicePixelRatio || 1, 2) * CFG.scale, w = Math.max(1, Math.round(canvas.clientWidth * s)), h = Math.max(1, Math.round(canvas.clientHeight * s)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } g.viewport(0, 0, w, h); g.uniform2f(uR, w, h); draw(); };
  const loop = (n: number) => { raf = 0; if (!on || document.hidden) return; t += Math.min((n - last) / 1000, 0.1); last = n; if (!offstage(canvas)) draw(); raf = requestAnimationFrame(loop); };
  const play = () => { if (on && !still && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  new ResizeObserver(size).observe(canvas); size();
  new IntersectionObserver(([e]) => { on = e.isIntersecting; play(); }).observe(canvas);
  document.addEventListener('visibilitychange', play);
}

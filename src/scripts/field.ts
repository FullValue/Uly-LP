import { offstage } from './scenes';
// Le ruban bleu d'Uly (« l'orbe ») et les lignes de code qui défilent.
// Passe 1 : un ruban en 3D, torsadé, dessiné dans une texture. Passe 2 : l'image finale, où les caractères
// vont du blanc au bleu selon la lumière du ruban qui passe derrière eux.
const LINES = [
  'await uly.work({ goal, files, model })', 'const plan = orchestrator.split(task)', 'agents.map(a => a.run({ zone: a.zone }))',
  'if (!page.includes(quote)) fact.revise()', 'sheet.recalculate().then(check)', 'pdf.pages.forEach(p => reread(p))',
  'await user.approve("open new site")', 'schedule("monday 8:00", report)', 'verifier.review(diff)', 'memory.write("decision", note)',
  'const model = pick("yours")', 'files.reopen().compare(request)', 'run("types").then("lint").then("tests")', 'deliver("report.docx", "table.xlsx")',
  'phone.follow(task, { encrypted: true })', 'while (!done) { read(); write(); check() }', 'formic.start({ local: true })', 'sources.filter(s => s.opened)',
];
const CW = 256, CH = 64;
const HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';

const RIBBON_V = `in vec2 a;uniform float t,asp,sc;uniform vec2 ptr;out float v;out float c;out float u;
float wide(float u){return .40+.10*sin(u*7.+t*.23);}
vec2 mid(float u){float s=u*2.-1.;
 float x=s*1.28*asp;float y=-.60+1.62*pow(abs(s),2.1)*(s<0.?.86:1.05)+.10*sin(s*3.2+t*.42)+.05*sin(s*6.-t*.31);
  float d=x-ptr.x;y+=ptr.y*.16*exp(-d*d*2.2);return vec2(x,y);}
void main(){u=a.x;v=a.y;float e=.004;vec2 p=mid(u);vec2 tg=normalize(mid(u+e)-mid(u-e));vec2 n=vec2(-tg.y,tg.x);float s=u*2.-1.;
 float ph=s*2.5+.55+.45*sin(t*.33+s*2.);
 c=cos(ph);float z=sin(ph);float w=wide(u)*sc;float persp=1./(1.-.28*v*w*z);
 p+=n*v*w*c;p.y*=mix(1.,persp,.35);gl_Position=vec4(p.x*mix(1.,persp,.35)/asp,p.y,0.,1.);}`;
const RIBBON_F = `in float v;in float c;in float u;out vec4 o;
void main(){float f=abs(c);float side=c>0.?v:-v;
 vec3 deep=vec3(.02,.39,.93),uly=vec3(.086,.545,1.),sky=vec3(.49,.79,.985),ice=vec3(.80,.985,1.);
 float soft=smoothstep(-1.,.35,v);
 vec3 k=mix(deep,uly,smoothstep(.04,.5,f));k=mix(k,sky,smoothstep(.35,1.,f)*(.30+.40*smoothstep(-.6,.9,side)));
 float sheen=exp(-pow((v-.42)/.26,2.))*(.20+.42*f);k=mix(k,ice,sheen*.55);
 float rim=smoothstep(.90,1.,v);k=mix(k,vec3(1.),rim*.75);
 float line=pow(1.-f,7.);k=mix(k,vec3(.01,.33,.86),line*.55);
 float al=soft*(1.-.04*rim);o=vec4(k*al,al);}`;
const QUAD_V = 'out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(q*2.-1.,0.,1.);}';
const MIX_F = `uniform sampler2D rib,atlas,chars;uniform vec2 res,cell,ptr;uniform vec4 veil;uniform float t,on;in vec2 q;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 px=vec2(q.x*res.x,(1.-q.y)*res.y);vec4 r=texture(rib,q);float gr=h(floor(gl_FragCoord.xy)+floor(t*12.));
 // voile autour du titre : le texte reste lisible quoi qu'il passe derrière
 vec2 d=(px-veil.xy)/max(veil.zw,vec2(1.));float ve=smoothstep(.62,1.25,length(d));
 float foot=smoothstep(0.,.16,q.y);
 r*=mix(.0,1.,ve)*foot*on;
 vec3 c=vec3(1.)*(1.-r.a)+r.rgb;
 float sy=px.y+t*cell.y*.55;vec2 g=vec2(px.x,sy)/cell;vec2 id=floor(g),f=g-id;
 float n=texelFetch(chars,ivec2(int(mod(id.x,${CW}.)),int(mod(id.y,${CH}.))),0).r*255.+.5;
 float gl=textureLod(atlas,(vec2(mod(floor(n),16.),floor(floor(n)/16.))+f)/16.,0.).r;
 vec2 cq=vec2((id.x+.5)*cell.x/res.x,1.-((id.y+.5)*cell.y-t*cell.y*.55)/res.y);
 float near=textureLod(rib,cq,5.5).a*mix(.15,1.,ve)*foot*on;
 float row=h(vec2(id.y,3.));float pulse=smoothstep(.82,1.,fract(row*7.+id.x/90.-t*(.07+.06*row)));
 float pd=length(px-ptr);float touch=exp(-pd*pd/(cell.y*cell.y*42.));
 float a=(.030+.55*pow(near,1.2)+.34*pulse*(.10+near)+.085*touch)*mix(.22,1.,ve)*foot*on;
 vec3 ink=mix(vec3(.086,.545,1.),vec3(1.),smoothstep(.35,.8,r.a));
 c=mix(c,ink,gl*clamp(mix(a,.50+.45*pulse,smoothstep(.35,.8,r.a)),0.,1.));
 c+=(gr-.5)*.05*r.a;o=vec4(c,1.);}`;

export type Field = { ready: boolean; reveal: () => void; destroy: () => void };

export function mountField(canvas: HTMLCanvasElement, opt: { veil?: HTMLElement | null }): Field | null {
  const g = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!g) return null;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prog = (vs: string, fs: string) => {
    const p = g.createProgram()!;
    for (const [ty, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]] as const) {
      const sh = g.createShader(ty)!; g.shaderSource(sh, HEAD + s); g.compileShader(sh);
      if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(sh) || 'shader');
      g.attachShader(p, sh);
    }
    g.linkProgram(p);
    const L: Record<string, WebGLUniformLocation | null> = {};
    return { p, u: (n: string) => (L[n] ??= g.getUniformLocation(p, n)) };
  };
  let rp: ReturnType<typeof prog>, mp: ReturnType<typeof prog>;
  try { rp = prog(RIBBON_V, RIBBON_F); mp = prog(QUAD_V, MIX_F); } catch (e) { console.warn('[uly] fond animé indisponible', e); return null; }

  // maillage du ruban
  const NU = 260, NV = 14, mesh: number[] = [];
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = i / NU, b = (i + 1) / NU, c = (j / NV) * 2 - 1, d = ((j + 1) / NV) * 2 - 1;
    mesh.push(a, c, b, c, a, d, a, d, b, c, b, d);
  }
  const vao = g.createVertexArray(), none = g.createVertexArray();
  g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(mesh), g.STATIC_DRAW);
  const loc = g.getAttribLocation(rp.p, 'a'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);

  const tex = () => { const t = g.createTexture()!; return t; };
  const param = (min: number, mag: number, wrap: number) => { g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, min); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, mag); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, wrap); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, wrap); };
  const rib = tex(), atlas = tex(), chars = tex(), fb = g.createFramebuffer(), ms = g.createFramebuffer(), rb = g.createRenderbuffer();

  let cellW = 10, cellH = 24, q = 1, rw = 0, rh = 0;
  {
    const data = new Uint8Array(CW * CH).fill(32);
    let k = 0;
    for (let y = 0; y < CH; y++) { let x = (y * 37) % 23; while (x < CW - 4) { const s = LINES[(k = (k + 7) % LINES.length)]; for (let i = 0; i < s.length && x + i < CW; i++) data[y * CW + x + i] = s.charCodeAt(i); x += s.length + 5 + ((y * 13 + x) % 9); } }
    g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.bindTexture(g.TEXTURE_2D, chars); g.texImage2D(g.TEXTURE_2D, 0, g.R8, CW, CH, 0, g.RED, g.UNSIGNED_BYTE, data); param(g.NEAREST, g.NEAREST, g.REPEAT);
  }
  const buildAtlas = (dpr: number) => {
    const fs = (innerWidth < 720 ? 11.5 : 13.5) * dpr, c = document.createElement('canvas'), x = c.getContext('2d')!;
    const font = `500 ${fs}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
    x.font = font; cellW = Math.round(x.measureText('0').width * 1.06); cellH = Math.round(fs * 1.75);
    c.width = cellW * 16; c.height = cellH * 16; x.font = font; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center';
    for (let i = 33; i < 127; i++) x.fillText(String.fromCharCode(i), (i % 16) * cellW + cellW / 2, Math.floor(i / 16) * cellH + cellH / 2);
    g.pixelStorei(g.UNPACK_ALIGNMENT, 4); g.bindTexture(g.TEXTURE_2D, atlas); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); param(g.LINEAR, g.LINEAR, g.CLAMP_TO_EDGE);
  };
  let dpr = 1, W = 0, H = 0;
  const size = () => {
    const b = canvas.getBoundingClientRect(); if (!b.width || !b.height) return;
    const nd = Math.min(devicePixelRatio || 1, 2) * q, w = Math.round(b.width * nd), h = Math.round(b.height * nd);
    if (w === W && h === H) return;
    W = w; H = h; if (nd !== dpr || !cellW) dpr = nd;
    canvas.width = W; canvas.height = H; buildAtlas(dpr);
    const s = Math.min(1, 1100 / Math.max(W, H) + 0.15); rw = Math.max(2, Math.round(W * s)); rh = Math.max(2, Math.round(H * s));
    g.bindTexture(g.TEXTURE_2D, rib); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, rw, rh, 0, g.RGBA, g.UNSIGNED_BYTE, null); param(g.LINEAR_MIPMAP_LINEAR, g.LINEAR, g.CLAMP_TO_EDGE);
    g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, rib, 0);
    g.bindRenderbuffer(g.RENDERBUFFER, rb); g.renderbufferStorageMultisample(g.RENDERBUFFER, Math.min(4, g.getParameter(g.MAX_SAMPLES)), g.RGBA8, rw, rh);
    g.bindFramebuffer(g.FRAMEBUFFER, ms); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, rb);
    place();
  };
  let veil = [0, 0, 1, 1];
  const place = () => {
    if (!opt.veil) return;
    const b = canvas.getBoundingClientRect(), v = opt.veil.getBoundingClientRect(), s = W / b.width;
    veil = [(v.left - b.left + v.width / 2) * s, (v.top - b.top + v.height / 2) * s, (v.width / 2) * s * 1.02, (v.height / 2) * s * 1.12];
  };

  let on = still ? 1 : 0, target = on, t = 14, last = 0, raf = 0, visible = true, slow = 0, cnt = 0;
  const m = { x: -1e4, y: -1e4, sx: 0, sy: 0, k: 0 };
  const move = (e: PointerEvent) => { if (e.pointerType === 'touch') return; const b = canvas.getBoundingClientRect(); m.x = (e.clientX - b.left) / b.width; m.y = (e.clientY - b.top) / b.height; };
  if (!still) addEventListener('pointermove', move, { passive: true });
  const draw = () => {
    if (!W) return;
    const asp = W / H, inside = m.x > -0.1 && m.x < 1.1 && m.y > 0 && m.y < 1;
    g.bindFramebuffer(g.FRAMEBUFFER, ms); g.viewport(0, 0, rw, rh); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.useProgram(rp.p); g.bindVertexArray(vao);
    g.uniform1f(rp.u('t'), t); g.uniform1f(rp.u('asp'), asp); g.uniform1f(rp.u('sc'), Math.min(1, 0.55 + asp * 0.32));
    g.uniform2f(rp.u('ptr'), m.sx, m.sy); g.drawArrays(g.TRIANGLES, 0, mesh.length / 2); g.disable(g.BLEND);
    g.bindFramebuffer(g.READ_FRAMEBUFFER, ms); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, fb); g.blitFramebuffer(0, 0, rw, rh, 0, 0, rw, rh, g.COLOR_BUFFER_BIT, g.NEAREST);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); g.useProgram(mp.p); g.bindVertexArray(none);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, rib); g.generateMipmap(g.TEXTURE_2D);
    g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, atlas); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, chars); g.activeTexture(g.TEXTURE0);
    g.uniform1i(mp.u('rib'), 0); g.uniform1i(mp.u('atlas'), 1); g.uniform1i(mp.u('chars'), 2);
    g.uniform2f(mp.u('res'), W, H); g.uniform2f(mp.u('cell'), cellW, cellH); g.uniform4f(mp.u('veil'), veil[0], veil[1], veil[2], veil[3]);
    g.uniform2f(mp.u('ptr'), inside ? m.x * W : -1e5, inside ? m.y * H : -1e5); g.uniform1f(mp.u('t'), t); g.uniform1f(mp.u('on'), on);
    g.drawArrays(g.TRIANGLES, 0, 3);
  };
  const loop = (n: number) => {
    raf = 0; if (!visible || document.hidden) return;
    const raw = last ? n - last : 16; last = n; const dt = Math.min(0.05, raw / 1000);
    t += dt; on += (target - on) * (1 - Math.exp(-dt * 2.2));
    const asp = W / H; m.sx += ((m.x * 2 - 1) * asp - m.sx) * (1 - Math.exp(-dt * 5)); m.sy += ((m.y > -1 ? 1 - m.y * 2 : 0) - m.sy) * (1 - Math.exp(-dt * 3));
    if (!offstage(canvas)) draw();
    if (raw < 200) { cnt++; if (raw > 24) slow++; if (cnt >= 90) { if (slow > 35 && q > 0.5) { q *= 0.78; size(); } cnt = slow = 0; } }
    raf = requestAnimationFrame(loop);
  };
  const play = () => { if (still) { size(); draw(); } else if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };
  size(); draw();
  const ro = new ResizeObserver(() => { size(); place(); if (still) draw(); }); ro.observe(canvas); if (opt.veil) ro.observe(opt.veil);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) play(); }); io.observe(canvas);
  const vis = () => { if (!document.hidden) play(); }; document.addEventListener('visibilitychange', vis);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); visible = false; });
  return { ready: true, reveal: () => { target = 1; place(); }, destroy: () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', move); document.removeEventListener('visibilitychange', vis); } };
}

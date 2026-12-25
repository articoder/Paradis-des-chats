/* A ball of crumpled paper, and a large sheet on the floor that it can creep under. The ball is a real
   sheet: a net of facets folded up inside a shrinking sphere, once, when the toy is first needed. The
   stages in between are kept, so that the ball can also open and be screwed up again. */
{
  const { TAU, clamp, lerp, smooth, damp, rand, pick, chance, seeded, noise, ease, Spring, mix, alpha, rgb, spline, oval, line, FX, Hand } = CT;
  const C = { ground: '#8f5a63', stitch: '#f3d9c6', shade: '#3d2430', ink: '#26324a', white: '#fffdf6' };

  /* ---------- folding: points on a loose grid, joined into facets, squeezed into a ball of radius 1 ---------- */
  const SIDE = 19, SPAN = 3.5, STAGES = 8;
  let sheet = null;
  const net = (cols, rows, seed, w, h) => {
    const r = seeded(seed), at = [], tris = [], jog = (i, n) => (i && i < n - 1 ? (r() - .5) * 1.5 / (n - 1) : 0); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) at.push([(i / (cols - 1) * 2 - 1 + jog(i, cols)) * w, (j / (rows - 1) * 2 - 1 + jog(j, rows)) * h]);
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) { const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1; tris.push(...(r() < .5 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]])); } return { at, tris };
  };
  /* The sheet is wrapped round the sphere, as one wraps a ball, and shaken while the sphere shrinks; its own stiffness does the creasing. */
  const wrap = (x, y, c) => { const m = Math.hypot(x, y) || 1, a = m / c; return [Math.sin(a) * x / m, Math.sin(a) * y / m, Math.cos(a)]; };
  const fold = () => {
    if (sheet) return sheet; const { at, tris } = net(SIDE, SIDE, 4, SPAN, SPAN), r = seeded(9), n = at.length, p = new Float64Array(n * 3), limit = at.map(() => (r() < .3 ? .78 + r() * .12 : .93 + r() * .1)), seen = new Set(), rods = [], WIDE = 5; at.forEach(([x, y], i) => wrap(x, y, WIDE).forEach((v, j) => { p[i * 3 + j] = v * WIDE; }));
    for (const t of tris) for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) { const k = Math.min(a, b) * n + Math.max(a, b); if (seen.has(k)) continue; seen.add(k); rods.push([a * 3, b * 3, Math.hypot(at[a][0] - at[b][0], at[a][1] - at[b][1])]); }
    const stages = [Float32Array.from(at.flatMap(([x, y]) => [x, y, 0]))], STEPS = 26 * STAGES;
    for (let s = 1; s <= STEPS; s++) {
      const f = s / STEPS, cage = lerp(WIDE, 1, ease.out(f) * .7 + f * .3), pull = .05 * (1 - f) + .008;
      for (let i = 0; i < n; i++) { const o = i * 3, w = wrap(at[i][0], at[i][1], cage), m = Math.hypot(p[o], p[o + 1], p[o + 2]) || 1, k = 1 + Math.max(0, .86 - m / cage) * .1; for (let j = 0; j < 3; j++) p[o + j] = p[o + j] * k + (w[j] * cage * .94 - p[o + j]) * pull + (r() - .5) * .05; }
      for (let it = 0; it < 5; it++) {
        for (const [a, b, l] of rods) { const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1, k = (d - l) / d * .48; p[a] += x * k; p[a + 1] += y * k; p[a + 2] += z * k; p[b] -= x * k; p[b + 1] -= y * k; p[b + 2] -= z * k; }
        for (let i = 0; i < n; i++) { const o = i * 3, m = Math.hypot(p[o], p[o + 1], p[o + 2]), far = cage * limit[i]; if (m > far) for (let j = 0; j < 3; j++) p[o + j] *= far / m; }
      }
      if (s % 26 === 0) { const c = Float32Array.from(p); let z = 0; for (let i = 2; i < c.length; i += 3) z += c[i] / n; if (s < STEPS) for (let i = 2; i < c.length; i += 3) c[i] -= z * (1 - f); stages.push(c); }
    }
    return (sheet = { at, tris, stages });
  };

  /* ---------- four kinds of paper: the print on the front, the plain back, how much it shines ---------- */
  const fish = (c, x, y, s, col, w) => { c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = col; c.lineWidth = w / s; c.lineCap = c.lineJoin = 'round'; c.beginPath(); spline(c, [-60, 0, -30, -30, 14, -30, 52, 0, 14, 30, -30, 30], true); c.moveTo(48, 0); c.lineTo(88, -30); c.lineTo(80, 0); c.lineTo(88, 30); c.lineTo(48, 0); c.stroke(); c.beginPath(); c.arc(-26, -7, 4, 0, TAU); c.moveTo(-8, -20); c.quadraticCurveTo(4, 0, -8, 20); c.moveTo(12, -14); c.quadraticCurveTo(20, 0, 12, 14); c.stroke(); c.restore(); };
  const KINDS = [
    { name: '稿纸', face: '#fffaf0', back: '#f7f0e0', shine: 0, print(c, S) { c.strokeStyle = '#dd8f74'; const n = 12, m = 34, g = (S - m * 2) / n; for (let i = 0; i <= n; i++) { c.lineWidth = i % n ? 2.6 : 5; line(c, m + i * g, m, m + i * g, S - m); if (i < n) for (const o of [0, .74]) { c.lineWidth = 2; line(c, m, m + (i + o) * g, S - m, m + (i + o) * g); } } fish(c, S * .47, S * .5, 2.1, '#3a5a94', 9); } },
    { name: '报纸', face: '#eceae2', back: '#e5e2d8', shine: 0, print(c, S) { const r = seeded(6); c.fillStyle = '#3a3d44'; c.fillRect(30, 26, S - 60, 44); c.fillStyle = '#eceae2'; for (let i = 0; i < 9; i++) c.fillRect(48 + i * 48, 36, 26, 24); c.fillStyle = '#6d6f74'; for (let k = 0; k < 4; k++) for (let y = 88; y < S - 26; y += 13) { if (k > 1 && y > 196 && y < 356) continue; c.fillRect(30 + k * 115, y, y % 78 < 13 ? 50 + r() * 30 : 88 + r() * 14, 5.5); } c.fillStyle = '#a9aaa8'; c.fillRect(260, 200, 218, 150); c.fillStyle = '#54575d'; c.save(); c.translate(368, 280); c.scale(56, 56); c.fill(CT.pawPath); c.restore(); } },
    { name: '包装纸', face: '#d8432f', back: '#fbf1e2', shine: .12, print(c, S) { c.strokeStyle = '#fbe6cf'; c.lineWidth = 5; const q = S / 6; for (let j = 0; j <= 13; j++) for (let i = -1; i <= 6; i++) for (const k of [1, .66, .32]) { c.fillStyle = '#d8432f'; c.beginPath(); c.arc((i + (j % 2 ? .5 : 0)) * q + q / 2, j * q * .5, q * .5 * k, Math.PI, TAU); if (k === 1) c.fill(); c.stroke(); } } },
    { name: '锡纸', face: '#c8d0da', back: '#e6c874', shine: 1, print() {} },
  ];
  const prints = [], print = k => { if (prints[k]) return prints[k]; const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = KINDS[k].face; x.fillRect(0, 0, S, S); KINDS[k].print(x, S); return (prints[k] = c); };

  /* The ball drawn facet by facet: for the cloth on the home screen, and for the toy itself where there is no WebGL. */
  CT.art.paperBall = (c, R, kind = 0, m = [1, 0, 0, 0, 1, 0, 0, 0, 1], lines = true, stage = STAGES) => {
    const { at, tris, stages } = fold(), p = stages[stage], K = KINDS[kind], P = at.map((_, i) => { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; return [(m[0] * x + m[1] * y + m[2] * z) * R, (m[3] * x + m[4] * y + m[5] * z) * R, m[6] * x + m[7] * y + m[8] * z]; });
    c.lineJoin = 'round'; for (const { t, z } of tris.map(t => ({ t, z: P[t[0]][2] + P[t[1]][2] + P[t[2]][2] })).filter(o => o.z > -.3).sort((a, b) => a.z - b.z)) {
      const [A, B, D] = t.map(i => P[i]), ux = B[0] - A[0], uy = B[1] - A[1], uz = (B[2] - A[2]) * R, vx = D[0] - A[0], vy = D[1] - A[1], vz = (D[2] - A[2]) * R; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const front = nz > 0, l = (Math.hypot(nx, ny, nz) || 1) * (front ? 1 : -1), d = (nx * -.5 + ny * -.62 + nz * .6) / l, far = clamp(Math.hypot((A[0] + B[0] + D[0]) / 3 / R, (A[1] + B[1] + D[1]) / 3 / R, z / 3));
      const base = front ? K.face : K.back, k = clamp(.5 + d * .62) * (.55 + .45 * smooth(.5, .95, far)); c.fillStyle = c.strokeStyle = mix(mix(base, '#4b3f5c', .5), mix(base, '#ffffff', .4), k); c.lineWidth = .02 * R; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(D[0], D[1]); c.closePath(); c.fill(); c.stroke();
      if (!front || !lines || kind) continue; c.strokeStyle = alpha('#d98468', .75); c.lineWidth = .03 * R; const uv = t.map(i => at[i]); for (const o of [0, 1]) for (let g = -SPAN; g <= SPAN; g += SPAN / 6) { const hit = []; for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) { const a = uv[i][o] - g, b = uv[j][o] - g; if (a * b < 0) { const f = a / (a - b), q = [A, B, D]; hit.push([lerp(q[i][0], q[j][0], f), lerp(q[i][1], q[j][1], f)]); } } if (hit.length === 2) line(c, ...hit[0], ...hit[1]); }
    }
  };

  /* ---------- drawing with WebGL ---------- */
  const LIT = `
uniform float shine;
vec3 lit(vec3 c, vec3 n, float ao, float crease) {
  float d = dot(n, vec3(-.501, -.622, .602)), k = clamp(.5 + d * .62, 0., 1.);
  vec3 dull = c * mix(vec3(.50, .45, .58), vec3(1.07, 1.06, 1.04), k * ao) + crease * .07;
  float m = .5 + .5 * sin(n.x * 7. - n.y * 5. + 1.2), s = pow(max(0., dot(n, normalize(vec3(-.42, -.5, 1.)))), 26.);
  vec3 foil = c * mix(vec3(.30, .32, .42), vec3(1.16), smoothstep(.15, .85, m) * .75 + k * .25) * mix(.7, 1., ao) + s * .55;
  return mix(dull, foil, shine);
}`;
  const VS_BALL = `in vec3 a, b, e; in vec2 t; uniform mat3 turn; uniform float f, half_; uniform vec3 press; out vec3 P, bar; out vec2 uv;
void main() { vec3 p = turn * mix(a, b, f); vec2 d = vec2(cos(press.x), sin(press.x)); float l = dot(p.xy, d); p.xy += d * l * press.y + p.xy * press.z; P = p; bar = e; uv = t; gl_Position = vec4(p.x / half_, -p.y / half_, -p.z / half_ * .5, 1.); }`;
  const FS_BALL = LIT + `in vec3 P, bar; in vec2 uv; uniform sampler2D face; uniform vec3 back; uniform float ball; out vec4 o;
void main() { vec3 n = normalize(cross(dFdx(P), dFdy(P))); if (n.z < 0.) n = -n; vec3 c = gl_FrontFacing ? back : texture(face, uv).rgb; float m = min(bar.x, min(bar.y, bar.z)), ao = mix(1., mix(.5, 1., smoothstep(.5, .96, length(P))) * smoothstep(-.9, .2, P.z), ball); o = vec4(lit(c, n, ao, 1. - smoothstep(.0, .07, m)), 1.); }`;
  const VS_SHEET = `in vec3 a, e; in vec2 t; uniform vec4 at; uniform vec2 R; uniform vec4 hill, dent[4]; uniform vec3 pleat; out vec3 P, bar; out vec2 uv;
void main() { vec2 p = a.xy; vec2 g = p - hill.xy; float d = length(g) / hill.z, w = atan(g.y, g.x);
  float up = 1. - smoothstep(.45, 2.7, d * (1. + .16 * sin(w * 5. + pleat.x) + .1 * sin(w * 9. + pleat.y))); up *= hill.w; float z = a.z + up * hill.z * 1.8;
  p -= g * up * (1. - up) * .22; for (int i = 0; i < 4; i++) { vec2 h = a.xy - dent[i].xy; float q = length(h) / dent[i].z; z += dent[i].w * hill.z * (.55 * exp(-(q - 1.1) * (q - 1.1) * 5.) - .5 * exp(-q * q * 3.)); }
  P = vec3(p, z); bar = e; uv = t;
  vec2 q = at.xy + vec2(at.z * p.x - at.w * p.y, at.w * p.x + at.z * p.y); gl_Position = vec4(q / R * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }`;
  const FS_SHEET = LIT + `in vec3 P, bar; in vec2 uv; uniform vec4 at; uniform vec3 pleat; uniform sampler2D face; out vec4 o;
void main() { vec3 n = normalize(cross(dFdx(P), dFdy(P))); if (n.z < 0.) n = -n; n.xy = vec2(at.z * n.x - at.w * n.y, at.w * n.x + at.z * n.y); vec2 e = min(uv, 1. - uv); e.y *= pleat.z; float rim = min(e.x, e.y), a = clamp(rim / fwidth(rim), 0., 1.), m = min(bar.x, min(bar.y, bar.z)), k = clamp(.6 + (dot(n, vec3(-.501, -.622, .602)) - .602) * .68, 0., 1.); vec3 c = texture(face, uv).rgb * mix(vec3(.55, .48, .58), vec3(1.27, 1.25, 1.2), k) + (1. - smoothstep(0., .06, m)) * .035; o = vec4(min(c, 1.), 1.) * a; }`;
  const VS_BOX = `in vec2 p; uniform vec4 box, at; uniform vec2 R; out vec2 q; void main() { q = p * box.xy; vec2 s = at.xy + vec2(at.z * q.x - at.w * q.y, at.w * q.x + at.z * q.y); gl_Position = vec4(s / R * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }`;
  const FS_SOFT = `in vec2 q; uniform vec4 box, tone; uniform vec2 core; out vec4 o; void main() { vec2 d = abs(q) - core; float s = length(max(d, 0.)) - box.z, a = tone.a * (1. - smoothstep(-box.w, box.w, s)); o = vec4(tone.rgb * a, a); }`;
  const FS_SHOW = `in vec2 q; uniform vec4 box; uniform float cut; uniform sampler2D pic; out vec4 o; void main() { o = texture(pic, (vec2(.5) + vec2(q.x, -q.y) / box.xy * .5) * cut); }`;
  /* Everything that belongs to the drawing surface is made once and kept with it. */
  const kit = G => G.paper || (G.paper = (() => {
    const gl = G.gl, { at, tris, stages } = fold(), n = tris.length * 3, hold = (data, size) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return { b, size }; };
    const forms = new Float32Array(stages.length * n * 3); stages.forEach((p, s) => tris.forEach((t, i) => t.forEach((v, j) => { for (let o = 0; o < 3; o++) forms[((s * n) + i * 3 + j) * 3 + o] = p[v * 3 + o]; }))); const skin = new Float32Array(tris.flatMap(t => t.flatMap((v, j) => [at[v][0] / SPAN * .5 + .5, at[v][1] / SPAN * .5 + .5, j === 0 ? 1 : 0, j === 1 ? 1 : 0, j === 2 ? 1 : 0])));
    return { n, ball: G.program(VS_BALL, FS_BALL), sheet: G.program(VS_SHEET, FS_SHEET), soft: G.program(VS_BOX, FS_SOFT), show: G.program(VS_BOX, FS_SHOW), forms: hold(forms), skin: hold(skin), quad: hold(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), faces: [], tile: G.target(1300, 1300, true) };
  })());

  /* The brown paper of a parcel, with its old folds, a stamp and an address nobody can read. */
  const parcel = (W, H) => {
    const c = document.createElement('canvas'), k = 1024 / W; c.width = 1024; c.height = Math.round(H * k); const x = c.getContext('2d'), r = seeded(31), h = c.height; x.fillStyle = '#d9b587'; x.fillRect(0, 0, 1024, h);
    for (let i = 0; i < 900; i++) { x.strokeStyle = i % 3 ? 'rgba(255,240,214,.12)' : 'rgba(120,80,44,.1)'; x.lineWidth = .8 + r(); const a = r() * 1024, b = r() * h, d = r() * TAU, l = 6 + r() * 26; line(x, a, b, a + Math.cos(d) * l, b + Math.sin(d) * l); }
    for (const [a, b, e, f] of [[1024 / 3, 0, 1024 / 3, h], [2048 / 3, 0, 2048 / 3, h], [0, h / 2, 1024, h / 2]]) { x.strokeStyle = 'rgba(105,66,34,.3)'; x.lineWidth = 3; line(x, a, b, e, f); x.strokeStyle = 'rgba(255,240,214,.4)'; x.lineWidth = 2; line(x, a + 3, b + 3, e + 3, f + 3); }
    x.save(); x.translate(830, h * .24); x.rotate(-.1); x.strokeStyle = x.fillStyle = 'rgba(200,60,42,.82)'; x.lineWidth = 7; x.beginPath(); x.roundRect(-112, -52, 224, 104, 14); x.stroke(); x.font = `800 62px ${CT.FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('易碎', 0, 4); x.restore(); fish(x, 172, h * .74, 1.05, 'rgba(120,76,40,.6)', 6);
    x.strokeStyle = 'rgba(70,58,58,.45)'; x.lineWidth = 5; x.lineCap = 'round'; for (let i = 0; i < 4; i++) { x.beginPath(); const y = h * .16 + i * 34, q = []; for (let j = 0; j <= 12 - i * 2; j++) q.push(76 + j * 20, y + (r() - .5) * 15); spline(x, q); x.stroke(); } return c;
  };

  /* ---------- turning: three rows of a matrix, from the paper's own space to the screen ---------- */
  const times = (a, b) => a.map((_, i) => { const r = (i / 3 | 0) * 3, c = i % 3; return a[r] * b[c] + a[r + 1] * b[c + 3] + a[r + 2] * b[c + 6]; });
  const about = (x, y, z, a) => { const c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; };
  const pose = m => { const a = Math.acos(clamp((m[0] + m[4] + m[8] - 1) / 2, -1, 1)), v = [m[7] - m[5], m[2] - m[6], m[3] - m[1]], l = Math.hypot(...v); return l < 1e-4 ? [1, 0, 0, a] : [...v.map(e => e / l), a]; };

  CT.toys.push({
    id: 'paper', name: '纸团', ground: C.ground, ink: '#26324a', gl: true,
    keys: { catch: '被按扁', call: '沙沙响', wiggle: '抖一抖', dash: '突然滚开', hide: '钻到纸下', swap: '换一种纸' },
    tip: '鼠标带着纸团滚，滚到大纸底下试试',
    make: app => new PaperToy(app),
  });

  class PaperToy {
    constructor(app) { this.app = app; this.fx = new FX(); this.hand = new Hand(); this.t = 0; this.kind = 0; this.m = about(.3, .8, .52, 1); this.wide = new Spring(0, 520, 15); this.loose = new Spring(0, 60, 9); this.paws = new Map(); this.dents = []; this.pleat = [0, 0]; }
    resize(w, h, u) {
      const first = !this.w; this.w = w; this.h = h; this.u = u; this.R = 76 * u; const tall = w / h < 1.02, W = Math.min(w * (tall ? .78 : .46), 800 * u), H = W * .7, a = tall ? -.1 : -.16; this.sheet = { x: w * (tall ? .54 : .69), y: h * (tall ? .69 : .58), W, H, a, c: Math.cos(a), s: Math.sin(a) };
      this.hand.area(w * .09, h * .12, w * .91, h * .88); if (first) this.enter(); this.gl();
    }
    paint(c) {
      const { w, h, u } = this; c.fillStyle = C.ground; c.fillRect(0, 0, w, h);
      /* asanoha, the hemp-leaf pattern, sewn in white thread */
      const s = 92 * u, H = s * Math.sqrt(3) / 2; c.strokeStyle = alpha(C.stitch, .2); c.lineWidth = 2.4 * u; c.lineCap = 'round'; c.setLineDash([8 * u, 7 * u]); c.beginPath();
      for (let j = -1; j * H < h + H; j++) for (let i = -1; (i - 1) * s < w; i++) { const x = (i + (j & 1 ? .5 : 0)) * s, y = j * H; for (const q of [0, 1]) { const T = q ? [[x, y], [x + s, y], [x + s / 2, y + H]] : [[x + s / 2, y - H], [x + s, y], [x, y]], g = [(T[0][0] + T[1][0] + T[2][0]) / 3, (T[0][1] + T[1][1] + T[2][1]) / 3]; for (const v of T) { c.moveTo(g[0], g[1]); c.lineTo(v[0], v[1]); } if (!q) { for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { c.moveTo(...T[a]); c.lineTo(...T[b]); } } } }
      c.stroke(); c.setLineDash([]); const g = c.createRadialGradient(w * .4, h * .35, 0, w * .5, h * .5, Math.hypot(w, h) * .62); g.addColorStop(0, 'rgba(255,226,206,.16)'); g.addColorStop(.55, 'rgba(255,226,206,0)'); g.addColorStop(1, 'rgba(50,20,40,.16)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
    enter() { const { w, h } = this; this.fx.clear(); this.x = w * .3; this.y = h * .45; this.z = this.h * .5; this.vx = this.vy = 0; this.vz = 0; this.free = .5; this.under = false; this.sneak = 0; this.shiver = 0; this.next = 9; this.path = 0; this.turn = null; this.held = null; this.hand.place(this.x, this.y); this.hand.go('wait', .8); }
    /* From the screen to the sheet's own space, and how far inside its edge a place is. */
    local(x, y) { const S = this.sheet, dx = x - S.x, dy = y - S.y; return [dx * S.c + dy * S.s, -dx * S.s + dy * S.c]; }
    inside(x, y) { const S = this.sheet, [a, b] = this.local(x, y); return Math.min(S.W / 2 - Math.abs(a), S.H / 2 - Math.abs(b)); }
    crackle(v = 1) { CT.sfx.paper(this.x / this.w, v); }
    scraps(n, power = 1) { const { u, x, y } = this, K = KINDS[this.kind]; for (let i = 0; i < n; i++) { const a = rand(TAU), v = rand(160, 420) * u * power; this.fx.add({ kind: 'leaf', x: x + Math.cos(a) * this.R * .6, y: y + Math.sin(a) * this.R * .6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * u, g: 320 * u, drag: 2.6, size: rand(7, 13) * u, rot: rand(TAU), vr: rand(-7, 7), life: rand(.5, .95), color: chance(.5) ? K.face : K.back }); } }
    dent(x, y, k = 1) { const [a, b] = this.local(x, y); this.dents.push({ x: a, y: b, k, r: rand(52, 70) * this.u }); if (this.dents.length > 4) this.dents.shift(); }
    /* Sent off by a paw: it rolls freely for a moment and hops. */
    knock(a, v, hop = 1) { const { u } = this; this.vx = Math.cos(a) * v * u; this.vy = Math.sin(a) * v * u; this.vz = (this.under ? 180 : 520) * hop * u; this.free = rand(.55, .95); this.pleat = [rand(TAU), rand(TAU)]; if (!this.app.human) { this.hand.interest = { x: this.x, y: this.y }; } this.crackle(1); }
    squeeze(word = true) { const { u } = this; this.wide.kick(7); this.loose.kick(9); CT.sfx.crunch(this.x / this.w); this.fx.burst(this.x, this.y, { u: u * 1.15, r: 96, n: 10, stars: 0 }); this.scraps(6); if (this.under) this.dent(this.x, this.y, 1.3); if (word) this.fx.word(this.x + rand(-90, 90) * u, this.y - 130 * u, pick(['咔嚓！', '抓到啦', '哗啦！']), { size: 58 * u }); }
    paw(p) {
      const { u, R } = this, dx = this.x - p.x, dy = this.y - p.y, d = Math.hypot(dx, dy); this.fx.paw(p.x, p.y, { size: 42 * u, color: C.stitch, alpha: .55 }); this.paws.set(p.id, { x: p.x, y: p.y, r: p.r }); if (this.turn) { this.crackle(.7); return; }
      if (d < R * 1.1 + p.r) { this.sneak = 0; if (d < R * .5 && !this.held) { this.squeeze(); this.held = { id: p.id, t: 0, max: rand(.16, .34) }; this.vx = this.vy = 0; } else { this.squeeze(chance(.35)); this.knock(Math.atan2(dy, dx) + rand(-.3, .3), rand(1300, 1900)); } }
      else if (this.inside(p.x, p.y) > 0) { this.dent(p.x, p.y); CT.sfx.paper(p.x / this.w, .9); if (d < 330 * u) this.knock(Math.atan2(dy, dx) + rand(-.5, .5), rand(700, 1100), .7); }
      else { CT.sfx.soft(p.x / this.w, .6); this.fx.ring(p.x, p.y, { r0: 14 * u, r1: 74 * u, width: 5 * u, color: C.stitch, life: .5 }); if (d < 300 * u) this.knock(Math.atan2(dy, dx) + rand(-.6, .6), rand(500, 800), .8); }
      if (!this.app.human && chance(.6)) this.hand.interest = { x: p.x, y: p.y };
    }
    /* A paw that slides into the ball pushes it along. */
    pawMove(p) { const q = this.paws.get(p.id); if (!q) return; const vx = p.x - q.x, vy = p.y - q.y; q.x = p.x; q.y = p.y; if (this.turn || (this.held && this.held.id === p.id)) return; const dx = this.x - p.x, dy = this.y - p.y, d = Math.hypot(dx, dy) || 1, gap = this.R + q.r * .8 - d; if (gap > 0) { this.x += dx / d * gap * .6; this.y += dy / d * gap * .6; this.vx += vx * 14 + dx / d * 260 * this.u; this.vy += vy * 14 + dy / d * 260 * this.u; this.free = Math.max(this.free, .4); this.crackle(.4); } }
    pawUp(id) { this.paws.delete(id); if (this.held && this.held.id === id) this.held.up = true; }
    act(name) {
      const { u, w, h } = this; if (this.turn) return;
      if (name === 'catch') { this.squeeze(); this.held = { id: 'key', t: 0, max: .5 }; this.vx = this.vy = 0; }
      if (name === 'call') { for (let i = 0; i < 5; i++) this.fx.after(i * .09, () => { this.crackle(.9); this.loose.kick(2.4); this.wide.kick(i % 2 ? 1.6 : -1.6); }); this.fx.word(this.x + 100 * u, this.y - 112 * u, '沙沙沙', { size: 50 * u }); }
      if (name === 'wiggle') { this.shiver = 1.2; this.crackle(.8); }
      if (name === 'dash') { this.sneak = 0; this.knock(Math.atan2(h * rand(.25, .75) - this.y, (this.x < w / 2 ? w * .92 : w * .08) - this.x), 2100, 1.1); CT.sfx.whoosh(this.x / w, .7); }
      if (name === 'hide') { this.sneak = 3.6; this.free = 0; CT.sfx.whoosh(this.x / w, .6); }
      if (name === 'swap') { this.turn = { t: 0, to: (this.kind + 1) % KINDS.length, from: pose(this.m), done: false }; this.held = null; this.sneak = 0; this.vx = this.vy = 0; CT.sfx.unfold(this.x / w); this.scraps(5); }
    }
    /* It opens flat, turns over, is another kind of paper, and is screwed up again. */
    change(dt) {
      const T = this.turn, was = T.t; T.t += dt; const { t } = T, u = this.u, X = clamp(this.x, Math.min(this.w / 2, 300 * u), Math.max(this.w / 2, this.w - 300 * u)), Y = clamp(this.y, Math.min(this.h / 2, 290 * u), Math.max(this.h / 2, this.h - 290 * u)); this.x = damp(this.x, X, 9, dt); this.y = damp(this.y, Y, 9, dt); this.z = damp(this.z, 0, 12, dt);
      this.stage = STAGES * (1 - ease.inOut(clamp(t / .42)) + ease.inOut(clamp((t - 1.18) / .46))); const flip = clamp((t - .56) / .36), k = ease.inOut(clamp(t / .36)); if (flip >= .5 && !T.done) { T.done = true; this.kind = T.to; }
      this.m = times(about(0, 1, 0, flip < .5 ? -Math.PI * ease.inOut(flip) : Math.PI * (1 - ease.inOut(flip))), about(T.from[0], T.from[1], T.from[2], T.from[3] * (1 - k))); if (was < 1.18 && t >= 1.18) CT.sfx.crunch(this.x / this.w); if (was < .56 && t >= .56) CT.sfx.whoosh(this.x / this.w, .4); if (t > 1.68) { this.turn = null; this.stage = STAGES; this.wide.kick(3); this.hand.place(this.x, this.y); this.hand.go('wait', .5); }
    }
    update(dt) {
      this.t += dt; const { u, w, h, app, R } = this; this.wide.step(dt); this.loose.step(dt); for (const d of this.dents) d.k = damp(d.k, 0, 2.6, dt); this.fx.update(dt); if (this.turn) return this.change(dt); this.stage = STAGES - clamp(Math.abs(this.loose.x) * 2.2, 0, 1.6);
      if (this.shiver > 0) this.shiver -= dt; const S = this.sheet; let tx = null, ty = 0, k = 36, c = 8.6; const human = app.human;
      if (this.held) { this.held.t += dt; this.wide.to = .16; if ((this.held.up && this.held.t > .1) || this.held.t > this.held.max) { this.held = null; this.wide.to = 0; this.squeeze(false); this.knock(rand(TAU), rand(1100, 1700)); } tx = this.x; ty = this.y; k = 200; c = 30; }
      else if (this.free > 0) { this.free -= dt; if (this.free <= 0) { this.hand.place(this.x, this.y); this.hand.go(chance(.5) ? 'wait' : 'tremble', rand(.3, .8)); } }
      else if (this.sneak > 0) { this.sneak -= dt; const a = this.t * 2.1, X = Math.cos(a) * S.W * .27, Y = Math.sin(a * 1.7) * S.H * .24; tx = S.x + X * S.c - Y * S.s; ty = S.y + X * S.s + Y * S.c; k = 30; c = 8; if (this.sneak <= 0) { this.hand.place(this.x, this.y); this.next = this.t + rand(10, 16); } }
      else if (human) { tx = app.mouse.x; ty = app.mouse.y; k = 120; c = 17; this.hand.place(tx, ty); this.next = this.t + 8; }
      else { this.hand.update(dt, u); tx = this.hand.x; ty = this.hand.y; if (this.t > this.next && !app.calm) this.sneak = rand(2.6, 4.4); }
      const n = Math.max(1, Math.ceil(dt * 180)), H = dt / n; for (let i = 0; i < n; i++) {
        const slow = this.under ? 1.5 : 1; if (tx !== null) { this.vx += ((tx - this.x) * k - this.vx * c * slow) * H; this.vy += ((ty - this.y) * k - this.vy * c * slow) * H; } else if (this.z < 1) { const f = Math.exp(-(this.under ? 2.6 : 1.35) * H); this.vx *= f; this.vy *= f; }
        this.x += this.vx * H; this.y += this.vy * H; this.vz -= 2700 * u * H; this.z += this.vz * H; if (this.z < 0) { this.z = 0; if (this.vz < -240 * u) { this.wide.kick(-this.vz / (900 * u) * 2.4); this.crackle(clamp(-this.vz / (900 * u), .2, .8)); this.vz *= -.36; this.vx += rand(-60, 60) * u; this.vy += rand(-60, 60) * u; } else this.vz = 0; }
        const v = Math.hypot(this.vx, this.vy); if (v > 4) this.roll(this.vx / v, this.vy / v, v * H / R);
      }
      /* off the edges of the screen */
      if (!human || this.free > 0) for (const [p, v, a, b] of [['x', 'vx', R * .9, w - R * .9], ['y', 'vy', R * .9, h - R * .9]]) if (this[p] < a || this[p] > b) { this[p] = clamp(this[p], a, b); const hit = Math.abs(this[v]); if ((this[p] === a) === (this[v] < 0)) this[v] *= -.62; if (hit > 260 * u) { this.wide.kick(hit / (1200 * u) * 3); this.crackle(clamp(hit / (1400 * u), .2, .9)); this.vz = Math.max(this.vz, hit * .16); } }
      const deep = this.inside(this.x, this.y), v = Math.hypot(this.vx, this.vy); if (deep < -R * .7) { if (this.under) this.crackle(.8); this.under = false; this.over = false; } else if (deep > -R * .7 && !this.under && !this.over) { if (this.z > R * .45) this.over = true; else { this.under = true; this.crackle(.9); this.pleat = [rand(TAU), rand(TAU)]; } }
      this.path += v * dt; if (this.path > (this.under ? 46 : 84) * u) { this.path = 0; CT.sfx.paper(this.x / w, clamp(v / (1500 * u), .06, .42) * (this.under ? 1.5 : .8)); if (this.under) this.pleat = this.pleat.map(p => p + rand(-.9, .9)); }
      this.hill = damp(this.hill || 0, this.under ? 1 : 0, 16, dt); this.speed = v;
    }
    roll(c, s, a) { const q = Math.cos(a), d = Math.sin(a), e = q - 1; this.m = times([c * c * e + 1, c * s * e, c * d, c * s * e, s * s * e + 1, s * d, -c * d, -s * d, q], this.m); }

    /* ---- drawing ---- */
    gl() { const G = this.app.glx; if (!G || !G.ok) return; const K = kit(G), S = this.sheet, g = G.gl, { at, tris } = net(27, 19, 12, S.W / 2, S.H / 2), r = seeded(3), lift = at.map(() => (r() - .5) * 8.5 * this.u); const data = new Float32Array(tris.flatMap(t => t.flatMap((v, j) => [at[v][0], at[v][1], lift[v], at[v][0] / S.W + .5, at[v][1] / S.H + .5, j === 0 ? 1 : 0, j === 1 ? 1 : 0, j === 2 ? 1 : 0]))); if (!K.big) K.big = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, K.big); g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW); K.count = tris.length * 3; if (K.wrap) g.deleteTexture(K.wrap); K.wrap = G.image(parcel(S.W, S.H)); }
    draw(ctx) {
      const { u, R, app, w, h } = this, G = app.glx, shake = this.shiver > 0 ? smooth(0, .3, this.shiver) : 0, X = this.x + Math.sin(this.t * 63) * 7 * u * shake, Y = this.y + Math.sin(this.t * 71 + 1) * 5 * u * shake, big = 1 + this.z / (1000 * u); this.fx.draw(ctx, true);
      if (G && G.ok) this.paper(G, X, Y, big, shake); else { const S = this.sheet, ball = () => { oval(ctx, X + 12 * u, Y + 16 * u, R, R * .96, 0, 'rgba(50,20,40,.25)'); ctx.save(); ctx.translate(X, Y - this.z * .3); CT.art.paperBall(ctx, R * big, this.kind, this.m); ctx.restore(); }; if (!this.over) ball(); ctx.save(); ctx.translate(S.x, S.y); ctx.rotate(S.a); ctx.fillStyle = '#d9b587'; ctx.fillRect(-S.W / 2, -S.H / 2, S.W, S.H); if (this.under) { const [a, b] = this.local(X, Y); ctx.beginPath(); ctx.rect(-S.W / 2, -S.H / 2, S.W, S.H); ctx.clip(); oval(ctx, a + 10 * u, b + 12 * u, R * 1.3, R * 1.2, 0, 'rgba(105,66,34,.28)'); oval(ctx, a - 6 * u, b - 8 * u, R, R * .9, 0, 'rgba(255,240,214,.35)'); } ctx.restore(); if (this.over) ball(); }
      this.fx.draw(ctx);
    }
    paper(G, X, Y, big, shake) {
      const K = kit(G), gl = G.gl, { u, w, h, R, app } = this, S = this.sheet, d = app.dpr, attr = (P, name, buf, size, stride, off) => { const a = P.a[name]; if (a === undefined) return; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, stride * 4, off * 4); };
      /* the ball into a small picture at twice the size, which smooths its edges */
      const st = clamp(this.stage ?? STAGES, 0, STAGES), i = Math.min(STAGES - 1, Math.floor(st)), open = 1 - st / STAGES, half = lerp(1.32, SPAN * 1.45, smooth(0, .5, open)), B = K.ball, kind = KINDS[this.kind], back = rgb(kind.back), T = K.tile, px = Math.min(T.w, Math.ceil(half * R * big * 2 * d * 2)), m = this.m, v = this.speed || 0, sq = this.wide.x;
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.viewport(0, 0, px, px); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, px, px); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(B.p); if (!K.faces[this.kind]) K.faces[this.kind] = G.image(print(this.kind)); G.bind(0, K.faces[this.kind], B.u.face);
      gl.uniformMatrix3fv(B.u.turn, false, [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]); gl.uniform1f(B.u.f, st - i); gl.uniform1f(B.u.half_, half); gl.uniform3f(B.u.press, Math.atan2(this.vy, this.vx), clamp(v / (9000 * u), 0, .12), clamp(sq, -.3, .5)); gl.uniform3f(B.u.back, back[0] / 255, back[1] / 255, back[2] / 255); gl.uniform1f(B.u.shine, kind.shine); gl.uniform1f(B.u.ball, 1 - smooth(.1, .6, open));
      attr(B, 'a', K.forms.b, 3, 3, i * K.n * 3); attr(B, 'b', K.forms.b, 3, 3, (i + 1) * K.n * 3); attr(B, 't', K.skin.b, 2, 5, 0); attr(B, 'e', K.skin.b, 3, 5, 2); gl.drawArrays(gl.TRIANGLES, 0, K.n); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
      G.begin(this.app.gl.width, this.app.gl.height);
      const soft = (x, y, a, b, cx, cy, r, blur, col, k) => { const P = K.soft; gl.useProgram(P.p); gl.uniform2f(P.u.R, w, h); gl.uniform4f(P.u.at, x, y, Math.cos(a), Math.sin(a)); gl.uniform4f(P.u.box, cx + r + blur, cy + r + blur, r, blur); gl.uniform2f(P.u.core, cx, cy); const c = rgb(col); gl.uniform4f(P.u.tone, c[0] / 255, c[1] / 255, c[2] / 255, k); attr(P, 'p', K.quad.b, 2, 2, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
      const ball = () => {
        const e = half * R * big, P = K.show, far = this.z, g = 1 - open, flat = smooth(.86, 1, open), a = SPAN * R * .92 * flat, cage = lerp(5, 1, ease.out(g) * .7 + g * .3); soft(X + (9 + far * .22) * u, Y + (14 + far * .3) * u, 0, 0, a, a, lerp(R * .74 * Math.min(cage, 2.9), 20 * u, flat), (15 + far * .06) * u, C.shade, .42 / (1 + far / (420 * u)));
        gl.useProgram(P.p); gl.uniform2f(P.u.R, w, h); gl.uniform4f(P.u.at, X, Y - far * .28, 1, 0); gl.uniform4f(P.u.box, e, e, 0, 0); G.bind(0, T.t, P.u.pic); gl.uniform1f(P.u.cut, px / T.w); attr(P, 'p', K.quad.b, 2, 2, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      const big_ = () => {
        const P = K.sheet; soft(S.x + 7 * u, S.y + 11 * u, S.a, 0, S.W / 2 - 12 * u, S.H / 2 - 12 * u, 6 * u, 17 * u, C.shade, .36); gl.useProgram(P.p); const [a, b] = this.local(X, Y); gl.uniform4f(P.u.at, S.x, S.y, S.c, S.s); gl.uniform2f(P.u.R, w, h); gl.uniform4f(P.u.hill, a, b, R * (1 + this.wide.x * .2), this.hill || 0); gl.uniform3f(P.u.pleat, this.pleat[0] + shake * Math.sin(this.t * 60) * .4, this.pleat[1], S.H / S.W); const q = new Float32Array(16); for (let j = 0; j < 4; j++) { const e = this.dents[j]; q.set(e ? [e.x, e.y, e.r, e.k] : [0, 0, 1, 0], j * 4); } gl.uniform4fv(P.u['dent[0]'], q); gl.uniform1f(P.u.shine, 0); G.bind(0, K.wrap, P.u.face); attr(P, 'a', K.big, 3, 8, 0); attr(P, 't', K.big, 2, 8, 3); attr(P, 'e', K.big, 3, 8, 5); gl.drawArrays(gl.TRIANGLES, 0, K.count);
      };
      if (this.over || this.turn) { big_(); ball(); } else { ball(); big_(); }
    }
  }
}

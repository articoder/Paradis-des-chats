/* What the cats of the back yard look like: their coats, eyes and builds, and the drawing of them.
   Skin and hairs take their colours from one function per cat, which is asked once for every place. */
{
  const { clamp, lerp, smooth, noise, rgb, mix } = CT, { grow, toHead, ROOT, LINK, LINKS, H, LIFT, vec: { add, sub, unit, cross } } = CT.catBones;

  /* The yard is seen from the front left and from above, without perspective. */
  const PSI = 36 * Math.PI / 180, PHI = 33 * Math.PI / 180, cs = Math.cos(PSI), sn = Math.sin(PSI), cf = Math.cos(PHI), sf = Math.sin(PHI);
  const VIEW = CT.yardView = { PSI, right: [cs, 0, sn], up: [sn * sf, cf, -cs * sf], near: [-sn * cf, sf, cs * cf], flat: (x, y, z) => [x * cs + z * sn, (z * cs - x * sn) * sf - y * cf], /* the place on a floor of height y under a point of the picture */ floor: (sx, sy, y) => { const d = (sy + y * cf) / sf; return [sx * cs - d * sn, sx * sn + d * cs]; } };

  /* ---------- coats ---------- */
  const to = (c, hex, k) => { if (k <= 0) return c; const t = rgb(hex); k = Math.min(1, k); return [lerp(c[0], t[0], k), lerp(c[1], t[1], k), lerp(c[2], t[2], k)]; }, wave = (v, lo, hi) => smooth(lo, hi, Math.cos(v)), tailAt = p => clamp((ROOT[0] - p[0]) / (LINK * LINKS));
  /* a patch with an uneven edge, 1 inside it */
  const patch = (p, x, y, z, r, seed = 0) => 1 - smooth(.88, 1.06, Math.hypot(p[0] - x, p[1] - y, p[2] - z) / r + .26 * noise(p[0] * .19 + seed, p[1] * .21 + p[2] * .17 + seed));
  const outer = p => smooth(1.5, 5, Math.abs(p[2])), up = p => clamp((p[1] - 9.5) / 14.5);
  /* stripes on the head, in its own units: down the forehead, and out from the corners of the eyes */
  const brow = h => { const x = Math.abs(h[0]); let k = 0; if (h[2] > -26 && h[1] > 8) for (const [c, w] of [[0, 1.9], [5.6, 1.9], [11.8, 2], [19, 1.8]]) k = Math.max(k, (1 - smooth(w * .6, w * 1.5, Math.abs(x - c * (1 + .012 * (h[1] - 20))))) * smooth(9 + c * .2, 18, h[1]) * smooth(-26, -8, h[2])); if (h[2] > -6) for (const [y, s, from] of [[-2, .28, 29], [-15, .1, 27]]) k = Math.max(k, (1 - smooth(1.1, 2.6, Math.abs(h[1] - y - (x - from) * s))) * smooth(from, from + 4, x) * .85); return k; };
  const tabby = (part, p, n, o) => {
    const [x, y] = p, u = up(p); let c;
    if (part === 'head') { const h = toHead(p); c = to(rgb(o.side), o.back, smooth(8, 34, h[1]) * .7 + smooth(6, -20, h[2]) * .4); c = to(c, o.pale, smooth(12, 26, h[2]) * smooth(-11, -21, h[1])); c = to(c, o.pale, (1 - smooth(5, 11, Math.hypot(Math.abs(h[0]) - 17, (h[1] - 11.4) * 1.3))) * .55 * smooth(0, 10, h[2])); return to(c, o.bar, brow(h) * .85); }
    if (part === 'ear') return to(rgb(o.back), o.bar, .2); if (part === 'tuft') return rgb(o.pale);
    if (part === 'tail') { const t = tailAt(p); c = to(rgb(o.side), o.back, smooth(17.5, 21, y) * .8); return to(c, o.bar, Math.max(wave(t * 27 * 1.42, .1, .8) * .75, smooth(.8, .9, t))); }
    if (part === 'paw') return rgb(o.paw);
    if (part === 'hind' || part === 'fore') { c = to(rgb(o.pale), o.side, smooth(-1, 2.5, Math.abs(p[2]) - 3) * smooth(3, 7, y)); return to(c, o.bar, wave(y * 1.75 + x * .3, .25, .9) * .55 * smooth(3, 5, y) * (1 - smooth(15, 19, y))); }
    c = to(to(rgb(o.pale), o.side, smooth(.02, .34, u)), o.back, smooth(.5, .98, u)); if (part === 'neck' || x > 10.5) c = to(c, o.pale, smooth(.0, .9, n[0]) * smooth(1, .5, u) * .85); return to(c, o.bar, Math.max(wave(x * 1.32 + .7 * Math.sin(y * .45), .25, .95) * .5 * smooth(.16, .5, u), smooth(.93, 1, u) * smooth(4, 1.5, Math.abs(p[2])) * .55));
  };
  const COATS = {
    /* 妹宝, from the same paints as on the home screen */
    meibao(part, p, n) {
      const [x, y] = p, u = up(p), A = '#7f7369', K = '#3e3732'; let c;
      if (part === 'head') return CT.cat.tint(toHead(p), true); if (part === 'ear') return rgb('#786a60'); if (part === 'tuft') return rgb('#e6d5c0');
      if (part === 'tail') { const t = tailAt(p); c = to(to(rgb('#c9b199'), A, smooth(17.2, 19.6, y)), '#61564f', smooth(19.5, 22, y) * .6); return to(c, K, Math.max(wave(t * 27 * 1.42, .1, .85) * .75, smooth(.78, .92, t) * .95)); }
      if (part === 'paw') return to(rgb('#b19d86'), '#61564f', p[0] < -7 ? .3 : 0);
      if (part === 'fore') { c = to(rgb('#e6d5c0'), '#c9b199', smooth(2.5, 6, Math.abs(p[2])) * .7); c = to(c, A, smooth(13, 19, y) * .9); return to(c, K, wave(y * 2.1 + x * .4, .2, .9) * .5 * smooth(3.4, 5, y) * (1 - smooth(13, 16, y))); }
      if (part === 'hind') { c = to(rgb('#c9b199'), A, smooth(9, 16, y) * .8); c = to(c, '#e6d5c0', (1 - smooth(2, 5.5, Math.hypot(x + 5.4, y - 11))) * .75); return to(c, K, wave(y * 1.7 - x * .5, .3, .95) * .34 * smooth(3, 6, y)); }
      c = to(to(rgb('#e6d5c0'), '#a89d91', smooth(.02, .22, u)), A, smooth(.18, .42, u)); c = to(c, '#61564f', smooth(.45, .92, u) * .85); if (part === 'neck' || x > 10.5) { c = to(c, '#d9c5ad', smooth(-.1, .8, n[0]) * smooth(1, .4, u)); if (n[0] > 0) c = to(c, '#735744', (1 - smooth(.5, 1.7, Math.abs(y - 21.4 + x * .1))) * .2); }
      return to(c, K, Math.max(wave(x * 1.25 + .8 * Math.sin(y * .5), .2, .95) * .3 * smooth(.2, .5, u) * smooth(.75, .2, n[0]), smooth(.9, 1, u) * .35));
    },
    orange: (part, p, n) => tabby(part, p, n, { back: '#d98a3d', side: '#e8a85c', pale: '#fbeeda', bar: '#c06a24', paw: '#fffaf0' }),
    calico(part, p) {
      const W = '#fcf7ee', O = '#e09447', K = '#3f3835'; let c = rgb(W);
      if (part === 'head') { const h = toHead(p), e = noise(h[0] * .05, h[1] * .05 + 3) * 9; c = to(c, O, smooth(3, 7, h[0] + e) * smooth(4, 12, h[1] - Math.abs(h[0]) * .12 + e)); return to(c, K, smooth(8, 12, -h[0] + e) * smooth(-6, 3, h[1] - e)); }
      if (part === 'ear') return rgb(p[2] < 0 ? O : K); if (part === 'tuft') return rgb('#fff6ea'); if (part === 'tail') { const t = tailAt(p); return to(to(c, K, smooth(.08, .16, t)), O, smooth(.5, .56, t + .1 * noise(p[1], p[2])) * (1 - smooth(.86, .92, t))); } if (part === 'paw') return c;
      c = to(c, O, Math.max(patch(p, 3.5, 22, 5, 8), patch(p, -11, 14, -6, 6, 4))); return to(c, K, Math.max(patch(p, -7, 22, 3, 7, 2), patch(p, 4.4, 19, -7.5, 6.4, 7), patch(p, -10, 12, 7, 5, 9) * .95));
    },
    black(part, p) { const u = up(p); if (part === 'tuft') return rgb('#6b6470'); if (part === 'head') { const h = toHead(p); return to(rgb('#35313a'), '#4b4650', smooth(14, 34, h[2]) * .7); } return to(rgb('#322e37'), '#48434f', smooth(.2, .8, u) * .5 + (part === 'neck' && p[0] > 14 ? .3 : 0)); },
    white(part, p) { if (part === 'tuft') return rgb('#fff1ea'); return to(rgb('#fbf6ee'), '#eee3d4', part === 'trunk' ? smooth(.45, 0, up(p)) * .5 : part === 'paw' ? .15 : 0); },
    point(part, p) {
      const K = '#5a463d', S = '#efe3d0', B = '#cdb597', [x, y] = p; if (part === 'ear') return rgb('#4d3b34'); if (part === 'tuft') return rgb('#cdb59a');
      if (part === 'head') { const h = toHead(p), m = Math.hypot(h[0] * .95, (h[1] + 7) * .95, (h[2] - 40) * .55); return to(to(rgb(S), B, smooth(12, 40, h[1]) * .5), K, 1 - smooth(18, 32, m)); }
      if (part === 'tail') return to(rgb('#a88f78'), K, smooth(0, .25, tailAt(p))); if (part === 'paw') return rgb('#54413a'); if (part === 'hind' || part === 'fore') return to(rgb(S), K, smooth(14, 4, y) * .92); return to(to(rgb('#f6eee0'), S, smooth(.1, .4, up(p))), B, smooth(.5, 1, up(p)) * .8);
    },
    tuxedo(part, p, n) {
      const K = '#33303a', W = '#fcf8f0', [x, y] = p; if (part === 'ear') return rgb(K); if (part === 'tuft') return rgb('#d9cfd2');
      if (part === 'head') { const h = toHead(p), a = Math.abs(h[0]); return to(rgb(K), W, 1 - smooth(0, 3, a - (h[1] > 0 ? lerp(8, 1.5, clamp(h[1] / 28)) : 8 - h[1] * .95))); }
      if (part === 'tail') return to(rgb(K), W, smooth(.86, .92, tailAt(p))); if (part === 'paw') return rgb(W); if (part === 'fore') return to(rgb(W), K, smooth(6, 8.5, y + noise(x * .4, p[2]) * 2)); if (part === 'hind') return to(rgb(W), K, smooth(5, 7, y + noise(x * .4, 3) * 2)); if (part === 'neck' || x > 10.5) return to(rgb(K), W, smooth(.1, .4, n[0] + .15 * noise(y * .4, p[2] * .4) - (y > 24 ? .2 : 0))); return to(rgb(W), K, smooth(.12, .2, up(p) + .06 * noise(x * .25, 1)));
    },
  };
  const AMBER = ['#d2a968', '#b28045', '#593c25'], GOLD = ['#e6c55c', '#c99a2f', '#6b4a16'], LIME = ['#dfe07a', '#a9b83f', '#47541a'], BLUE = ['#a9d8ec', '#5b9cc4', '#23506f'], GREEN = ['#b9d49a', '#7ba35f', '#33502c'];
  /* size: how large the whole cat is; plump: centimetres of extra roundness */
  CT.yardCats = {
    meibao: { name: '妹宝', coat: 'meibao', eyes: AMBER, nose: '#b76a5b', ear: '#d8a294', size: 1.0, plump: .25, look: 1.12, tall: -.13 },
    orange: { name: '橘子', coat: 'orange', eyes: GOLD, nose: '#dc8f7e', ear: '#f0b9a4', size: 1.16, plump: 1.15, look: 1, tall: -.06 },
    calico: { name: '花花', coat: 'calico', eyes: GREEN, nose: '#e2958a', ear: '#f3c0b4', size: 1.08, plump: .2, look: 1.04, tall: .02 },
    black: { name: '煤球', coat: 'black', eyes: LIME, nose: '#29252c', ear: '#7a6470', size: 1.1, plump: .1, look: 1.05, tall: .06 },
    white: { name: '年糕', coat: 'white', eyes: BLUE, eyes2: GOLD, nose: '#eaa79c', ear: '#f7c9bf', size: 1.12, plump: .75, look: 1.02, tall: -.04 },
    point: { name: '可可', coat: 'point', eyes: BLUE, nose: '#4a3832', ear: '#a88478', size: 1.08, plump: -.1, look: 1.03, tall: .12 },
    tuxedo: { name: '饭团', coat: 'tuxedo', eyes: LIME, nose: '#d98f88', ear: '#c9979a', size: 1.12, plump: .5, look: 1.02, tall: 0 },
  };

  /* ---------- drawing ---------- */
  const v3 = v => `vec3(${v.map(e => e.toFixed(5)).join(',')})`, BN = CT.catBones.BONES * 2;
  const COMMON = `
const vec3 R = ${v3(VIEW.right)}, U = ${v3(VIEW.up)}, V = ${v3(VIEW.near)}, L = ${v3(unit(add(add(VIEW.right.map(e => e * -.42), [0, 1, 0], .72), VIEW.near, .5)))};
uniform vec3 low, high;
vec3 lit(vec3 c, vec3 n, float y) { float d = clamp(.5 + .5 * dot(n, L), 0., 1.); d = d * d * (3. - 2. * d); vec3 l = mix(low, high, d); l *= mix(.84, 1., smoothstep(0., .55, abs(dot(n, V)))); return c * l * mix(.74, 1., smoothstep(-2.5, 6.5, y + 3. * n.y)); }`;
  const VS = `${COMMON}
uniform vec4 B[${BN}], at, cam, shape;
in vec4 bi, bw;
vec3 spin(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void hold(out vec4 a, out vec4 b) { ivec4 i = ivec4(bi + .5) * 2; vec4 f = B[i.x]; a = f * bw.x; b = B[i.x + 1] * bw.x; for (int j = 1; j < 4; j++) { float w = bw[j]; vec4 q = B[i[j]]; if (dot(f, q) < 0.) w = -w; a += q * w; b += B[i[j] + 1] * w; } float m = length(a); a /= m; b /= m; }
vec3 move(vec4 a, vec4 b, vec3 p) { return spin(a, p) + 2. * (a.w * b.xyz - b.w * a.xyz + cross(a.xyz, b.xyz)); }
vec2 facing(vec3 p) { return vec2(p.y * ${LIFT[0].toFixed(5)} - p.x * ${LIFT[1].toFixed(5)}, p.x * ${LIFT[0].toFixed(5)} + p.y * ${LIFT[1].toFixed(5)}) / ${H}; }
vec3 swell(vec3 p, vec3 n, float soft, float kind) { if (kind < .5) p += n * soft * (shape.x + shape.y * smoothstep(13., -3., abs(p.x - 1.))); else if (kind < 1.5) { vec2 f = facing(p); p.y -= shape.z * ${(12 * H).toFixed(4)} * smoothstep(-22.2, -26.6, f.x) * smoothstep(4., 24., f.y); } else p.y += max(0., p.y - ${(27 * H).toFixed(4)}) * shape.w; return p; }
vec4 place(vec3 w) { return vec4((dot(w, R) - cam.x) * cam.z, (dot(w, U) - cam.y) * cam.w, -dot(w, V) * .0012, 1.); }`;
  const SKIN_VS = `${VS}
in vec3 pos, nor; in vec2 sk; in vec4 tint; out vec3 n, h, c; out float y, kind;
void main() { vec4 a, b; hold(a, b); vec3 p = move(a, b, swell(pos, nor, sk.x, sk.y)); n = spin(a, nor); h = vec3(-pos.z / ${H}, facing(pos)); c = tint.rgb; y = p.y; kind = sk.y; gl_Position = place(at.xyz + at.w * p); }`;
  const SKIN_FS = `${COMMON}
in vec3 n, h, c; in float y, kind; uniform vec4 lids; uniform vec3 iris[6], nose, inner, face; out vec4 o;
void main() {
  vec3 m = normalize(n), k = c; float see = dot(m, V); if (kind > 1.5 && see > 0.) k = mix(inner, c, .28); if (kind > 1.5) m = see > 0. ? m : -m; vec3 q = lit(k, m, y);
  if (kind > .5 && kind < 1.5 && h.z > 8.) {
    float d = h.x < 0. ? -1. : 1.; vec3 N = normalize(vec3(d * .4, .02, .9)), A = normalize(vec3(N.z, 0., -N.x)), C = cross(N, A), e = h - vec3(d * 17.8, -1.2, 35.); vec2 g = vec2(dot(e, A), -dot(e, C)) / face.x; float X = g.x * d, Y = g.y, aa = max(fwidth(Y), .35), s = lids.x, z = lids.y;
    float r = length(vec2(X / 10.4, (Y - 1.3 * smoothstep(0., -11., X)) / 9.)), in_ = smoothstep(1. + aa / 9., 1. - aa / 9., r), /* a drowsy eye keeps a round upper lid and droops at the outer corner; only a sleeping one curves the other way */ f = X * X / 262., asleep = z * smoothstep(.86, 1., s), droop = X * .5 * s * (1. - s), yu = mix(-11.6, .4, s * s) + mix(mix(11.1, 8., s), -6.4, asleep) * f + droop, yl = mix(12., .4, smoothstep(0., 1., s)) + mix(8. * smoothstep(0., .5, s) * smoothstep(.9, 1., s + (1. - z) * .3), -6.4, asleep) * f + droop, open = smoothstep(-aa, aa, Y - yu) * smoothstep(-aa, aa, yl - Y);
    int b = d > 0. ? 0 : 3; float t = length(vec2(X, Y - 2.6)) / 9.4; vec3 I = mix(mix(iris[b], iris[b + 1], smoothstep(.1, .62, t)), iris[b + 2], smoothstep(.66, 1., t)); vec2 w = vec2(g.x - lids.z * 2.6, Y - lids.w * 2. - .4); float P = length(w / vec2(4.9 * face.y, 6.3 * mix(1., face.y, .3))); I = mix(vec3(.082, .09, .114), I, smoothstep(1. - aa / 6., 1. + aa / 6., P)); I = mix(I, I * .55, smoothstep(0., -8., Y));
    I = mix(I, vec3(1.), smoothstep(2.6 + aa * .5, 2.6 - aa * .5, length(g - vec2(-2.8 + lids.z, -2.9 + lids.w)))); I = mix(I, vec3(1.), .55 * smoothstep(1.4 + aa * .5, 1.4 - aa * .5, length(g - vec2(3.2, 3.8)))); vec3 E = vec3(.20, .155, .14); I = mix(I, E, smoothstep(.84, .98, r));
    q = mix(q, q * .94, in_); q = mix(q, I * mix(.86, 1., high.r), in_ * open); q = mix(q, E, in_ * smoothstep(.02, .3, s) * (1. - smoothstep(.75, .75 + aa, abs(Y - yu) * .9)));
    float a = abs(h.x), v = -14. - h.y, u = clamp(v / 5.8, 0., 1.), ab = max(fwidth(h.y), .3); if (h.z > 24.) { float edge = 5. * (1. - pow(u, 1.7)) + .2, no = smoothstep(ab, -ab, a - edge) * smoothstep(-ab, ab, v + a * a * .03) * smoothstep(ab, -ab, v - 5.8); q = mix(q, nose * mix(.8, 1.12, smoothstep(5., 0., v)), no);
      float ya = face.z, far = 1. + 2.7 * ya, ym = mix(-22.8 - 2.2 * sin(clamp(a / 6.6, 0., 1.) * 2.6), -22.5 - .7 * sin(clamp(a / 5.8, 0., 1.) * 2.9), ya), line = max((1. - smoothstep(.45, .45 + ab * far, abs(h.y - ym) * .8 * far)) * smoothstep(mix(7.4, 6.4, ya), mix(6.4, 5.4, ya), a), (1. - smoothstep(.4, .4 + ab, a)) * step(h.y, -19.4) * step(ym, h.y));
      /* the open mouth of a yawn: a round tongue below, two small teeth above; far is how much the skin is stretched there */
      float dy = (ym - h.y) * far, gap = smoothstep(.05, .3, ya) * smoothstep(-.2, .5, dy) * smoothstep(-.12, .12, h.y + 26.5 - 3.8 * pow(min(a / 5.8, 1.), 2.4)), bite = smoothstep(.3, -.3, abs(a - 3.4) - 1.05 * (1. - dy / 3.4)); vec3 M = mix(vec3(.45, .15, .17), vec3(.95, .57, .56), smoothstep(1.12, .9, length(vec2(h.x / 4.1, (h.y + 26.6) * far / 6.6)))); q = mix(q, mix(M, vec3(1., .98, .94), bite * smoothstep(.5, .9, ya)), gap); q = mix(q, vec3(.42, .29, .26), line * .75); }
  }
  o = vec4(q, 1.);
}`;
  const HAIR_VS = `${VS}
in vec3 pos, nor, dir; in vec4 kit; in vec4 tint; out vec4 c; out vec2 e; uniform float px;
void main() { vec4 a, b; hold(a, b); float t = float(gl_VertexID / 2) * .5, s = float(gl_VertexID & 1) * 2. - 1.; vec3 q = vec3(0., 0., 0.), p = move(a, b, swell(pos, nor, max(kit.w, 0.), kit.w < -1.5 ? 2. : kit.w < -.5 ? 1. : 0.)), n = spin(a, nor), d = spin(a, dir); bool whisker = kit.y < 0.;
  vec3 w = whisker ? d * kit.x * t - vec3(0., kit.x * .22 * t * t, 0.) : d * kit.x * t + n * kit.x * .24 * t * t; vec3 side = normalize(cross(V, d + n * .3) + 1e-4); float wide = whisker ? max(.03, .55 / px) * (1. - .6 * t) : max(kit.y, .5 / px) * (t < .25 ? .75 : t < .75 ? 1. : .3); p += w + side * s * wide; e = vec2(s, t);
  vec3 k = tint.rgb * (.9 + .2 * kit.z); c = whisker ? vec4(1., .985, .95, .8) : vec4(lit(k, normalize(n + d * .25), p.y) * (1. + .07 * t), .999); if (!whisker) { c.a = -smoothstep(.2, .5, length(cross(V, d))); if (dot(n, V) < (kit.w < -1.5 ? .04 : -.22)) { gl_Position = vec4(2., 2., 2., 1.); return; } } gl_Position = place(at.xyz + at.w * p); gl_Position.z -= .00035; }`;
  const HAIR_FS = `in vec4 c; in vec2 e; out vec4 o; void main() { float a = c.a > 0. ? c.a * (1. - .5 * e.y) : -c.a * smoothstep(1., .35, abs(e.x)) * (1. - .75 * e.y * e.y); o = vec4(c.rgb * a, a); }`;
  /* Soft shadows: every limb is a rod with a radius, seen from above on the floor the cat stands on. */
  const FALL_VS = `${COMMON} uniform vec4 cam; in vec2 q; in vec4 ab; in vec4 rh; in vec2 lim; out vec2 p; flat out vec4 s, t; flat out vec2 k; void main() { vec2 d = ab.zw - ab.xy; float l = length(d), g = rh.x + rh.y; vec2 u = l > .01 ? d / l : vec2(1., 0.); p = mix(ab.xy, ab.zw, q.x) + u * (q.x * 2. - 1.) * g + vec2(-u.y, u.x) * q.y * g; s = ab; t = rh; k = lim; vec3 w = vec3(p.x, rh.w, p.y); gl_Position = vec4((dot(w, R) - cam.x) * cam.z, (dot(w, U) - cam.y) * cam.w, -dot(w, V) * .0012 - .0002, 1.); }`;
  const FALL_FS = `in vec2 p; flat in vec4 s, t; flat in vec2 k; uniform vec4 shade; out vec4 o; void main() { if (p.y > k.x || p.y < k.y) discard; vec2 d = s.zw - s.xy, e = p - s.xy; float f = clamp(dot(e, d) / max(dot(d, d), .001), 0., 1.), a = t.z * smoothstep(t.x + t.y, t.x - t.y, length(e - d * f)) * shade.a; o = vec4(shade.rgb * a, a); }`;

  CT.CatArt = class {
    constructor(gl) {
      this.gl = gl; const make = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float; precision highp int;\n' + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p)); const u = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k))) }); return { p, u, a: k => gl.getAttribLocation(p, k) }; };
      this.make = make; this.skinP = make(SKIN_VS, SKIN_FS); this.hairP = make(HAIR_VS, HAIR_FS); this.fallP = make(FALL_VS, FALL_FS); this.cats = {}; this.rods = new Float32Array(400 * 10);
    }
    buffer(data) { const { gl } = this, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
    /* Skin, hairs and coats, a piece at a time so that the page never stands still. */
    *load(names) {
      const { gl } = this, S = yield* grow(), pack = (list, cols, f) => { const n = cols * 4 + 8, buf = new ArrayBuffer(list.length * n), F = new Float32Array(buf), B = new Uint8Array(buf); list.forEach((v, i) => { f(v).forEach((e, j) => { F[i * n / 4 + j] = e; }); v.bones.forEach((e, j) => { B[i * n + cols * 4 + j] = e; B[i * n + cols * 4 + 4 + j] = Math.round(v.hold[j] * 255); }); }); return buf; };
      if (!this.shape) { this.shape = { skin: this.buffer(pack(S.V, 8, v => [...v.p, ...v.n, v.soft, v.kind])), hair: this.buffer(pack(S.hairs, 13, v => [...v.p, ...v.n, ...v.d, v.len, v.wide, v.rnd, v.kind ? -v.kind : v.soft])), index: gl.createBuffer(), n: S.T.length, hairs: S.hairs.length }; gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.shape.index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(S.T), gl.STATIC_DRAW); yield; }
      for (const id of names) {
        if (this.cats[id]) continue; const def = CT.yardCats[id], coat = COATS[def.coat], paint = list => { const o = new Uint8Array(list.length * 4); const mixed = (a, b, k) => (k <= 0 ? a() : k >= 1 ? b() : (([p, q]) => p.map((e, j) => lerp(e, q[j], k)))([a(), b()])), hue = v => { const ask = k => () => coat(k, v.p, v.n), y = v.p[1]; if (!v.limb) return coat(v.part, v.p, v.n); const limb = () => { if (v.limb === 'tail') return coat('tail', v.p, v.n); const c = mixed(ask(v.limb), ask('paw'), smooth(4.4, 3, y)); return to(c, def.pad || def.nose, smooth(-.72, -.9, v.n[1]) * smooth(1.2, .5, y)); }; return mixed(limb, ask(v.body), smooth(.3, .74, v.soft)); };
          list.forEach((v, i) => { let c = v.part === 'whisker' ? [255, 250, 240] : v.part === 'toe' ? coat('paw', v.p, v.n).map(e => e * .62) : hue(v); o.set([c[0], c[1], c[2], 255].map(e => clamp(Math.round(e), 0, 255)), i * 4); }); return this.buffer(o); };
        const vao = (P, buf, cols, layout, tint, each) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); const n = cols * 4 + 8, set = (k, size, type, norm, off, b, stride) => { const l = P.a(k); if (l < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, type, norm, stride, off); gl.vertexAttribDivisor(l, each); }; let off = 0; for (const [k, s] of layout) { set(k, s, gl.FLOAT, false, off, buf, n); off += s * 4; } set('bi', 4, gl.UNSIGNED_BYTE, false, off, buf, n); set('bw', 4, gl.UNSIGNED_BYTE, true, off + 4, buf, n); set('tint', 4, gl.UNSIGNED_BYTE, true, 0, tint, 4); return a; };
        const t0 = paint(S.V); yield; const t1 = paint(S.hairs), skin = vao(this.skinP, this.shape.skin, 8, [['pos', 3], ['nor', 3], ['sk', 2]], t0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.shape.index); const hair = vao(this.hairP, this.shape.hair, 13, [['pos', 3], ['nor', 3], ['dir', 3], ['kit', 4]], t1, 1), col = h => rgb(h).map(e => e / 255); gl.bindVertexArray(null);
        this.cats[id] = { skin, hair, def, iris: new Float32Array([...def.eyes, ...(def.eyes2 || def.eyes)].flatMap(col)), nose: col(def.nose), inner: col(def.ear) }; yield;
      }
    }
    /* cam: middle of the picture and how many units fit; px: pixels for one centimetre */
    begin(cam, px) { this.cam = cam; this.px = px; }
    /* more: further round shadows, as [x, z, radius, height, floor] */
    shadows(cats, shade, light, more = []) {
      const { gl } = this, A = this.rods; let n = 0; const rod = (a, b, ra, c, dark = 1) => { const { x, y, z, s } = c, h = Math.max(0, (a[1] + b[1]) / 2 - ra * .8) * s + (c.lift || 0), blur = 1.6 + h * .42, k = dark / (1 + h * .05), ox = h * light[0], oz = h * light[1]; if (n >= 400) return; A.set([x + a[0] * s + ox, z + a[2] * s + oz, x + b[0] * s + ox, z + b[2] * s + oz, ra * s * .93, blur, k, y, c.edge ? c.edge[1] : 1e4, c.edge ? c.edge[0] : -1e4], n++ * 10); };
      for (const c of cats) { const { J, legs, tail, head } = c.rig, f = 1 + (c.def.plump || 0) * .1; rod(J[0], J[2], 6.8 * f, c); rod(J[2], J[4], 7 * f, c); rod(J[4], J[5], 6.2 * f, c); rod(J[5], head, 4.4, c); rod(head, head, 5.6, c); legs.forEach((l, i) => { rod(l[0], l[1], i < 2 ? 4 : 3.2, c); rod(l[1], l[2], 2.3, c); rod(l[2], l.at(-1), 2.1, c); }); rod(tail[0], tail[3], 2.1, c); rod(tail[3], tail[5], 2, c); rod(tail[5], tail[7], 1.8, c); }
      for (const [x, z, r, h, y] of more) { const o = h * light[0], q = h * light[1]; A.set([x + o, z + q, x + o, z + q, r * .9, 1.2 + h * .3, 1 / (1 + h * .05), y, 1e4, -1e4], n++ * 10); }
      if (!n) return; const P = this.fallP; gl.useProgram(P.p); gl.uniform4fv(P.u.cam, this.cam); gl.uniform4fv(P.u.shade, shade); if (!this.fallV) { this.fallV = gl.createVertexArray(); this.fallB = gl.createBuffer(); gl.bindVertexArray(this.fallV); const q = this.buffer(new Float32Array([0, -1, 1, -1, 0, 1, 1, 1])); gl.enableVertexAttribArray(P.a('q')); gl.vertexAttribPointer(P.a('q'), 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, this.fallB); gl.bufferData(gl.ARRAY_BUFFER, A.byteLength, gl.DYNAMIC_DRAW); for (const [k, s, o] of [['ab', 4, 0], ['rh', 4, 16], ['lim', 2, 32]]) { const l = P.a(k); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 40, o); gl.vertexAttribDivisor(l, 1); } }
      gl.bindVertexArray(this.fallV); gl.bindBuffer(gl.ARRAY_BUFFER, this.fallB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, A, 0, n * 10); gl.depthMask(false); gl.blendEquation(gl.MAX); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.blendEquation(gl.FUNC_ADD); gl.depthMask(true); gl.bindVertexArray(null);
    }
    /* c: { id, x, y, z, s, rig, breath, shut, sleep, gaze, pupil, yawn, low, high } */
    draw(c) {
      const { gl } = this, K = this.cats[c.id], S = this.shape, d = K.def; for (const [P, vao] of [[this.skinP, K.skin], [this.hairP, K.hair]]) {
        gl.useProgram(P.p); gl.bindVertexArray(vao); gl.uniform4fv(P.u.B, c.rig.dq); gl.uniform4f(P.u.at, c.x, c.y + (c.lift || 0), c.z, c.s); gl.uniform4fv(P.u.cam, this.cam); gl.uniform4f(P.u.shape, d.plump, c.breath || 0, c.yawn || 0, d.tall || 0); gl.uniform3fv(P.u.low, c.low); gl.uniform3fv(P.u.high, c.high);
        if (P === this.skinP) { gl.uniform4f(P.u.lids, c.shut || 0, c.sleep || 0, c.gaze ? c.gaze[0] : 0, c.gaze ? c.gaze[1] : 0); gl.uniform3fv(P.u.iris, K.iris); gl.uniform3fv(P.u.nose, K.nose); gl.uniform3fv(P.u.inner, K.inner); gl.uniform3f(P.u.face, d.look, c.pupil || 1, c.yawn || 0); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 2); gl.drawElements(gl.TRIANGLES, S.n, gl.UNSIGNED_SHORT, 0); gl.disable(gl.POLYGON_OFFSET_FILL); }
        else { gl.uniform1f(P.u.px, this.px * c.s); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 6, S.hairs); gl.depthMask(true); }
      } gl.bindVertexArray(null);
    }
  };
}

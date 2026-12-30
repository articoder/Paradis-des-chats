/* The seven cloths of the home screen, in the cats' room: on a bamboo pole before the sliding doors, where one sees them at once
   when the yard opens. They are painted (art/cloths.webp), hang from the pole and sway, move in the wind, in the draught of
   whoever goes by and under the pointer, and have the light of their place. They are drawn on the canvas of the cats, before the
   cats themselves, so that everybody passes in front. A click in the room leads from here to the home screen (home.js, near). */
{
  const { TAU, clamp, lerp, damp, rand, noise } = CT, V = CT.yardView, [R0, , R2] = V.right, [U0, U1, U2] = V.up;
  /* so many cloths, so wide, so high and so far apart; where the first one begins, how high up they and the pole are, in which plane they hang, and where the doors are behind them */
  const N = 7, W = 31.5, H = 88, GAP = 4.54, LEFT = -90, TOP = 207, POLE = 204.1, Z = -263.5, DOOR = -270, END = 3.6, ALL = N * W + (N - 1) * GAP, left = i => LEFT + i * (W + GAP);
  /* the net of a cloth: columns and rows; it moves in C columns with M waves each */
  const NX = 9, NY = 17, C = 5, M = 3, EACH = NX * NY;

  /* ---------- how they move ---------- */
  /* What hangs from a pole swings like a chain: in one long wave, and in shorter and quicker ones. SHAPE says how far each of them reaches at a height, RATE how quickly it goes, CALM how soon it is over. */
  const J0 = x => { let s = 0; for (let i = 0; i < 40; i++) s += Math.cos(x * Math.sin((i + .5) / 40 * Math.PI)); return s / 40; }, ROOTS = [2.4048, 5.5201, 8.6537], LONG = POLE - TOP + H, RATE = ROOTS.map(r => r / 2 * Math.sqrt(981 / LONG)), CALM = [.13, .17, .21], TIE = 34;
  const down = Array.from({ length: NY }, (_, r) => TOP - H * r / (NY - 1)), SHAPE = ROOTS.map(b => down.map(y => (y >= POLE ? 0 : J0(b * Math.sqrt(1 - (POLE - y) / LONG)))));
  /* the folds in which each of them hangs when nothing moves */
  const FOLDS = Array.from({ length: N }, (_, i) => Float32Array.from({ length: EACH }, (_, n) => { const f = (n % NX) / (NX - 1), y = down[n / NX | 0], s = clamp((POLE - y) / LONG); return (Math.sin(f * TAU * 1.2 + i * 2.3) * 1.25 + Math.sin(f * TAU * .55 + i * 1.7) * .7) * clamp(s * 2.6) ** 1.5; }));
  const between = (a, o, f) => { /* a smooth line through C numbers */ const u = f * (C - 1), k = Math.min(C - 2, u | 0), t = u - k, p = a[o + Math.max(0, k - 1) * M], q = a[o + k * M], r = a[o + (k + 1) * M], s = a[o + Math.min(C - 1, k + 2) * M]; return q + .5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p))); };

  /* ---------- how they are drawn ---------- */
  const VS = 'uniform vec4 cam; in vec2 at, uv; in vec3 col; out vec2 v; out vec3 c; void main() { v = uv; c = col; gl_Position = vec4((vec2(at.x, -at.y) - cam.xy) * cam.zw, 0., 1.); }';
  const FS = 'uniform sampler2D tex; uniform vec2 dim; in vec2 v; in vec3 c; out vec4 o; void main() { vec4 t = texture(tex, v, -.6); t.rgb = mix(t.rgb, dot(t.rgb, vec3(.3, .59, .11)) * vec3(1., 1., 1.04), dim.x); o = vec4(min(t.rgb * c, vec3(t.a)), t.a) * dim.y; }';
  /* a soft shadow: a rectangle in centimetres, whose edges grow wider from top to bottom */
  const SV = 'uniform vec4 cam; in vec2 at, q; in vec4 box; out vec2 p; flat out vec4 b; void main() { p = q; b = box; gl_Position = vec4((vec2(at.x, -at.y) - cam.xy) * cam.zw, 0., 1.); }';
  const SF = 'uniform vec4 col; in vec2 p; flat in vec4 b; out vec4 o; void main() { float e = mix(b.w, b.z, clamp(p.y / b.y * .5 + .5, 0., 1.)); vec2 d = abs(p) - b.xy; float a = smoothstep(e, -e, d.x) * smoothstep(e, -e, d.y) * col.a; o = vec4(col.rgb * a, a); }';
  /* the sheet: a cell for each cloth, below them the pole and the cords it hangs on */
  const SW = 1624, SH = 776, CELL = [224, 626, 232], POLE_ = [4, 638, 1616, 30], CORD = [4, 672, 56, 102];
  const INDEX = new Uint16Array(N * (NX - 1) * (NY - 1) * 6 + 18), VERTS = N * EACH + 12; { let k = 0; for (const q of [0, 1, 2]) { const a = N * EACH + q * 4; INDEX.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], k); k += 6; } for (let i = 0; i < N; i++) for (let r = 0; r < NY - 1; r++) for (let c = 0; c < NX - 1; c++) { const a = i * EACH + r * NX + c; INDEX.set([a, a + 1, a + NX, a + 1, a + NX + 1, a + NX], k); k += 6; } }
  const flat = (x, y, z, o, k) => { o[k] = R0 * x + R2 * z; o[k + 1] = -(U0 * x + U1 * y + U2 * z); };
  const SOFT = 5, SEE = (l => [Math.min(...l.map(p => p[0])) - 12, Math.max(...l.map(p => p[0])) + 12, Math.min(...l.map(p => p[1])) - 12, Math.max(...l.map(p => p[1])) + 12])([LEFT - END, LEFT + ALL + END].flatMap(x => [TOP + 14, TOP - H - 6].map(y => V.flat(x, y, Z))));

  CT.YardCloths = class {
    constructor(gl) {
      this.gl = gl; this.a = new Float64Array(N * C * M); this.v = new Float64Array(N * C * M); this.side = new Float64Array(N * 2); this.net = new Float32Array(VERTS * 7); this.shade = new Float32Array((N + 1) * 24 * 2); this.tint = Array.from({ length: N * 2 }, () => [1, 1, 1]); this.z = new Float32Array(EACH); this.kicks = []; this.turn = 0; this.here = 0; this.glow = 0; this.was = null; this.hand = null; this.lit = false;
      for (let i = 0; i < N; i++) for (let n = 0; n < EACH; n++) { const k = (i * EACH + n) * 7; this.net[k + 2] = (4 + i * CELL[2] + CELL[0] * (n % NX) / (NX - 1)) / SW; this.net[k + 3] = (4 + CELL[1] * (n / NX | 0) / (NY - 1)) / SH; }
      const put = (j, x0, y0, x1, y1, z, [a, b, w, h]) => { for (let n = 0; n < 4; n++) { const k = (N * EACH + j * 4 + n) * 7; flat(n % 2 ? x1 : x0, n > 1 ? y1 : y0, z, this.net, k); this.net[k + 2] = (a + (n % 2 ? w : 0)) / SW; this.net[k + 3] = (b + (n > 1 ? h : 0)) / SH; } };
      /* the pole, and two cords on nails in the lintel, each between two cloths */ put(0, LEFT - END, POLE + 2.05, LEFT + ALL + END, POLE - 2.05, Z, POLE_); [1, 4].forEach((i, j) => { const x = left(i) + W + GAP / 2; put(j + 1, x - 3.9, POLE + 12.1, x + 3.9, POLE - 2.1, Z + .4, CORD); });
    }
    /* the sheet and two programs, a piece at a time */
    *load(picture, drop, image) {
      const { gl } = this, make = (vs, fs, names) => { const p = gl.createProgram(); let why = ''; for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(h); gl.attachShader(p, h); why += gl.getShaderInfoLog(h) || ''; } names.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(why, gl.getProgramInfoLog(p)); return { p, u: Object.fromEntries(['cam', 'tex', 'dim', 'col'].map(k => [k, gl.getUniformLocation(p, k)])) }; };
      this.P = make(VS, FS, ['at', 'uv', 'col']); yield; this.S = make(SV, SF, ['at', 'q', 'box']); yield; const lay = (data, sizes, index) => { const v = gl.createVertexArray(), b = gl.createBuffer(), n = sizes.reduce((a, b) => a + b, 0); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); let o = 0; sizes.forEach((s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, n * 4, o); o += s * 4; }); if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); } gl.bindVertexArray(null); return { v, b }; };
      this.N = lay(this.net, [2, 2, 3], INDEX); const two = new Uint16Array((N + 1) * 6); for (let i = 0; i <= N; i++) two.set([0, 1, 2, 1, 3, 2].map(k => i * 4 + k), i * 6); this.F = lay(this.shade, [2, 2, 4], two); let p; while (!(p = picture('cloths')).im) yield 'wait'; this.tex = image(p.im); drop('cloths'); yield;
    }

    /* ---- places ---- */
    /* the place on the plane of the cloths under a point of the picture, and which cloth it is; or nothing */
    static on([a, b], more = 3) { const x = (a - R2 * Z) / R0, y = -(b + U0 * x + U2 * Z) / U1; return x > LEFT - more && x < LEFT + ALL + more && y > TOP - H - more && y < TOP + more ? { x, y, i: clamp(Math.floor((x - LEFT + GAP / 2) / (W + GAP)), 0, N - 1) } : null; }
    /* where on the picture the upper left corner of a cloth is, or the middle of the first n of them; and how wide and high a cloth is there, and how much its rows rise for every centimetre to the right */
    static corner(i) { return V.flat(left(i), TOP, Z); }
    static middle(n = N) { return V.flat(LEFT + (n * W + (n - 1) * GAP) / 2, TOP, Z); }

    /* ---- movement ---- */
    /* a sudden gust, which begins at x and runs to both sides */
    flutter(x, force = 1) { for (let i = 0; i < N; i++) this.kicks.push({ i, at: this.t + Math.abs(left(i) + W / 2 - x) / 420, v: force * rand(34, 50) }); }
    move(yard, dt) {
      const { a, v, side } = this, t = this.t = yard.t, wind = .7 + 2.4 * yard.sky.wind, near = [], f = this.f ||= new Float64Array(C * M);
      for (const q of [...yard.cats, ...yard.people]) if (!q.gone && q.lv === 1 && q.z < -90 && q.z > Z - 20 && q.speed > 12 && q.x > LEFT - 60 && q.x < LEFT + ALL + 60) near.push([q.x, Math.min(130, q.speed) * (q.doll ? 1 : .45) * Math.exp(-(((q.z - Z - 20) / 60) ** 2))]);
      /* a hand that passes over them presses them to the wall and drags them along */ { const m = yard.app.mouse, q = yard.app.toy !== yard || yard.held || yard.leaving ? null : yard.app.human ? m : [...yard.hands.values()].find(h => !h.drag), p = q && CT.YardCloths.on(yard.cam.flat(q.x, q.y), 8), o = this.hand; this.hand = p; if (p && o) { const dx = clamp(p.x - o.x, -9, 9), dy = clamp(p.y - o.y, -9, 9), much = Math.hypot(dx, dy); if (much > .05) for (let i = 0; i < N; i++) { for (let c = 0; c < C; c++) { const w = Math.exp(-(((left(i) + W * c / (C - 1) - p.x) / 13) ** 2)), low = clamp((POLE - p.y) / LONG, .15, 1); if (w < .02) continue; v[(i * C + c) * M] -= much * 3.4 * w * low; v[(i * C + c) * M + 1] += much * 2.6 * w * (low - .55); } const w = Math.exp(-(((left(i) + W / 2 - p.x) / 20) ** 2)); side[i * 2 + 1] += dx * 1.5 * w; } } }
      for (const k of this.kicks) if (t >= k.at) { k.v0 = true; for (let c = 0; c < C; c++) { const n = (k.i * C + c) * M; v[n] += k.v * (.85 + .3 * Math.sin(c * 1.3 + k.i)); v[n + 1] -= k.v * .7; v[n + 2] += k.v * .3 * (c % 2 ? 1 : -1); } side[k.i * 2 + 1] += k.v * .12 * (k.i % 2 ? 1 : -1); } this.kicks = this.kicks.filter(k => !k.v0);
      const n = Math.max(1, Math.ceil(dt * 90)), h = dt / n; for (let i = 0; i < N; i++) {
        const o = i * C * M; for (let c = 0; c < C; c++) { const x = left(i) + W * c / (C - 1); let go = 0; for (const [px, s] of near) go += s * .5 * Math.exp(-(((x - px) / 26) ** 2)); f[c * M] = 17 * wind * noise(t * .42 + i * .5 + c * .16, i * 3.1) + go; f[c * M + 1] = 26 * wind * noise(t * .8 + i * .7 + c * .3, 20 + i * 2.3) - go * .8; f[c * M + 2] = 24 * wind * noise(t * 1.3 + i * .9 + c * .5, 40 + i * 1.9); }
        for (let s = 0; s < n; s++) { for (let c = 0; c < C; c++) for (let m = 0; m < M; m++) { const k = o + c * M + m, l = c ? a[k - M] : a[k], r = c < C - 1 ? a[k + M] : a[k], w = RATE[m]; v[k] += h * (f[c * M + m] - w * w * a[k] - 2 * CALM[m] * w * v[k] + TIE * (1 + m) * (l + r - 2 * a[k])); } for (let k = o; k < o + C * M; k++) a[k] += v[k] * h; const e = i * 2; side[e + 1] += h * (3.4 * wind * noise(t * .5 + i, 60 + i) - 17 * side[e] - 1.3 * side[e + 1]); side[e] += side[e + 1] * h; }
      }
    }
    /* the light of the place, for one cloth after the other */
    light(yard) { const { tone, lamps } = yard, all = !this.lit, G = CT.yardLight; this.lit = true; for (let n = 0; n < (all ? N : 1); n++) { const i = this.turn = (this.turn + 1) % N, x = left(i) + W / 2; [TOP - 14, TOP - H + 12].forEach((y, k) => { const to = G.feel(tone, x, y, Z, 1, lamps).tint, c = this.tint[i * 2 + k], e = all || !this.dt ? 1 : 1 - Math.exp(-9 * this.dt * N); for (let j = 0; j < 3; j++) c[j] += (to[j] - c[j]) * e; }); } }
    /* the points of the net: their places on the picture, and the light on every fold */
    shape() {
      const { a, side, net, z, shade, tint, glow } = this, wave = this.w ||= new Float64Array(NX * M), dx = W / (NX - 1), dy = H / (NY - 1); let q = 0;
      const box = (x, y, hx, hy, e0, e1, lean, drop) => { for (let n = 0; n < 4; n++) { const px = (n % 2 ? 1 : -1) * (hx + SOFT), py = (n > 1 ? -1 : 1) * (hy + SOFT); flat(x + px + (n > 1 ? lean : 0), y + py - (n > 1 ? drop : 0), DOOR + .1, shade, q); shade[q + 2] = px; shade[q + 3] = py; shade[q + 4] = hx; shade[q + 5] = hy; shade[q + 6] = e0; shade[q + 7] = e1; q += 8; } };
      box(LEFT + ALL / 2 + 2, POLE - 3.4, ALL / 2 + END, 1.2, 1.7, 1.7, 0, 0);
      for (let i = 0; i < N; i++) {
        const o = i * C * M, fold = FOLDS[i], x0 = left(i), sway = side[i * 2], hi = tint[i * 2], lo = tint[i * 2 + 1]; for (let c = 0; c < NX; c++) for (let m = 0; m < M; m++) wave[c * M + m] = between(a, o + m, c / (NX - 1));
        for (let r = 0, n = 0; r < NY; r++) for (let c = 0; c < NX; c++, n++) { let d = fold[n]; for (let m = 0; m < M; m++) d += wave[c * M + m] * SHAPE[m][r]; z[n] = d < 0 ? -5.6 * Math.tanh(-d / 5.6) : d; }
        for (let c = 0; c < NX; c++) { let up = 0; for (let r = 0; r < NY; r++) { const n = r * NX + c, k = (i * EACH + n) * 7, zy = (z[r ? n - NX : n] - z[r < NY - 1 ? n + NX : n]) / (dy * (r && r < NY - 1 ? 2 : 1)), zx = (z[c < NX - 1 ? n + 1 : n] - z[c ? n - 1 : n]) / (dx * (c && c < NX - 1 ? 2 : 1)); if (r) { const s = (z[n] - z[n - NX]) / dy; up += dy * (1 - 1 / Math.sqrt(1 + s * s)); } const s = r / (NY - 1); flat(x0 + c * dx + sway * s * s, down[r] + up, Z + z[n], net, k);
          /* the light comes from the garden, from the left and from above */ const b = clamp((1 + .7 * zx - .57 * zy) / Math.sqrt(1 + zx * zx + zy * zy) - 1, -.75, .5), g = 1 + .09 * glow; for (let j = 0; j < 3; j++) net[k + 4 + j] = lerp(hi[j], lo[j], s) * g * (1 + b * (b < 0 ? .56 - .05 * j : .30)); } }
        const mid = z[EACH - 1 - (NX >> 1)]; box(x0 + W / 2 + 1.8, TOP - H / 2 - 5.4, W / 2 - .8, H / 2 - 2.6, 1.3, 2.9, sway + .30 * mid, .42 * mid);
      }
      for (let n = N * EACH; n < VERTS; n++) { const c = tint[n < N * EACH + 4 ? (n % 2 ? N * 2 - 2 : 0) : n < N * EACH + 8 ? 2 : 10]; for (let j = 0; j < 3; j++) net[n * 7 + 4 + j] = c[j]; }
    }
    draw(yard, cam) {
      const dt = this.dt = clamp(yard.t - (this.was ?? yard.t), 0, .1); this.was = yard.t; if (!this.tex) return; this.here = Math.min(1, this.here + dt / .7); this.glow = damp(this.glow, yard.leads ? 1 : 0, 8, dt); this.move(yard, dt); const x0 = cam[0] - 1 / cam[2], x1 = cam[0] + 1 / cam[2], y0 = -cam[1] - 1 / cam[3], y1 = -cam[1] + 1 / cam[3]; if (this.gone || SEE[0] > x1 || SEE[1] < x0 || SEE[2] > y1 || SEE[3] < y0) { this.lit = false; return; }
      const { gl, P, S: B, tint } = this, { tone } = yard, see = this.here * this.here * (3 - 2 * this.here); this.light(yard); this.shape(); const c = tint[7];
      gl.useProgram(B.p); gl.bindVertexArray(this.F.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.F.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.shade); gl.uniform4fv(B.u.cam, cam); gl.uniform4f(B.u.col, c[0] * .50, c[1] * .43, c[2] * .47, .46 * see); gl.drawElements(gl.TRIANGLES, (N + 1) * 6, gl.UNSIGNED_SHORT, 0);
      gl.useProgram(P.p); gl.bindVertexArray(this.N.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.N.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.net); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(P.u.tex, 0); gl.uniform4fv(P.u.cam, cam); gl.uniform2f(P.u.dim, tone.cats.pale, see); gl.drawElements(gl.TRIANGLES, INDEX.length, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null);
    }
  };
  CT.YardCloths.size = { wide: W * R0, high: H * U1, slant: U0 / R0 };

  /* ---------- the way back to the toys ---------- */
  const MAP = CT.yardMap, HOLD = .7, WAY = {
    /* Is that the cats' room? Its mats, its doors, the low table and the cloths belong to it. */
    inRoom(x, y) { const at = this.cam.flat(x, y); if (CT.YardCloths.on(at)) return true; const h = MAP.hit(...at); return !!h && h.x > -222 && h.x < 272 && h.z > -280 && h.z < -2 && h.y > 36 && h.y < 236; },
    /* A click there leads home to the cloths. Whoever only rests a finger or a paw on the glass stays; and so does one who is about to draw the picture along or apart: only when the finger is lifted it was a click. */
    homeward(x, y, q) {
      /* While the lock is on (lock.js), a touch only stirs the cloths. A finger that rests here for half a second calls the board with the groove, and its little door leads home. */
      const { bolt } = this.app; if (q && q.kind !== 'mouse' && bolt.on) { if (this.hands.size) { bolt.press(q.id, q.x, q.y, { since: q.t, take: () => { this.hands.delete(q.id); }, done: () => this.homeward(x, y) }); return 'later'; } this.stir(x, y); this.asks = this.t; bolt.hint('要回首页：按住这个房间，沿木槽拉到小门', 3400, 12); return; }
      if (q && this.hands.size) return 'later'; if (this.app.busy || q && q.kind !== 'mouse' && q.t > HOLD) return; const K = CT.YardCloths, G = CT.yardStudio().cats.art.cloths, { cam } = this; if (!G || !G.tex || G.here < 1) return this.app.goHome();
      G.flutter(K.on(cam.flat(x, y), 900)?.x ?? LEFT + ALL / 2, .4); this.leaving = true; this.leads = false; for (const l of this.tags) l.life = Math.min(l.life, l.t + .3); cam.goal = null; cam.slip = [0, 0]; const [u, v] = K.middle(Math.min(N, this.app.home.per));
      this.app.goHome({ k: cam.k, u, v, from: cam.screen(u, v), ...K.size, corner: K.corner, tint: i => G.tint[i * 2].map((c, j) => (c + G.tint[i * 2 + 1][j]) / 2), look: (X, Y, k) => { cam.x = X; cam.y = Y; cam.k = k; this.fresh = true; }, gone: on => { G.gone = on; }, done: () => { Object.assign(cam, cam.home(), { moved: 0, goal: null }); this.fresh = true; } });
    },
    stir(x, y) { const G = CT.yardStudio().cats.art.cloths; if (!G || !G.tex || G.here < 1) return; G.flutter(CT.YardCloths.on(this.cam.flat(x, y), 900)?.x ?? LEFT + ALL / 2, .4); CT.sfx.cloth(x / this.w); },
    /* a paper sign over the pole: when somebody comes into the yard, after a touch in that room, and whenever the mouse is where a click leads home */
    waymark(dt) { const { app } = this, m = app.mouse; if ((this.asked = (this.asked || 0) - dt) < 0) { this.asked = .1; const [x, y] = [m.x, m.y]; this.leads = app.human && app.toy === this && !this.held && !this.leaving && this.inRoom(x, y) && !this.whom(x, y, 4, 'mouse') && !this.balls.some(b => { const [a, e] = this.at(b.x, b.y + b.r, b.z); return Math.hypot(a - x, e - y) < b.r * this.k + 8; }); } const since = this.t - (this.came ?? -99), on = !this.leaving && app.toy === this && (this.leads || since > 1.7 && since < 7.2 || this.t - (this.asks ?? -99) < 4); this.sign = damp(this.sign || 0, on ? 1 : 0, on ? 7 : 11, dt); },
    signpost(c) {
      const a = this.sign || 0; if (a < .02 || !CT.yardStudio().cats.art.cloths?.tex) return; const { k } = this, s = clamp(6 * k, 15, 27), text = this.app.bolt.on ? '按住这里，回去选玩具' : '点这里，回去选玩具', high = s * 1.7, [x, y] = this.onto(V.flat(LEFT + ALL / 2, TOP + 3 + high / 2 / k / U1, Z)); if (x < -80 || x > this.w + 80 || y < 0 || y > this.h) return;
      /* it hangs on the wall like the cloths, and its lines rise with them */ c.save(); c.globalAlpha = a; c.font = `800 ${s}px ${CT.FONT}`; const wd = c.measureText(text).width + s * 1.3, off = clamp(x, wd * .5 + 8, this.w - wd * .5 - 8) - x; c.transform(1, -U0 / R0, 0, 1, x + off, y - off * U0 / R0 - (1 - a) * 4); c.beginPath(); c.roundRect(-wd / 2, -high / 2, wd, high, s * .28); c.strokeStyle = this.tone.ink; c.lineWidth = s * this.tone.pen * .75; c.stroke(); c.fillStyle = '#fffdf6'; c.fill(); c.fillStyle = this.tone.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, s * .04); c.restore();
    },
  };
  for (const k in WAY) CT.Yard.prototype[k] = WAY[k];
}

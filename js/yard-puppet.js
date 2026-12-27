/* The cats of the back yard as drawings that move. One picture holds the pieces of a cat: seven heads, a
   trunk, four legs, a tail, a sitting and a lying body, and three whole cats that sleep or roll about.
   The pieces are bent like paper: a leg follows a line from the shoulder to the place where the paw stands,
   the tail follows a curve, the head is a sheet that turns and nods. What a cat does is decided elsewhere
   (js/yard-life.js); here it is only given a body.
   Units: pixels of the drawings, x forward (the drawn cats look to the left), y up, 0 is the floor under the cat. */
{
  const { TAU, clamp, lerp, smooth, damp, noise, ease, Spring } = CT, V = CT.yardView, P = CT.poses, RAD = Math.PI / 180, ATLAS = CT.yardAtlas, U = 16.5, PSI = V.PSI;

  /* ---------- the pieces, at rest ---------- */
  const [AW, AH] = ATLAS.size, Q = ATLAS.scale, uv = (k, x, y) => { const [ax, ay, w, h] = ATLAS.at[k], [fx, fy] = ATLAS.from[k]; return [(ax + clamp((x - fx) * Q, .5, w - .5)) / AW, (ay + clamp((y - fy) * Q, .5, h - .5)) / AH]; };
  /* a net over a piece; `at` tells of every knot what the bending needs to know */
  const net = (k, nx, ny, at) => { const [, , w, h] = ATLAS.at[k], [fx, fy] = ATLAS.from[k], pts = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = fx + w / Q * i / nx, y = fy + h / Q * j / ny; pts.push({ uv: uv(k, x, y), ...at(x, y) }); } return { k, nx, ny, pts }; };
  const rod = (x, y, [x0, y0], [x1, y1]) => { const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l, dx = x - x0, dy = y - y0; return [(dx * ux + dy * uy) / l, dx * uy - dy * ux]; };
  /* legs: shoulder, ankle and the middle of the sole, as they are drawn */
  const LEGS = { foreN: [[572, 752], [570, 902], [552, 967]], foreF: [[742, 752], [723, 906], [705, 972]], hindN: [[905, 752], [945, 902], [927, 972]], hindF: [[1117, 752], [1152, 902], [1131, 972]] };
  const leg = {}; for (const k in LEGS) { const [p, a, s] = LEGS[k], L = Math.hypot(a[0] - p[0], a[1] - p[1]); leg[k] = { ...net(k, 5, 14, (x, y) => { const [t, n] = rod(x, y, p, a); return { t, n, fx: s[0] - x, fy: s[1] - y, w: smooth(.7, 1.04, t) }; }), L, ax: s[0] - a[0], ay: s[1] - a[1], fore: k[0] === 'f' }; }
  const HIP = [345, 800], CHEST = [170, 815], TRUNK = Math.hypot(HIP[0] - CHEST[0], HIP[1] - CHEST[1]), trunk = net('trunk', 14, 8, (x, y) => { const [t, n] = rod(x, y, HIP, CHEST); return { t, n: -n * .95 }; });
  /* the tail lies straight in the picture, its root at the bottom */
  const TAIL = 435, tail = net('tail', 4, 22, (x, y) => ({ s: -y / TAIL, n: x }));
  /* sitting and lying bodies hang on two handles, one at the hip and one at the chest */
  const whole = (k, x0, y0, nx, ny, H, C, r = 150) => ({ H, C, ...net(k, nx, ny, (x, y) => { const X = x0 - x, Y = y0 - y, g = p => Math.exp(-((X - p[0]) ** 2 + (Y - p[1]) ** 2) / (r * r)) * smooth(-4, 70, Y), h = g(H), c = g(C), m = Math.max(1, h + c); return { x: X, y: Y, h: h / m, c: c / m }; }) });
  const BODY = { sit: whole('sit', 715, 982, 9, 9, [-75, 95], [60, 205]), loaf: whole('loaf', 1175, 968, 12, 8, [-85, 110], [95, 105]), curl: whole('curl', 350, 516, 14, 12, [-110, 180], [80, 190], 190), side: whole('side', 640, 1026, 20, 9, [-180, 170], [210, 190], 190), play: whole('play', 1000, 514, 18, 14, [-90, 150], [160, 260], 170) };
  const RANK = { trunk: 0, sit: 1, loaf: 2, curl: 3, side: 3, play: 3 };
  /* the head turns about the neck; ears have a bend of their own */
  const NECK = [262, 415], EARS = [[[178, 206], [173, 96]], [[362, 262], [424, 166]]], EYES = [[157, 311, 44, 46], [298, 350, 43, 44]], KEYS = ['open', 'shut', 'mew', 'back', 'yawn', 'lick', 'glad'];
  const head = net('open', 12, 11, (x, y) => ({ x: NECK[0] - x, y: NECK[1] - y, e: EARS.map(([b, t], i) => { const [u] = rod(x, y, b, t), side = i ? smooth(300, 330, x) : smooth(262, 236, x); return smooth(-.12, .5, u) * side; }), f: Math.max(0, 1 - ((x - 238) / 176) ** 2 - ((y - 335) / 138) ** 2) })), shift = Object.fromEntries(KEYS.map(k => [k, [(ATLAS.at[k][0] - ATLAS.at.open[0]) / AW, (ATLAS.at[k][1] - ATLAS.at.open[1]) / AH]]));
  /* a raised foreleg, for washing: [corner in its own sheet, size there], its lower end, and how large it is beside the rest */
  const arm = (k, x0, y0, z, base, size) => net(k, 4, 4, (x, y) => ({ x: (base[0] - (x / z - 7 + x0)) * size, y: (base[1] - (y / z - 7 + y0)) * size })), ARM = { lick: arm('armL', 61, 542, .95, [262, 690], .84), wash: arm('armW', 375, 401, .85, [462, 612], .72) };

  /* ---------- postures ---------- */
  /* hx hy: hip; cx cy: chest; bend: how high the back is arched; nx ny na: neck from the chest, and the turn of the head;
     for each leg (near fore, far fore, near hind, far hind): place of the sole, turn of the paw, and 1 when it is not simply where the cat has put it on the floor;
     t0 … t4: direction of the tail from its root to its tip (0 backwards, 90 up); rx ry: its root from the hip; ax: how much the body follows the turn towards or away from the viewer */
  const KEY4 = ['fn', 'ff', 'hn', 'hf'], NAMES = ['hx', 'hy', 'cx', 'cy', 'bend', 'nx', 'ny', 'na', 't0', 't1', 't2', 't3', 't4', 'ax', 'rx', 'ry', ...KEY4.flatMap(k => ['x', 'y', 'a', 'w'].map(q => k + q))], IX = Object.fromEntries(NAMES.map((k, i) => [k, i]));
  const tailed = (o, l) => { l.forEach((e, i) => { o['t' + i] = e; }); return o; }, free = o => { const r = { ...o }; for (const k of KEY4) r[k + 'w'] = o[k + 'w'] ?? 1; return r; };
  const STAND = tailed({ hx: -98, hy: 222, cx: 77, cy: 222, bend: 8, nx: 30, ny: 40, na: 0, ax: 1, rx: -50, ry: 44, fnx: 72, fny: -8, ffx: 160, ffy: 10, hnx: -150, hny: -6, hfx: -60, hfy: 14 }, [40, 80, 112, 86, 24]), AIR = free(STAND);
  const SIT = free(tailed({ hx: -75, hy: 95, cx: 60, cy: 205, bend: 6, nx: -52, ny: 66, na: 0, ax: 0, rx: -24, ry: -42, fnx: 86, fny: -4, ffx: 144, ffy: 10, hnx: 10, hny: 0, hfx: 60, hfy: 10 }, [-4, -4, 10, 34, 58]));
  const LOAF = free(tailed({ hx: -85, hy: 110, cx: 95, cy: 105, bend: 26, nx: 10, ny: 58, na: 0, ax: 0, rx: -38, ry: 62, fnx: 120, fny: 20, ffx: 150, ffy: 26, hnx: -60, hny: 20, hfx: -40, hfy: 24 }, [-8, -58, -158, -184, -176]));
  const CROUCH = free(tailed({ hx: -112, hy: 206, cx: 78, cy: 126, bend: 20, nx: 98, ny: -34, na: 0, ax: 1, rx: -44, ry: 40, fnx: 150, fny: -6, ffx: 232, ffy: 10, hnx: -132, hny: -6, hfx: -46, hfy: 14 }, [-24, -46, -20, 36, 70]));
  const make = o => Float64Array.from(NAMES, k => o[k] || 0), T = new Map(), look = (body, from, o = {}, t, more) => ({ body, v: make(t ? tailed({ ...from, ...o }, t) : { ...from, ...o }), ...more }), put = (p, l) => T.set(p, l), stand = look('trunk', STAND);
  put(P.stand, stand); put(P.sit, look('sit', SIT)); put(P.loaf, look('loaf', LOAF)); put(P.doze, look('loaf', LOAF, { ny: 40, nx: 18, na: -7 }, null, { face: 'shut' })); put(P.bliss, look('loaf', LOAF, { na: 5, ny: 62 }, null, { face: 'glad' })); put(P.duck, look('loaf', LOAF, { ny: 34, nx: 26, na: -2 })); put(P.wake, look('loaf', LOAF, { ny: 46, nx: 16, na: 2 })); put(P.tuck, look('loaf', LOAF, { nx: 26, ny: 34 })); put(P.tuckdoze, look('loaf', LOAF, { nx: 34, ny: 18, na: -8 }, null, { face: 'shut' }));
  put(P.crouch, look('trunk', CROUCH)); put(P.swat, look('trunk', CROUCH, { cx: 74, cy: 156, nx: 74, ny: 4, na: -4 }, [20, 40, 70, 60, 20])); put(P.pin, look('trunk', CROUCH, { cx: 92, cy: 140, nx: 82, ny: -8, na: -10, fnx: 196, ffx: 246 }, [34, 56, 78, 60, 20])); put(P.eat, look('trunk', CROUCH, { hy: 198, cx: 64, cy: 116, bend: 24, nx: 100, ny: -38, na: -14, fnx: 58, ffx: 128 }, [-20, -36, -20, 20, 40], { face: 'lick' }));
  put(P.stretch, look('trunk', CROUCH, { hx: -112, hy: 236, cx: 92, cy: 112, bend: -10, nx: 62, ny: 40, na: 9, fnx: 268, ffx: 330, ffy: 8, hnx: -146, hfx: -62 }, [58, 84, 104, 84, 20], { face: 'yawn' })); put(P.arch, look('trunk', STAND, { bend: 70, hx: -84, cx: 62 }, [80, 92, 88, 80, 70]));
  put(P.rear, look('trunk', AIR, { hx: -34, hy: 200, cx: 16, cy: 352, bend: -10, nx: -14, ny: 58, na: 6, fnx: 212, fny: 306, fna: 58, ffx: 226, ffy: 388, ffa: 72, hnx: -62, hny: -4, hfx: 34, hfy: 12, ax: .3, rx: -52, ry: -24 }, [-30, -30, -4, 30, 60], { face: 'mew' }));
  put(P.over, look('trunk', AIR, { hx: -112, hy: 214, cx: 80, cy: 206, bend: 24, nx: 80, ny: -4, na: -20, fnx: 176, fny: 48, fna: 4, ffx: 232, ffy: 84, ffa: 10, hnx: -160, hfx: -62 }, [36, 60, 84, 60, 20], { face: 'bite' }));
  put(P.leap, look('trunk', AIR, { hx: -110, hy: 214, cx: 92, cy: 226, bend: -8, nx: 52, ny: 34, na: 3, fnx: 252, fny: 118, fna: 20, ffx: 316, ffy: 160, ffa: 26, hnx: -272, hny: 92, hna: -58, hfx: -214, hfy: 72, hfa: -52 }, [14, 22, 28, 18, 0])); put(P.land, look('trunk', AIR, { hx: -104, hy: 240, cx: 84, cy: 196, bend: 26, nx: 60, ny: 10, na: -4, fnx: 176, fny: 4, fna: 10, ffx: 236, ffy: 24, ffa: 12, hnx: -128, hny: 78, hna: -30, hfx: -44, hfy: 92, hfa: -26 }, [44, 62, 74, 60, 30]));
  put(P.groom, look('sit', SIT, { nx: -44, ny: 56, na: -6 }, null, { face: 'lick', arm: 'lick' })); put(P.wipe, look('sit', SIT, { nx: -40, ny: 54, na: -10 }, null, { face: 'shut', arm: 'wash' })); put(P.bat, look('sit', SIT, { nx: -50, ny: 68, na: 6, ffx: 262, ffy: 236, ffa: 60 })); for (const s of [-1, 1]) put(P.kiss(s), look('sit', SIT, { nx: -14, ny: 36, na: -16 }, null, { face: 'lick' }));
  put(P.curl, look('curl', LOAF, { hx: -110, hy: 180, cx: 80, cy: 190, nx: 8, ny: -38, na: -4 }, null, { face: 'shut' })); put(P.side, look('side', LOAF, { hx: -180, hy: 170, cx: 210, cy: 190, nx: 20, ny: -60, na: -16 }, null, { face: 'shut' })); for (const k of ['back', 'under']) put(P[k], look('play', LOAF, { hx: -90, hy: 150, cx: 160, cy: 260, nx: 0, ny: 20, na: 30 }, null, { face: k === 'back' ? 'shut' : 'open' }));
  const lookOf = p => T.get(p) || stand;
  /* where a cat of size s stands when its mouth is right over a bowl */
  CT.yardDish = (p, s, food) => { const rim = food.rim(p.dish), a = CT.yardSeen(p.deg) - PSI, ca = Math.cos(a), sa = Math.sin(a), v = lookOf(P.eat).v, g = k => v[IX[k]], m = s / U, side = ca < 0 ? -1 : 1, r = g('na') * RAD, x = g('cx') * Math.max(.62, Math.abs(ca)) + g('nx') * lerp(.82, 1, Math.abs(ca)) + 44 * Math.cos(r) - 28 * Math.sin(r), y = g('cy') - g('cx') * .27 * sa + g('ny') + 44 * Math.sin(r) + 28 * Math.cos(r); return V.floor(rim[0] - side * ((p.water ? 1.5 : 5.4) + x * m), rim[1] + .8 + y * m, CT.yardSet.LEVEL[p.lv]); };

  /* ---------- one cat ---------- */
  const sideOf = (now, c, edge) => (now > 0 ? (c < -edge ? -1 : 1) : c > edge ? 1 : -1), o = [];
  class Puppet {
    constructor(c) {
      const a = c.h - PSI; Object.assign(this, { c, v: Float64Array.from(stand.v), w: Float64Array.from(stand.v), from: Float64Array.from(stand.v), look: stand, taken: null, low: 'trunk', high: null, mix: 0, arm: null, armUp: 0, side: Math.cos(a) < 0 ? -1 : 1, hside: 1, flip: 1, hflip: 1, away: false, neck: [new Spring(0, 260, 20), new Spring(0, 300, 19)], tail: [[150, 17], [110, 13], [84, 10], [64, 8], [50, 6.6]].map(([k, d]) => new Spring(0, k, d)), sq: new Spring(0, 320, 17), face: 'open', feet: [0, 1, 2, 3].map(() => [0, 0, 0]), fresh: true, turned: 0, squash: 0, nest: 0, pop: 0, outward: false, duck: 0, na: 0, snug: 0, t: Math.random() * 60, beat: Math.random() * 6, N: [0, 0] }); this.hside = this.side;
    }
    /* the outline that is drawn, and the one it changes into; the later in RANK always lies on top */
    dress(body, now) { const cur = this.high && this.mix > .5 ? this.high : this.low; if (now) { this.low = this.goal = body; this.high = null; this.mix = 0; return; } if (body === (this.goal || cur)) return; const [lo, hi] = RANK[cur] <= RANK[body] ? [cur, body] : [body, cur]; this.low = lo; this.high = hi; this.goal = body; this.mix = hi === body ? 0 : 1; /* a little give, as in a cartoon */ this.sq.kick(-1.5); }
    update(dt) {
      const { c, v, w } = this, t = this.t += dt, a = c.h - PSI, ca = Math.cos(a), sa = Math.sin(a), ix = (k, x) => { w[IX[k]] += x; };
      /* a new posture begins from wherever the last one had come to */
      /* under the quilt: from the moment it looks out until it has crept right out it goes on lying there */
      const tucked = c.to === P.tuck || c.to === P.tuckdoze, hole = CT.yardInside?.(c), under = hole && hole[0].id === 'kot' ? hole[1] : 0; if (!under) this.outward = false; if (tucked && under > .5 && (c.k > .3 || this.fresh)) this.nest = 1; else if (this.nest && (under < .45 || c.z < -62)) { this.nest = 0; this.outward = true; } this.pop = this.nest ? (this.fresh ? 1 : Math.min(1, this.pop + dt / .22)) : 0; const to = this.nest && !tucked || under > .9 && !tucked ? P.tuck : c.to;
      if (c.from !== this.taken || to !== this.wish) { const soft = c.from === this.taken && !this.fresh; this.taken = c.from; this.wish = to; this.look = lookOf(to); this.from.set(v); this.asked = false; if (c.k >= 1 || this.fresh) { v.set(this.look.v); this.from.set(v); this.dress(this.look.body, !soft); this.asked = true; } }
      const L = this.look, e = ease.inOut(c.k), goal = L.v; for (let i = 0; i < v.length; i++) w[i] = v[i] = this.from[i] + (goal[i] - this.from[i]) * e; if (!this.asked && (e > .3 || c.dur < .14)) { this.asked = true; this.dress(L.body); }
      if (this.high) { const g = this.goal === this.high ? 1 : 0; this.mix = clamp(this.mix + (g ? 1 : -1) * dt / .12); if (this.mix === g) { this.low = g ? this.high : this.low; this.high = null; this.mix = 0; } }
      { /* from licking to wiping the paw stays up */ const want = L.arm && (c.k > .25 ? L.arm : this.arm); if (want) this.arm = want; this.armUp = clamp(this.armUp + (want ? 1 : -1) * dt / .08); if (!this.armUp) this.arm = null; }
      /* which way it looks on the picture: a quick turn of the paper, the head first */
      const s0 = this.side, h0 = this.hside, Y = c.ly.x, R = c.lp.x, ah = a + Y, still = RANK[this.high || this.low] === 3 || c.asleep; if (this.fresh) { this.side = ca < 0 ? -1 : 1; this.hside = still ? this.side : Math.cos(ah) < 0 ? -1 : 1; } else { this.side = sideOf(this.side, ca, .16); this.hside = still ? this.side : sideOf(this.hside, Math.cos(ah), .3); if (s0 !== this.side) this.flip = -.9; if (h0 !== this.hside) this.hflip = -.9; } this.flip = Math.min(1, this.flip + dt / .075); this.hflip = Math.min(1, this.hflip + dt / .06); /* only a cat that walks away is seen from behind: whoever stands, sits or lies looks round to us */ const away = this.away; this.away = !still && (this.high || this.low) === 'trunk' && c.speed > (this.away ? 5 : 14) && Math.sin(ah) < (this.away ? -.66 : -.8); if (away !== this.away) this.hflip = Math.min(this.hflip, .1);
      const G = c.g, g = CT.yardGait, m = U / c.s, grip = c.grip, go = grip * clamp(c.speed / G.v), run = G === g.run, quick = G === g.trot; this.ca = ca; this.sa = sa;
      /* paws: every leg has its place under the drawn body, and from there moves exactly as the paw on the floor does */
      const near = this.side > 0 ? 1 : 0, order = [2 + near, 3 - near, near, 1 - near], fxy = [0, 0]; let fx = 0, hx = 0, fl = 0, hl = 0;
      order.forEach((i, j) => { const p = c.paws[i], f = this.feet[j], k = IX[KEY4[j] + 'x'], own = clamp(1 - grip + w[k + 3]); this.lay(w[k], w[k + 1], fxy); f[0] = fxy[0]; f[1] = fxy[1]; f[2] = w[k + 2]; if (own < 1) { c.home(i, o); const q = V.flat(p.x - o[0], 0, p.z - o[1]), r = 1 - own, up = p.y * m, n = (c.phase + G.off[i]) % 1, u = p.swing ? clamp((n - G.duty) / (1 - G.duty)) : 0, s = STAND, K = KEY4[j]; this.lay(s[K + 'x'], s[K + 'y'], fxy); const dx = q[0] * this.side * m, x = fxy[0] + dx, y = fxy[1] - q[1] * m * .8 + up; f[0] = lerp(f[0], x, r); f[1] = lerp(f[1], y, r); f[2] = lerp(f[2], p.swing ? lerp(-52, 20, smooth(.12, .95, u)) * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** .6 : 0, r); if (j < 2) { fx += dx / 2; fl += up / 2; } else { hx += dx / 2; hl += up / 2; } } });
      if (go > .01) { /* the body follows its legs: long when they reach out, round when they meet */
        const d = clamp((fx - hx) / 170, -1, 1) * go, k = run ? 1 : .35, bob = Math.cos(c.phase * TAU * 2) * go; ix('bend', -d * 40 * k); ix('hx', -d * 20 * k); ix('cx', d * 24 * k); ix('cy', fl * (run ? .5 : .28) * go + (run ? 0 : bob * (quick ? 8 : 5))); ix('hy', hl * (run ? .5 : .28) * go - (run ? 0 : bob * (quick ? 6 : 4))); ix('na', (run ? 5 : bob * 1.6) * go); ix('nx', (run ? 26 : 8) * go); ix('ny', (run ? -8 : 0) * go);
        const T_ = run ? [-24, -58, -88, -70, -20] : G === g.creep ? [-62, -120, -126, -56, 40] : quick ? [-6, 0, 4, 30, 90] : [2, 2, 0, 40, 112]; for (let i = 0; i < 5; i++) ix('t' + i, T_[i] * go); if (G === g.creep) { ix('hy', -20 * go); ix('cy', -72 * go); ix('nx', 56 * go); ix('ny', -30 * go); }
      }
      if (c.wig) { const q = Math.sin(t * 21) * c.wig; ix('hx', q * 9); ix('hy', Math.abs(q) * 6); ix('t0', q * 14); ix('t2', q * 10); } if (c.bite) { ix('na', Math.sin(t * 15) * 9 * c.bite); ix('nx', Math.sin(t * 17) * 9 * c.bite); ix('ny', Math.sin(t * 9) * 10 * c.bite); ix('cy', Math.sin(t * 9) * 8 * c.bite); ix('hy', Math.sin(t * 7 + 1) * 7 * c.bite); }
      if (c.knead) { this.feet[0][1] += Math.max(0, Math.sin(t * 5.4)) * 26 * c.knead; this.feet[1][1] += Math.max(0, -Math.sin(t * 5.4)) * 26 * c.knead; } if (c.punch) { const q = Math.sin(clamp(c.punch.t) * Math.PI), f = this.feet[L.body === 'sit' ? 1 : (c.punch.leg === 'fr') === (this.side > 0) ? 0 : 1], high = L.body === 'sit' || c.to === P.rear; f[0] += q * (high ? 62 : 86); f[1] += q * (high ? -84 : 92); f[2] += q * (high ? -50 : 24); }
      if (c.lick && L.body === 'sit') { ix('na', Math.sin(t * 13) * 3 * c.lick); ix('ny', Math.sin(t * 13) * 4 * c.lick); } else if (c.lick) { ix('na', Math.sin(t * 13) * 4 * c.lick); ix('ny', Math.sin(t * 13) * 7 * c.lick); } if (L.arm === 'wash') ix('na', Math.sin(t * 9) * 3);
      { const d = this.dip = this.fresh ? c.dip : damp(this.dip || 0, c.dip, 24, dt), q = c.chew; if (Math.abs(d) > .01) { ix('ny', -d * 19); ix('na', -d * 7); ix('nx', d * 7); ix('cy', -d * 5); } if (q) { ix('na', Math.sin(t * 21) * 1.5 * q); ix('ny', Math.sin(t * 21) * 1.8 * q); } this.jaw = q * Math.max(0, Math.sin(t * 21)); }
      /* soft follow-through: neck, tail, and a little squash when it lands or sits down */
      const vy = (w[IX.hy] + w[IX.cy]) / 2; if (this.fresh) { this.oldy = vy; this.oldx = c.speed; } const jerk = clamp((vy - this.oldy) / Math.max(dt, .004), -900, 900), push = clamp((c.speed - this.oldx) / Math.max(dt, .004), -900, 900); this.oldy = vy; this.oldx = c.speed; this.neck[0].to = -push * .02; this.neck[1].to = -jerk * .016; const nx = this.neck[0].step(dt), ny = this.neck[1].step(dt); this.sq.to = clamp(jerk * .00016, -.06, .06); this.squash = this.sq.step(dt); this.nx = nx; this.ny = ny;
      { const calm = c.asleep ? .12 : 1, mood = c.mood * calm, f = this.beat += dt * (1.3 + mood * 2.6), k = L.body === 'trunk' ? 1 : L.body === 'sit' ? .6 : .14; this.tail.forEach((s, i) => { const sway = Math.sin(f - i * .75) * (3 + i * 3.4) * (.8 + 2.4 * mood) * k + (i > 2 ? noise(t * .7, 3 + i) * (i - 2) * 13 * (.4 + mood) * (k < .2 ? 1.4 : 1) : 0); s.to = w[IX.t0 + i] + sway * calm - push * .008 * i + jerk * .006 * i; if (this.fresh) s.set(s.to); else s.step(dt); }); }
      this.hop = c.tilt || 0; this.R = R; const sunk = c.to === P.duck ? 1 : 0; this.duck = this.fresh ? sunk : damp(this.duck, sunk, 11, dt); { const curled = L.body === 'curl' ? 1 : 0; this.snug = this.fresh ? curled : damp(this.snug, curled, 9, dt); } this.turned = damp(this.turned, clamp(1 - Math.abs(Math.cos(ah)) * 1.25, -.25, 1), 12, dt);
      /* the face of the moment */
      const f = L.face, mew = c.mewAt !== undefined && c.t - c.mewAt < .5; this.face = this.away ? 'back' : c.gape ? 'mew' : c.chew ? 'shut' : c.to === P.eat && this.dip < -.7 ? 'open' : f === 'yawn' && c.k > .35 ? 'yawn' : f === 'lick' ? (c.lick && Math.sin(t * 13) > -.2 ? 'lick' : 'shut') : f === 'glad' ? 'glad' : c.blinkFor > 1 && c.shut > .6 ? 'glad' : c.shut > .93 || c.asleep || f === 'shut' && c.k > .5 ? 'shut' : mew || f === 'mew' && Math.sin(t * 7) > .2 || f === 'bite' && Math.sin(t * 9) > 0 ? 'mew' : 'open'; this.fresh = false;
    }

    /* ---------- bending the paper ---------- */
    place() { const { c } = this, q = V.flat(c.x, c.y + (c.lift || 0), c.z), t = this.hop * RAD, f = this.flip, [o, w] = CT.yardInside?.(c) || [null, 0]; this.boxed = o && o.id === 'box' ? w : 0; this.hole = o && o.id === 'kot' ? w : 0; /* in a pot a cat is all fluff, and in a box it can duck */ this.m = c.s / U * (o ? lerp(1, o.size || 1, w) : 1); this.ox = q[0]; this.oy = q[1] + (o ? ((o.sink || 0) + (o.id === 'box' ? this.duck * 9 : 0)) * w : 0); /* rolled up in a pot or a basket it lies right in the middle, whichever way round */ if (o && o.mid) { this.ox = lerp(this.ox, o.mid[0] - this.side * 10.5 * this.m, this.snug * w); this.oy = lerp(this.oy, o.mid[1], this.snug * w); } this.tc = Math.cos(t); this.ts = Math.sin(t); this.fw = this.side * (Math.abs(f) < .5 ? .5 * (f < 0 ? -1 : 1) : f); this.sy = 1 + this.squash; this.sx = 1 - this.squash * .7; }
    out(O, x, y, u, a, k) { /* leaning about the middle of the body, then squash, side and size */ if (this.hop) { const dx = x, dy = y - 200; x = dx * this.tc - dy * this.ts; y = 200 + dx * this.ts + dy * this.tc; } O.knot(this.ox + x * this.sx * this.fw * this.m, this.oy - y * this.sy * this.m, u[0], u[1], a, k); }
    /* from cat to picture: forwards becomes shorter and slanting when the cat turns to us or away */
    lay(x, y, to) { const k = this.w[IX.ax]; to[0] = x * lerp(1, Math.max(.62, Math.abs(this.ca)), k); to[1] = y - x * .27 * this.sa * k; return to; }
    bend(O, n, fn) { const from = O.n; for (const p of n.pts) fn(p); O.net(from, n.nx, n.ny); }
    leg(O, k, S, f, a) {
      const n = leg[k], r = f[2] * RAD, c = Math.cos(r), s = Math.sin(r), X = f[0] + c * n.ax - s * n.ay, Y = f[1] + s * n.ax + c * n.ay, dx = X - S[0], dy = Y - S[1], d = Math.hypot(dx, dy) || 1, q = d / n.L, h = n.L * .32 * Math.sqrt(Math.max(0, 1 - q * q)) * (n.fore ? -1 : 1), kx = (S[0] + X) / 2 - dy / d * h, ky = (S[1] + Y) / 2 + dx / d * h, thin = q > 1 ? 1 / Math.sqrt(q) : 1;
      this.bend(O, n, p => { const u = clamp(p.t), g = 1 - u; let tx = g * (kx - S[0]) + u * (X - kx), ty = g * (ky - S[1]) + u * (Y - ky); const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const e = (p.t - u) * n.L, w = p.n * thin; let x = g * g * S[0] + 2 * g * u * kx + u * u * X + tx * e + ty * w, y = g * g * S[1] + 2 * g * u * ky + u * u * Y + ty * e - tx * w; if (p.w) { x = lerp(x, f[0] + c * p.fx - s * p.fy, p.w); y = lerp(y, f[1] + s * p.fx + c * p.fy, p.w); } this.out(O, x, y, p.uv, a, 0); });
    }
    trunk(O, H, C, a) {
      const dx = C[0] - H[0], dy = C[1] - H[1], d = Math.hypot(dx, dy) || 1, b = this.w[IX.bend] * 1.6, kx = (H[0] + C[0]) / 2 - dy / d * b, ky = (H[1] + C[1]) / 2 + dx / d * b, fat = clamp(Math.sqrt(TRUNK / d), .9, 1.1), br = this.c.breath * .05;
      this.bend(O, trunk, p => { const u = clamp(p.t), g = 1 - u; let tx = g * (kx - H[0]) + u * (C[0] - kx), ty = g * (ky - H[1]) + u * (C[1] - ky); const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const e = (p.t - u) * TRUNK, n = p.n * fat * (1 + br * u); this.out(O, g * g * H[0] + 2 * g * u * kx + u * u * C[0] + tx * e - ty * n, g * g * H[1] + 2 * g * u * ky + u * u * C[1] + ty * e + tx * n, p.uv, a, 0); });
    }
    tailOf(O, R, a, from = -1) {
      const M = 28, X = this.TX ||= new Float64Array(M + 1), Y = this.TY ||= new Float64Array(M + 1), D = this.TD ||= new Float64Array(M + 1), q = this.tail.map(s => s.x * RAD); X[0] = R[0]; Y[0] = R[1];
      for (let i = 0; i <= M; i++) { const s = i / M * 4, j = Math.min(3, Math.floor(s)), u = s - j, p0 = q[Math.max(0, j - 1)], p1 = q[j], p2 = q[j + 1], p3 = q[Math.min(4, j + 2)], th = D[i] = .5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u); if (i < M) { X[i + 1] = X[i] - Math.cos(th) * TAIL / M; Y[i + 1] = Y[i] + Math.sin(th) * TAIL / M; } }
      this.bend(O, tail, k => { const z = clamp(k.s), s = z * M, i = Math.min(M - 1, Math.floor(s)), u = s - i, th = lerp(D[i], D[i + 1], u), ct = Math.cos(th), st = Math.sin(th), e = (k.s - z) * TAIL; this.out(O, lerp(X[i], X[i + 1], u) - ct * e - st * k.n, lerp(Y[i], Y[i + 1], u) + st * e - ct * k.n, k.uv, k.s < from ? 0 : a, 0); });
    }
    sheet(O, k, H, C, a) {
      const B = BODY[k], hx = H[0] - B.H[0], hy = H[1] - B.H[1], cx = C[0] - B.C[0], cy = C[1] - B.C[1], br = this.c.breath * (RANK[k] === 3 ? .1 : .06), kick = this.c.kick || 0, t = this.t, top = k === 'play' ? 460 : 240;
      this.bend(O, B, p => { const up = clamp(p.y / top); let x = p.x + hx * p.h + cx * p.c, y = p.y + hy * p.h + cy * p.c + br * p.y * up * (1.6 - up); if (k === 'play' && kick) { /* paws in the air */ const f = smooth(150, 330, p.y) * smooth(60, -40, p.x), g = smooth(150, 300, p.y) * smooth(-10, 40, p.x) * smooth(150, 90, p.x), hd = smooth(90, 200, p.x); x += (Math.sin(t * 19) * 20 * f + Math.sin(t * 15 + 2) * 15 * g + Math.sin(t * 9) * 7 * hd) * kick; y += (Math.sin(t * 19 + 1.4) * 13 * f + Math.sin(t * 15) * 11 * g + Math.sin(t * 9 + 1) * 6 * hd) * kick; } this.out(O, x, y, p.uv, a, 0); });
    }
    headOf(O, N, a, na, z = 1) {
      const { c } = this, k = this.face, [su, sv] = shift[k], eyes = k === 'open' || k === 'mew' ? 1 : 0, mir = this.hside === this.side ? 1 : -1, f = this.hflip, fw = mir * (Math.abs(f) < .6 ? .6 * (f < 0 ? -1 : 1) : f), r = na * RAD, cs = Math.cos(r), sn = Math.sin(r), yaw = -this.turned * 15 + 3, rise = clamp(this.R, -.5, .7) * 20 - (this.jaw || 0) * 9, e0 = c.ear[0] * .9, e1 = c.ear[1] * .9, to = [0, 0];
      this.bend(O, head, p => { let x = p.x + yaw * p.f, y = p.y + rise * p.f; if (p.e[0]) { const q = e0 * p.e[0], dx = x - 84, dy = y - 209; x += -dy * q; y += dx * q; } if (p.e[1]) { const q = e1 * p.e[1], dx = x + 100, dy = y - 153; x += -dy * q; y += dx * q; } to[0] = p.uv[0] + su; to[1] = p.uv[1] + sv; this.out(O, N[0] + (x * cs - y * sn) * fw * z, N[1] + (x * sn + y * cs) * z, to, a, eyes); });
    }
    armOf(O, N, a) {
      const k = this.arm, t = this.t, c = this.c, q = k === 'wash' ? Math.sin(t * 9) : Math.sin(t * 13) * (c.lick || .15), [bx, by, r] = k === 'wash' ? [N[0] - 70 + q * 12, N[1] - 74 + q * 7, -4 - q * 13] : [N[0] + 18, N[1] - 128, q * 3.5 - 3], cs = Math.cos(r * RAD), sn = Math.sin(r * RAD), e = 1 - this.armUp; this.bend(O, ARM[k], p => { const x = p.x, y = p.y * (1 - e * .4); this.out(O, bx + x * cs - y * sn, by - e * 40 + x * sn + y * cs, p.uv, a * smooth(.35, .65, this.armUp), 0); });
    }
    /* the head once more, for a cat that looks out from under the quilt */
    over(O) { const p = this.pop, q = ease.outBack(p, 1.6); this.headOf(O, [this.N[0] - 60 * (1 - q), this.N[1] - 70 * (1 - q)], 1, this.na, lerp(.5, 1, q)); }
    /* the picture the eyelids are taken from, and whether they smile: a slow blink is a smile */
    lids(to) { const s = this.c.blinkFor > 1, a = shift[s ? 'glad' : 'shut'], b = shift[this.face]; to[0] = a[0] - b[0]; to[1] = a[1] - b[1]; to[2] = s ? 1 : 0; return to; }
    peeping() { return this.nest && this.pop > .05; }
    /* how much of a cat the quilt hides */
    cover(w) { return this.nest ? 1 : this.outward ? 0 : smooth(.3, .7, w); }
    /* a place of the drawing on the picture, in centimetres */
    spot(x, y) { return [this.ox + x * this.side * this.m, this.oy - y * this.m]; }
    bounds() { const { m, ox, oy } = this; return [ox - 430 * m, oy - 560 * m, ox + 430 * m, oy + 50 * m]; }
    /* how far a point of the picture is from the cat; below 0 it is on it */
    reach(X, Y) { const { m, w } = this, lies = RANK[this.high || this.low] === 3, d = (x, y, r) => { const p = this.spot(x, y); return Math.hypot(p[0] - X, p[1] - Y) - r * m; }; return lies ? Math.min(d(-110, 170, 150), d(120, 190, 170)) : Math.min(d(this.N[0], this.N[1] + 105, 140), d((w[0] + w[2]) / 2, (w[1] + w[3]) / 2, 120)); }
    /* its shadow: a few rounded bars on the floor under it; and in a clear light the shadow of what stands up, which leans away from that light */
    fall(add, k) {
      const { c, side, w } = this, m = c.s / U, [gx, gy] = V.flat(c.x, c.y, c.z), h = c.lift || 0, f = this.feet, at = (x, y) => V.floor(gx + x * side * m, gy - y * m, c.y), low = y => clamp(y, -30, 34), { hard } = c.light, g = q => w[IX[q]];
      const bar = (x0, y0, x1, y1, r, a) => add(at(x0, y0), at(x1, y1), r * c.s * (1 - Math.min(.4, h * .012)), a * k, c.y, h, h, c.light), beam = (x0, h0, x1, h1, r, a) => add(at(x0, 0), at(x1, 0), r * c.s, a * k * hard, c.y, h + Math.max(0, h0) * m, h + Math.max(0, h1) * m, c.light, true);
      const N = this.N || [0, 190], head = a => { beam(N[0] - 60, N[1] + 92, N[0] + 60, N[1] + 92, 6.4, a); beam(N[0] - 92, N[1] + 190, N[0] - 80, N[1] + 150, 2.6, a); beam(N[0] + 92, N[1] + 190, N[0] + 80, N[1] + 150, 2.6, a); };
      const cast = (b, a) => {
        if (a < .02) return; const tall = hard > .06;
        if (b === 'trunk') { if (c.air) bar(-90, 4, 90, 4, 5, a); else { bar((f[2][0] + f[3][0]) / 2, low((f[2][1] + f[3][1]) / 2), (f[0][0] + f[1][0]) / 2, low((f[0][1] + f[1][1]) / 2), 4.4, a); for (const p of f) if (p[1] < 40) bar(p[0] - 10, low(p[1]), p[0] + 16, low(p[1]), 2.3, a); } if (tall) { beam(g('hx'), g('hy') - 20, g('cx'), g('cy') - 20, 4.6, a); f.forEach((p, i) => beam(p[0], p[1], i < 2 ? g('cx') : g('hx'), (i < 2 ? g('cy') : g('hy')) - 40, 1.7, a)); head(a); } }
        else if (b === 'sit') { bar(-70, 8, 100, 6, 5, a); bar(-140, 4, -370, 22, 1.9, a); if (tall) { beam(10, 30, N[0], N[1], 5.6, a); head(a); } } else if (b === 'loaf') { bar(-130, 10, 140, 10, 6.4, a); if (tall) { beam(-120, 80, 120, 80, 5.4, a); head(a); } }
        else if (b === 'curl') { bar(-130, 44, 120, 44, 8.4, a); if (tall) beam(-110, 90, 100, 90, 7, a); } else if (b === 'side') { bar(-330, 24, 320, 24, 5.6, a); if (tall) beam(-250, 80, 280, 80, 4.6, a); } else { bar(-150, 34, 130, 34, 6, a); if (tall) beam(-120, 100, 100, 100, 6, a); }
      };
      cast(this.low, this.high ? 1 - this.mix : 1); if (this.high) cast(this.high, this.mix);
    }
    /* everything, from the back to the front */
    draw(O) {
      this.place(); const { w, sa, ca, look } = this, g = k => w[IX[k]], H = this.lay(g('hx'), g('hy'), [0, 0]), C = this.lay(g('cx'), g('cy'), [0, 0]), k = g('ax'), N = this.N = [C[0] + g('nx') * lerp(1, .82, k * (1 - Math.abs(ca))) + this.nx, C[1] + g('ny') + this.ny], far = [sa * 30 * k + 12, Math.abs(ca) * 11], root = [H[0] + g('rx'), H[1] + g('ry')], na = this.na = g('na') + clamp(this.R, -.5, .7) * 17 + (this.c.lean || 0), gone = this.arm ? 1 - smooth(.4, .6, this.armUp) : 1;
      const [fn, ff, hn, hf] = this.feet, sh = (p, s) => [p[0] + far[0] * s, p[1] + far[1] * s], body = (b, a) => {
        if (a <= .003) return; if (b === 'trunk') { this.tailOf(O, root, a); this.leg(O, 'hindF', sh(H, 1), hf, a); this.leg(O, 'foreF', sh(C, 1), ff, a); this.trunk(O, H, C, a); this.leg(O, 'hindN', sh(H, -.55), hn, a); this.leg(O, 'foreN', sh(C, -.55), fn, a); this.headOf(O, N, a, na); }
        else if (b === 'sit') { const raised = look === lookOf(P.bat); if (this.boxed < .98) this.tailOf(O, root, a * (1 - this.boxed)); if (!raised) this.leg(O, 'foreF', [C[0] + 46, C[1] - 8], ff, a); /* a raised arm is the near one */ this.sheet(O, b, H, C, a); if (gone > .01) this.leg(O, 'foreN', [C[0] + 12, C[1] + 8], fn, a * gone); if (raised) this.leg(O, 'foreN', [C[0] + 46, C[1] - 2], ff, a); this.headOf(O, N, a, na); if (this.arm) this.armOf(O, N, a); }
        else if (b === 'loaf') { const q = a * (1 - this.boxed); if (q > .01) this.tailOf(O, root, q); this.sheet(O, b, H, C, a); if (q > .01) this.tailOf(O, root, q, .34); this.headOf(O, N, a, na); }
        else this.sheet(O, b, H, C, a);
      };
      /* hardly more than a cut from one drawing to the next */ body(this.low, this.high ? 1 - smooth(.55, .85, this.mix) : 1); if (this.high) body(this.high, smooth(.2, .5, this.mix)); this.top = [this.ox + N[0] * this.fw * this.m, this.oy - (N[1] + (RANK[this.low] === 3 ? 270 : 316)) * this.m];
    }
  }

  /* ---------- drawing ---------- */
  const VS = `uniform vec4 cam; in vec4 at; in vec2 ak; uniform vec2 push; uniform vec3 sheet; out vec2 v, k, g; void main() { v = at.zw; k = ak; g = (at.xy + push - sheet.xy) * sheet.z; gl_Position = vec4((at.x + push.x - cam.x) * cam.z, (-at.y - push.y - cam.y) * cam.w, 0., 1.); }`;
  /* The wash runs a little with the grain of the paper it lies on: `rough` says how much. The home screen lights its cat in its own way (`light`, with `more` for what that needs). */
  const FS = ({ more = '', light = 'tint', veil = '1.', rough = [.36, .12] } = {}) => `${more} uniform sampler2D tex, grain; uniform vec3 tint; uniform float pale; uniform vec4 eyes[2], gaze; uniform vec2 lid; uniform vec4 edge; in vec2 v, k, g; out vec4 o;
vec4 coat(vec2 p, vec2 gx, vec2 gy, vec2 hx, vec2 hy) { vec4 w = textureGrad(tex, p, gx * .75, gy * .75); float h = textureGrad(grain, g, hx, hy).r, l = h - textureGrad(grain, g - vec2(.0035), hx, hy).r; w.rgb = w.rgb * (1. + (1. - w.rgb / max(w.a, .02)) * (h - .5) * ${rough[0]}) * (1. + l * ${rough[1]}); return w; }
void main() { if (edge.a > 0.) { /* whiskers have no edge */ o = edge * smoothstep(.45, .66, textureLod(tex, v, 2.8).a) * step(.97, k.x) * ${veil}; return; } vec2 p = v; float ink = 0.; vec2 gx = dFdx(v), gy = dFdy(v), hx = dFdx(g), hy = dFdy(g);
  if (k.y > .5) for (int i = 0; i < 2; i++) { vec4 e = eyes[i]; vec2 d = (p - e.xy) / e.zw; float r = length(d); if (r > 1.22) continue;
    /* The lid is the face with closed eyes, let down over the open eye behind a line of ink; the lower lid comes up to meet it. In a smile (gaze.w) the cheek does most of the way. */
    float s = gaze.z, x2 = d.x * d.x, q = min(1., s / .6), c = sqrt(max(0., 1. - min(1., x2 / 1.36))), top = gaze.w > .5 ? mix(-1.17 * c, .5 * x2 - .39, q) : mix(-1.17 * c, .44 - .3 * x2, s) - s * (1. - s) * (1. - min(1., x2)), low = gaze.w > .5 ? mix(1.17 * c, .5 * x2 - .37, q * q) : mix(1.17 * c, .5 - .3 * x2, smoothstep(.25, 1., s)), aa = length(vec2(gx.y, gy.y)) / e.w; if (s > .03) { float in_ = smoothstep(1.2, 1.12, r); if (d.y < top || d.y > low) p += lid; ink = smoothstep(.055 + aa, .055, abs(d.y - top)) * in_ * smoothstep(1.1, .98, abs(d.x)) * smoothstep(.03, .2, s); if (p != v) break; }
    p = e.xy + (d - gaze.xy * (1. - smoothstep(.5, .96, r))) * e.zw; break; }
  vec4 t = coat(p, gx, gy, hx, hy); t.rgb = mix(t.rgb, vec3(.365, .259, .208), ink); t.rgb = mix(t.rgb, dot(t.rgb, vec3(.3, .59, .11)) * vec3(1., 1., 1.04), pale); o = vec4(t.rgb * ${light}, t.a) * k.x * ${veil}; }`;
  const MAX = 24000;
  class Paper {
    constructor() { this.data = new Float32Array(MAX * 6); this.index = new Uint16Array(MAX * 6); this.n = this.m = 0; }
    knot(x, y, u, v, a, k) { const d = this.data, i = this.n++ * 6; d[i] = x; d[i + 1] = y; d[i + 2] = u; d[i + 3] = v; d[i + 4] = a; d[i + 5] = k; }
    net(from, nx, ny) { const q = this.index; let m = this.m; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = from + j * (nx + 1) + i, b = a + nx + 1; q[m++] = a; q[m++] = a + 1; q[m++] = b; q[m++] = a + 1; q[m++] = b + 1; q[m++] = b; } this.m = m; }
  }
  Object.assign(CT, { Puppet, Paper, puppetGL: { VS, FS, MAX, U, EYES, shift, uv, AW, AH, Q }, puppetLook: lookOf });
}

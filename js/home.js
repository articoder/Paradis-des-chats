/* The home screen: printed cloths on a bamboo pole, a white wall with moving leaf
   shadows, and a cat who watches the pointer. Choosing a cloth makes it fly up and fill
   the screen, then lift like a curtain to show the toy behind it. A small window in the
   wall looks out on the back yard; choosing it leads through it. */
{
  const { TAU, clamp, lerp, smooth, damp, rand, chance, seeded, noise, ease, Spring, mix, alpha, spline, oval, line, art } = CT;
  const INK = '#26324a', RED = '#d8432f', PAPER = '#fffdf6';
  const COLS = 9, ROWS = 20, N = COLS * ROWS, PIN = 2, STEP = 1 / 120;

  /* ---------- one cloth: a small grid of points held together by links ---------- */
  const LINKS = [];
  { const at = (c, r) => r * COLS + c;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (r + 1 < ROWS) LINKS.push([at(c, r), at(c, r + 1), 0, 1, 1]);
      if (c + 1 < COLS) LINKS.push([at(c, r), at(c + 1, r), 1, 0, .9]);
      if (r + 1 < ROWS && c + 1 < COLS) LINKS.push([at(c, r), at(c + 1, r + 1), 1, 1, .5], [at(c + 1, r), at(c, r + 1), 1, 1, .5]);
      if (c + 2 < COLS) LINKS.push([at(c, r), at(c + 2, r), 2, 0, .12]);
      if (r + 2 < ROWS) LINKS.push([at(c, r), at(c, r + 2), 0, 2, .2]);
    } }
  const INDEX = new Uint16Array((COLS - 1) * (ROWS - 1) * 6);
  for (let r = 0, k = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS - 1; c++) { const a = r * COLS + c; INDEX.set([a, a + 1, a + COLS, a + 1, a + COLS + 1, a + COLS], k); k += 6; }
  const SC = COLS + 2, SR = ROWS + 1, SHADE_INDEX = new Uint16Array((SC - 1) * (SR - 1) * 6);
  for (let r = 0, k = 0; r < SR - 1; r++) for (let c = 0; c < SC - 1; c++) { const a = r * SC + c; SHADE_INDEX.set([a, a + 1, a + SC, a + 1, a + SC + 1, a + SC], k); k += 6; }

  class Cloth {
    constructor(i) { this.i = i; this.p = new Float32Array(N * 3); this.q = new Float32Array(N * 3); this.o = new Float32Array(N * 3); this.v = new Float32Array(N * 7); this.s = new Float32Array(SC * SR * 4); this.seed = i * 17.3; this.fly = 0; this.lift = 0; this.grab = [.5, .5]; this.hover = 0; this.stir = 0; }
    place(x, y, w, h) {
      this.x = x; this.y = y; this.w = w; this.h = h; const { p, q } = this;
      for (let r = 0, k = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++, k += 3) { const f = c / (COLS - 1), g = r / (ROWS - 1); p[k] = q[k] = x + w * (.5 + (f - .5) * .975); p[k + 1] = q[k + 1] = y + h * g; p[k + 2] = q[k + 2] = Math.sin(f * TAU * 1.25 + this.seed) * w * .045 * smooth(0, .4, g); }
      this.rest = Float32Array.from(LINKS, l => Math.hypot(l[2] * w / (COLS - 1), l[3] * h / (ROWS - 1)));
    }
    step(t, u, gust, wall) {
      const { p, q, rest } = this, g = 2300 * u * STEP * STEP, keep = .988; let move = 0;
      for (let i = PIN * COLS, k = i * 3; i < N; i++, k += 3) {
        const f = (i / COLS | 0) / (ROWS - 1), c = (i % COLS) / (COLS - 1), n = noise(t * .55 + this.i * .8 + c * .7, f * 1.3 + this.seed), wz = (n * .3 + gust * (.5 + .6 * Math.sin(t * 5.2 + f * 5 + c * 2 + this.i))) * f, wx = (n * .1 + gust * .4) * f;
        let vx = (p[k] - q[k]) * keep, vy = (p[k + 1] - q[k + 1]) * keep, vz = (p[k + 2] - q[k + 2]) * (keep - .006); q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2]; p[k] += vx + wx * g; p[k + 1] += vy + g; p[k + 2] += vz + wz * g; move += Math.abs(vx) + Math.abs(vz);
      }
      for (let it = 0; it < 4; it++) {
        for (let j = 0; j < LINKS.length; j++) { const l = LINKS[j], a = l[0] * 3, b = l[1] * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, pa = l[0] < PIN * COLS, pb = l[1] < PIN * COLS; if (pa && pb) continue; const m = (d - rest[j]) / d * l[4] * (pa || pb ? 1 : .5); if (!pa) { p[a] += dx * m; p[a + 1] += dy * m; p[a + 2] += dz * m; } if (!pb) { p[b] -= dx * m; p[b + 1] -= dy * m; p[b + 2] -= dz * m; } }
        for (let k = PIN * COLS * 3 + 2; k < N * 3; k += 3) if (p[k] < -wall) p[k] = -wall;
      }
      this.stir = damp(this.stir, move / N / u, 6, STEP);
    }
    /* A hand passing over the cloth drags it along and presses it towards the wall. */
    push(x, y, dx, dy, R, u) { const { p, q } = this, m = Math.hypot(dx, dy); if (!m) return; const cap = Math.min(1, 26 * u / m); for (let i = PIN * COLS, k = i * 3; i < N; i++, k += 3) { const ex = p[k] - x, ey = p[k + 1] - y, d = ex * ex + ey * ey; if (d > R * R) continue; const f = (1 - Math.sqrt(d) / R) ** 1.5; q[k] -= dx * cap * f * .3; q[k + 1] -= dy * cap * f * .12; q[k + 2] += Math.min(m, 26 * u) * f * .32; } }
    get box() { return this.x + this.w / 2; }
    /* Screen positions with normals. `fly` spreads the cloth over the screen, `lift` raises it out of the way. */
    build(W, H, u) {
      const { p, o, v, fly, lift, grab, way } = this;
      for (let i = 0, k = 0; i < N; i++, k += 3) {
        const f = (i % COLS) / (COLS - 1), g = (i / COLS | 0) / (ROWS - 1), s = 1 + p[k + 2] / (1500 * u); let x = this.box + (p[k] - this.box) * s, y = p[k + 1] + p[k + 2] * .06, z = p[k + 2];
        if (fly > 0) { const d = Math.hypot(f - grab[0], (g - grab[1]) * 1.5) / 1.5, a = clamp(fly * 1.6 - d * .6), e = ease.inOut(a), wave = Math.sin(Math.PI * e); x = lerp(x, W * (f - .07) / .86, e); y = lerp(y, H * (g - .1) / .84, e) - wave * 40 * u; z = lerp(z, 0, e) + wave * (170 + 110 * Math.sin(g * 6.5 + f * 3.2 - fly * 9)) * u; }
        if (lift > 0) { const a = ease.inOut(clamp(lift * 1.32 - g * .32)), wave = Math.sin(Math.PI * clamp(a * 1.05)); y -= a * H * 1.22 - Math.sin(f * 8 + lift * 9 + this.seed) * 30 * u * wave * g; x += Math.sin(g * 7 + lift * 8) * 20 * u * wave; z += Math.sin(f * 15 + g * 3 + lift * 5) * 46 * u * wave * (.35 + g); }
        /* on the way from the yard: from its place there to the one on this pole */ if (way) { const a = (x - this.x) / this.w, b = (y - this.y) / this.h, { s, wall: F } = way, e = x - F.x0; x = lerp(way.x + way.a * a, F.x + F.a * e, s); y = lerp(way.y + way.b * a + way.d * b, F.y + F.b * e + F.d * (y - F.y0), s); z *= lerp(way.a / this.w, F.a, s); }
        o[k] = x; o[k + 1] = y; o[k + 2] = z;
      }
      for (let r = 0, i = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++, i++) {
        const l = (c ? i - 1 : i) * 3, e = (c < COLS - 1 ? i + 1 : i) * 3, a = (r ? i - COLS : i) * 3, b = (r < ROWS - 1 ? i + COLS : i) * 3, ux = o[e] - o[l], uy = o[e + 1] - o[l + 1], uz = o[e + 2] - o[l + 2], wx = o[b] - o[a], wy = o[b + 1] - o[a + 1], wz = o[b + 2] - o[a + 2];
        let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const m = Math.hypot(nx, ny, nz) || 1, k = i * 7; v[k] = o[i * 3]; v[k + 1] = o[i * 3 + 1]; v[k + 2] = c / (COLS - 1); v[k + 3] = r / (ROWS - 1); v[k + 4] = nx / m; v[k + 5] = ny / m; v[k + 6] = nz / m;
      }
      return v;
    }
    /* The points of a row always stay in order from left to right: a shadow folded over itself shows a hard edge. */
    shadow(u, near) {
      const { o, s } = this, col = this.w / COLS; let last = 0;
      for (let r = 0, k = 0; r < SR; r++) { const rr = Math.min(r, ROWS - 1), foot = r === ROWS, edge = r === ROWS - 1, ay = foot ? 0 : r === 0 ? 0 : r === 1 ? .45 : 1; for (let c = 0; c < SC; c++, k += 4) { const i = (rr * COLS + clamp(c - 1, 0, COLS - 1)) * 3, z = clamp(o[i + 2] + near, 0, 110 * u), e = (9 + 8 * rr / ROWS) * u + z * .24, inner = Math.min(e, .7 * col), side = c === 0 ? -e : c === SC - 1 ? e : c === 1 ? inner : c === SC - 2 ? -inner : 0, x = o[i] + side + 5 * u + z * .26; s[k] = last = c ? Math.max(x, last + .12 * col) : x; s[k + 1] = o[i + 1] + (foot ? e : edge ? -e * .8 : 0) + 7 * u + z * .36; s[k + 2] = c === 0 || c === SC - 1 ? 0 : 1; s[k + 3] = ay; } } return s;
    }
  }

  /* ---------- printing the cloths ---------- */
  const MOTIF = {
    mole(c) {
      const soil = '#c98d2c', dark = '#8a5a22'; c.fillStyle = soil; c.beginPath(); c.moveTo(0, 182); c.bezierCurveTo(24, 172, 40, 188, 62, 181); c.bezierCurveTo(80, 175, 92, 178, 100, 174); c.lineTo(100, 242); c.lineTo(0, 242); c.fill();
      for (const [x, y, s] of [[20, 214, .72], [80, 222, .8]]) { oval(c, x, y, 13 * s, 4.6 * s, 0, dark); oval(c, x, y + 2.2 * s, 10 * s, 2.6 * s, 0, '#5d3a1b'); }
      c.save(); c.translate(50, 196); c.scale(.262, .262); c.save(); art.moleHole(c); c.beginPath(); c.rect(-190, -420, 380, 424); c.ellipse(0, 4, 118, 30, 0, 0, Math.PI); c.clip(); art.mole(c, { hat: 'towel', rise: 1 }); c.restore(); c.restore();
      c.strokeStyle = PAPER; c.lineWidth = 1.7; c.lineCap = 'round'; for (const a of [-2.5, -2.05, -1.57, -1.09, -.64]) line(c, 50 + Math.cos(a) * 43, 160 + Math.sin(a) * 47, 50 + Math.cos(a) * 51, 160 + Math.sin(a) * 56);
    },
    string(c, E) {
      const P = [22, -E - 6, 25, 30 - E * .55, 40, 62 - E * .12, 66, 78, 82, 104, 66, 128, 42, 122, 38, 100, 58, 90, 74, 116, 60, 152, 34, 160, 26, 178, 40, 190]; const Q = [], n = P.length / 2, at = i => clamp(i, 0, n - 1) * 2; for (let i = 0; i < n - 1; i++) for (let k = 0; k < 9; k++) { const f = k / 9, a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2); for (const o of [0, 1]) { const A = P[a + o], B = P[b + o], D = P[d + o], F = P[e + o]; Q.push(4 * (B + .5 * f * (D - A + f * (2 * A - 5 * B + 4 * D - F + f * (3 * (B - D) + F - A))))); } } c.save(); c.scale(.25, .25); art.cord(c, Q, 15); c.restore();
      c.save(); c.translate(50, 200); c.scale(.24, .24); art.stringEnd(c, 'pom', { t: .4 }); c.restore();
    },
    foxtail(c, E) {
      c.lineCap = 'round'; for (const [x, y, tx, ty, w] of [[8, 242, -8, 196, 5], [30, 242, 42, 188, 5], [70, 242, 60, 200, 5], [92, 242, 106, 186, 6], [54, 242, 50, 210, 4]]) { c.fillStyle = '#5e9d6d'; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo((x + tx) / 2 - w, (y + ty) / 2, tx, ty); c.quadraticCurveTo((x + tx) / 2 + w, (y + ty) / 2, x + w, y); c.fill(); }
      const stalk = (x, top, bend, k) => { const pts = []; for (let i = 0; i <= 8; i++) { const f = i / 8, a = f * f; pts.push(x + bend * a, 242 - (242 - top) * Math.sin(f * 1.35) / Math.sin(1.35) + a * a * 12); } c.strokeStyle = '#5e9d6d'; c.lineWidth = 2.1 * k; c.beginPath(); spline(c, pts); c.stroke(); const s = []; for (let i = 0; i <= 14; i++) { const f = .56 + .5 * i / 14, a = f * f; s.push((x + bend * a) * 4, (242 - (242 - top) * Math.sin(f * 1.35) / Math.sin(1.35) + a * a * 12) * 4); } c.save(); c.scale(.25, .25); art.spike(c, s, k * .5, { kind: 'fox', fine: true }); c.restore(); };
      stalk(30, 118 - E * .3, -6, .85); stalk(72, 98 - E * .42, 14, 1); stalk(50, 78 - E * .5, -16, 1.1);
    },
    critters(c, E) {
      const Y = y => 211 - (211 - y) * (1 + E / 170);
      c.fillStyle = '#8f9a5c'; const path = [84, 96, 60, 104, 34, 112, 28, 132, 52, 146, 76, 156, 78, 176, 52, 188, 30, 198]; const m = path; for (let i = 0; i < 27; i++) { const f = i / 26 * (m.length / 2 - 1), j = Math.min(m.length / 2 - 2, f | 0), k = f - j, x = lerp(m[j * 2], m[j * 2 + 2], k), y = lerp(m[j * 2 + 1], m[j * 2 + 3], k); oval(c, x, Y(y), 1.25, 1.25, 0, alpha('#7d8a4c', .55)); }
      for (const [k, x, y, a, s] of [['gecko', 34, 106, -.35, .3], ['ladybird', 75, 141, .5, .3], ['mouse', 36, 174, .2, .31], ['hedgehog', 66, 211, -.15, .3]]) { c.save(); c.translate(x, Y(y)); c.rotate(a); c.scale(s, s); art.critter(c, k, .25, .8); c.restore(); }
    },
    water(c, E) {
      c.lineCap = 'round'; for (const [x, y, n, s] of [[66, 196, 4, 13], [24, 112 - E * .5, 3, 9]]) for (let i = 1; i <= n; i++) { c.strokeStyle = alpha(PAPER, .92 - i * .15); c.lineWidth = 2.6 - i * .4; oval(c, x, y, i * s, i * s * .9); c.stroke(); }
      c.save(); c.translate(40, 150 - E * .3); c.rotate(-1.05); c.scale(.142, .142); c.translate(-320, -160); art.fish(c, 'sarasa'); c.restore();
      c.save(); c.translate(68, 198); c.scale(.23, .23); art.duck(c, 1, 0); c.restore();
    },
    frog(c, E) {
      const M = 108 - E * .5; oval(c, 33, M, 21, 21, 0, '#ffe9a3'); c.fillStyle = 'rgba(255,255,255,.12)'; for (const [x, y, w] of [[-6, M + 10, 54], [18, M + 18, 50]]) { c.beginPath(); c.roundRect(x, y, w, 4.6, 2.3); c.fill(); }
      for (const [x, y, r] of [[72, 100 - E * .3, 1.6], [86, 124 - E * .2, 1.2], [58, 140 - E * .3, 1.4], [18, 154 - E * .2, 1.3], [88, 160, 1.5], ...(E > 30 ? [[40, 160 - E * .1, 1.2], [70, 150, 1.1]] : [])]) { oval(c, x, y, r * 2.6, r * 2.6, 0, 'rgba(255,226,120,.22)'); oval(c, x, y, r, r, 0, '#ffe884'); }
      c.save(); c.translate(50, 208); c.scale(.24, .24); c.save(); c.scale(1, .5); art.pad(c, 168, .5, {}); c.restore(); c.translate(0, -8); art.frog(c, {}); c.restore();
    },
    /* a ball of paper that has come down in three hops */
    paper(c, E) {
      const Y = y => 198 - (198 - y) * (1 + E / 170); for (const [x0, y0, x1, y1, top] of [[6, 96, 30, 130, 70], [30, 130, 74, 158, 84], [74, 158, 46, 190, 132]]) for (let i = 0; i < 11; i++) { const f = i / 11, x = lerp(x0, x1, f), y = lerp(y0, y1, f) - (Math.min(y0, y1) - top) * 4 * f * (1 - f) * .8; oval(c, x, Y(y), 1.25, 1.25, 0, alpha('#f3d9c6', .85)); }
      for (const [x, y, a, s] of [[14, 206, .4, 5], [88, 196, -.5, 6], [78, 222, .9, 4.4], [24, 224, -.3, 4]]) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#fbf1e2'; c.beginPath(); c.moveTo(-s, -s * .5); c.lineTo(s * .7, -s * .7); c.lineTo(s, s * .4); c.lineTo(-s * .4, s * .6); c.fill(); c.restore(); }
      oval(c, 52, 211, 27, 8, 0, 'rgba(50,20,40,.24)'); c.save(); c.translate(49, 188); art.paperBall(c, 27, 0, [.62, 0, .78, .34, .9, -.27, -.7, .43, .56]); c.restore();
    },
  };
  const print = (toy, i, px, ratio) => {
    const c = document.createElement('canvas'), W = Math.round(px), H = Math.round(px * ratio); c.width = W; c.height = H; const x = c.getContext('2d'), s = W / 104, dark = toy.id === 'critters', ink = dark ? INK : PAPER, r = seeded(i + 5); x.scale(s, s); x.translate(2, 0); const top = 19, bottom = H / s - 2;
    /* loops that go over the pole */
    const strap = (a, w) => { const g = x.createLinearGradient(0, 0, 0, top + 4); g.addColorStop(0, mix(toy.ground, '#20304a', .34)); g.addColorStop(.24, mix(toy.ground, '#ffffff', .16)); g.addColorStop(.55, toy.ground); g.addColorStop(.8, mix(toy.ground, '#20304a', .2)); g.addColorStop(1, toy.ground); x.fillStyle = g; x.fillRect(a, 1, w, top + 4); };
    for (const a of [3, 30.5, 58, 85.5]) strap(a, 11.5);
    x.save(); x.beginPath(); x.rect(0, top, 100, bottom - top); x.clip(); x.fillStyle = toy.ground; x.fillRect(0, 0, 100, bottom); const area = bottom - top + 6, E = Math.max(0, area - 236); x.translate(0, top - 6); x.scale(1, Math.min(1, area / 236)); x.translate(0, E); MOTIF[toy.id](x, E); x.restore();
    /* the name runs down the cloth */
    x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; const n = [...toy.name].length, fs = n > 3 ? 17 : n > 2 ? 19.5 : 21; x.font = `800 ${fs}px ${CT.FONT}`; [...toy.name].forEach((ch, k) => x.fillText(ch, 78, top + 18 + k * fs * 1.16));
    /* dyed cloth: a slightly uneven ground, a woven grain and pale raw edges */
    x.globalCompositeOperation = 'source-atop'; x.lineWidth = .22; for (let k = 0; k < 520; k++) { const y = r() * bottom, a = r() * 100; x.strokeStyle = r() < .5 ? 'rgba(255,255,255,.075)' : 'rgba(30,40,70,.05)'; if (k % 2) line(x, a, y, a + 8 + r() * 26, y); else line(x, a, y, a, y + 8 + r() * 26); }
    x.fillStyle = 'rgba(255,255,255,.26)'; x.fillRect(0, top, 1, bottom); x.fillRect(99, top, 1, bottom); x.fillRect(0, bottom - 1.1, 100, 2); x.fillStyle = 'rgba(30,40,70,.1)'; x.fillRect(0, top, 100, 1.2);
    x.globalCompositeOperation = 'source-over'; return c;
  };

  /* ---------- leaf shadows: bamboo twigs, blurred twice, tiled ---------- */
  const leafTile = () => {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }), out = x.createImageData(S, S);
    [[3, 3.2, 1, 9], [8, 9, 1.35, 6]].forEach(([seed, blur, size, twigs], ch) => {
      const r = seeded(seed); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.fillStyle = x.strokeStyle = '#fff';
      for (let i = 0; i < twigs; i++) { const bx = r() * S, by = r() * S, a = .5 + r() * .9, len = 150 + r() * 110, bend = (r() - .4) * .9, leaves = []; for (let k = 0; k < 6; k++) { const f = .2 + k * .16, n = 2 + (r() * 3 | 0); for (let j = 0; j < n; j++) leaves.push([f, (j - (n - 1) / 2) * .42 + (r() - .5) * .3, (54 + r() * 46) * size, (5.6 + r() * 3) * size]); }
        for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { x.save(); x.translate(bx + ox, by + oy); x.lineWidth = 2.4; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(Math.cos(a) * len * .5, Math.sin(a) * len * .5, Math.cos(a + bend) * len, Math.sin(a + bend) * len); x.stroke(); for (const [f, d, l, w] of leaves) { const e = a + bend * f, px = lerp(0, Math.cos(e) * len, f), py = lerp(0, Math.sin(e) * len, f); x.save(); x.translate(px, py); x.rotate(e + .3 + d); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * .22, -w * 1.25, l * .6, -w, l, 0); x.bezierCurveTo(l * .6, w, l * .22, w * 1.25, 0, 0); x.fill(); x.restore(); } x.restore(); } }
      const im = x.getImageData(0, 0, S, S).data; let a = new Float32Array(S * S), b = new Float32Array(S * S); for (let i = 0; i < S * S; i++) a[i] = im[i * 4]; const R = Math.round(blur), m = S - 1, w = 1 / (2 * R + 1);
      for (let pass = 0; pass < 3; pass++) { for (let y = 0; y < S; y++) { let sum = 0; for (let k = -R; k <= R; k++) sum += a[y * S + (k & m)]; for (let i = 0; i < S; i++) { b[y * S + i] = sum * w; sum += a[y * S + ((i + R + 1) & m)] - a[y * S + ((i - R) & m)]; } } for (let i = 0; i < S; i++) { let sum = 0; for (let k = -R; k <= R; k++) sum += b[(k & m) * S + i]; for (let y = 0; y < S; y++) { a[y * S + i] = sum * w; sum += b[((y + R + 1) & m) * S + i] - b[((y - R) & m) * S + i]; } } }
      for (let i = 0; i < S * S; i++) out.data[i * 4 + ch] = a[i];
    });
    for (let i = 0; i < S * S; i++) out.data[i * 4 + 3] = 255; x.putImageData(out, 0, 0); return c;
  };

  const LIGHT = `
uniform sampler2D leaf; uniform float time, unit, gust; uniform vec2 size;
float dapple(vec2 p) {
  vec2 q = p / (unit * 880.);
  vec2 sway = vec2(sin(time * .47) + .6 * sin(time * .93 + 1.3), .5 * sin(time * .61 + .7)) * .011 + vec2(.05, .015) * gust;
  vec2 a = q + sway * (.4 + q.y) + .0045 * vec2(sin(q.y * 9. + time * 1.15), cos(q.x * 8. + time * .9));
  vec2 b = mat2(.94, .34, -.34, .94) * (q * .72) + sway * 1.5 * (.3 + q.y) + .006 * vec2(cos(q.y * 6. - time * .8), sin(q.x * 7. + time * .7));
  float n = texture(leaf, a).r, f = texture(leaf, b + .37).g;
  vec2 s = p / size;
  float open = smoothstep(-.15, .75, s.x * .9 - s.y * .55 + .34 + .16 * sin(s.x * 5. + 1.) * sin(s.y * 4.));
  return (1. - (1. - n * .62) * (1. - f * .5)) * mix(.22, 1., open);
}`;
  const FLAT_VS = 'in vec2 pos; uniform vec4 rect; uniform vec2 size; out vec2 uv, px; void main() { uv = pos; px = rect.xy + pos * rect.zw; gl_Position = vec4(px / size * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }';

  CT.Home = class {
    constructor(app, canvas) {
      this.app = app; this.canvas = canvas; this.t = 0; this.acc = 0; this.gust = 0; this.gustAt = 2.2; this.cloths = CT.toys.filter(t => !t.scene).map((_, i) => new Cloth(i)); this.view = CT.toys.findIndex(t => t.scene); this.curtain = new Cloth(this.view); this.pane = document.createElement('canvas'); this.pane.id = 'pane'; canvas.before(this.pane); this.screen = document.createElement('canvas'); this.ajar = 0; this.rest = 0; this.fresh = true; this.snow = Array.from({ length: 34 }, () => ({ x: rand(), y: rand(), v: rand(.1, .2), r: rand(1.1, 2.6), s: rand(9) })); this.moving = null; this.wall = document.createElement('canvas');
      this.cat = { t: 0, yaw: 0, pitch: .1, roll: 0, gaze: [0, 0], wag: .35, ear: [0, 0], blink: 0, sy: new Spring(0, 150, 18), sp: new Spring(.1, 150, 18), sr: new Spring(0, 110, 16), e0: new Spring(0, 420, 13), e1: new Spring(0, 420, 13), next: 0, lean: 0, side: 1, twitch: 2, back: -9, peek: 1.8, shut: 3, slow: .17 }; CT.cat.load(); this.setup();
    }
    setup() {
      this.G = new CT.GL(this.canvas); const G = this.G; if (!G.ok) { this.flat = true; return; } const gl = G.gl; this.flat = false; this.tex = []; this.ready = false;
      /* `from`, `back`: how the wall lies on the screen while it comes nearer */ this.wallP = G.program('in vec2 pos; uniform vec4 from; uniform vec3 back; uniform vec2 size; out vec2 uv, px, at; void main() { at = pos * size; vec2 q = at - from.xy; px.x = from.z + q.x * back.x; px.y = from.w + (q.y - back.y * (px.x - from.z)) * back.z; uv = px / size; gl_Position = vec4(pos * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }', `in vec2 uv, px, at; out vec4 o; uniform sampler2D tex, umbra; uniform float fall, here, low;${LIGHT}
void main() { vec2 q = uv; if (q.y > 1.) { float e = 1. - low, k = mod(q.y - 1., 2. * e); q.y = 1. - (k < e ? k : 2. * e - k); } vec4 t = texture(tex, q); float d = dapple(px); t.rgb *= mix(vec3(1.), vec3(.62, .69, .80), texture(umbra, vec2(at.x, size.y - at.y) / size).a * fall); o = vec4(t.rgb * mix(vec3(1.), vec3(.80, .855, .915), d) * mix(vec3(1.), vec3(1.012, 1.004, .985), 1. - d), t.a) * here; }`);
      this.clothP = G.program('in vec2 pos, uv; in vec3 nor; uniform vec2 size; out vec2 vuv, px; out vec3 n; void main() { vuv = uv; px = pos; n = nor; gl_Position = vec4(pos / size * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }', `in vec2 vuv, px; in vec3 n; out vec4 o; uniform sampler2D tex; uniform vec3 ground, tint; uniform float plain, shadow, bright, here;${LIGHT}
void main() { vec4 t = texture(tex, vuv); vec3 m = normalize(n), L = vec3(-.52, -.42, .74); float d = dot(m, L) / L.z, k = clamp(d - 1., -.75, .5);
  vec3 c = mix(t.rgb, ground * t.a, plain); c *= 1. + k * (k < 0. ? vec3(.62, .54, .40) : vec3(.34, .33, .28)); c += c * bright * .10; c *= mix(vec3(1.), vec3(.74, .79, .875), dapple(px) * shadow); o = vec4(c * tint, t.a) * here; }`);
      this.shadeP = G.program('in vec2 pos, a; uniform vec2 size; out vec2 k; void main() { k = a; gl_Position = vec4(pos / size * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }', 'in vec2 k; out vec4 o; void main() { vec2 q = k * k * (3. - 2. * k); o = vec4(0., 0., 0., q.x * q.y); }');
      this.layP = G.program(FLAT_VS, `in vec2 uv, px; out vec4 o; uniform sampler2D umbra; uniform vec2 size; uniform float strength, soft;
void main() { float a = 0., turn = 6.2832 * fract(52.98292 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); for (int i = 0; i < 14; i++) { float r = sqrt((float(i) + .5) / 14.) * soft, t = float(i) * 2.39996 + turn; a += texture(umbra, (vec2(px.x, size.y - px.y) + vec2(cos(t), sin(t)) * r) / size).a; } a *= strength / 14.; o = vec4(vec3(.23, .30, .42) * a, a); }`);
      this.catP = CT.cat.program(G, LIGHT, p => `mix(vec3(1.012, 1.004, .985), vec3(.80, .855, .915), dapple(${p}))`);
      const pad = () => { const S = { t: gl.createTexture(), f: gl.createFramebuffer() }; gl.bindTexture(gl.TEXTURE_2D, S.t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return S; }; this.hung = pad(); this.flown = pad(); this.leaf = G.image(this.leafCanvas || (this.leafCanvas = leafTile()), { repeat: true, mip: false }); gl.disable(gl.DITHER);
    }

    /* ---- layout ---- */
    resize(w, h, u) {
      this.w = w; this.h = h; this.u = u; const tall = w / h < 1.02, view = !this.flat && this.view >= 0, n = this.cloths.length; let slot = view && tall ? 1 : 0; this.arrange(slot); const below = this.floor - this.cloths[0].y - this.cloths[0].h - 62 * u;
      /* the window lies low in the wall if there is room under the cloths, else it hangs among them */
      if (view && !tall && below < 60) this.arrange(slot = 1); this.hatch = view ? this.frame(slot, slot ? 0 : Math.min(below, h * lerp(.185, .215, this.wide))) : null;
      const { x0, cw } = this, cs = tall ? Math.min(.5 * u + .18, h * .115 / CT.cat.tall) : clamp(h * .0009, .4, 1.1) * 1.02; this.catS = cs; this.catX = Math.max(182 * cs, tall ? w * .2 : x0 + cw * .6); this.catY = tall ? h * .955 : h * .925; this.canvas.width = Math.round(w * this.app.dpr); this.canvas.height = Math.round(h * this.app.dpr); this.paint(); this.ready = false; const O = this.hatch; this.rects = this.cloths.map(c => ({ x: c.x, y: c.y, w: c.w, h: c.h })); if (O) this.rects[this.view] = { x: O.x - O.t, y: O.y - O.t, w: O.w + O.t * 2, h: O.h + O.t + O.sill }; if (this.moving) this.moving.drawn = false;
      for (let i = 0; i < 50; i++) for (const c of this.cloths) c.step(this.t, u, 0, 16 * u);
    }
    arrange(slot) {
      /* on a very wide screen the cloths are a little shorter, and the window under them has room to be larger */ this.wide = clamp((this.w / this.h - 1.7) / .6);
      const { w, h, u, wide } = this, tall = w / h < 1.02, n = this.cloths.length, all = n + slot, low = this.view >= 0 && !this.flat && !slot, per = tall ? Math.ceil(all / 2) : all, gap = tall ? w * .03 : Math.min(24 * u, w * .1 / all); let cw, ratio, x0, poles;
      if (tall) { const head = Math.min(h * .15, 190 * u + 30), floor = h * .885, room = (floor - head) / 2 - 46 * u; cw = Math.min((w * .92 - gap * (per - 1)) / per, room / 2.2); ratio = clamp(room / cw, 2.2, 2.95); x0 = (w - cw * per - gap * (per - 1)) / 2; const free = Math.max(0, floor - head - cw * ratio * 2); poles = [head + free * .22, head + cw * ratio + free * .55]; this.floor = floor; }
      else { this.floor = h * .795; const side = clamp(w * .185, 150 * u, 330 * u), right = 46 * u, pole = Math.max(h * .13, 94), room = Math.min(h * (low ? lerp(.455, .4, wide) : .56), this.floor - pole - 14 * u); cw = Math.min((w - side - right - gap * (all - 1)) / all, room / 2.42); ratio = clamp(room / cw, 2.42, 3.05); const total = cw * all + gap * (all - 1); x0 = side + Math.max(0, (w - total - side - right) / 2); poles = [pole]; this.titleX = x0 - side * .5; }
      const ch = cw * ratio; this.ratio = ratio;
      this.tall = tall; this.poles = poles; this.cw = cw; this.x0 = x0; this.gap = gap; this.per = per; this.pole = { x: x0 - 34 * u, w: cw * per + gap * (per - 1) + 68 * u, r: cw * .042 }; this.k = cw / 104;
      this.cloths.forEach((c, i) => { const row = i / per | 0, col = i % per, spare = per - Math.min(per, all - row * per); c.place(x0 + (col + spare / 2) * (cw + gap), poles[row] - 9.6 * this.k, cw, ch); }); this.curtain.place(w / 2 - cw / 2, poles[0], cw, ch);
    }
    /* The opening of the window, and how one walks through it. `f` is the size of the yard in the window beside its real size,
       (fx, fy) the point of the yard that lies in the middle of the window, (px, py) the point round which the yard grows,
       `room` how much larger the opening may get before an edge of the yard shows, and `out` how much the wall must grow
       until the opening is larger than the screen. What lies behind the opening is a little larger than it, (bx, by, bw, bh). */
    frame(slot, H) {
      const { w, h, u, cw, x0, gap, per, poles } = this, n = this.cloths.length, O = { t: 11 * u, sill: 17 * u, slot }; if (slot) { O.x = x0 + (n % per) * (cw + gap) + O.t; O.w = cw - O.t * 2; O.h = Math.min(cw * this.ratio * .64, O.w * 1.6); O.y = poles[n / per | 0] + cw * .3; } else { const total = cw * n + gap * (n - 1); O.h = H; O.w = Math.min(H * lerp(2.6, 3.1, this.wide), total * lerp(.5, .6, this.wide)); O.x = x0 + total * .66 - O.w / 2; O.y = this.floor - 9 * u - O.sill - H; }
      const f = O.f = Math.max(O.w / w, O.h / h) * (slot ? 1.45 : 1.28), a = O.w / f / 2, b = O.h / f / 2; O.fx = clamp(w * .51, a * 1.3, w - a * 1.3); O.fy = clamp(h * (slot ? .57 : .585), b * 1.3, h - b * 1.3); O.cx = O.x + O.w / 2; O.cy = O.y + O.h / 2; O.bx = Math.floor(O.x - 2); O.by = Math.floor(O.y - 2); O.bw = Math.ceil(O.x + O.w + 2) - O.bx; O.bh = Math.ceil(O.y + O.h + 2) - O.by; O.px = (O.cx - f * O.fx) / (1 - f); O.py = (O.cy - f * O.fy) / (1 - f);
      O.room = Math.min(O.fx / a, (w - O.fx) / a, O.fy / b, (h - O.fy) / b); O.out = Math.max(O.fx / a, (w - O.fx) / a, O.fy / b, (h - O.fy) / b) * 1.04 / f; return O;
    }
    paint() {
      this.coat = (this.coat || 0) + 1; const { w, h, u, floor, pole, k } = this, d = this.app.dpr, c = this.wall; c.width = Math.round(w * d); c.height = Math.round(h * d); const x = c.getContext('2d'), r = seeded(12); x.setTransform(d, 0, 0, d, 0, 0); let g = x.createLinearGradient(0, 0, w * .8, h); g.addColorStop(0, '#fffdf7'); g.addColorStop(.6, '#f8f6f0'); g.addColorStop(1, '#eeeeec'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      /* trowel marks in the plaster */
      x.lineCap = 'round'; for (let i = 0; i < 240; i++) { const a = r() * TAU, R = (90 + r() * 260) * u; x.strokeStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(120,118,110,.014)'; x.lineWidth = (14 + r() * 44) * u; x.beginPath(); x.arc(r() * w, r() * floor, R, a, a + .4 + r() * .7); x.stroke(); }
      /* veranda boards, wider towards the viewer */
      g = x.createLinearGradient(0, floor, 0, h); g.addColorStop(0, '#cfa677'); g.addColorStop(.35, '#dcb88b'); g.addColorStop(1, '#e6c79d'); x.fillStyle = g; x.fillRect(0, floor, w, h - floor); const edge = [0]; for (let s = .5; edge.at(-1) < 1; s += .22) edge.push(edge.at(-1) + s / 5.6);
      edge.forEach((e, i) => { const y0 = floor + (h - floor) * e, y1 = floor + (h - floor) * (edge[i + 1] ?? 1.3); x.fillStyle = `rgba(${i % 2 ? '255,240,214' : '150,100,55'},${.05 + r() * .06})`; x.fillRect(0, y0, w, y1 - y0); for (let j = 0; j < w / (70 * u); j++) { x.strokeStyle = 'rgba(140,92,48,.13)'; x.lineWidth = (.8 + r() * 1.2) * u; const a = r() * w, y = lerp(y0, y1, .12 + r() * .76), l = (120 + r() * 420) * u; x.beginPath(); x.moveTo(a, y); x.bezierCurveTo(a + l * .3, y + (r() - .5) * 7 * u, a + l * .7, y + (r() - .5) * 7 * u, a + l, y); x.stroke(); } if (i) { x.fillStyle = 'rgba(112,70,34,.5)'; x.fillRect(0, y0 - 1.1 * u, w, 2.2 * u); x.fillStyle = 'rgba(255,243,220,.5)'; x.fillRect(0, y0 + 1.1 * u, w, 1.6 * u); } });
      g = x.createLinearGradient(0, floor - 60 * u, 0, floor); g.addColorStop(0, 'rgba(90,105,125,0)'); g.addColorStop(1, 'rgba(90,105,125,.13)'); x.fillStyle = g; x.fillRect(0, floor - 60 * u, w, 60 * u); x.fillStyle = '#b98a5a'; x.fillRect(0, floor - 9 * u, w, 9 * u); x.fillStyle = 'rgba(255,240,215,.55)'; x.fillRect(0, floor - 9 * u, w, 2 * u); g = x.createLinearGradient(0, floor, 0, floor + 26 * u); g.addColorStop(0, 'rgba(90,50,20,.26)'); g.addColorStop(1, 'rgba(90,50,20,0)'); x.fillStyle = g; x.fillRect(0, floor, w, 26 * u);
      if (this.hatch) this.timber(x, d);
      /* bamboo poles on two cords */
      const R = pole.r; for (const py of this.poles) {
        x.save(); x.shadowColor = 'rgba(70,88,112,.34)'; x.shadowBlur = 16 * u * d; x.shadowOffsetX = 13 * u * d; x.shadowOffsetY = 17 * u * d; x.strokeStyle = '#a58a5e'; x.lineWidth = 3.4 * k; for (const px of this.nails()) { x.beginPath(); x.moveTo(px - 9 * k, py); x.lineTo(px, py - 27 * k); x.lineTo(px + 9 * k, py); x.stroke(); } g = x.createLinearGradient(0, py - R, 0, py + R); g.addColorStop(0, '#e9dea6'); g.addColorStop(.35, '#d8c983'); g.addColorStop(1, '#a38f4f'); x.fillStyle = g; x.beginPath(); x.roundRect(pole.x, py - R, pole.w, R * 2, R); x.fill(); x.restore();
        const nodes = Math.max(3, Math.round(pole.w / (205 * u))); for (let i = 1; i < nodes; i++) { const px = pole.x + pole.w * (i + (r() - .5) * .16) / nodes; x.fillStyle = '#c0ae68'; x.beginPath(); x.roundRect(px - 3.2 * k, py - R * 1.16, 6.4 * k, R * 2.32, 2 * k); x.fill(); x.fillStyle = 'rgba(110,92,40,.5)'; x.fillRect(px - .6 * k, py - R * 1.1, 1.2 * k, R * 2.2); } x.fillStyle = '#c5b06f'; oval(x, pole.x + R * .55, py, R * .62, R * .92, 0, '#efe6bd'); oval(x, pole.x + R * .55, py, R * .3, R * .5, 0, '#9c8850'); for (const px of this.nails()) { x.strokeStyle = '#8d7348'; x.lineWidth = 2.6 * k; for (const o of [-9, 9]) for (const q of [-1.5, 1.5]) line(x, px + (o + q) * k, py - R * 1.05, px + (o + q + .8) * k, py + R * 1.05); oval(x, px, py - 27 * k, 3.1 * k, 3.1 * k, 0, '#5d564e'); oval(x, px - .8 * k, py - 28 * k, 1.1 * k, 1.1 * k, 0, '#a39c92'); }
      }
      this.title(x);
    }
    /* the frame of the window with its sill, a plate with the name, and the paper screens that slide in it */
    timber(x, d) {
      const { u, k, hatch: O } = this, { t, sill } = O, r = seeded(33), X = O.x - t, Y = O.y - t, W = O.w + t * 2, H = O.h + t; x.save(); x.shadowColor = 'rgba(70,88,112,.34)'; x.shadowBlur = 13 * u * d; x.shadowOffsetX = 6 * u * d; x.shadowOffsetY = 8 * u * d; x.fillStyle = '#a87647'; x.fillRect(X, Y, W, H); x.fillRect(X - 9 * u, O.y + O.h, W + 18 * u, sill); x.restore();
      const beam = (a, b, c, e, up) => { const g = up ? x.createLinearGradient(a, 0, a + c, 0) : x.createLinearGradient(0, b, 0, b + e); g.addColorStop(0, '#c4925f'); g.addColorStop(.3, '#b5834f'); g.addColorStop(1, '#8f6038'); x.fillStyle = g; x.fillRect(a, b, c, e); x.save(); x.beginPath(); x.rect(a, b, c, e); x.clip(); x.lineWidth = .8 * u; for (let i = 0; i < 9; i++) { x.strokeStyle = r() < .5 ? 'rgba(94,56,26,.22)' : 'rgba(255,226,184,.2)'; if (up) { const q = a + r() * c; line(x, q, b, q + (r() - .5) * 3 * u, b + e); } else { const q = b + r() * e; line(x, a, q, a + c, q + (r() - .5) * 3 * u); } } x.restore(); };
      beam(X, Y, t, H, true); beam(O.x + O.w, Y, t, H, true); beam(X, Y, W, t); beam(X - 9 * u, O.y + O.h, W + 18 * u, sill); x.fillStyle = 'rgba(255,238,206,.5)'; x.fillRect(X - 9 * u, O.y + O.h, W + 18 * u, 1.6 * u); x.fillStyle = 'rgba(70,40,18,.5)'; x.fillRect(O.x, O.y - 1.4 * u, O.w, 1.4 * u); x.fillRect(O.x - 1.4 * u, O.y, 1.4 * u, O.h); x.clearRect(O.x, O.y, O.w, O.h);
      const name = [...CT.toys[this.view].name], s = clamp(19.5 * k, 17, 34), a = s * 1.62, b = s * (name.length * 1.12 + .74), cx = O.slot ? O.x + O.w / 2 : X + W + 15 * u + a / 2, top = O.slot ? O.y + O.h + sill + 20 * u : Y + Math.max(20 * u, (H - b) * .42); x.save(); x.strokeStyle = RED; x.lineWidth = 2 * u; x.lineJoin = 'round'; x.beginPath(); x.moveTo(cx - a * .22, top + 5 * u); x.lineTo(cx, top - 12 * u); x.lineTo(cx + a * .22, top + 5 * u); x.stroke(); oval(x, cx, top - 12 * u, 2.6 * u, 2.6 * u, 0, '#5d564e'); x.shadowColor = 'rgba(70,88,112,.36)'; x.shadowBlur = 7 * u * d; x.shadowOffsetX = 3 * u * d; x.shadowOffsetY = 4 * u * d; const g = x.createLinearGradient(cx - a / 2, 0, cx + a / 2, 0); g.addColorStop(0, '#ecd3a8'); g.addColorStop(1, '#dcbd8b'); x.fillStyle = g; x.beginPath(); x.roundRect(cx - a / 2, top, a, b, 4 * u); x.fill(); x.shadowColor = 'transparent'; x.strokeStyle = 'rgba(140,92,48,.22)'; x.lineWidth = .9 * u; for (let i = 0; i < 6; i++) { const q = cx + (r() - .5) * a * .86; line(x, q, top + 2 * u, q + (r() - .5) * 4 * u, top + b - 2 * u); } x.fillStyle = INK; x.font = `800 ${s}px ${CT.FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; name.forEach((q, i) => x.fillText(q, cx, top + s * .92 + i * s * 1.12)); x.restore();
      /* one screen, drawn once */
      const c = this.screen, pw = O.w / 2 + 3 * u; c.width = Math.ceil(pw * d); c.height = Math.ceil(O.h * d); const y = c.getContext('2d'); y.scale(d, d); const p = y.createLinearGradient(0, 0, 0, O.h); p.addColorStop(0, '#fffaf0'); p.addColorStop(1, '#f1ead9'); y.fillStyle = p; y.fillRect(0, 0, pw, O.h); y.fillStyle = 'rgba(122,132,156,.10)'; for (let i = 0; i < 60; i++) y.fillRect(r() * pw, r() * O.h, (4 + r() * 18) * u, .8 * u); const e = 6.4 * u, q = 2.7 * u, cols = O.slot ? 2 : 4, rows = O.slot ? 5 : 3; y.fillStyle = '#b98b5b'; for (let i = 1; i < cols; i++) y.fillRect(pw * i / cols - q / 2, 0, q, O.h); for (let i = 1; i < rows; i++) y.fillRect(0, O.h * i / rows - q / 2, pw, q); y.fillStyle = '#a97a4a'; y.fillRect(0, 0, e, O.h); y.fillRect(pw - e, 0, e, O.h); y.fillRect(0, 0, pw, e * .9); y.fillRect(0, O.h - e * 1.3, pw, e * 1.3); y.fillStyle = 'rgba(255,232,196,.4)'; y.fillRect(0, 0, 1.2 * u, O.h); y.fillRect(pw - e, 0, 1.2 * u, O.h);
      CT.behindGlass(this.pane, O, d); this.fresh = true; if (!CT.yardWindow()) this.ajar = 0;
    }
    /* What is seen through the window: the yard on two canvases of its own, and on the pane in front of them the falling snow and
       the screens. Thirty pictures a second are enough here, and none are made while a cloth is on its way. */
    look_(dt) {
      const O = this.hatch, m = this.moving; if (!O || m && (m.way || !m.window && !this.fresh)) return; const Y = CT.yardWindow(), to = !Y ? 0 : m && m.window || this.over === this.view ? 1 : .8; this.ajar = damp(this.ajar, to, m && m.window ? 16 : 5, dt); this.rest += dt; if (this.rest < 1 / 38 && !this.fresh && Math.abs(this.ajar - to) < .01) return; dt = this.rest; this.rest = 0; this.fresh = false; const { u } = this, x = this.clear(O), d = this.app.dpr; if (Y) Y.behind(x, O, dt, this.app.calm); else { CT.yardAway(); x.fillStyle = '#e4ebf4'; x.fillRect(-9, -9, O.w + 18, O.h + 18); }
      /* flakes that fall close to the window, when it snows */ x.fillStyle = '#ffffff'; for (const f of this.snow.slice(0, Math.round(34 * CT.yardSky.now.fall))) { f.y += f.v * dt * (O.slot ? .7 : 1.3); f.x += Math.sin(this.t * 1.1 + f.s) * .012 * dt + (this.gust || 0) * .05 * dt; if (f.y > 1.04) { f.y = -.04; f.x = rand(); } x.beginPath(); x.arc(((f.x % 1) + 1) % 1 * O.w, f.y * O.h, f.r * u, 0, TAU); x.fill(); }
      this.depth(x, O, u); this.screens(x, O);
    }
    screens(x, O) {
      const { u } = this, d = this.app.dpr, s = this.screen, pw = s.width / d, go = this.ajar * pw * 1.02; for (const [a, dir] of [[-go, -1], [O.w - pw + go, 1]]) { if (this.ajar > .985) break; const e = dir < 0 ? a + pw : a, g = x.createLinearGradient(e, 0, e - dir * 12 * u, 0); g.addColorStop(0, 'rgba(38,42,70,.34)'); g.addColorStop(1, 'rgba(38,42,70,0)'); x.fillStyle = g; x.fillRect(dir < 0 ? e : e - 12 * u, 0, 12 * u, O.h); x.drawImage(s, a, 0, pw, O.h); }
    }
    clear(O) { const c = this.pane, d = this.app.dpr, x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(d, 0, 0, d, d * (O.x - O.bx), d * (O.y - O.by)); return x; }
    depth(x, O, u) { for (const [a, b, k, w, h] of [[0, 20 * u, .42, O.w, 20 * u], [14 * u, 0, .34, 14 * u, O.h]]) { const g = x.createLinearGradient(0, 0, a, b); g.addColorStop(0, `rgba(38,42,70,${k})`); g.addColorStop(1, 'rgba(38,42,70,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } }
    nails() { const { pole, k } = this; return [pole.x + 15 * k, pole.x + pole.w - 15 * k]; }
    title(x) {
      const { w, h, u, tall } = this, name = '妹宝小乐园', sub = '喵呜～', n = name.length, m = sub.length; x.save(); x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle';
      if (tall) {
        /* one line beside the buttons, or two lines in the middle where the buttons are at the foot of the screen */
        const line = w > 640, s = Math.min(line ? (w - 330 - this.x0) / 7.6 : w * .122, 104 * u + 8), f = Math.max(15, s * (line ? .34 : .3)), y = this.poles[0] * (line ? .43 : .47), left = line ? this.x0 : w * .5 - ((n - 1) * 1.1 + 1.88) * s / 2, a = left + s * (n * 1.1 + .2);
        x.font = `900 ${s}px ${CT.FONT}`; [...name].forEach((c, i) => x.fillText(c, left + s * (.5 + i * 1.1), y)); x.font = `600 ${f}px ${CT.FONT}`; [...sub].forEach((c, i) => line ? x.fillText(c, a + f * (.5 + i * 1.2), y + s * .28) : x.fillText(c, w * .5 + (i - (m - 1) / 2) * f * 1.4, y + s * .92)); if (line) this.seal(x, a + f * (m * 1.2 + .78), y + s * .22, f * .76); else this.seal(x, left + s * (n * 1.1 + .42), y + s * .1, s * .36);
      }
      else { const s = Math.min(92 * u, h * .102), X = this.titleX + s * .16, y0 = this.poles[0] + s * .1; x.font = `900 ${s}px ${CT.FONT}`; [...name].forEach((c, i) => x.fillText(c, X, y0 + s * .5 + i * s * 1.1)); const f = Math.max(15, s * .29), a = X - s * .88, b = y0 + s * .16; x.font = `600 ${f}px ${CT.FONT}`; /* written downwards, the wave stands upright */ [...sub].forEach((c, i) => { x.save(); x.translate(a, b + f * (.5 + i * 1.32)); if (c === '～') x.rotate(Math.PI / 2); x.fillText(c, 0, 0); x.restore(); }); this.seal(x, a, b + f * (m * 1.32 + .78), f * .82); }
      x.restore();
    }
    seal(x, cx, cy, r) { x.save(); x.translate(cx, cy); x.rotate(-.06); x.fillStyle = RED; x.beginPath(); x.roundRect(-r, -r, r * 2, r * 2, r * .42); x.fill(); x.scale(r * .74, r * .74); x.translate(0, .02); x.fillStyle = PAPER; x.fill(CT.pawPath); x.restore(); }

    /* The prints and the wall are made when first needed, and again when the size or the typeface changes. One piece for every call, so that whoever is still in the yard notices nothing of it; answers false when nothing is left to do. */
    piece() {
      if (this.ready) return false; const px = clamp(this.cw * this.app.dpr * 1.04, 180, 720), key = [px, this.ratio, this.face || 0].join(), { G, flat } = this, give = (old, im, how) => { if (old) G.gl.deleteTexture(old); const t = G.image(im, how); t.of = im === this.wall ? this.coat : im; return t; }; if (this.key !== key) { this.key = key; this.prints = []; }
      for (const { i } of this.cloths) { if (!this.prints[i]) { this.prints[i] = print(CT.toys[i], i, px, this.ratio); return true; } if (!flat && this.tex[i]?.of !== this.prints[i]) { this.tex[i] = give(this.tex[i], this.prints[i]); return true; } }
      if (!flat && this.wallT?.of !== this.coat) { this.wallT = give(this.wallT, this.wall, { mip: false }); return true; }
      /* a program is put together only when it draws for the first time: that is tried out as well, one after the other, while nobody sees it */ if (!flat && (this.tried || 0) < 4) { this.draw(true, this.tried = (this.tried || 0) + 1); return true; } this.ready = true; return false;
    }
    prepare() { this.tried = 4; while (this.piece()); }
    refresh() { this.face = (this.face || 0) + 1; this.paint(); this.ready = false; }

    /* ---- movement ---- */
    move(x, y, dx, dy) { if (this.moving) return; for (const c of this.cloths) if (x > c.x - 60 * this.u && x < c.x + c.w + 60 * this.u && y < c.y + c.h + 60 * this.u) c.push(x, y, dx, dy, 96 * this.u, this.u); this.look = { x, y, t: this.t }; this.speed = Math.hypot(dx, dy); }
    hit(x, y) { return this.rects.findIndex(r => r && x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h); }
    sheet(i) { return this.cloths[i] || this.curtain; }
    onCat(x, y) { return CT.cat.hit((x - this.catX) / this.catS, (y - this.catY) / this.catS); }
    /* The kitten looks at whoever is in front of the screen, head to one side, and blinks slowly, as cats do at people they trust. It does so when stroked, and by itself now and then while nothing moves. */
    glance(hold) { const { cat, t } = this; cat.side = chance(.5) ? 1 : -1; cat.back = t + hold; cat.shut = t + .8; cat.slow = 1.1; cat.peek = t + hold + rand(9, 15); }
    pet() { const { cat } = this; cat.e0.kick(9); cat.e1.kick(-9); cat.wag = 1.6; this.glance(2.5); CT.sfx.purr(this.catX / this.w); }
    /* from the pole to the toy */
    open(i, at, covered, done) { if (i === this.view) { this.moving = { i, window: true, phase: 'slide', t: 0, covered, done }; CT.sfx.slide((this.hatch.x + this.hatch.w / 2) / this.w); return; } const c = this.cloths[i]; c.grab = at ? [clamp((at.x - c.x) / c.w), clamp((at.y - c.y) / c.h)] : [.5, .55]; this.moving = { i, phase: 'fly', t: 0, covered, done }; CT.sfx.cloth(c.box / this.w); }
    /* from the toy back to the pole */
    close(i, covered, done) { if (i === this.view) { this.moving = { i, window: true, phase: 'back', t: 0, covered, done }; this.pass(1); CT.sfx.cloth(.5); return; } const c = this.cloths[i]; c.grab = [.5, .3]; c.fly = 1; c.lift = 1; this.moving = { i, phase: 'drop', t: 0, covered, done }; CT.sfx.cloth(.5); }
    /* From the yard: in the cats' room the same cloths hang on a pole. One goes up to them, turns to face their wall, and stands before the pole of the home screen. `way` comes from the yard (yard-cloths.js): how large its picture is now (k), where the middle of the row is on it (u, v) and in the window (from), how wide and high a cloth is there and how much the rows rise. */
    near(i, way, covered, done) { this.prepare(); this.moving = { i, way, t: 0, veil: 0, here: 0, covered, done }; for (const c of this.cloths) for (let k = PIN * COLS * 3; k < N * 3; k += 3) { const g = (k / 3 / COLS | 0) / (ROWS - 1); c.q[k + 2] -= rand(3, 6) * this.u * g; } CT.sfx.cloth(way.from[0] / this.w); this.nearer(this.moving, 0); }
    nearer(m, dt) {
      const { way } = m, { w, h } = this, pane = this.pane.style, all = ['bg', 'set', 'yard', 'fg'].map(id => document.getElementById(id)); m.t += Math.min(dt, 1 / 30); const q = clamp(m.t / 1.35);
      if (q >= 1) { for (const c of all) if (c) c.style.transform = ''; for (const c of this.cloths) c.way = null; pane.opacity = pane.transform = ''; this.moving = null; way.done(); m.covered(); this.ajar = 0; this.look_(0); m.done(); return; }
      /* The size grows evenly, by the same part in the same time; the middle of the row goes with it as it does when one walks up to a wall. A, D: pixels for a centimetre of the picture to the right and downwards; lean: how far one has turned towards the wall */
      const s = .5 - .5 * Math.cos(Math.PI * q), c0 = this.cloths[0], n = Math.min(this.per, this.cloths.length), A1 = this.cw / way.wide, D1 = c0.h / way.high, S1 = Math.sqrt(A1 * D1) / way.k, g = Math.abs(S1 - 1) < 1e-3 ? s : (S1 ** s - 1) / (S1 - 1), A = way.k * (A1 / way.k) ** s, D = way.k * (D1 / way.k) ** s, lean = way.slant * s, px = lerp(way.from[0], c0.x + (n * this.cw + (n - 1) * this.gap) / 2, g), py = lerp(way.from[1], c0.y, g);
      /* the yard paints itself from where one is now; only the turn is made of the finished picture, which has to be a little larger for it, so that no corner stays empty */
      const F = { x: px, y: py, x0: c0.x + (n * this.cw + (n - 1) * this.gap) / 2, y0: c0.y, a: A / A1, b: D * (lean - way.slant) / A1, d: D / D1 }, O = this.hatch; m.wall = F; if (O) { pane.transformOrigin = '0 0'; pane.transform = `matrix(${F.a}, ${F.b}, 0, ${F.d}, ${F.x + F.a * (O.bx - F.x0) - O.bx}, ${F.y + F.b * (O.bx - F.x0) + F.d * (O.by - F.y0) - O.by})`; }
      const r = A / D, d = Math.max(1 + lean * w / (r * h), 1 / r), a = r * d, b = lean * d, X = (px - w / 2) / A, Y = (py - h / 2) / D - lean * X; way.look(way.u - X, way.v - Y, D / d); for (const c of all) if (c) { c.style.transformOrigin = '0 0'; c.style.transform = `matrix(${a}, ${b}, 0, ${d}, ${w / 2 - a * w / 2}, ${h / 2 - b * w / 2 - d * h / 2})`; }
      const two = this.cloths.length > n, late = two ? .5 - .5 * Math.cos(Math.PI * clamp((q - .3) / .7)) : s; for (const c of this.cloths) { const [u, v] = way.corner(c.i); c.way = { s: c.i < n ? s : late, wall: F, x: px + A * (u - way.u), a: A * way.wide, y: py + D * (lean * (u - way.u) + v - way.v), b: D * way.wide * (lean - way.slant), d: D * way.high }; }
      /* On the way the painted cloths become these, and the wall of the home screen comes up round them, with the screens of the window still shut. Where they hang in two rows it happens sooner: those of the lower row have to come down from the pole. */ m.here = two ? smooth(.08, .32, q) : smooth(.30, .66, q); way.gone(m.here >= 1); m.veil = smooth(.40, .88, q); m.day = smooth(.30, .88, q); pane.opacity = m.veil; if (this.hatch && !m.drawn) { m.drawn = true; const x = this.clear(this.hatch); this.ajar = 0; this.screens(x, this.hatch); }
    }
    /* from one toy to the next */
    swap(i, covered, done) { const c = this.sheet(i); c.fly = 1; c.lift = 1; this.moving = { i, phase: 'drop', t: 0, covered, done, on: true }; CT.sfx.cloth(.5); }
    travel(dt) {
      const m = this.moving; if (!m || m.way) return; if (m.window) return this.through(m, dt); const c = this.sheet(m.i); m.t += dt;
      if (m.phase === 'fly') { c.fly = clamp(m.t / .62); if (c.fly >= 1) { m.phase = 'hold'; m.t = 0; m.up = true; } }
      else if (m.phase === 'drop') { c.lift = 1 - clamp(m.t / .5); if (c.lift <= 0) { m.phase = 'hold'; m.t = 0; m.up = !!m.on; } }
      else if (m.phase === 'hold') { if (m.covered) { const f = m.covered; m.covered = null; f(); } else if (m.t > .05) { m.phase = m.up ? 'lift' : 'land'; m.t = 0; CT.sfx.cloth(.5); } else if (m.t === dt) m.t = 0; }
      else if (m.phase === 'lift') { c.lift = clamp(m.t / .58); if (c.lift >= 1) { c.fly = c.lift = 0; this.moving = null; m.done(); } }
      else if (m.phase === 'land') { c.fly = 1 - clamp(m.t / .66); if (c.fly <= 0) { this.moving = null; for (let k = PIN * COLS * 3; k < N * 3; k += 3) { const g = (k / 3 / COLS | 0) / (ROWS - 1); c.q[k + 2] -= 5 * this.u * g; c.q[k] += 2.4 * this.u * g * (m.i < 3 ? 1 : -1); } m.done(); } }
    }
    /* Through the window: the screens slide open, then the wall grows past the viewer and the yard with it. The yard comes to rest
       softly at its real size while the frame is still on its way out of sight. */
    through(m, dt) {
      if (m.phase === 'slide') { if (!m.t) CT.yardNow(this.app); m.t += dt; if (m.t < .24) return; const f = m.covered; m.covered = null; f(); m.phase = 'in'; m.t = 0; this.pass(0); return; }
      m.t += Math.min(dt, 1 / 30); const e = clamp(m.t / (m.phase === 'in' ? 1.25 : 1.1)); this.pass(m.phase === 'in' ? e : 1 - e); if (e < 1) return; this.pass(null); this.moving = null; if (m.phase === 'back') { m.covered(); this.ajar = 1; this.look_(0); } m.done();
    }
    pass(e) {
      const O = this.hatch, put = (c, s, x, y) => { if (!c) return; c.style.transformOrigin = '0 0'; c.style.transform = e === null ? '' : `translate(${x}px, ${y}px) scale(${s})`; }; let S = 1, s = 1;
      if (e !== null) { S = O.out ** (.5 - .5 * Math.cos(Math.PI * e)); const a = Math.log(O.room), l = Math.log(S * O.f); s = l <= -a ? S * O.f : l >= a ? 1 : Math.exp(-((a - l) ** 2) / (4 * a)); }
      const x = (1 - s) * O.px, y = (1 - s) * O.py; const X = x + s * O.fx - S * O.cx, Y = y + s * O.fy - S * O.cy; put(this.canvas, S, X, Y); put(this.pane, S, X + (S - 1) * O.bx, Y + (S - 1) * O.by); for (const id of ['bg', 'set', 'yard', 'fg']) put(document.getElementById(id), s, x, y);
    }
    update(dt) {
      this.t += dt; this.travel(dt); if (!this.app.room && !this.moving?.way) return; const { t, u, cat, w, h } = this, calm = this.app.calm;
      if (t > this.gustAt) { this.gustAt = t + rand(6, 11); this.gustT = t; } const gt = t - (this.gustT ?? -9); this.gust = smooth(0, .9, gt) * (1 - smooth(1.2, 3.2, gt)) * (calm ? .25 : 1); this.wind = (this.wind || 0) + this.gust * dt; this.acc = Math.min(this.acc + dt, STEP * 5); while (this.acc >= STEP) { this.acc -= STEP; for (const c of this.cloths) c.step(t, u, this.gust * .5 * (.6 + .5 * Math.sin(t * 2.4 - c.i * .55)), 16 * u); } for (const c of this.cloths) c.hover = damp(c.hover, this.over === c.i ? 1 : 0, 9, dt);
      /* the eyes move first; the head follows in short turns and then holds still, the way cats look at things */
      cat.t += dt; const hx = this.catX + CT.cat.head[0] * this.catS, hy = this.catY - CT.cat.head[1] * this.catS; if (t > cat.peek && !calm) { if (this.moving || (this.look && t - this.look.t < 2)) cat.peek = t + 2; else this.glance(2.5); }
      let tx = w * .5, ty = 0; if (!this.moving) { if (this.look && t - this.look.t < 3.5) { tx = this.look.x; ty = this.look.y; } else { const c = this.cloths.reduce((a, b) => (b.stir > a.stir ? b : a)); tx = c.box; ty = c.y + c.h * .75; } }
      /* it never turns so far that its face is lost from view; the eyes go the rest of the way */
      const met = t < cat.back, side = Math.atan2(tx - hx, w * .4), yaw = met ? .05 : clamp(side, -.7, .7), pitch = met ? -.1 : clamp((hy - ty) / h * .9, -.3, .42); cat.next -= dt; if ((met || cat.next < 0) && Math.hypot(yaw - cat.sy.to, pitch - cat.sp.to) > .12) { cat.sy.to = yaw; cat.sp.to = pitch; cat.lean = chance(.3) ? rand(-.08, .08) : 0; cat.next = rand(.16, .34); if (chance(.3)) (chance(.5) ? cat.e0 : cat.e1).kick(3); }
      cat.sr.to = met ? cat.side * .11 : cat.lean; cat.yaw = cat.sy.step(dt); cat.pitch = cat.sp.step(dt); cat.roll = cat.sr.step(dt); cat.gaze[0] = damp(cat.gaze[0], met ? 0 : clamp((yaw - cat.yaw) * 1.8 + side * .6, -1, 1), 20, dt); cat.gaze[1] = damp(cat.gaze[1], met ? -.15 : clamp((cat.pitch - pitch) * 2 - pitch, -1, 1), 20, dt);
      cat.twitch -= dt; if (cat.twitch < 0) { cat.twitch = rand(2.5, 6); (chance(.5) ? cat.e0 : cat.e1).kick(rand(5, 9)); } cat.ear = [cat.e0.step(dt), cat.e1.step(dt)]; if (t > cat.shut + cat.slow) { cat.shut = t + rand(2.5, 6); cat.slow = .17; } { const k = clamp((t - cat.shut) / cat.slow); cat.blink = smooth(0, .3, k) * (1 - smooth(.68, 1, k)); } cat.wag = damp(cat.wag, (this.over ?? -1) >= 0 ? 1 : .35, 1.6, dt); CT.cat.live(cat, dt); this.look_(dt);
    }

    /* ---- drawing ---- */
    /* `part`: only one of the four things that are drawn (shadows, wall, cloths, cat) */
    draw(room, part) {
      const m = this.moving, hole = m && m.window && m.phase !== 'slide', way = m && m.way, veil = way ? m.veil : 1; if (hole) { if (m.drawn) return; m.drawn = room = true; this.depth(this.clear(this.hatch), this.hatch, this.u); } if (!part) this.prepare(); const has = n => !part || part === n; if (this.flat) return this.drawFlat(room); const { G, w, h, u } = this, gl = G.gl; if (!G.ok) return; if (way) room = true; if (!room && !m) return G.begin(this.canvas.width, this.canvas.height);
      const use = P => { gl.useProgram(P.p); gl.uniform2f(P.u.size, w, h); if (P.u.time) { gl.uniform1f(P.u.time, this.t); gl.uniform1f(P.u.unit, u); gl.uniform1f(P.u.gust, Math.sin(Math.min(1, this.gust) * 1.57) * .5); G.bind(1, this.leaf, P.u.leaf); } };
      const cloth = c => { const toy = CT.toys[c.i], g = CT.rgb(toy.ground), P = this.clothP; use(P); G.bind(0, this.tex[c.i] || this.tex[0], P.u.tex); gl.uniform3f(P.u.ground, g[0] / 255, g[1] / 255, g[2] / 255); gl.uniform1f(P.u.plain, smooth(.12, .62, c.fly)); gl.uniform1f(P.u.shadow, (1 - smooth(0, .7, c.fly)) * veil); gl.uniform1f(P.u.here, way ? m.here : 1); if (way) { const l = way.tint(c.i); gl.uniform3f(P.u.tint, lerp(l[0], 1, m.day), lerp(l[1], 1, m.day), lerp(l[2], 1, m.day)); } else gl.uniform3f(P.u.tint, 1, 1, 1); gl.uniform1f(P.u.bright, c.hover); G.mesh(P, c.v, [['pos', 2], ['uv', 2], ['nor', 3]], INDEX); };
      /* Shadows are gathered in a small texture that keeps only the darkest value, so a cloth that folds over itself never doubles up. */
      const cast = (S, list, near) => {
        const a = Math.ceil(w / 3), b = Math.ceil(h / 3); if (S.a !== a || S.b !== b) { S.a = a; S.b = b; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, a, b, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, S.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, S.t, 0); }
        gl.bindFramebuffer(gl.FRAMEBUFFER, S.f); gl.viewport(0, 0, a, b); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendEquation(gl.MAX); use(this.shadeP); for (const c of list) G.mesh(this.shadeP, c.shadow(u, near * u), [['pos', 2], ['a', 2]], SHADE_INDEX); gl.blendEquation(gl.FUNC_ADD);
      };
      const lay = (S, k, soft) => { use(this.layP); G.bind(2, S.t, this.layP.u.umbra); gl.uniform1f(this.layP.u.strength, k); gl.uniform1f(this.layP.u.soft, soft * u); gl.uniform4f(this.layP.u.rect, 0, 0, w, h); G.mesh(this.layP, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), [['pos', 2]]); };
      const top = m && !m.window && !way ? this.sheet(m.i) : null;
      if (room) {
        for (const c of this.cloths) c.build(w, h, u); const k = top ? .24 * (1 - smooth(.3, .8, top.fly)) : 0; if (veil > 0 && has(1)) cast(this.hung, this.cloths.filter(c => c !== top), 12); if (k > 0) cast(this.flown, [top], 24);
        G.begin(this.canvas.width, this.canvas.height); if (veil > 0 && has(2)) { use(this.wallP); G.bind(2, this.hung.t, this.wallP.u.umbra); const F = way ? m.wall : { x: 0, y: 0, x0: 0, y0: 0, a: 1, b: 0, d: 1 }, P = this.wallP; gl.uniform1f(P.u.fall, .46); gl.uniform1f(P.u.here, veil); gl.uniform1f(P.u.low, (this.floor + 28 * u) / h); gl.uniform4f(P.u.from, F.x, F.y, F.x0, F.y0); gl.uniform3f(P.u.back, 1 / F.a, F.b, 1 / F.d); G.bind(0, this.wallT, P.u.tex); G.mesh(P, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), [['pos', 2]]); } for (const c of this.cloths) if (c !== top && has(3)) cloth(c); if (veil > 0 && has(4)) this.drawCat(use, veil);
        if (top) { if (k > 0) lay(this.flown, k, 4 + 34 * smooth(0, .4, top.fly)); cloth(top); }
      } else if (top) { top.build(w, h, u); cast(this.flown, [top], 70); G.begin(this.canvas.width, this.canvas.height); lay(this.flown, .3, 16); cloth(top); }
    }
    drawCat(use, veil = 1) { const F = this.moving?.wall, e = F && this.catX - F.x0; use(this.catP); CT.cat.paint(this.G, this.catP, { x: F ? F.x + F.a * e : this.catX, y: F ? F.y + F.b * e + F.d * (this.catY - F.y0) : this.catY, s: this.catS * (F ? Math.sqrt(F.a * F.d) : 1), w: this.w, h: this.h, dpr: this.app.dpr, veil }); }
    /* Without WebGL the same prints hang still and the change of scene is a plain slide. */
    drawFlat(room) {
      const x = this.app.cf, { w, h } = this, m = this.moving, d = this.app.dpr; x.setTransform(d, 0, 0, d, 0, 0); if (room) { x.drawImage(this.wall, 0, 0, w, h); this.cloths.forEach((k, i) => { x.save(); x.translate(k.box, k.y); x.transform(1, 0, Math.sin(this.t * .9 + i) * .012, 1, 0, 0); x.drawImage(this.prints[i], -k.w / 2, 0, k.w, k.h); x.restore(); }); x.save(); x.translate(this.catX, this.catY); x.scale(this.catS, this.catS); CT.cat.flat(x); x.restore(); }
      if (m) { const k = this.cloths[m.i], e = ease.inOut(k.fly), l = ease.inOut(k.lift); x.fillStyle = CT.toys[m.i].ground; x.fillRect(lerp(k.x, 0, e), lerp(k.y, 0, e) - l * h, lerp(k.w, w, e), lerp(k.h, h, e)); }
    }
  };
  Object.assign(CT, { INK, RED, PAPER });
}

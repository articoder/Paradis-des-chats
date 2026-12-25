/* Small animals running over tatami, seen from above: a mouse, a gecko, a ladybird and a
   hedgehog. Bodies are chains that follow the head, so every turn bends them naturally. */
{
  const { TAU, clamp, lerp, smooth, damp, dampAngle, wrapAngle, rand, pick, chance, seeded, noise, Spring, alpha, spline, oval, line, FX } = CT;
  const C = { mat: '#dcdcae', mat2: '#d3d5a2', weave: '#bfc284', hem: '#2f4a78', hemHi: '#c9b45e', ink: '#26324a', fur: '#6f80a8', furLo: '#56658c', pink: '#f4b3a6', teal: '#2f858c', tealLo: '#22666f', spot: '#f5cb52', red: '#d9452f', redLo: '#b53220', black: '#232838', quill: '#7d5738', quillLo: '#5e3f28', quillHi: '#dcbf92', face: '#f3ddb9' };

  /* Outline a chain of points with a half-width at each one. */
  const skin = (ctx, p, w, fill, ox = 0, oy = 0) => {
    const n = p.length / 2, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1) * 2, b = Math.min(n - 1, i + 1) * 2, dx = p[a] - p[b], dy = p[a + 1] - p[b + 1], d = Math.hypot(dx, dy) || 1;
      L.push(p[i * 2] + dy / d * w[i] + ox, p[i * 2 + 1] - dx / d * w[i] + oy); R.unshift(p[i * 2 + 1] + dx / d * w[i] + oy); R.unshift(p[i * 2] - dy / d * w[i] + ox);
    }
    ctx.beginPath(); spline(ctx, [...L, ...R], true); ctx.fillStyle = fill; ctx.fill();
  };
  /* Each point trails the one before it. `lim` caps the angle at every joint, so a body turning on the spot cannot fold over itself. */
  const follow = (p, seg, lim) => { let was = 0; for (let i = 2; i < p.length; i += 2) { let a = Math.atan2(p[i + 1] - p[i - 1], p[i] - p[i - 2]); if (lim && i > 2) { const d = wrapAngle(a - was); if (d > lim || d < -lim) a = was + Math.sign(d) * lim; } was = a; p[i] = p[i - 2] + Math.cos(a) * seg; p[i + 1] = p[i - 1] + Math.sin(a) * seg; } };
  const eye = (ctx, x, y, r) => { oval(ctx, x, y, r, r, 0, '#161d2c'); oval(ctx, x + r * .3, y - r * .35, r * .36, r * .36, 0, '#fffdf6'); };

  /* ---------- the four animals; each draws in units where the mouse body is about 110 long ---------- */
  const SPEC = {
    mouse: { speed: 640, n: 6, seg: 21, r: 50, rest: [.35, 1.3], word: ['吱！', '抓到啦', '哎哟'] },
    gecko: { speed: 500, n: 16, seg: 17, r: 56, rest: [.5, 1.8], word: ['嗖！', '啪！', '尾巴！'] },
    ladybird: { speed: 210, n: 2, seg: 20, r: 54, rest: [.2, .9], word: ['嗡！', '啪！', '起飞'] },
    hedgehog: { speed: 270, n: 2, seg: 20, r: 62, rest: [.4, 1.4], word: ['咕噜', '啪！', '缩！'] },
  };
  const KINDS = Object.keys(SPEC);
  const draw = {
    mouse(ctx, c) {
      const p = c.p, q = c.tail, run = c.run;
      ctx.strokeStyle = C.pink; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const [w, k] of [[6.5, 6], [4.4, 11], [2.8, q.length / 2]]) { ctx.lineWidth = w; ctx.beginPath(); spline(ctx, q.slice(0, k * 2)); ctx.stroke(); }
      for (const [i, s, f] of [[1.7, 1, 0], [1.7, -1, .5], [4.1, 1, Math.PI], [4.1, -1, Math.PI + .5]]) {
        const j = i | 0, t = i - j, x = lerp(p[j * 2], p[j * 2 + 2], t), y = lerp(p[j * 2 + 1], p[j * 2 + 3], t), a = Math.atan2(p[j * 2 - 1] - p[j * 2 + 3], p[j * 2 - 2] - p[j * 2 + 2]), k = Math.sin(c.phase + f) * 17 * run, w = i > 3 ? 27 : 22;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a); oval(ctx, k + 5, s * w, i > 3 ? 13 : 9, 6, s * .12, C.pink); ctx.restore();
      }
      const W = [7, 20, 26, 33, 31, 13].map((w, i) => w * (1 + c.breath * (i > 1 ? .03 : 0)));
      skin(ctx, p, W, C.furLo); skin(ctx, p, W.map(w => w * .8), C.fur, -2.5, -3.5);
      head(ctx, p, () => {
        const back = run * 5; for (const s of [-1, 1]) { oval(ctx, -10 - back, s * 18, 15 - run * 2, 13.5, s * .3, C.furLo); oval(ctx, -9 - back, s * 18, 10 - run, 8.6, s * .3, C.pink); eye(ctx, 9, s * 10.5, 4.2 * c.lid); }
        ctx.strokeStyle = 'rgba(255,253,246,.9)'; ctx.lineWidth = 1.7; const v = Math.sin(c.t * 26) * 2 * (1 - run); for (const s of [-1, 1]) { line(ctx, 17, s * 5, 22, s * 27 + v); line(ctx, 19, s * 5, 31, s * 23 + v); }
        oval(ctx, 24, 0, 5.4, 5, 0, '#f0808a');
      });
    },
    gecko(ctx, c) {
      const p = c.p, n = Math.round(lerp(9.6, 16, c.grow)); ctx.lineCap = 'round';
      for (const f of c.feet) { const [x, y] = [p[f.i * 2], p[f.i * 2 + 1]], a = Math.atan2(p[f.i * 2 - 1] - p[f.i * 2 + 1], p[f.i * 2 - 2] - p[f.i * 2]), mx = (x + f.x) / 2 + Math.cos(a) * (f.i < 6 ? -9 : 12), my = (y + f.y) / 2 + Math.sin(a) * (f.i < 6 ? -9 : 12);
        ctx.strokeStyle = C.tealLo; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(mx, my, f.x, f.y); ctx.stroke(); const d = Math.atan2(f.y - y, f.x - x) * .5 + a * .5; ctx.lineWidth = 4.4; ctx.beginPath(); for (let i = -2; i <= 2; i++) { const b = Math.atan2(f.y - my, f.x - mx) + i * .42; ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + Math.cos(b) * 13, f.y + Math.sin(b) * 13); } ctx.stroke(); for (let i = -2; i <= 2; i++) { const b = Math.atan2(f.y - my, f.x - mx) + i * .42; oval(ctx, f.x + Math.cos(b) * 14, f.y + Math.sin(b) * 14, 4, 4, 0, C.tealLo); } }
      const W = [9, 20, 19, 13, 18, 23, 24, 21, 15, 12, 11, 9.5, 8, 6, 4, 1.5].slice(0, n); skin(ctx, p.slice(0, n * 2), W, C.tealLo); skin(ctx, p.slice(0, n * 2), W.map(w => w * .78), C.teal, -2, -3);
      ctx.fillStyle = C.spot; ctx.beginPath(); for (let i = 3; i < Math.min(n, 14); i++) { const s = i % 2 ? 1 : -1, r = W[i] * .24, dx = p[i * 2 - 2] - p[i * 2], dy = p[i * 2 - 1] - p[i * 2 + 1], d = Math.hypot(dx, dy) || 1, x = p[i * 2] + dy / d * s * W[i] * .38, y = p[i * 2 + 1] - dx / d * s * W[i] * .38; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.fill();
      head(ctx, p, () => { for (const s of [-1, 1]) { oval(ctx, 0, s * 15, 8, 7, 0, '#f8dc74'); oval(ctx, 1, s * 15.5, 2, 5 * c.lid, 0, '#161d2c'); oval(ctx, 17, s * 3.2, 1.6, 1.6, 0, C.black); } if (c.lick > 0) { ctx.strokeStyle = '#ee7f86'; ctx.lineWidth = 6; line(ctx, 22, 0, 22 + 20 * Math.sin(Math.min(1, c.lick) * Math.PI), 0); } });
    },
    ladybird(ctx, c) {
      ctx.translate(c.x0, c.y0); ctx.rotate(c.a); const o = c.open; ctx.strokeStyle = C.black; ctx.lineCap = 'round'; ctx.lineWidth = 5.5;
      for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, j = i >> 1, k = Math.sin(c.phase * 1.5 + (i % 2 ? j : j + 1) * Math.PI) * 9 * c.run * (1 - o), x = 22 - j * 24; ctx.beginPath(); ctx.moveTo(x * .7, s * 26); ctx.quadraticCurveTo(x + k * .5, s * 48, x * 1.15 + k, s * (57 - o * 14)); ctx.stroke(); }
      ctx.lineWidth = 3.4; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(44, s * 7); ctx.quadraticCurveTo(58, s * 10, 62, s * (20 + Math.sin(c.t * 11 + s) * 3)); ctx.stroke(); oval(ctx, 62, s * (20 + Math.sin(c.t * 11 + s) * 3), 3.6, 3.6, 0, C.black); }
      oval(ctx, 36, 0, 19, 25, 0, C.black); for (const s of [-1, 1]) { oval(ctx, 39, s * 13, 6.5, 7.5, 0, '#fffdf6'); oval(ctx, 41, s * 12.4, 3.4, 4.4 * c.lid, 0, '#161d2c'); }
      if (o > .02) { ctx.fillStyle = 'rgba(255,255,255,.66)'; for (const s of [-1, 1]) { ctx.save(); ctx.translate(16, s * 6); ctx.rotate(s * (-.25 - o * .95 + Math.sin(c.t * 170) * .3 * o)); ctx.beginPath(); ctx.ellipse(-38, s * 6, 50, 17, 0, 0, TAU); ctx.fill(); ctx.restore(); } oval(ctx, -4, 0, 36, 26, 0, C.black); }
      for (const s of [-1, 1]) {
        ctx.save(); ctx.translate(26, 0); ctx.rotate(-s * o * .85); ctx.beginPath(); ctx.moveTo(4, 0); ctx.bezierCurveTo(2, s * 46, -62, s * 58, -74, 0); ctx.closePath(); ctx.fillStyle = s > 0 ? C.redLo : C.red; ctx.fill();
        if (s < 0) { ctx.beginPath(); ctx.ellipse(-26, -24, 17, 7, .2, 0, TAU); ctx.fillStyle = 'rgba(255,214,200,.55)'; ctx.fill(); }
        for (const [x, y, r] of [[-14, 15, 7.5], [-37, 28, 7], [-50, 11, 7]]) oval(ctx, x, s * y, r, r, 0, C.black); ctx.restore();
      }
      if (o < .5) { oval(ctx, 18, 0, 10, 8, 0, C.black); ctx.strokeStyle = C.black; ctx.lineWidth = 2.6; line(ctx, 20, 0, -46, 0); }
    },
    hedgehog(ctx, c) {
      ctx.translate(c.x0, c.y0); const k = clamp(c.curl, 0, 1.1);
      const spikes = (n, rx, ry, len, color, rot, ox, skip) => { ctx.fillStyle = color; ctx.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n + rot; if (skip && Math.abs(wrapAngle(a)) < skip) continue; const cs = Math.cos(a), s = Math.sin(a), l = len * (.86 + .28 * ((i * .618) % 1)), x = ox + cs * rx, y = s * ry, w = 7.5; ctx.moveTo(x - s * w, y + cs * w); ctx.lineTo(x + cs * l - (1 - k) * l * .45, y + s * l); ctx.lineTo(x + s * w, y - cs * w); } ctx.fill(); };
      ctx.rotate(k > .5 ? c.roll : c.a);
      if (k < .9) {
        const f = 1 - k; for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, x = i < 2 ? 26 : -26; oval(ctx, x + Math.sin(c.phase * 1.2 + i * Math.PI + (i > 1 ? 1.6 : 0)) * 9 * c.run, s * 38 * f, 10, 7, 0, C.pink); }
        ctx.save(); ctx.translate(-k * 34, 0); for (const s of [-1, 1]) oval(ctx, 38, s * 21, 9, 10, 0, '#c99a6b'); ctx.beginPath(); spline(ctx, [26, -27, 50, -18, 76, -5, 79, 0, 76, 5, 50, 18, 26, 27, 10, 0], true); ctx.fillStyle = C.face; ctx.fill(); for (const s of [-1, 1]) { eye(ctx, 57, s * 10.5, 4.3 * c.lid); oval(ctx, 48, s * 17, 6, 4, s * .5, alpha('#ef8f86', .55)); } oval(ctx, 78, 0, 6.6, 6, 0, C.black); ctx.restore();
      }
      const ox = -8 * (1 - k); spikes(30, lerp(47, 42, k), lerp(37, 42, k), 19, C.quillLo, 0, ox, k > .5 ? 0 : .62); oval(ctx, ox, 0, lerp(51, 47, k), lerp(42, 47, k), 0, C.quillLo); oval(ctx, ox - 2, -3, lerp(47, 42, k), lerp(37, 42, k), 0, C.quill);
      ctx.strokeStyle = C.quillHi; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i < 34; i++) { const r = Math.sqrt((i + .5) / 34) * .9, a = i * 2.39996, x = ox + Math.cos(a) * r * lerp(46, 42, k), y = Math.sin(a) * r * lerp(36, 42, k), l = 9; ctx.moveTo(x, y); ctx.lineTo(x - (k > .5 ? -Math.cos(a) * l : l), y + (k > .5 ? Math.sin(a) * l : Math.sin(a) * 3)); } ctx.stroke();
    },
  };
  const head = (ctx, p, fn) => { ctx.save(); ctx.translate(p[2], p[3]); ctx.rotate(Math.atan2(p[1] - p[3], p[0] - p[2])); fn(); ctx.restore(); };

  /* A still portrait of an animal, for the home screen. */
  CT.art.critter = (ctx, kind, bend = 0, phase = .8) => {
    const s = SPEC[kind], c = { kind, a: 0, x0: 0, y0: 0, run: 1, phase, breath: 0, t: .4, lid: 1, open: 0, curl: 0, roll: 0, grow: 1, lick: 0, p: [], tail: [], feet: [] };
    let x = kind === 'gecko' ? 110 : 50, y = 0, a = Math.PI; for (let i = 0; i < s.n; i++) { c.p.push(x, y); x += Math.cos(a) * s.seg; y += Math.sin(a) * s.seg; a += bend * Math.cos(i * .55); }
    for (let i = 0; i < 14; i++) { c.tail.push(x, y); x += Math.cos(a) * 12; y += Math.sin(a) * 12; a += Math.sin(i * .6) * .3; }
    if (kind === 'gecko') c.feet = [[4, 1, 24], [4, -1, 2], [8, 1, 0], [8, -1, 24]].map(([i, q, f]) => ({ i, x: c.p[i * 2] + f, y: c.p[i * 2 + 1] + q * 44 }));
    draw[kind](ctx, c);
  };

  class Critter {
    constructor(toy, kind) { this.toy = toy; this.t = rand(9); this.seed = rand(99); this.a = 0; this.v = 0; this.x = 0; this.y = 0; this.lidT = 2; this.lid = 1; this.phase = 0; this.sq = new Spring(0, 420, 14); this.z = 0; this.vz = 0; this.become(kind); }
    become(kind) {
      this.kind = kind; this.spec = SPEC[kind]; this.p = []; this.tail = []; this.feet = []; this.open = this.curl = this.roll = 0; this.grow = 1; this.lick = 0; this.run = 0; this.breath = 0; const s = this.spec, S = this.toy.S;
      for (let i = 0; i < s.n; i++) this.p.push(this.x / S - Math.cos(this.a) * i * s.seg, this.y / S - Math.sin(this.a) * i * s.seg); for (let i = 0; i < 14; i++) this.tail.push(this.p[s.n * 2 - 2] - Math.cos(this.a) * i * 12, this.p[s.n * 2 - 1] - Math.sin(this.a) * i * 12);
      if (kind === 'gecko') this.feet = [[4, 1], [4, -1], [8, 1], [8, -1]].map(([i, q], k) => ({ i, q, k, x: this.x / S, y: this.y / S, s: 1 }));
    }
    at(x, y, a) { this.x = x; this.y = y; this.a = a; this.v = 0; this.become(this.kind); }
    go(state, len = 1) { this.state = state; this.st = 0; this.len = len; }
  }

  CT.toys.push({
    id: 'critters', name: '小动物', ground: C.mat, ink: '#26324a',
    keys: { catch: '被抓到', call: '叫一声', wiggle: '转圈圈', dash: '突然冲刺', hide: '钻坐垫', swap: '换只动物' },
    tip: '小动物追着鼠标跑，停下来它会东张西望',
    make: app => new CritterToy(app),
  });

  class CritterToy {
    constructor(app) { this.app = app; this.fx = new FX(); this.t = 0; this.list = []; this.loose = []; this.pads = []; }
    resize(w, h, u) {
      const first = !this.w; this.w = w; this.h = h; this.u = u; this.S = 1.28 * u; const tall = h > w, r = 158 * u;
      this.pads = [{ x: w * (tall ? .3 : .25), y: h * (tall ? .72 : .67), r, rot: -.14, c: '#2f4a78', c2: '#3c5b90', pat: '#dfe6f2' }, { x: w * (tall ? .7 : .76), y: h * (tall ? .3 : .34), r: r * .92, rot: .2, c: '#b8492f', c2: '#cb5c3f', pat: '#fbe6d2' }].map((d, i) => Object.assign(d, { jig: this.pads[i]?.jig || new Spring(0, 300, 11), img: null }));
      const n = clamp(Math.round(w * h / (460000 * u * u)), 2, 5); while (this.list.length < n) { const c = new Critter(this, KINDS[this.list.length % 4]); c.go('away', this.list.length * .9 + .2); this.list.push(c); } this.list.length = n; if (first) this.enter();
    }
    enter() { this.fx.clear(); this.loose.length = 0; this.list.forEach((c, i) => { this.outside(c); c.go('away', .15 + i * .8); }); }
    paint(ctx) {
      const { w, h, u } = this, m = Math.max(h * .5, 420 * u), x0 = (w / 2) % m - m, r = seeded(5); ctx.fillStyle = C.mat; ctx.fillRect(0, 0, w, h);
      for (let i = 0, x = x0; x < w; i++, x += m) {
        ctx.fillStyle = i % 2 ? C.mat2 : C.mat; ctx.fillRect(x, 0, m, h); ctx.fillStyle = alpha(C.weave, .34); for (let q = x; q < x + m; q += 11 * u) ctx.fillRect(q, 0, 2.2 * u, h);
        ctx.fillStyle = alpha('#f0f0cc', .3); for (let k = 0; k < 130; k++) ctx.fillRect(x + ((r() * m) / (11 * u) | 0) * 11 * u + 3 * u, r() * h, 6 * u, rand(24, 70) * u);
        const b = 30 * u; ctx.fillStyle = C.hem; ctx.fillRect(x - b, 0, b * 2, h); ctx.fillStyle = alpha('#16233f', .55); ctx.fillRect(x - 1.2 * u, 0, 2.4 * u, h); ctx.fillStyle = C.hemHi;
        for (let y = 20 * u; y < h; y += 42 * u) for (const s of [-1, 1]) { ctx.save(); ctx.translate(x + s * b * .5, y + (s > 0 ? 21 * u : 0)); ctx.rotate(TAU / 8); ctx.fillRect(-4.2 * u, -4.2 * u, 8.4 * u, 8.4 * u); ctx.restore(); }
      }
      this.pads.forEach(d => this.cushion(d));
    }
    /* Cushions are painted once to their own small canvas, then only moved. */
    cushion(d) {
      const c = document.createElement('canvas'), q = this.app.dpr, R = d.r; c.width = c.height = R * 2.7 * q; const g = c.getContext('2d'); g.scale(q, q); g.translate(R * 1.35, R * 1.35); g.rotate(d.rot);
      const shape = k => { const e = R * k, b = e * 1.07; g.beginPath(); g.moveTo(-e, -e * .96); g.quadraticCurveTo(-e, -e, -e * .96, -e); g.quadraticCurveTo(0, -b * .93, e * .96, -e); g.quadraticCurveTo(e, -e, e, -e * .96); g.quadraticCurveTo(b * .93, 0, e, e * .96); g.quadraticCurveTo(e, e, e * .96, e); g.quadraticCurveTo(0, b * .93, -e * .96, e); g.quadraticCurveTo(-e, e, -e, e * .96); g.quadraticCurveTo(-b * .93, 0, -e, -e * .96); };
      g.strokeStyle = d.pat; g.lineCap = 'round'; g.lineWidth = R * .035; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let i = -1; i <= 1; i++) { const a = Math.atan2(y, x) + i * .22; g.beginPath(); g.moveTo(x * R * .95, y * R * .95); g.lineTo(x * R * .95 + Math.cos(a) * R * .22, y * R * .95 + Math.sin(a) * R * .22); g.stroke(); }
      shape(1); g.fillStyle = d.c; g.fill(); g.save(); g.translate(-R * .03, -R * .04); shape(.93); g.fillStyle = d.c2; g.fill(); g.clip();
      g.strokeStyle = alpha(d.pat, .62); g.lineWidth = R * .014; const s = R * .31, hx = s * Math.sqrt(3); g.beginPath();
      for (let j = -5; j <= 5; j++) for (let i = -4; i <= 4; i++) { const x = i * hx + (j & 1 ? hx / 2 : 0), y = j * s * 1.5; for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + TAU / 12, b = a + TAU / 6, m = a + TAU / 12, px = x + Math.cos(a) * s, py = y + Math.sin(a) * s, mx = x + Math.cos(m) * s * .577, my = y + Math.sin(m) * s * .577; g.moveTo(x, y); g.lineTo(px, py); g.moveTo(px, py); g.lineTo(x + Math.cos(b) * s, y + Math.sin(b) * s); g.moveTo(x, y); g.lineTo(mx, my); g.moveTo(px, py); g.lineTo(mx, my); g.lineTo(x + Math.cos(b) * s, y + Math.sin(b) * s); } } g.stroke(); g.restore();
      oval(g, 0, 0, R * .07, R * .07, 0, d.pat); oval(g, -R * .012, -R * .014, R * .04, R * .04, 0, d.c); d.img = c;
    }
    outside(c) { const { w, h, u } = this, m = 220 * u, s = (rand(4)) | 0, [x, y] = [[-m, rand(.2, .8) * h], [w + m, rand(.2, .8) * h], [rand(.2, .8) * w, -m], [rand(.2, .8) * w, h + m]][s]; c.at(x, y, Math.atan2(h / 2 - y, w / 2 - x)); }
    lead() { return this.list[0]; }
    say(c, words, o) { this.fx.word(c.x + rand(-40, 40) * this.u, c.y - 104 * this.u, pick(words), Object.assign({ size: 56 * this.u, vy: -40 * this.u }, o)); }
    voice(c, n = 1) { const at = c.x / this.w; for (let i = 0; i < n; i++) ({ mouse: () => CT.sfx.squeak({ at, f: rand(2500, 3300), delay: i * .13 }), gecko: () => CT.sfx.click({ at, delay: i * .1 }), ladybird: () => CT.sfx.buzz(at, .3), hedgehog: () => CT.sfx.snuffle({ at, delay: i * .14 }) })[c.kind](); }
    hit(c) {
      const { u, S } = this; if (c.state === 'hit' || c.state === 'away') return; this.fx.burst(c.x, c.y, { u: u * 1.15, r: 84, n: 10, stars: 5 }); this.say(c, c.spec.word); CT.sfx.bonk(c.x / this.w, .7); this.voice(c, 2); c.sq.kick(7); this.app.shake(3);
      if (c.kind === 'gecko' && c.grow > .8) { this.loose.push({ t: 0, a: Math.atan2(c.p[21] - c.p[19], c.p[20] - c.p[18]), x: c.p[20], y: c.p[21], w: [11, 10.5, 9.5, 8, 6, 4, 1.5], S }); c.grow = 0; }
      c.vz = c.kind === 'ladybird' ? 0 : 520; c.hits = (c.hits || 0) + 1; c.go('hit', { mouse: .75, gecko: .3, ladybird: .22, hedgehog: 1.5 }[c.kind]); c.spin = pick([-1, 1]); c.rollA = rand(TAU);
    }
    paw(p) {
      const { u, S } = this; this.fx.paw(p.x, p.y, { size: 42 * u, color: '#8d8f56', alpha: .42 }); let best = null, bd = 1e9; const pad = this.pads.find(d => Math.hypot(d.x - p.x, d.y - p.y) < d.r * 1.08);
      for (const c of this.list) { const d = Math.min(Math.hypot(c.x - p.x, c.y - c.z * u - p.y), Math.hypot(c.p[4] * S - p.x || 1e9, c.p[5] * S - p.y || 1e9)) - p.r; if (d < c.spec.r * S * 1.12 && d < bd && c.state !== 'hit') { bd = d; best = c; } }
      if (pad) { pad.jig.kick(9); CT.sfx.soft(p.x / this.w, 1); this.fx.dust(p.x, p.y, { u, n: 6, color: '#fffdf0', size: 16, spread: 60 }); for (const c of this.list) if (Math.hypot(c.x - pad.x, c.y - pad.y) < pad.r * 1.1) { this.voice(c); this.flee(c, p, 1); } if (best && Math.hypot(best.x - pad.x, best.y - pad.y) < pad.r * .8) return; }
      if (best) return this.hit(best); if (!pad) { CT.sfx.soft(p.x / this.w, .55); this.fx.ring(p.x, p.y, { r0: 12 * u, r1: 64 * u, width: 5 * u, color: '#fffdf0', life: .45 }); }
      for (const c of this.list) if (Math.hypot(c.x - p.x, c.y - p.y) < 330 * u) this.flee(c, p, .8);
    }
    flee(c, p, k) { if (c.state === 'hit' || c.state === 'fly' || c.state === 'away') return; const a = Math.atan2(c.y - p.y, c.x - p.x) + rand(-.5, .5), d = rand(380, 620) * this.u; c.tx = clamp(c.x + Math.cos(a) * d, this.w * .06, this.w * .94); c.ty = clamp(c.y + Math.sin(a) * d, this.h * .08, this.h * .92); if (Math.hypot(c.tx - c.x, c.ty - c.y) < d * .45) this.waypoint(c); c.boost = 1.4 + k * .4; c.go('run', 1.4); }
    pawMove() {} pawUp() {}
    waypoint(c, near) { const { w, h, u } = this; if (near && this.last && this.t - this.last.t < 12) { const a = rand(TAU), d = rand(170, 330) * u; c.tx = clamp(this.last.x + Math.cos(a) * d, w * .06, w * .94); c.ty = clamp(this.last.y + Math.sin(a) * d, h * .08, h * .92); } else if (chance(.3)) { const d = pick(this.pads); c.tx = d.x + rand(-60, 60) * u; c.ty = d.y + rand(-60, 60) * u; } else { c.tx = rand(.07, .93) * w; c.ty = rand(.1, .9) * h; } }
    act(name) {
      const c = this.lead(), { u, w, h } = this; if (c.state === 'away') { this.outside(c); c.go('idle', .3); }
      if (name === 'catch') this.hit(c);
      if (name === 'call') { this.voice(c, 2); c.sq.kick(4); this.say(c, { mouse: ['吱吱！'], gecko: ['嗒嗒'], ladybird: ['嗡——'], hedgehog: ['哼哧'] }[c.kind], { size: 50 * u }); if (c.kind === 'gecko') c.lick = 1; }
      if (name === 'wiggle') { c.go('circle', 1.15); CT.sfx.whoosh(c.x / w, .5); }
      if (name === 'dash') { c.tx = c.x < w / 2 ? w * rand(.78, .92) : w * rand(.08, .22); c.ty = clamp(c.y + rand(-.3, .3) * h, h * .12, h * .88); c.boost = 2.3; c.go('dash', 1); CT.sfx.whoosh(c.x / w, .9); this.fx.dust(c.x, c.y, { u, n: 7, color: '#fffdf0', size: 20 }); }
      if (name === 'hide') { const d = this.pads.slice().sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]; c.tx = d.x; c.ty = d.y; c.pad = d; c.boost = 1.9; c.go('hide', 2.4); }
      if (name === 'swap') { c.become(KINDS[(KINDS.indexOf(c.kind) + 1) % KINDS.length]); c.sq.kick(7); this.fx.dust(c.x, c.y, { u, n: 10, color: '#fffdf0', size: 28, spread: 80 }); CT.sfx.pop(c.x / w, 1.2); }
    }

    /* ---- movement ---- */
    walk(c, tx, ty, speed, dt) {
      const { u } = this, dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + noise(this.t * 1.9, c.seed) * .55 * smooth(50 * u, 260 * u, d);
      c.a = dampAngle(c.a, a, lerp(7, 13, clamp(speed / 1000)), dt); const align = clamp(.35 + Math.cos(wrapAngle(a - c.a)) * .65, .15, 1); c.v = damp(c.v, Math.min(speed * u * align, d * 6), 10, dt); return d;
    }
    update(dt) {
      this.t += dt; const { u, w, h, app } = this, human = app.human;
      this.list.forEach((c, i) => { c.t += dt; c.st += dt; this.think(c, dt, human, i); this.body(c, dt); }); for (const l of this.loose) l.t += dt; this.loose = this.loose.filter(l => l.t < 3.4);
      for (const d of this.pads) { d.jig.step(dt); d.lump = this.list.filter(c => c.state !== 'away' && c.z < 20 && Math.hypot(c.x - d.x, c.y - d.y) < d.r * .95); if (d.lump.some(c => c.v > 60 * u) && chance(dt * 9)) { d.jig.kick(rand(-1.4, 1.4)); if (chance(.4)) CT.sfx.rustle(d.x / w, .18); } }
      this.fx.update(dt);
    }
    think(c, dt, human, i) {
      const { u, w, h, app } = this, s = c.spec, lead = human && i === 0;
      if (c.state === 'away') { c.v = 0; if (human && !lead) { c.len = c.st + rand(.4, 2); return; } if (c.st > c.len) { if (chance(.55) && !lead) c.kind = pick(KINDS); this.outside(c); this.waypoint(c); c.boost = 1; c.hits = 0; c.go('run', 4); } return; }
      if (c.state === 'hit') return this.hurt(c, dt, lead); if (c.state === 'fly') return this.fly(c, dt, lead);
      if (c.state === 'exit') { this.walk(c, c.tx, c.ty, s.speed * 2, dt); if (c.x < -180 * u || c.x > w + 180 * u || c.y < -180 * u || c.y > h + 180 * u) c.go('away', rand(.5, 1.8)); return; }
      if (human && !lead) { const e = c.x < w / 2 ? -1 : 1; c.tx = e < 0 ? -400 * u : w + 400 * u; c.ty = c.y; c.go('exit'); return; }
      if (c.state === 'circle') { c.a += dt * 15 * (1 - smooth(.7, 1.15, c.st) * .7); c.v = damp(c.v, 520 * u, 10, dt); if (c.st > c.len) c.go('idle', .5); return; }
      if (c.state === 'dash') { if (this.walk(c, c.tx, c.ty, s.speed * c.boost, dt) < 60 * u || c.st > c.len) c.go('idle', .4); if (chance(dt * 18)) this.fx.dust(c.x, c.y, { u, n: 1, color: '#fffdf0', size: 15, lift: 10 }); return; }
      if (c.state === 'hide') { const d = Math.hypot(c.pad.x - c.x, c.pad.y - c.y); this.walk(c, c.pad.x + Math.sin(this.t * 3) * 50 * u, c.pad.y, d > 80 * u ? s.speed * c.boost : 120, dt); if (c.st > c.len) c.go('idle', .3); return; }
      if (lead) { const d = Math.hypot(app.mouse.x - c.x, app.mouse.y - c.y); if (d > 46 * u) { this.walk(c, app.mouse.x, app.mouse.y, clamp(d / u * 4.2, 220, 1900), dt); c.state = 'run'; } else { c.v = damp(c.v, 0, 14, dt); c.a += noise(this.t * 1.1, c.seed) * dt * 1.6; c.state = 'idle'; } c.st = 0; c.len = .3; return; }
      if (c.state === 'idle') { c.v = damp(c.v, 0, 13, dt); c.a += noise(this.t * 1.4, c.seed + 4) * dt * 2.2; if (c.kind === 'gecko' && chance(dt * .8)) c.lick = 1; if (c.st > c.len) { if (chance(.12)) this.voice(c); this.waypoint(c, chance(.4)); c.boost = chance(.25) ? 1.5 : 1; c.go('run', rand(.5, 2.6)); } return; }
      const d = this.walk(c, c.tx, c.ty, s.speed * (c.boost || 1), dt); if (d < 40 * u || c.st > c.len) c.go('idle', rand(...s.rest));
    }
    hurt(c, dt, lead) {
      const { u, w, h } = this, k = c.st / c.len; c.v = damp(c.v, 0, 8, dt);
      if (c.kind === 'mouse') { c.a += c.spin * dt * 22 * (1 - k); }
      if (c.kind === 'hedgehog') { c.v = 620 * u * (1 - k * .5); if (c.st < dt * 2) c.a = c.rollA; c.x += Math.cos(c.a) * 0; if ((c.x < 70 * u && Math.cos(c.a) < 0) || (c.x > w - 70 * u && Math.cos(c.a) > 0)) { c.a = Math.PI - c.a; CT.sfx.soft(c.x / w, .7); } if ((c.y < 70 * u && Math.sin(c.a) < 0) || (c.y > h - 70 * u && Math.sin(c.a) > 0)) { c.a = -c.a; CT.sfx.soft(c.x / w, .7); } c.roll += dt * 15 * (1 - k * .5) * c.spin; }
      if (c.st < c.len) return; if (c.kind === 'ladybird') { c.go('fly', rand(1.6, 2.4)); CT.sfx.buzz(c.x / w, 1.8); this.waypoint(c); return; }
      if (lead) return c.go('idle', .2); if (c.hits > 2) { const e = c.x < w / 2 ? -1 : 1; c.tx = e < 0 ? -400 * u : w + 400 * u; c.ty = c.y + rand(-200, 200) * u; c.go('exit'); this.fx.dust(c.x, c.y, { u, n: 8, color: '#fffdf0', size: 20 }); } else { this.waypoint(c); c.boost = 1.9; c.go('run', 1.4); }
    }
    fly(c, dt, lead) {
      const { u } = this, tx = lead ? this.app.mouse.x : c.tx, ty = lead ? this.app.mouse.y : c.ty; c.a = dampAngle(c.a, Math.atan2(ty - c.y, tx - c.x) + Math.sin(this.t * 5 + c.seed) * .9, 5, dt); c.v = damp(c.v, 560 * u, 4, dt); if (c.st > c.len) c.go('idle', .5);
    }
    body(c, dt) {
      const { u, S } = this, s = c.spec, flying = c.state === 'fly'; c.x += Math.cos(c.a) * c.v * dt; c.y += Math.sin(c.a) * c.v * dt; const sp = c.v / u; c.run = damp(c.run, clamp(sp / 260), 14, dt); const before = c.phase; c.phase += sp * dt * (c.kind === 'gecko' ? .05 : .062);
      if (c.state !== 'away' && c.z < 5 && c.kind !== 'hedgehog' && Math.floor(before / Math.PI * 2) !== Math.floor(c.phase / Math.PI * 2) && sp > 90) CT.sfx.step(c.x / this.w, c.kind === 'ladybird' ? .25 : clamp(sp / 1100, .25, 1)); if (c.kind === 'hedgehog' && sp > 60 && Math.floor(before / 2.2) !== Math.floor(c.phase / 2.2)) CT.sfx.step(c.x / this.w, .5);
      c.lidT -= dt; if (c.lidT < 0) c.lidT = rand(1.2, 4); c.lid = c.lidT < .12 ? Math.abs(c.lidT / .06 - 1) : 1; c.breath = Math.sin(c.t * 7); c.sq.step(dt); c.lick = Math.max(0, c.lick - dt * 3.4); c.grow = Math.min(1, c.grow + dt * .16); c.open = damp(c.open, flying ? 1 : 0, 9, dt); c.curl = damp(c.curl, c.kind === 'hedgehog' && c.state === 'hit' ? 1 : 0, 16, dt);
      if (flying) { c.z = damp(c.z, 86 + Math.sin(c.t * 5) * 14, 5, dt); c.vz = 0; } else if (c.z > 0 || c.vz > 0) { c.vz -= 2600 * dt; c.z += c.vz * dt; if (c.z <= 0) { c.z = 0; c.vz = c.vz < -300 ? -c.vz * .35 : 0; c.sq.kick(3); } }
      c.x0 = c.x / S; c.y0 = c.y / S; if (s.n < 3) return; const wob = c.kind === 'gecko' ? Math.sin(c.phase * 2) * .5 * c.run : 0; c.p[0] = c.x0 + Math.cos(c.a) * 34; c.p[1] = c.y0 + Math.sin(c.a) * 34; c.p[2] = c.p[0] - Math.cos(c.a + wob) * s.seg; c.p[3] = c.p[1] - Math.sin(c.a + wob) * s.seg; if (c.kind === 'mouse' && c.state === 'hit') for (let i = 0; i < s.n; i++) { const a = c.a + (i - 1) * .13 * (c.spin || 1), e = (i - 1.6) * s.seg; c.p[i * 2] = c.x0 - Math.cos(a) * e; c.p[i * 2 + 1] = c.y0 - Math.sin(a) * e; } else follow(c.p, s.seg, c.kind === 'mouse' ? .36 : .5);
      if (c.kind === 'mouse') { const e = c.p.length; c.tail[0] = c.p[e - 2]; c.tail[1] = c.p[e - 1]; const a = Math.atan2(c.p[e - 1] - c.p[e - 3], c.p[e - 2] - c.p[e - 4]); for (let i = 1; i < 14; i++) { const f = Math.sin(c.t * (4 + c.run * 9) - i * .55) * (.25 + c.run * .5) * i / 14; c.tail[i * 2] += Math.cos(a + 1.57) * f * 1.6; c.tail[i * 2 + 1] += Math.sin(a + 1.57) * f * 1.6; } follow(c.tail, 12, .6); }
      for (const f of c.feet) {
        const a = Math.atan2(c.p[f.i * 2 - 1] - c.p[f.i * 2 + 1], c.p[f.i * 2 - 2] - c.p[f.i * 2]), fw = f.i < 6 ? 15 : 7, ix = c.p[f.i * 2] + Math.cos(a) * fw - Math.sin(a) * f.q * 42, iy = c.p[f.i * 2 + 1] + Math.sin(a) * fw + Math.cos(a) * f.q * 42;
        if (f.s < 1) { f.s = Math.min(1, f.s + dt * lerp(8, 17, c.run)); const k = CT.ease.inOut(f.s), lx = ix + Math.cos(c.a) * 17 * c.run, ly = iy + Math.sin(c.a) * 17 * c.run; f.x = lerp(f.ox, lx, k); f.y = lerp(f.oy, ly, k); }
        else { const d = Math.hypot(f.x - ix, f.y - iy), mate = c.feet[f.k ^ 1]; if (d > 90 || (d > 25 && mate.s >= 1) || (d > 9 && c.run < .1 && chance(dt * 6))) { f.s = d > 90 ? .99 : 0; f.ox = f.x; f.oy = f.y; } }
      }
    }
    draw(ctx) {
      const { u, S } = this; this.fx.draw(ctx, true);
      for (const l of this.loose) { const p = [l.x, l.y]; let a = l.a, k = 1 - smooth(2.4, 3.4, l.t); for (let i = 1; i < 7; i++) { a += Math.sin(l.t * 21 - i * .9) * .62 * (1 - smooth(1.8, 3.2, l.t)); p.push(p[i * 2 - 2] + Math.cos(a) * 17, p[i * 2 - 1] + Math.sin(a) * 17); } ctx.save(); ctx.globalAlpha = k; ctx.scale(S, S); skin(ctx, p, l.w, C.tealLo); skin(ctx, p, l.w.map(w => w * .75), C.teal, -1.5, -2); ctx.restore(); }
      const alive = this.list.filter(c => c.state !== 'away'); for (const c of alive) if (c.z < 30) this.drawOne(ctx, c);
      for (const d of this.pads) this.drawPad(ctx, d); for (const c of alive) if (c.z >= 30) this.drawOne(ctx, c); this.fx.draw(ctx);
    }
    drawOne(ctx, c) {
      const { u, S } = this, lift = c.z * u, q = clamp(c.sq.x, -.3, .4); ctx.fillStyle = 'rgba(96,92,40,.2)';
      if (c.spec.n < 3) oval(ctx, c.x + (8 + c.z * .5) * u, c.y + (12 + c.z * .4) * u, 56 * S, 44 * S, c.a); else { const p = c.p.slice(0, 18); ctx.save(); ctx.translate((7 + c.z * .4) * u, (11 + c.z * .35) * u); ctx.scale(S, S); skin(ctx, p, c.kind === 'mouse' ? [7, 20, 26, 33, 31, 13] : [9, 20, 19, 13, 18, 23, 24, 21, 15], 'rgba(96,92,40,.2)'); ctx.restore(); } if (c.spec.n < 3) ctx.fill();
      ctx.save(); ctx.translate(0, -lift); ctx.translate(c.x, c.y); const g = 1 + c.z * .0016; ctx.scale(g * (1 + q), g * (1 - q)); ctx.translate(-c.x, -c.y); ctx.scale(S, S); draw[c.kind](ctx, c); ctx.restore();
    }
    drawPad(ctx, d) {
      const { u } = this, R = d.r, j = clamp(d.jig.x, -.6, .6); ctx.save(); ctx.translate(d.x + 12 * u, d.y + 18 * u); ctx.rotate(d.rot); ctx.fillStyle = 'rgba(96,92,40,.24)'; ctx.beginPath(); ctx.roundRect(-R * 1.0, -R * 1.0, R * 2, R * 2, R * .12); ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(d.x, d.y); ctx.scale(1 + j * .05, 1 - j * .07); ctx.rotate(j * .03); ctx.drawImage(d.img, -R * 1.35, -R * 1.35, R * 2.7, R * 2.7); ctx.restore();
      /* whoever is underneath shows as a soft rise in the cloth: light from one side, shade on the other, no outline */
      for (const c of d.lump || []) {
        const k = 1 - smooth(R * .55, R * .86, Math.hypot(c.x - d.x, c.y - d.y)); if (k < .02) continue; const r = 84 * u, soft = (dx, dy, q, col, a) => { const g = ctx.createRadialGradient(dx, dy, 0, dx, dy, r * q); for (let i = 0; i <= 6; i++) { const f = i / 6; g.addColorStop(f, alpha(col, a * (1 - f * f * (3 - 2 * f)))); } oval(ctx, dx, dy, r * q, r * q, 0, g); };
        ctx.save(); ctx.globalAlpha = k; ctx.translate(c.x, c.y); ctx.rotate(c.a); ctx.scale(1.16, .86); ctx.rotate(-c.a); soft(r * .34, r * .42, .92, '#101c33', .34); soft(-r * .26, -r * .32, .86, '#ffffff', .3); ctx.restore();
      }
    }
  }
}

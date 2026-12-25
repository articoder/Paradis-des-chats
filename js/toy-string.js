/* A twisted cord with a bell and a soft toy on its end. The end is a spring that chases
   its target; the cord is a Verlet chain hung between that end and a hand off screen. */
{
  const { TAU, clamp, lerp, smooth, damp, rand, pick, chance, noise, Spring, alpha, spline, oval, line, FX, Hand } = CT;
  const C = { ground: '#f0a088', disc: '#f6b8a2', stitch: '#fff3e6', navy: '#2e4676', white: '#fdf8ec', gold: '#efb930', goldLo: '#c98d1c', pom: '#3f72c4', pomLo: '#284a8a', pomHi: '#a9cdf5', ink: '#26324a' };
  const N = 42, SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

  /* ---------- the four ends; origin is the knot, +y points away from the cord ---------- */
  const hair = Array.from({ length: 150 }, (_, i) => ({ a: rand(TAU), l: rand(.86, 1.1), k: i % 3, w: rand(-.25, .25) }));
  CT.art.pompom = (ctx, r, lx = 0, ly = 0) => {
    ctx.lineCap = 'round';
    for (const [k, color, s, ox, oy, w] of [[0, C.pomLo, 1, 3, 5, 9], [1, C.pom, .95, 0, 0, 8], [2, C.pomHi, .6, -.2 * r, -.24 * r, 6]]) {
      oval(ctx, ox, oy, r * .74 * s, r * .74 * s, 0, color);
      ctx.strokeStyle = color; ctx.lineWidth = w * r / 52; ctx.beginPath();
      for (const h of hair) {
        if (h.k !== k) continue;
        const c = Math.cos(h.a), q = Math.sin(h.a), e = r * h.l * s;
        ctx.moveTo(ox + c * r * .3 * s, oy + q * r * .3 * s);
        ctx.quadraticCurveTo(ox + c * e * .7, oy + q * e * .7, ox + c * e - lx * h.l + q * h.w * 9, oy + q * e - ly * h.l - c * h.w * 9);
      }
      ctx.stroke();
    }
  };
  CT.art.bell = (ctx, r, swing = 0) => {
    ctx.save(); ctx.rotate(swing);
    oval(ctx, 0, r, r, r, 0, C.goldLo); oval(ctx, -r * .07, r * .93, r * .92, r * .92, 0, C.gold);
    oval(ctx, -r * .34, r * .6, r * .24, r * .34, .6, '#ffe9a6');
    ctx.strokeStyle = '#7b5512'; ctx.lineCap = 'round'; ctx.lineWidth = r * .16; line(ctx, 0, r * 1.25, 0, r * 1.82); oval(ctx, 0, r * 1.2, r * .19, r * .19, 0, '#7b5512');
    ctx.strokeStyle = C.goldLo; ctx.lineWidth = r * .13; ctx.beginPath(); ctx.moveTo(-r * .94, r * .98); ctx.quadraticCurveTo(0, r * 1.2, r * .94, r * .98); ctx.stroke();
    ctx.restore();
  };
  const feather = (ctx, len, w, a, bend, color, dark) => {
    ctx.save(); ctx.rotate(a); const b = bend * len;
    ctx.beginPath(); ctx.moveTo(0, len * .12); ctx.bezierCurveTo(w * 1.1, len * .22, w + b * .5, len * .75, b, len); ctx.bezierCurveTo(-w * .9 + b * .5, len * .8, -w * 1.1, len * .3, 0, len * .12); ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = dark; ctx.lineCap = 'round'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(0, len * .6, b * .92, len * .93); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath();
    for (const [s, t] of [[1, .42], [-1, .52], [1, .66], [-1, .74]]) { const y = len * t, x = b * t * t; ctx.moveTo(x, y); ctx.lineTo(x + s * w * .62, y + len * .1); } ctx.stroke(); ctx.restore();
  };
  const ENDS = {
    pom: (ctx, s) => { ctx.save(); ctx.translate(0, 66); CT.art.pompom(ctx, 56 * (1 + s.puff * .25), s.lx, s.ly); ctx.restore(); },
    feather: (ctx, s) => {
      const b = clamp(s.lag * .5, -.5, .5), f = Math.sin(s.t * 11) * .03 * (1 + s.puff * 4);
      feather(ctx, 176, 25, .34 + f + s.puff * .3, b, '#3b67a8', '#254579'); feather(ctx, 172, 25, -.36 - f - s.puff * .3, b, '#fbd35a', '#c99423'); feather(ctx, 196, 27, 0, b * 1.1, '#fdf8ec', '#b9b09a');
      oval(ctx, 0, 14, 13, 16, 0, C.navy);
    },
    fish: (ctx, s) => {
      const b = clamp(s.lag, -.8, .8) + Math.sin(s.t * 13) * (.1 + s.puff * .5);
      ctx.save(); ctx.translate(0, 126); ctx.rotate(b * .6); ctx.fillStyle = '#25597f'; ctx.beginPath(); ctx.moveTo(0, -12); ctx.bezierCurveTo(16, 20, 46, 34, 40, 62); ctx.quadraticCurveTo(12, 50, 0, 36); ctx.quadraticCurveTo(-12, 50, -40, 62); ctx.bezierCurveTo(-46, 34, -16, 20, 0, -12); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#25597f'; ctx.beginPath(); ctx.moveTo(30, 58); ctx.quadraticCurveTo(62, 66, 58, 96); ctx.quadraticCurveTo(38, 92, 26, 88); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.bezierCurveTo(48, 18, 46, 100, 0, 134); ctx.bezierCurveTo(-46, 100, -48, 18, 0, 2); ctx.fillStyle = '#3a7fa8'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.bezierCurveTo(48, 18, 46, 100, 0, 134); ctx.bezierCurveTo(20, 96, 22, 40, 0, 2); ctx.fillStyle = '#fbd35a'; ctx.fill();
      ctx.strokeStyle = '#fdf8ec'; ctx.lineWidth = 3; ctx.setLineDash([7, 7]); ctx.beginPath(); ctx.moveTo(-3, 14); ctx.bezierCurveTo(-37, 32, -36, 92, -3, 122); ctx.stroke(); ctx.setLineDash([]);
      ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(-3, 36, 24, .35, 2.5); ctx.stroke(); oval(ctx, -13, 32, 8.4, 8.4, 0, '#fdf8ec'); oval(ctx, -13, 32, 4.6, 4.6, 0, C.ink);
    },
    mouse: (ctx, s) => {
      const b = clamp(s.lag, -.7, .7);
      ctx.strokeStyle = '#f4bda8'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 122); ctx.bezierCurveTo(b * 30, 150, 34 + b * 60, 150, 22 + b * 90 + Math.sin(s.t * 9) * 9, 188); ctx.stroke();
      ctx.beginPath(); spline(ctx, [0, 2, 21, 22, 37, 62, 41, 98, 22, 126, -22, 126, -41, 98, -37, 62, -21, 22], true); ctx.fillStyle = '#5a6a8e'; ctx.fill();
      ctx.beginPath(); spline(ctx, [4, 6, 21, 22, 37, 62, 41, 98, 22, 126, 12, 122, 25, 92, 20, 50], true); ctx.fillStyle = '#4a5878'; ctx.fill();
      for (const q of [-1, 1]) { oval(ctx, q * 31, 47, 19, 18, 0, '#4a5878'); oval(ctx, q * 31, 48, 12, 11, 0, '#f4bda8'); oval(ctx, q * 11, 27, 4.6, 5, 0, '#fdf8ec'); oval(ctx, q * 11, 27, 3.4, 3.8, 0, '#161d2c'); }
      oval(ctx, 0, 7, 6, 5, 0, '#f0808a'); ctx.strokeStyle = '#fdf8ec'; ctx.lineWidth = 3; ctx.setLineDash([6, 7]); ctx.beginPath(); ctx.moveTo(0, 66); ctx.lineTo(0, 120); ctx.stroke(); ctx.setLineDash([]);
    },
  };
  const KINDS = ['pom', 'feather', 'fish', 'mouse'];
  CT.art.stringEnd = (ctx, kind, s) => ENDS[kind](ctx, Object.assign({ t: 0, lx: 0, ly: 0, lag: 0, puff: 0 }, s));

  /* A cord drawn along a point list: a pale strand with a navy one wound round it. */
  CT.art.cord = (ctx, p, w) => {
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = C.navy; ctx.lineWidth = w; ctx.beginPath(); spline(ctx, p); ctx.stroke();
    ctx.strokeStyle = C.white; ctx.lineWidth = w * .46; ctx.beginPath();
    let carry = 0; const step = w * 1.02;
    for (let i = 0; i < p.length - 2; i += 2) {
      const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], d = Math.hypot(dx, dy) || 1, tx = dx / d, ty = dy / d;
      let s = carry; for (; s < d; s += step) {
        const x = p[i] + tx * s, y = p[i + 1] + ty * s, a = w * .24, b = w * .3;
        ctx.moveTo(x - ty * a - tx * b, y + tx * a - ty * b); ctx.lineTo(x + ty * a + tx * b, y - tx * a + ty * b);
      }
      carry = s - d;
    }
    ctx.stroke();
  };

  CT.toys.push({
    id: 'string', name: '绳子', ground: C.ground, ink: '#26324a',
    keys: { catch: '被抓住', call: '摇铃铛', wiggle: '抖绳子', dash: '快速甩', hide: '收上去', swap: '换个坠子' },
    tip: '鼠标提着绳子走，坠子会跟着晃',
    make: app => new StringToy(app),
  });

  class StringToy {
    constructor(app) { this.app = app; this.fx = new FX(); this.hand = new Hand(); this.kind = 'pom'; this.t = 0; this.p = new Float32Array(N * 2); this.o = new Float32Array(N * 2); this.puff = new Spring(0, 240, 10); this.paws = new Map(); this.rung = 0; }
    resize(w, h, u) {
      const first = !this.w; this.w = w; this.h = h; this.u = u; this.S = 1.25 * u; this.L = h * 1.16 + 120 * u; this.seg = this.L / (N - 1);
      this.hand.area(w * .1, h * .3, w * .9, h * .74); if (first) this.enter();
    }
    paint(ctx) {
      const { w, h, u } = this, R = h * .37, cx = w * .5, cy = h * .5;
      ctx.fillStyle = C.ground; ctx.fillRect(0, 0, w, h);
      oval(ctx, cx, cy, R, R, 0, C.disc);
      /* shippo: overlapping circles, stitched like sashiko */
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R * .93, 0, TAU); ctx.clip(); ctx.strokeStyle = alpha(C.stitch, .8); ctx.lineWidth = 2.6 * u; ctx.lineCap = 'round'; ctx.setLineDash([9 * u, 8.2 * u]);
      const r = R * .26, d = r * Math.SQRT2 / 1; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { if ((i + j) & 1) continue; ctx.beginPath(); ctx.arc(cx + i * d * .7071, cy + j * d * .7071, r, 0, TAU); ctx.stroke(); }
      ctx.restore();
    }
    enter() {
      const { w, h, u } = this; this.fx.clear(); this.x = w * .5; this.y = -160 * u; this.vx = 0; this.vy = 0; this.hx = this.x; this.away = 0; this.held = null; this.flick = 0; this.shiver = 0; this.lag = 0;
      this.hand.place(w * .5, h * .5); this.hand.go('wait', .8);
      for (let i = 0; i < N; i++) { this.p[i * 2] = this.o[i * 2] = this.x; this.p[i * 2 + 1] = this.o[i * 2 + 1] = this.y - (N - 1 - i) * this.seg; }
    }
    ring(v = 1) { if (this.t - this.rung < .07) return; this.rung = this.t; CT.sfx.bell(this.x / this.w, v); }
    body() { return { x: this.x, y: this.y + 70 * this.S }; }
    grab(word = true) {
      const { u } = this, b = this.body(); this.puff.kick(9); this.ring(1); CT.sfx.soft(b.x / this.w);
      this.fx.burst(b.x, b.y, { u: u * 1.2, r: 96, n: 11, stars: 4, star: '#fff3b8' });
      if (word) this.fx.word(b.x + rand(-90, 90) * u, b.y - 150 * u, pick(['抓到啦', '叮铃！', '喵呜！']), { size: 58 * u });
    }
    paw(p) {
      const { u, S } = this, b = this.body(), d = Math.hypot(p.x - b.x, p.y - b.y) - p.r;
      this.fx.paw(p.x, p.y, { size: 42 * u, color: C.stitch, alpha: .75 }); this.paws.set(p.id, { x: p.x, y: p.y });
      if (d < 96 * S) { this.held = { id: p.id, t: 0, x: p.x, y: p.y, dx: this.x - p.x, dy: this.y - p.y }; this.grab(); return; }
      let k = -1, bd = 70 * u + p.r; for (let i = 2; i < N; i++) { const q = Math.hypot(this.p[i * 2] - p.x, this.p[i * 2 + 1] - p.y); if (q < bd) { bd = q; k = i; } }
      if (k > 0) {
        const f = clamp(this.p[k * 2 + 1] / this.h), side = this.p[k * 2] < p.x ? -1 : 1;
        for (let i = -5; i <= 5; i++) { const j = clamp(k + i, 1, N - 2); this.o[j * 2] -= side * 17 * u * (1 - Math.abs(i) / 6); }
        CT.sfx.pluck({ at: p.x / this.w, f: 196 * 2 ** (SCALE[Math.round((1 - f) * 10)] / 12) });
        for (let i = 0; i < 2; i++) this.fx.add({ kind: 'note', x: p.x + rand(-20, 20) * u, y: p.y - 30 * u, vx: rand(-40, 40) * u, vy: rand(-130, -80) * u, size: rand(22, 30) * u, life: 1.1, color: C.navy, delay: i * .1 });
        this.vx += side * 260 * u;
      } else { CT.sfx.soft(p.x / this.w, .6); this.fx.ring(p.x, p.y, { r0: 14 * u, r1: 74 * u, width: 5 * u, color: C.stitch, life: .5 }); }
      if (!this.app.human && chance(.6)) this.hand.interest = { x: p.x, y: p.y };
    }
    pawMove(p) { const q = this.paws.get(p.id); if (q) { q.x = p.x; q.y = p.y; } if (this.held && this.held.id === p.id) { this.held.x = p.x; this.held.y = p.y; } }
    pawUp(id) { this.paws.delete(id); if (this.held && this.held.id === id) this.held.up = true; }
    release() {
      const { u } = this, b = this.body(); this.held = null; this.vy -= 1500 * u; this.vx += rand(-500, 500) * u; this.puff.kick(6); this.ring(1.2); CT.sfx.whoosh(b.x / this.w, .8);
      if (!this.app.human) this.hand.flee(b.x, b.y + 60 * u, 420 * u);
    }
    act(name) {
      const { u } = this, b = this.body();
      if (name === 'catch') { this.grab(); this.held = { id: 'key', t: 0, x: this.x, y: this.y, dx: 0, dy: 0, max: .55 }; }
      if (name === 'call') { for (let i = 0; i < 4; i++) this.fx.after(i * .11, () => { this.ring(1.1); this.puff.kick(3); this.vy -= 260 * u; }); this.fx.word(b.x + 110 * u, b.y - 110 * u, '叮铃铃', { size: 50 * u }); for (let i = 0; i < 3; i++) this.fx.add({ kind: 'note', x: b.x + rand(-60, 60) * u, y: b.y - 60 * u, vx: rand(-60, 60) * u, vy: rand(-170, -110) * u, size: 30 * u, life: 1.3, delay: i * .13, color: C.navy }); }
      if (name === 'wiggle') { this.shiver = 1.3; CT.sfx.whoosh(b.x / this.w, .5); }
      if (name === 'dash') { this.flick = 1; this.flickDir = this.x < this.w / 2 ? 1 : -1; CT.sfx.whoosh(b.x / this.w, 1.1); }
      if (name === 'hide') { this.away = 1.15; CT.sfx.whoosh(b.x / this.w, .9); }
      if (name === 'swap') { this.kind = KINDS[(KINDS.indexOf(this.kind) + 1) % KINDS.length]; this.puff.kick(9); this.ring(.8); CT.sfx.pop(b.x / this.w, 1.2); this.fx.dust(b.x, b.y, { u, n: 9, color: '#fff3e6', size: 26, spread: 70 }); }
    }
    update(dt) {
      this.t += dt; const { u, w, h, app } = this; let tx, ty;
      if (app.human) { tx = app.mouse.x; ty = app.mouse.y - 66 * this.S; this.hand.place(app.mouse.x, app.mouse.y); }
      else { this.hand.update(dt, u); tx = this.hand.x; ty = this.hand.y - 66 * this.S; }
      if (this.away > 0) { this.away -= dt; ty = -230 * u; }
      if (this.flick > 0) { this.flick -= dt * 1.15; const k = 1 - this.flick; tx = clamp(tx + Math.sin(k * TAU * 1.5) * this.flickDir * w * .3 * (1 - k * .4), 60 * u, w - 60 * u); ty -= Math.abs(Math.sin(k * TAU * 1.5)) * 130 * u; }
      if (this.shiver > 0) this.shiver -= dt;
      const n = Math.max(1, Math.ceil(dt * 180)), H = dt / n, held = this.held;
      if (held) { held.t += dt; if ((held.up && held.t > .16) || held.t > (held.max || 1.5)) this.release(); }
      for (let s = 0; s < n; s++) {
        let k = 78, c = 10.5; if (held) { tx = held.x + held.dx * .4 + Math.sin(this.t * 58) * 5 * u; ty = held.y + held.dy * .4; k = 900; c = 48; } else if (this.flick > 0) { k = 150; c = 14; }
        const ax = (tx - this.x) * k - this.vx * c, ay = (ty - this.y) * k - this.vy * c + 240 * u;
        this.vx += ax * H; this.vy += ay * H; this.x += this.vx * H; this.y += this.vy * H;
        this.rope(H, held);
      }
      const sp = Math.hypot(this.vx, this.vy), jerk = Math.hypot(this.vx - (this.pvx || 0), this.vy - (this.pvy || 0)); this.pvx = this.vx; this.pvy = this.vy;
      if (jerk > 170 * u * (dt * 60) && this.t - this.rung > .16) this.ring(clamp(jerk / (900 * u), .12, .7));
      const p = this.p, e = N * 2, want = Math.atan2(p[e - 2] - p[e - 10], p[e - 1] - p[e - 9]);
      this.ang = damp(this.ang || 0, clamp(want, -1.1, 1.1) * .8 + clamp(this.vx / (2600 * u), -.5, .5), 12, dt); this.lag = damp(this.lag, clamp(-this.vx / (1300 * u), -1.2, 1.2), 9, dt); this.lx = clamp(this.vx * .018, -17 * u, 17 * u); this.ly = clamp(this.vy * .018, -17 * u, 17 * u); this.puff.step(dt); this.speed = sp; this.fx.update(dt);
    }
    rope(H, held) {
      const { p, o, u, seg } = this, g = 1500 * u * H * H, drag = Math.exp(-1.7 * H);
      this.hx = damp(this.hx, clamp(this.x * .82 + this.w * .09, 0, this.w), held ? 3 : 7, H);
      const top = this.y - this.L * (held ? .985 : .955), wob = this.shiver > 0 ? Math.sin(this.t * 34) * 70 * u * smooth(0, .3, this.shiver) : held ? Math.sin(this.t * 70) * 9 * u : 0;
      for (let i = 1; i < N - 1; i++) { const a = i * 2, x = p[a], y = p[a + 1]; p[a] += (x - o[a]) * drag; p[a + 1] += (y - o[a + 1]) * drag + g; o[a] = x; o[a + 1] = y; }
      for (let it = 0; it < 9; it++) {
        p[0] = this.hx + wob; p[1] = top; p[N * 2 - 2] = this.x; p[N * 2 - 1] = this.y;
        for (let i = 0; i < N - 1; i++) {
          const a = i * 2, b = a + 2, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], d = Math.hypot(dx, dy) || 1, k = (d - seg) / d * .5;
          if (i > 0) { p[a] += dx * k; p[a + 1] += dy * k; } if (i < N - 2) { p[b] -= dx * k; p[b + 1] -= dy * k; }
        }
      }
      for (const q of this.paws.values()) for (let i = 2; i < N - 2; i++) { const a = i * 2, dx = p[a] - q.x, dy = p[a + 1] - q.y, d = Math.hypot(dx, dy), r = 46 * u; if (d < r && d > .1) { p[a] += dx / d * (r - d) * .5; p[a + 1] += dy / d * (r - d) * .5; } }
    }
    draw(ctx) {
      const { u, S, p } = this, w = 17 * u; this.fx.draw(ctx, true);
      const pts = []; for (let i = 0; i < N; i++) if (p[i * 2 + 1] > -this.seg * 3) pts.push(p[i * 2], p[i * 2 + 1]);
      const st = { t: this.t, lx: this.lx / S, ly: this.ly / S, lag: this.lag, puff: this.puff.x };
      ctx.save(); ctx.translate(20 * u, 30 * u); ctx.strokeStyle = 'rgba(120,42,30,.17)'; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); if (pts.length > 4) spline(ctx, pts); ctx.stroke();
      ctx.translate(this.x, this.y); ctx.rotate(-this.ang); ctx.scale(S, S); oval(ctx, 0, this.kind === 'pom' ? 66 : 78, this.kind === 'pom' ? 54 : 40, this.kind === 'pom' ? 54 : 66, 0, 'rgba(120,42,30,.17)'); ctx.restore();
      if (pts.length > 4) CT.art.cord(ctx, pts, w);
      ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(-this.ang); ctx.scale(S, S); const q = this.puff.x * .16; ctx.scale(1 + q, 1 - q);
      CT.art.stringEnd(ctx, this.kind, st);
      if (this.kind === 'pom' || this.kind === 'feather') { ctx.translate(0, -12); CT.art.bell(ctx, 15, this.lag * .7); }
      ctx.restore(); this.fx.draw(ctx);
    }
  }
}

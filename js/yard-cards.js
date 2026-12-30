/* Two games in which every piece is a thing of its own: mahjong, on the low table upstairs, and cards, at the big table. The tiles
   are poured out, washed by eight hands, built into four walls and dealt; then one after the other takes a tile, thinks, and puts
   one down, until somebody lays all of them open. The cards are thrown on a heap in the middle, gathered, shuffled and dealt
   again. A game knows whose turn it is and where each piece lies; what the players do with their hands stands in the deeds below,
   and a piece goes where a hand takes it. Pop and nana play both, and who joins them is drawn by lot (yard-hobby.js). */
{
  const { TAU, clamp, lerp, smooth, damp, rand, pick, chance, wrapAngle } = CT, V = CT.yardView, S = CT.yardSet, [, F, U] = S.LEVEL, TOP = S.TABLE.h, MAP = CT.yardMap, A = CT.yardDeeds, SEAT = CT.yardSeats, { table, held, to, spots, front, near, some, glance, laugh, cheer } = CT.yardManners, [NX, NY, NZ] = V.near, HALF = Math.PI / 2;
  /* a direction in the house, as it goes on the picture: right, down, and towards us */
  const dir = (x, y, z) => { const [a, b] = V.flat(x, y, z); return [a, b, NX * x + NY * y + NZ * z]; }, X = dir(1, 0, 0), Y_ = dir(0, 1, 0), Z = dir(0, 0, 1), at_ = (x, y, z) => [X[0] * x + Y_[0] * y + Z[0] * z, X[1] * x + Y_[1] * y + Z[1] * z, X[2] * x + Y_[2] * y + Z[2] * z], RISE = Y_, SINK = Y_.map(v => -v);
  /* a painted side: its middle, the directions of its right and of its top, and how much larger than painted it is */
  const side = (pen, id, m, e, g, kx = 1, ky = 1) => pen.flat(CT.yardThings[id], (x, y) => { x *= kx; y *= ky; return [m[0] + e[0] * x + g[0] * y, -(m[1] + e[1] * x + g[1] * y), m[2] + e[2] * x + g[2] * y]; });
  const shuffled = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rand(i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  /* the hand that is nearer to a place */
  const hand = (p, x, z) => (((x - p.x) * Math.sin(p.h) - (z - p.z) * Math.cos(p.h)) * p.doll.side > 0 ? 0 : 1), palm = (p, i, e) => { p.palm ||= [null, null]; p.palm = i ? [p.palm[0], e] : [e, p.palm[1]]; };

  /* ---------- a piece on its way ---------- */
  /* It glides to a place, turns and tips over while it goes; held in a hand it is wherever the hand is. */
  const glide = (q, o, T = .42, wait = 0, h = 2.4) => { q.fly = { t: -wait, T, h, x: q.x, y: q.y, z: q.z, th: q.th, X: o.x ?? q.x, Y: o.y ?? q.y, Z: o.z ?? q.z, TH: o.th ?? q.th, up: o.up ?? q.up, then: o.then }; q.held = null; };
  const follow = (q, dt) => {
    if (q.held) { const H = q.held.hands[q.by]; if (H.k > .3) { const k = 1 - Math.exp(-22 * dt); q.x = lerp(q.x, H.x, k); q.y = lerp(q.y, H.y - q.under, k); q.z = lerp(q.z, H.z, k); } return true; }
    const f = q.fly; if (!f) return false; f.t += dt; if (f.t < 0) { q.x = f.x; q.y = f.y; q.z = f.z; return false; } const k = clamp(f.t / f.T), e = k * k * (3 - 2 * k); q.x = lerp(f.x, f.X, e); q.y = lerp(f.y, f.Y, e) + Math.sin(Math.PI * e) * f.h; q.z = lerp(f.z, f.Z, e); q.th = f.th + wrapAngle(f.TH - f.th) * e; if (k > .5) q.up = f.up; if (k >= 1) { q.fly = null; if (f.then) f.then(q); } return true;
  };
  const grab = (q, p, i, under) => { q.fly = null; q.held = p; q.by = i; q.under = under; };

  /* what both games are for the picture: something flat on a table, which lies in one piece among the people */
  class Board {
    constructor(Y, x, y, z, lv, id) { Object.assign(this, { Y, x, y, z, lv, id, flat: true, list: [], seat: {}, a: 0, t: 0, phase: 'rest', since: 0, turn: 0, alone: 0 }); }
    get here() { return Object.keys(this.seat).map(Number).sort((a, b) => a - b); }
    /* has time just leapt, and somebody sits here since then? Whoever has to come on foot finds the table as it is and begins with the others */
    get leapt() { return this.Y.t - (this.leapAt ?? -9) < 1.5; }
    say(i, l, s = 1.1) { const p = this.seat[i]; if (p) p.say(pick(l), s); }
    /* some words; but nobody talks while somebody else does, and nobody says what has just been said */
    utter(p, l, s = 1.1) { if (this.t < (this.mute || 0)) return; const q = l.filter(e => e !== this.said); this.said = pick(q.length ? q : l); this.mute = this.t + Math.min(s, 1.2); p.say(this.said, s); }
    go(phase) { this.phase = phase; this.since = 0; this.begun = false; }
    next() { const l = this.here; if (l.length) this.turn = l.find(i => i > this.turn) ?? l[0]; this.since = 0; this.busy = null; }
    /* the pieces from the farthest to the nearest */
    sorted(high) { for (const q of this.list) q.n = NX * q.x + NY * (q.y + high) + NZ * q.z; return this.list.sort((a, b) => a.n - b.n); }
    move(dt) { this.t += dt; this.since += dt; let any = false; for (const q of this.list) any = follow(q, dt) || any; return any; }
    draw(O, add, meets) { if (this.a < .02 || !this.list.length) return; const [a, b] = V.flat(this.x, this.y, this.z); if (!meets([a - 70, b - 50, a + 70, b + 50])) return; const { Y } = this, pen = CT.dollPen; if (!this.light || Y.t > (this.lit || 0)) { this.lit = Y.t + .3; Y.glow(this); } const m = O.m; pen.begin(O, 0, 0, 1, 0, 1, this.a); this.paint(pen); const n = NX * this.x + NZ * this.z; add(this, m, n + NY * this.y + (this.phase === 'pack' ? -9 : 7), true, n, this.lv === 2 ? U : F); }
  }

  /* ---------- mahjong ---------- */
  /* a tile is 3.2 wide, 4.4 long and 2.2 thick, green behind; ten faces are enough for our four */
  const WIDE = 3.2, LONG = 4.4, THICK = 2.2, NAMES = ['一万', '五万', '一筒', '三筒', '五筒', '幺鸡', '四条', '红中', '发财', '东风'], M0 = { x: -745, z: -1010 }, FELT = U + 33;
  /* the four sit in front, on the right, behind and on the left, and the turn goes round in this order; those behind and on the right look at us */
  const DEG = [-90, 180, 90, 0], IN = [[0, -1], [-1, 0], [0, 1], [1, 0]], CHAIR = [[0, 68, [-745, -902]], [68, 0, [-641, -1002]], [0, -68, [-807, -1086]], [-68, 0, [-825, -946]]].map(([x, z, from], i) => ({ x: M0.x + x, z: M0.z + z, deg: DEG[i], lv: 2, y: U + 6, from, i, lid: i === 1 || i === 2 ? FELT - 6 : 0, rim: 28 }));
  /* a place on the table as player i sees it: so far to the right, so far from the middle */
  const spot = (i, u, w) => { const [dx, dz] = IN[i]; return { x: M0.x - dz * u - dx * w, z: M0.z + dx * u - dz * w, th: -i * HALF }; };
  const WALL = (i, k, l) => ({ ...spot(i, (k - 8) * 3.2 + 3.9, 25.7), y: FELT + l * THICK, up: 0 }), OWN = (i, j, n) => ({ ...spot(i, (j - (n - 1) / 2) * 3.24 - 2.4, 31.4), y: FELT, up: 2 }), DROP = (i, n) => ({ ...spot(i, (n % 6 - 2.5) * 3.36, 12.2 + 4.55 * Math.min(3, Math.floor(n / 6))), y: FELT, up: 1 }), MELD = (i, n) => ({ ...spot(i, 33.6 - n * 3.3, 32), y: FELT, up: 1 });
  /* where the empty case stands while they play: on the floor between the two who look at us. And how many minutes they still have */
  const ASIDE = { x: -689, z: -1078 }, ON = { x: M0.x + 4, z: M0.z - 2 }, still = Y => { const m = Y.sky.minute, t = CT.yardTurns.list.find(e => e.kind === 'mahjong' && m >= e.from - 1 && m < e.to); return t ? t.to - m : 99; };
  /* the heap: as a sunflower has its seeds, in two layers */
  const HEAP = n => { const low = n < 92, k = low ? n : n - 92, r = (low ? 27 : 18) * Math.sqrt((k + .5) / (low ? 92 : 44)), a = k * 2.39996; return { x: M0.x + Math.cos(a) * r, z: M0.z + Math.sin(a) * r, y: FELT + (low ? 0 : THICK) }; };
  /* and as it is pushed together at the end, so small that the case fits over it: four layers */
  const PILE = n => { const l = Math.floor(n / 34), k = n % 34, r = Math.sqrt((k + .5) / 34) * (1 - .1 * l), a = k * 2.39996 + l; return { x: ON.x + Math.cos(a) * 14 * r, z: ON.z + Math.sin(a) * 8.6 * r, y: FELT + l * THICK }; };
  class Mahjong extends Board {
    constructor(Y) { super(Y, M0.x, FELT, M0.z, 2, 'mjback'); this.wall = []; this.own = [[], [], [], []]; this.pool = [[], [], [], []]; this.meld = [[], [], [], []]; this.hits = 0; }
    tile(n) { return { face: n % 10, x: this.x, y: this.y, z: this.z, th: rand(TAU), up: chance(.3) ? 1 : 0, slot: n, dx: 0, dz: 0 }; }
    /* a tile that is put down somewhere on the table; a mere place on it has no height of its own */
    click(q, v = .5, rate) { const o = q || this; this.Y.sound('tile', o.y === undefined ? { ...o, y: FELT, lv: 2 } : o, { v: v * rand(.8, 1.1), rate: rate || rand(.92, 1.12) }); }
    step(dt) {
      const { Y, phase } = this, l = this.here, all = Y.people.filter(p => p.deed === 'mahjong' && !p.gone); this.move(dt); this.a = damp(this.a, phase === 'rest' ? 0 : 1, 7, dt); if (phase === 'rest' && this.a < .03 && this.list.length) this.list = [];
      /* the case stands on the table as long as nobody plays */ if (!Y.laid('mahbox')) this.box(phase === 'rest' ? ON : ASIDE, phase === 'rest' ? FELT : U);
      this.alone = l.length < 2 ? this.alone + dt : 0; if (phase !== 'rest' && (this.alone > 1.5 || !all.length)) { if (phase !== 'pack') this.go('pack'); if (!all.length && this.alone > 4) { this.box(ON, FELT); this.go('rest'); return; } }
      if (!all.length) this.closed = false;
      if (phase === 'rest') { this.waits = l.length >= 2 ? (this.waits || 0) + dt : 0; /* after a leap in time they are in the middle of it */ if (l.length >= 2 && this.leapt) { this.leapAt = -9; this.middle(); } else if (l.length >= 2 && !this.closed && (l.length >= all.length ? this.waits > 1 : this.waits > 9)) { if (still(Y) > 34) this.go('pour'); else this.closed = true; } return; }
      if (phase === 'pour') { /* one of them lifts the case, the tiles tumble out from under it, and the case goes to the floor */
        const t = this.since, b = Y.things.get('mahbox'); if (!this.begun) { this.begun = true; this.list = []; this.lifter = l.includes(2) ? 2 : l[0]; } this.carry(b, smooth(.35, .8, t), smooth(1.5, 2.15, t));
        if (t > .72 && !this.list.length) { this.list = Array.from({ length: 136 }, (_, n) => this.tile(n)); shuffled(this.list).forEach((q, k) => { q.x = ON.x + rand(-15, 15); q.z = ON.z + rand(-9, 9); q.y = FELT + 21; glide(q, { ...HEAP(q.slot), th: rand(TAU) }, rand(.34, .5), k * .0052, 2); }); Y.sound('tiles', this, { v: .75, rate: 1.12 }); } if (t > 2.3) { if (b) Y.sound('block', b, { v: .3, rate: .7 }); this.go('wash'); }
      }
      else if (phase === 'wash') this.stir(dt);
      else if (phase === 'build') { if (!this.begun) this.build(); if (this.since > this.hits) { this.hits += .13; this.click(null, .22); } if (this.since > 3.9) this.go('deal'); }
      else if (phase === 'deal') { if (!this.begun) this.deal(); if (this.since > this.over) { this.go('play'); this.turn = this.first; this.left = Math.round(clamp((still(Y) - 9) / 3, 5, rand(15, 24))); } }
      else if (phase === 'play') { if (!this.seat[this.turn] || this.since > 14) this.next(); }
      else if (phase === 'won' && this.since > 5.2) this.go(still(Y) > 32 ? 'wash' : 'pack');
      else if (phase === 'pack') { /* everything goes back into the case: the others push the tiles together, and one lifts the case from the floor and over them */
        const b = Y.things.get('mahbox'), t = this.since; if (!this.begun) { this.begun = true; this.closed = true; this.lifter = [2, 1].find(i => l.includes(i)) ?? -1; for (let i = 0; i < 4; i++) this.own[i] = [], this.pool[i] = [], this.meld[i] = []; this.list.forEach(q => { q.held = null; const o = PILE(q.slot), far = Math.hypot(q.x - ON.x, q.z - ON.z); glide(q, { ...o, up: chance(.7) ? 0 : 1, th: rand(TAU) }, rand(.55, .75), .12 + (o.y - FELT) * .045 + (34 - Math.min(34, far)) * .008, 1.4); }); Y.sound('tiles', this, { v: .55, rate: 1 }); }
        this.carry(b, 1 - smooth(1.95, 2.35, t), 1 - smooth(.8, 1.6, t)); if (t > 2.4) { if (b) Y.sound('block', b, { v: .4, rate: .7 }); this.list = []; this.a = 0; this.go('rest'); }
      }
    }
    /* the case on its way between the table and the floor */
    carry(b, up, away) { if (!b) return; b.fly = null; b.x = lerp(ON.x, ASIDE.x, away); b.z = lerp(ON.z, ASIDE.z, away); b.y = lerp(FELT + 25 * up, U, away * away) + 7 * Math.sin(Math.PI * away); }
    box(o, y) { this.Y.put('mahbox', 'case', o.x, y, o.z, { lv: 2, now: true }); }
    /* eight hands go round over the heap and take along what lies under them */
    stir(dt) {
      if (!this.begun) { this.begun = true; this.hits = 0; for (let i = 0; i < 4; i++) this.own[i] = [], this.pool[i] = [], this.meld[i] = []; this.wall = []; for (const q of this.list) { q.held = null; if (Math.abs(q.x - HEAP(q.slot).x) + Math.abs(q.z - HEAP(q.slot).z) > 9 || q.up === 2) glide(q, { ...HEAP(q.slot), up: chance(.7) ? 0 : 1, th: q.th + rand(-1, 1) }, rand(.5, .9), rand(.3), 2.6); } }
      const l = []; for (const i of this.here) { const p = this.seat[i]; for (const H of p.hands) { if (H.k < .6 || Math.abs(H.y - FELT) > 12) { H.was = null; continue; } const w = H.was ||= [H.x, H.z], vx = (H.x - w[0]) / Math.max(dt, .001), vz = (H.z - w[1]) / Math.max(dt, .001); w[0] = H.x; w[1] = H.z; if (Math.hypot(vx, vz) < 160) l.push([H.x, H.z, vx, vz]); } }
      for (const q of this.list) { if (q.fly) continue; let ax = 0, az = 0; for (const [x, z, vx, vz] of l) { const dx = q.x - x, dz = q.z - z, w = Math.exp(-(dx * dx + dz * dz) / 95); ax += vx * w; az += vz * w; q.th += (dx * vz - dz * vx) * w * dt * .012; } const h = HEAP(q.slot); q.dx = damp(q.dx, ax * .8 + (h.x - q.x) * 1.5, 14, dt); q.dz = damp(q.dz, az * .8 + (h.z - q.z) * 1.5, 14, dt); q.x += q.dx * dt; q.z += q.dz * dt; const r = Math.hypot(q.x - this.x, q.z - this.z); if (r > 31) { q.x = this.x + (q.x - this.x) * 31 / r; q.z = this.z + (q.z - this.z) * 31 / r; } q.y = damp(q.y, h.y, 8, dt); /* now and then one turns over */ if (chance(dt * .1) && Math.abs(q.dx) + Math.abs(q.dz) > 12) glide(q, { up: q.up ? 0 : 1 }, .3, 0, 2.2); }
      if (this.since > this.hits) { this.hits += rand(1, 1.25); this.Y.sound('tiles', this, { v: l.length ? .55 : .2, rate: rand(.92, 1.08) }); } if (this.since > 5.4) this.go('build');
    }
    /* everybody builds the wall before them, out of what lies nearest */
    build() {
      this.begun = true; this.hits = .2; const free = new Set(this.list), side_ = [0, 1, 2, 3].map(() => []); for (let n = 0; n < 34; n++) for (let i = 0; i < 4; i++) { const [dx, dz] = IN[i]; let best = null, far = -1e9; for (const q of free) { const d = -(q.x - this.x) * dx - (q.z - this.z) * dz; if (d > far) { far = d; best = q; } } free.delete(best); side_[i].push(best); }
      side_.forEach((l, i) => { const [dx, dz] = IN[i], u = q => -(q.x - this.x) * dz + (q.z - this.z) * dx; l.sort((a, b) => u(a) - u(b)); l.forEach((q, n) => { const k = n >> 1, high = n & 1; glide(q, WALL(i, k, high), .46, .1 + Math.abs(k - 8) * .11 + high * 1.5, 3 + 3 * high); q.home = [i, k, high]; }); });
    }
    /* the order in which they are taken: round the table, from the right end of each wall to its left, the upper one first */
    row(from) { this.wall = [...this.list].sort((a, b) => { const s = q => ((from - q.home[0] + 4) % 4) * 100 + (16 - q.home[1]) * 2 + (1 - q.home[2]); return s(b) - s(a); }); }
    deal(now) {
      this.begun = true; const l = this.here; this.first = l.includes(this.winner) ? this.winner : pick(l); this.row((this.first + 1) % 4); this.grabs = []; let t = .3; const o = [0, 1, 2, 3].map(k => (this.first + k) % 4).filter(i => l.includes(i));
      for (let r = 0; r < 4; r++) for (const i of o) { const q = r < 3 ? [0, 1, 2, 3].map(() => this.wall.pop()) : [this.wall.pop()]; if (!now) { this.grabs.push({ i, t, x: q[0].x, z: q[0].z, n: r }); for (const e of q) { const T = t + .34; glide(e, OWN(i, this.own[i].length, 13), .4, T, 5); this.own[i].push(e); } } else this.own[i].push(...q); t += .27; }
      this.over = t + .9; for (const i of o) if (now) this.tidy(i, 0); else this.later(this.over - .5, () => this.tidy(i, .3));
    }
    later(s, f) { (this.due ||= []).push({ at: this.t + s, f }); }
    move(dt) { if (this.due) { const l = this.due.filter(d => d.at <= this.t); if (l.length) { this.due = this.due.filter(d => d.at > this.t); for (const d of l) d.f(); } } return super.move(dt); }
    /* one's own tiles stand in a row and in order */
    tidy(i, T = .3) { const l = this.own[i] = this.own[i].filter(q => !q.held).sort((a, b) => a.face - b.face); l.forEach((q, j) => { const o = OWN(i, j, l.length); if (T) glide(q, o, T, 0, .6); else Object.assign(q, o, { fly: null }); }); }
    /* a table in the middle of a game, for whoever comes along then */
    middle() { this.box(ASIDE, U); this.go('play'); this.a = 1; this.due = null; for (let i = 0; i < 4; i++) this.own[i] = [], this.pool[i] = [], this.meld[i] = []; this.list = Array.from({ length: 136 }, (_, n) => this.tile(n)); shuffled(this.list).forEach((q, n) => { q.home = [n >> 5 > 3 ? n % 4 : Math.floor(n / 34), (n % 34) >> 1, n & 1]; Object.assign(q, WALL(...q.home)); }); this.deal(true); this.begun = false; const l = this.here, n = Math.round(rand(3, 9)); for (let k = 0; k < n * l.length; k++) { const i = l[k % l.length], q = this.wall.pop(); Object.assign(q, DROP(i, this.pool[i].length)); q.th += rand(-.07, .07); this.pool[i].push(q); } this.turn = pick(l); this.left = Math.round(clamp((still(this.Y) - 9) / 3, 5, rand(9, 22))); }
    join(p, i) { this.seat[i] = p; if (p.now) this.leapAt = this.Y.t; }
    leave(p, i) { if (this.seat[i] !== p) return; delete this.seat[i]; for (const q of this.list) if (q.held === p) glide(q, { ...DROP(i, this.pool[i].length), y: FELT }, .3); if (this.busy === p) this.busy = null; }
    paint(pen) {
      for (const q of this.sorted(q => 0)) {
        const c = Math.cos(q.th), s = Math.sin(q.th), e = [0, 1, 2].map(k => X[k] * c + Z[k] * s), g = [0, 1, 2].map(k => X[k] * s - Z[k] * c), neg = v => [-v[0], -v[1], -v[2]], m = at_(q.x, q.y, q.z), put = (v, k, w, h) => [0, 1, 2].map(n => m[n] + v[n] * k + RISE[n] * h);
        /* which of its four sides we see: those that look towards us */ const gn = NX * s - NZ * c, en = NX * c + NZ * s;
        if (q.up === 2) { /* it stands, and its face looks at its player */ const f = neg(g); side(pen, 'mjside', put(e, en > 0 ? WIDE / 2 : -WIDE / 2, 0, LONG / 2), f, RISE, 1.02, LONG / 3.4); if (gn < 0) side(pen, 'mj' + q.face, put(f, THICK / 2, 0, LONG / 2), e, RISE); else side(pen, 'mjback', put(g, THICK / 2, 0, LONG / 2), neg(e), RISE); side(pen, 'mjlong', put(e, 0, 0, LONG), neg(e), f, 1, THICK / 2.66); }
        else { const v = q.up ? RISE : SINK, a = en > 0 ? 1 : -1, b = gn > 0 ? 1 : -1; side(pen, 'mjlong', put(e, a * WIDE / 2, 0, THICK / 2), a > 0 ? neg(g) : g, v, LONG / WIDE, THICK / 2.66); side(pen, 'mjlong', put(g, b * LONG / 2, 0, THICK / 2), b > 0 ? neg(e) : e, v, 1, THICK / 2.66); side(pen, q.up ? 'mj' + q.face : 'mjback', put(e, 0, 0, THICK), e, g); }
      }
    }
  }

  /* what lies in the middle, where all of them look */
  const EYES = { x: M0.x, y: FELT, z: M0.z };
  A.mahjong = function* (p, Y, i) {
    const M = Y.mahjong, o = CHAIR[i], base = table(p); yield* p.sit(o, base); M.join(p, i); p.done = () => { M.leave(p, i); }; const calm = () => { p.palm = null; p.both(front(p, 24, -23, 13), front(p, 24, -23, -13), 8); p.bow = 4; p.stoop = 0; }, over = (q, v = 10, h = 7) => { const k = hand(p, q.x, q.z), far = Math.hypot(q.x - p.x, q.z - p.z); p.stoop = clamp((far - 40) * .5, 0, 15); p.lurch = clamp(((q.x - p.x) * Math.sin(p.h) - (q.z - p.z) * Math.cos(p.h)) * -.12, -5, 5) * -1; p.hand(k, [q.x, FELT + h, q.z], v); return k; };
    /* both hands at the ends of the case, or only the one that is nearer to where it stands on the floor */
    const lift = both => { const b = Y.things.get('mahbox'), e = Math.cos(p.h), f = Math.sin(p.h); if (b) for (const k of [0, 1]) { const s = (k ? -1 : 1) * p.doll.side * 19; p.hand(k, !both && k !== hand(p, ASIDE.x, ASIDE.z) ? front(p, 22, -22, (k ? -1 : 1) * 12) : [b.x + f * s - e * 5, b.y + 6, b.z - e * s - f * 5], 13); } };
    calm(); const others = () => M.here.filter(k => k !== i).map(k => M.seat[k]);
    for (;;) {
      p.gaze = EYES; const { phase } = M;
      if (phase === 'rest') { /* the others are still on their way; or it is over for today */ if (M.closed) { yield* p.wait(rand(.3, 1.2)); if (Y.t > (M.told || 0) + 6 && chance(.4)) { M.told = Y.t; M.utter(p, ['今天就到这儿吧', '明天接着打', '坐久了，活动活动', '下回再战！'], 1.5); } else if (chance(.3)) yield* CT.yardManners.stretch(p, Y); else glance(p, pick(others()), 1.3); } else if (M.here.length === 3 && Y.t > (M.told || 0) + 9 && chance(.5)) { M.told = Y.t; M.utter(p, ['三缺一，快来呀！', '就差一个人啦'], 1.5); } else if (M.here.length < 3 && Y.t > (M.told || 0) + 9 && chance(.3)) { M.told = Y.t; M.utter(p, ['来来来，打麻将啦', '谁来凑一桌？'], 1.5); } yield* p.wait(rand(.4, 1)); }
      else if (phase === 'pour') { if (chance(.4)) M.utter(p, ['来，开局！', '今天手气肯定好'], 1.3); if (M.lifter === i) { p.palm = ['hold', 'hold']; while (M.phase === 'pour') { const t = M.since; lift(t < 1.85); p.stoop = 9 * smooth(0, .4, t) - 5 * smooth(.4, .9, t); yield; } calm(); } else while (M.phase === 'pour') yield; }
      else if (phase === 'pack') {
        if (M.lifter === i) { p.palm = ['hold', 'hold']; while (M.phase === 'pack') { const t = M.since; if (t > .25) lift(t > 1.05); p.stoop = 4 + 5 * smooth(1.7, 2.2, t); yield; } }
        else { p.palm = ['flat', 'flat']; while (M.phase === 'pack') { const t = M.since, e = smooth(.05, .95, t); if (t < 1.25) { for (const k of [0, 1]) { const q = spot(i, (k ? -1 : 1) * p.doll.side * lerp(15, 9, e), lerp(29, 14, e)); p.hand(k, [q.x, FELT + 6.4, q.z], 14); } p.stoop = 4 + 9 * e; p.bow = 6; } else calm(); yield; } }
        calm();
      }
      else if (phase === 'wash') { /* round and round, each hand its own way */
        const a0 = rand(TAU), v = rand(4.2, 5.4), w = rand(.85, 1.15); p.palm = ['flat', 'flat']; p.gaze = EYES; if (chance(.25)) M.utter(p, ['洗牌洗牌～', '哗啦哗啦', '再来一圈！', '这回该我赢了'], 1.3); const c = [0, 1].map(k => (k ? -1 : 1) * p.doll.side);
        while (M.phase === 'wash') { const t = M.since; for (const k of [0, 1]) { const a = a0 + (c[k] > 0 ? 1 : -1) * t * v * w, q = spot(i, c[k] * 9.5 + Math.cos(a) * 7.5, 14 + Math.sin(a) * 6.5 - 3 * Math.sin(t * .9 + a0)); p.hand(k, [q.x, FELT + 6.4, q.z], 15); } p.stoop = 10 + 1.6 * Math.sin(t * v * w); p.lurch = 1.8 * Math.sin(t * v * w * .5); p.bow = 5; yield; } p.lurch = 0; calm(); }
      else if (phase === 'build') { /* the hands go along the wall, from the middle to its ends, and once more for the upper row */ const c = p.doll.side; p.palm = ['flat', 'flat']; while (M.phase === 'build') { const t = M.since, e = clamp((t % 1.75) / 1.45), u = 5 + 21 * e; for (const k of [0, 1]) { const q = spot(i, (k ? -1 : 1) * c * u, 27); p.hand(k, [q.x, FELT + 6 + (t > 1.75 ? 2.4 : 0), q.z], 13); } p.stoop = 6; p.bow = 7; yield; } calm(); }
      else if (phase === 'deal') { /* four at a time are fetched from the wall */ while (M.phase === 'deal') { const g = M.grabs?.find(g => g.i === i && !g.done && M.since > g.t - .28); if (!g) { yield; continue; } g.done = true; const k = over(g, 11, 8); palm(p, k, 'hold'); yield* p.wait(.5); const r = spot(i, -14 + g.n * 9, 31); p.hand(k, [r.x, FELT + 9, r.z], 11); p.stoop = 3; yield* p.wait(.4); M.click(r, .3); p.palm = null; if (g.n === 3) calm(); } p.lurch = 0; calm(); }
      else if (phase === 'won') yield* (M.winner === i ? won(p, Y, M) : lost(p, Y, M));
      else if (M.turn === i && M.phase === 'play') yield* turn(p, Y, M, i, over, calm);
      else { /* one waits, looks through one's own tiles, and at what the others do */
        const w = rand(1), next = M.seat[M.turn]; if (w < .16) { const l = M.own[i], q = l[Math.floor(rand(l.length))]; if (q) { const k = over(q, 9, 8); yield* p.wait(.45); if (chance(.5) && M.turn !== i && M.phase === 'play') { M.click(q, .2); const h = q.y; if (!q.fly && !q.held) glide(q, {}, .4, 0, 1.6); } yield* p.wait(.3); calm(); } } else if (w < .24) { M.utter(p, ['快点儿呀', '我就差一张啦', '嗯……', '这牌真臭', '今天手气不错'], 1.3); yield* p.wait(1); } else if (w < .3) yield* laugh(p, Y, .8), calm(); else if (w < .42 && next) { glance(p, next, 1.3); yield* p.wait(rand(.8, 1.4)); } else { const n = rand(.4, 1.1); yield* some(p, n, () => M.turn === i || M.phase !== 'play', t => { p.bow = 4 + Math.sin(t * 2) * 1.5; }); }
      }
    }
  };
  /* A turn: a tile from the wall, a look at one's own, and one of them goes to the middle. */
  const turn = function* (p, Y, M, i, over, calm) {
    const own = M.own[i], ends = () => M.phase !== 'play' || M.turn !== i; M.busy = p; M.since = 0; let got = null;
    /* what the one before has put down is just what one needs */ const last = M.last, take = last && last.by_ !== i && !M.meld[i].length && own.length === 13 && chance(.12) ? last : null;
    if (take) { p.say(chance(.8) ? '碰！' : '吃！', 1); const k = over(take, 13); yield* p.wait(.4); if (ends()) return; M.click(take, .5); const pool = M.pool[take.by_]; pool.splice(pool.indexOf(take), 1); const two = own.slice(0, 11).map((q, j) => [q, own[j + 1]]).find(([a, b]) => a.face === b.face) || own.slice(3, 5), l = [two[0], take, two[1]]; for (const q of two) { own.splice(own.indexOf(q), 1); q.face = take.face; } l.forEach((q, n) => { glide(q, MELD(i, n), .45, .1 + n * .12, 4); M.meld[i].push(q); }); const m = MELD(i, 1); p.hand(hand(p, m.x, m.z), [m.x, FELT + 7, m.z], 10); yield* p.wait(.6); M.click(m, .6); M.last = null; M.tidy(i); }
    else if (M.wall.length) { const q = M.wall.at(-1), k = over(q, 12); palm(p, k, 'hold'); yield* p.wait(.4); if (ends()) return; M.wall.pop(); grab(q, p, k, 5.5); M.click(q, .24, 1.2); const r = spot(i, (own.length / 2 + 1.1) * 3.24 - 2.4, 31.4); p.stoop = 4; p.lurch = 0; p.hand(hand(p, r.x, r.z) === k ? k : k, [r.x, FELT + 10, r.z], 11); yield* p.wait(.38); got = q; own.push(q); glide(q, { ...r, y: FELT, up: 2 }, .16, 0, .4); M.click(r, .3); p.palm = null; }
    /* he thinks it over */ calm(); p.bow = 8; if (got && !--M.left || M.left < 0 && got) { yield* p.wait(rand(.6, 1.1)); if (ends()) return; M.winner = i; M.how = got; M.go('won'); return; }
    const think = t => { p.bow = 8 + Math.sin(t * 2.2) * 1.5; p.tilt = Math.sin(t * 1.4) * 2.5; }; if (!(yield* some(p, rand(.35, chance(.22) ? 2.6 : 1.1), ends, think))) return; if (chance(.1)) { M.utter(p, ['让我想想……', '打哪张好呢', '哎呀，难办'], 1.2); if (!(yield* some(p, rand(1, 1.6), ends, think))) return; }
    const q = got && chance(.3) ? got : own[Math.floor(rand(own.length))]; if (!q) { M.next(); return; } const k = over(q, 11, 8); palm(p, k, 'hold'); yield* p.wait(.32); if (ends()) return; own.splice(own.indexOf(q), 1); grab(q, p, k, 5); q.up = 2; const d = DROP(i, M.pool[i].length); over(d, 11, 7); yield* p.wait(.4); q.held = null; glide(q, { ...d, th: d.th + rand(-.08, .08) }, .13, 0, .2); M.pool[i].push(q); q.by_ = i; M.last = q; M.click(d, .75); palm(p, k, 'flat'); if (chance(.38)) p.say(NAMES[q.face] + pick(['', '！', '～']), .9); M.tidy(i); M.next(); yield* p.wait(.16); p.lurch = 0; p.tilt = 0; calm();
  };
  const won = function* (p, Y, M) {
    const i = M.winner; M.utter(p, ['胡啦！', '自摸！', '哈哈，胡了！'], 1.8); const c = p.doll.side; p.palm = ['flat', 'flat']; const a = spot(i, 14 * c, 33), b = spot(i, -14 * c, 33); p.both([a.x, FELT + 7, a.z], [b.x, FELT + 7, b.z], 13); p.stoop = 6; yield* p.wait(.3); M.own[i].sort((q, r) => q.face - r.face).forEach((q, j, l) => glide(q, { ...OWN(i, j, l.length), up: 1 }, .24, j * .025, 1)); M.click(a, .8, .9); M.click(b, .6, 1.05); yield* p.wait(.5); p.stoop = 0; p.palm = null; yield* cheer(p, Y); while (M.phase === 'won') yield* laugh(p, Y, .8);
  };
  const lost = function* (p, Y, M) {
    const w = M.seat[M.winner]; if (w) p.gaze = w.eye; yield* p.wait(rand(.3, .9)); const k = rand(1); if (k < .4) { M.utter(p, ['哎呀，又是你', '差一点点！', '手气真好呀', '不算不算～', '我都听牌了呀'], 1.6); p.palm = ['open', 'open']; p.both(front(p, 19, -17, 17), front(p, 19, -17, -17), 9); yield* some(p, 1.3, null, t => { p.tilt = Math.sin(t * 6) * 4; p.bow = -4; }); } else if (k < .75) yield* cheer(p, Y); else yield* laugh(p, Y); p.tilt = p.bow = 0; p.palm = null; p.gaze = EYES;
    /* everybody pushes their own tiles over, to the middle */ while (M.phase === 'won') { if (M.since > 3.4 && !p.pushed) { p.pushed = true; const i = M.here.find(n => M.seat[n] === p), c = p.doll.side; if (i !== undefined) { M.own[i].forEach((q, j) => glide(q, { up: chance(.5) ? 1 : 0, ...spot(i, (j - 6) * 3.1, 20 + rand(-3, 3)), y: FELT, th: rand(TAU) }, .5, .15 + rand(.15), 2)); p.palm = ['flat', 'flat']; const a = spot(i, 12 * c, 24), b = spot(i, -12 * c, 24); p.both([a.x, FELT + 7, a.z], [b.x, FELT + 7, b.z], 9); p.stoop = 8; Y.sound('tiles', M, { v: .3, rate: 1.15 }); } } yield; } p.pushed = false; p.stoop = 0;
  };
  spots.mahjong = ({ a }) => CHAIR[a];

  /* ---------- cards ---------- */
  const HEART = { x: -473.7, z: -129.7 }, CARD = ['红桃 A', '黑桃 7', '国王', '王后', '骑士', '方块 9', '小丑'], SIX = 6, GAP = .11, MESS = /^(pot|fish|veg|balls|rag|pile|rice\d|soup\d)$/;
  /* where the cards of a player are put when they are dealt, and where the stock stands before the one who deals */
  const before = (seat, r) => { const o = SEAT[seat], a = Math.atan2(HEART.z - o.z, HEART.x - o.x); return { x: o.x + Math.cos(a) * r, z: o.z + Math.sin(a) * r, th: Math.atan2(Math.cos(a), -Math.sin(a)) }; };
  class Cards extends Board {
    constructor(Y) { super(Y, HEART.x, TOP, HEART.z, 1, 'cardback'); this.fan = {}; this.heap = []; this.stock = []; this.dealer = null; }
    order(l) { l.forEach((q, n) => { q.y = TOP + .3 + n * GAP; }); }
    step(dt) {
      const { Y, phase } = this, l = this.here, all = Y.people.filter(p => p.deed === 'cards' && !p.gone); this.move(dt); this.a = damp(this.a, phase === 'rest' ? 0 : 1, 8, dt); if (phase === 'rest' && this.a < .03) this.list = []; this.alone = l.length < 2 ? this.alone + dt : 0; /* the vase stays away as long as they want to play */ this.busy_ = phase !== 'rest' || all.length > 1;
      if (phase !== 'rest' && (this.alone > 1 || !all.length)) { this.go('rest'); this.fan = {}; return; }
      if (phase === 'rest') { this.waits = l.length >= 2 ? (this.waits || 0) + dt : 0; if (l.length < 2) return; const leap = this.leapt; /* first the dishes go, and whoever wipes the table */ if (!leap && [...Y.things.values()].some(t => !t.off && MESS.test(t.key) && t.x > -550 && t.x < -380 && t.z > -190 && t.z < -60)) { this.waits = 0; return; } if (!leap && (l.length < all.length ? this.waits < 5 : this.waits < .5)) return; this.leapAt = -9; this.list = Array.from({ length: 3 * SIX + 9 }, (_, n) => ({ face: n % 7, x: 0, y: 0, z: 0, th: 0, up: 0 })); this.dealer = l.includes(2) ? 2 : l[0]; this.gathered(); if (leap) { this.give(true); const n = Math.round(rand(3, 8)); for (let k = 0; k < n; k++) { const q = this.stock.pop(); if (!q) break; Object.assign(q, { x: HEART.x + rand(-7, 7), z: HEART.z + rand(-6, 6), th: rand(-1, 1), up: 1 }); this.heap.push(q); } this.order(this.heap); this.go('play'); this.turn = pick(l); } else this.go('shuffle'); }
      else if (phase === 'gather') { if (!this.begun) { this.begun = true; const d = before(this.dealer, 33); this.list.forEach((q, n) => glide(q, { x: d.x + rand(-.5, .5), z: d.z + rand(-.5, .5), th: d.th + rand(-.05, .05), up: 0, y: TOP + .3 + n * GAP }, .5, rand(.35), 2)); this.heap = []; this.fan = {}; } if (this.since > 1.1) this.go('shuffle'); }
      else if (phase === 'shuffle') { /* two halves run into one another, three times */ if (!this.begun) { this.begun = true; this.gathered(true); this.cuts = 0; } const n = Math.floor(this.since / 1.05); if (n < 3 && n >= this.cuts) { this.cuts = n + 1; const d = before(this.dealer, 33), ex = Math.cos(d.th), ez = Math.sin(d.th), l_ = shuffled(this.list); this.stock = l_; l_.forEach((q, k) => { const s = k < l_.length / 2 ? -1 : 1, m = k % Math.ceil(l_.length / 2); glide(q, { x: d.x + ex * 4.4 * s, z: d.z + ez * 4.4 * s, y: TOP + .3 + m * GAP, th: d.th + s * .12 }, .22, 0, .5); }); this.later = { at: this.t + .42, l: l_, d }; } if (this.later && this.t > this.later.at) { const { l: l_, d } = this.later; this.later = null; Y.sound('page', this, { v: .5, rate: 1.9 }); Y.sound('crisp', this, { v: .22, rate: 1.7, delay: .05 }); l_.forEach((q, k) => glide(q, { x: d.x, z: d.z, y: TOP + .3 + k * GAP, th: d.th }, .3, k * .008, 1.6)); } if (this.since > 3.3) this.go('deal'); }
      else if (phase === 'deal') { if (!this.begun) this.give(false); if (this.since > this.over) { this.go('play'); this.turn = this.dealer; this.next(); } }
      else if (phase === 'play') { if (!this.seat[this.turn] || !(this.fan[this.turn] || []).length || this.since > 9) this.next(); if (!l.some(i => (this.fan[i] || []).length)) this.go('gather'); }
      else if (phase === 'won' && this.since > 3.6) { this.dealer = pick(l.filter(i => i !== this.winner)) ?? l[0]; this.go('gather'); }
    }
    gathered(keep) { const d = before(this.dealer, 33); this.stock = keep && this.stock.length === this.list.length ? this.stock : shuffled(this.list); this.stock.forEach((q, n) => { if (!keep) Object.assign(q, { x: d.x, z: d.z, th: d.th, up: 0, fly: null, held: null }); q.y = TOP + .3 + n * GAP; q.gone = false; }); this.heap = []; }
    give(now) { this.begun = true; this.fan = {}; const l = this.here; for (const i of l) this.fan[i] = []; let t = .2; for (let r = 0; r < SIX; r++) for (const i of l) { const q = this.stock.pop(), d = before(i, 42); if (!q) break; this.fan[i].push(q); if (now) q.gone = true; else glide(q, { x: d.x + rand(-2, 2), z: d.z + rand(-2, 2), th: d.th + rand(-.25, .25), y: TOP + .3 + r * GAP, up: 0 }, .26, t, 2.5); if (!now) this.Y.sound('page', this, { v: .2, rate: rand(2, 2.3), delay: t }); t += .13; } this.over = t + .6; /* what is left lies beside the heap */ const d = before(this.dealer, 33); this.stock.forEach((q, n) => glide(q, { x: d.x + 13 * Math.cos(d.th), z: d.z + 13 * Math.sin(d.th), y: TOP + .3 + n * GAP, th: d.th + .2 }, now ? .01 : .3, now ? 0 : t, 1)); }
    join(p, i) { this.seat[i] = p; if (p.now) this.leapAt = this.Y.t; }
    leave(p, i) { if (this.seat[i] !== p) return; delete this.seat[i]; for (const q of this.fan[i] || []) { q.gone = false; const d = before(i, 40); Object.assign(q, { x: d.x, z: d.z, y: TOP + .4, th: d.th, up: 0 }); } delete this.fan[i]; }
    paint(pen) { this.list.sort((a, b) => a.y - b.y); for (const q of this.list) { if (q.gone) continue; const c = Math.cos(q.th), s = Math.sin(q.th); side(pen, q.up ? 'card' + q.face : 'cardback', at_(q.x, q.y, q.z), [0, 1, 2].map(k => X[k] * c + Z[k] * s), [0, 1, 2].map(k => X[k] * s - Z[k] * c)); } }
  }
  A.cards = function* (p, Y, i) {
    const G = Y.cards, o = SEAT[i], base = held(table(p), { nw: 1, nf: 20, nu: -26, ns: 11, fw: 1, ff: 20, fu: -24, fs: -9 }); yield* p.sit(o, base); G.join(p, i); p.done = () => { G.leave(p, i); p.hold = {}; }; let shown = -1; const heart = { x: HEART.x, y: TOP, z: HEART.z };
    /* as many as there are, spread out in one hand */ const fan = () => { const l = (G.fan[i] || []).filter(q => q.gone); if (l.length === shown && p.hold[1]) return; shown = l.length; if (!l.length) { delete p.hold[1]; p.hand(1); if (p.palm) p.palm = [p.palm[0], null]; return; } p.hold = { ...p.hold, 1: { id: 'card', slab: { front: 'card0', back: 'cardback' }, faces: l.map(q => 'card' + q.face), fan: l.length, up: 14, size: .95, grip: -1 } }; p.hand(1, front(p, 19, -17, -7), 9); palm(p, 1, 'hold'); };
    const rest_ = () => { p.stoop = p.lurch = p.tilt = 0; p.bow = 5; p.hand(0); palm(p, 0, null); };
    for (;;) {
      p.gaze = heart; const { phase } = G; if (phase === 'play' || phase === 'won') fan(); else if (p.hold[1]) { p.hold = {}; shown = -1; p.both(); p.palm = null; }
      if (phase === 'rest') { if (chance(.12)) G.utter(p, ['来，打牌打牌', '谁来一局？'], 1.4); yield* p.wait(rand(.5, 1)); }
      else if (phase === 'gather' || phase === 'shuffle') { if (G.dealer === i) { const c = p.doll.side; if (phase === 'shuffle' && chance(.4)) G.utter(p, ['我来洗牌', '洗好咯，发牌～'], 1.3); while (G.phase === 'gather' || G.phase === 'shuffle') { const d = before(i, 33), wide = G.phase === 'gather' ? 13 - 6 * clamp(G.since) : 6.5 + 1.6 * Math.cos(G.since * TAU / 1.05), ex = Math.cos(d.th), ez = Math.sin(d.th), k0 = hand(p, d.x + ex * 9, d.z + ez * 9); for (const k of [0, 1]) { const s = k === k0 ? 1 : -1; p.hand(k, [d.x + ex * wide * s, TOP + 7 + (G.phase === 'shuffle' ? 1.2 * Math.sin(G.since * TAU / 1.05) : 0), d.z + ez * wide * s], 14); } p.palm = ['flat', 'flat']; p.stoop = 5; p.bow = 8; yield; } p.palm = null; p.stoop = 0; p.both(); } else { yield* p.wait(rand(.4, .9)); if (chance(.3)) G.utter(p, ['再来再来！', '这回我可要赢了', '洗匀一点哦'], 1.3); } }
      else if (phase === 'deal') { if (G.dealer === i) { const d = before(i, 33); while (G.phase === 'deal') { const t = Math.max(0, G.since - .2), n = Math.floor(t / .13), l = G.here, u = t / .13 % 1, e = before(l[n % l.length] ?? i, 42), k = hand(p, HEART.x, HEART.z), r = n < l.length * SIX ? .3 * Math.sin(Math.PI * u) : 0; p.hand(k, [lerp(d.x, e.x, r), TOP + 7.5, lerp(d.z, e.z, r)], 20); palm(p, k, 'hold'); p.bow = 6; yield; } p.palm = null; p.both(); } else while (G.phase === 'deal') yield; /* everybody takes up what lies before them */ const d = before(i, 42); p.stoop = 5; p.both([d.x + 4 * Math.cos(d.th), TOP + 5, d.z + 4 * Math.sin(d.th)], [d.x - 4 * Math.cos(d.th), TOP + 5, d.z - 4 * Math.sin(d.th)], 11); yield* p.wait(.4); for (const q of G.fan[i] || []) q.gone = true; Y.sound('page', p, { v: .4, rate: 1.5 }); p.stoop = 0; p.both(); shown = -1; fan(); yield* p.wait(.5); /* they are put in order */ for (let n = 0, m = 1 + rand(3) | 0; n < m; n++) { p.hand(0, front(p, 20, -11, -3 + rand(-3, 3)), 10); yield* p.wait(.3); Y.sound('page', p, { v: .15, rate: 2.2 }); } rest_(); }
      else if (phase === 'won') yield* (G.winner === i ? cheer(p, Y) : chance(.5) ? laugh(p, Y, .8) : (function* () { G.utter(p, ['哎呀，就差一张', '再来一局！', '你偷看我的牌啦？', '厉害厉害'], 1.5); yield* some(p, 1.3, null, t => { p.tilt = Math.sin(t * 6) * 4; }); p.tilt = 0; })());
      else if (G.turn === i && (G.fan[i] || []).length) {
        /* which one? The hand goes along the cards, takes one, and throws it on the heap */ G.since = 0; p.gaze = null; p.bow = 9; for (let n = 0, m = 1 + rand(2.4) | 0; n < m; n++) { p.hand(0, front(p, 21, -10, -4 + rand(-4, 4)), 10); yield* p.wait(rand(.25, .6)); if (chance(.12)) G.utter(p, ['嗯……', '出哪张呢', '管不管呢'], 1.1); } if (G.phase !== 'play' || G.turn !== i) continue; const l = G.fan[i], q = l.splice(Math.floor(rand(l.length)), 1)[0]; if (!q) { G.next(); continue; } Y.sound('page', p, { v: .24, rate: 2 }); p.hold = { ...p.hold, 0: { id: 'card', slab: { front: 'card' + q.face, back: 'cardback' }, up: 12, grip: 2.6, thick: .15 } }; const mine = p.hold[0]; palm(p, 0, 'hold'); fan(); p.hand(0, front(p, 20, -4, 6), 11); yield* p.wait(.22);
        const r = Math.min(57, Math.hypot(HEART.x - p.x, HEART.z - p.z) - 9), a = Math.atan2(HEART.z - p.z, HEART.x - p.x), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, bang = l.length < 2 || chance(.3); p.gaze = heart; p.bow = 4; p.stoop = 12; p.hand(0, [x, TOP + 7, z], bang ? 17 : 12); /* it lies flatter the nearer it comes */ { const T = bang ? .26 : .34; yield* some(p, T, null, t => { mine.up = 12 + 70 * smooth(0, T * .7, t); }); } if (p.hold[0]) p.hold = p.hold[1] ? { 1: p.hold[1] } : {}; G.heap = G.heap.filter(e => !e.gone); Object.assign(q, { gone: false, x, y: TOP + 3, z, th: before(i, 1).th, up: 1, held: null }); G.heap.push(q); const d = { x: HEART.x + rand(-6.5, 6.5), z: HEART.z + rand(-5.5, 5.5), th: before(i, 1).th + rand(-.6, .6), y: TOP + .3 + G.heap.length * GAP, up: 1 }; glide(q, d, .2, 0, .6); palm(p, 0, 'flat'); Y.sound('page', p, { v: .5, rate: rand(1.5, 1.8) }); if (bang) Y.sound('pat', d.lv ? d : { ...d, lv: 1 }, { v: .4, rate: 1.05 });
        if (l.length === 1) p.say('就剩一张啦！', 1.3); else if (chance(.4)) G.utter(p, [CARD[q.face] + '！', '管上！', '嘿嘿', '看我的', '小意思'], 1); yield* p.wait(.2); if (!l.length) { G.winner = i; G.go('won'); G.utter(p, ['我赢啦！', '出完啦！'], 1.6); } else G.next(); rest_();
      } else { const w = rand(1), o_ = G.seat[G.turn]; if (w < .12) yield* laugh(p, Y, .8); else if (w < .24) { G.utter(p, ['要不起', '快出呀', '我看看……', '哎呀'], 1.1); yield* p.wait(.8); } else if (w < .4 && o_) { glance(p, o_, 1.2); yield* p.wait(1); } else yield* some(p, rand(.4, 1.1), () => G.turn === i || G.phase !== 'play', t => { p.bow = 5 + Math.sin(t * 2) * 1.5; }); }
      yield;
    }
  };

  CT.yardBoards = {
    CHAIR, M0,
    /* the low table with its four cushions stands upstairs for good */
    lay(Y) { Y.mahjong = new Mahjong(Y); Y.cards = new Cards(Y); if (!this.stands) { this.stands = true; MAP.stand(M0.x, M0.z, 2, 88); } Y.put('mahtable', 'mahtable', M0.x, U, M0.z, { now: true, lv: 2 }); CHAIR.forEach((o, i) => Y.put('mahcush' + i, 'mahcush' + i % 2, o.x, U, o.z, { now: true, lv: 2 })); },
    step(Y, dt) { Y.mahjong.step(dt); Y.cards.step(dt); },
    draw(Y, O, add, meets) { Y.mahjong?.draw(O, add, meets); Y.cards?.draw(O, add, meets); },
  };
}

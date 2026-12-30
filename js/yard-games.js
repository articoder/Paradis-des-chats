/* What is on the screen of the television when somebody plays on the console, and in the evening when all of them watch together:
   a race of four kittens in a box, a pumpkin, a fish and a teacup; tennis; and the same race as a cartoon, in which a good deal
   goes wrong; and the news with the weather of tomorrow. Each of these is a small world that goes on moment by moment. The people before the screen look at the same numbers
   (yard-shows.js): that is why they lean into the curves, swing when the ball is there, and laugh when somebody is upside down.
   How a picture is laid on the glass stands in yard-glass.js; `paint` only says what goes where: u from left to right, v from top to bottom. */
{
  const { TAU, clamp, lerp, smooth, damp, rand, pick, chance } = CT, V0 = .475;
  /* the four drivers and players, by their scarves: red, green, blue, yellow */
  const SCARF = [[.87, .37, .32], [.47, .63, .38], [.42, .56, .82], [.96, .78, .34]], SAND = [.93, .84, .66], bump = u => Math.sin(Math.PI * clamp(u));
  let count = 0;
  class Show {
    constructor(film) { this.film = film; this.t = 0; this.cue = null; this.phase = ''; this.since = 0; }
    /* something has happened that those before the screen notice; `who`: to which of the kittens */
    tell(what, who = null) { this.cue = { what, who, t: this.t, n: ++count }; if (who) who.news = this.cue; }
    turn(phase) { this.phase = phase; this.since = 0; }
  }

  /* ---------- the race ---------- */
  /* s: how far along the track, in widths of the screen; y: across it, 0 the farthest lane, 3 the nearest */
  class Race extends Show {
    constructor(cartoon = false) { super(3); this.kind = cartoon ? 'cartoon' : 'race'; this.cartoon = cartoon; this.rounds = 0; this.wait = false; this.line(); }
    /* all four on the line, the road ahead with its golden fish */
    line() {
      this.turn('line'); this.cam = .16; this.bend = 0; this.first = null; this.seed = rand(99); /* the last race of a round of games ends when they have to stop, and is shorter or longer for that */ const left = this.left === undefined ? 0 : this.left - 14, T = left / Math.max(1, Math.round(left / 38)); this.L = this.cartoon ? 10 : left > 20 ? clamp((T - 10.5) * .6, 7, 24) : 15; this.balls = []; this.ballAt = this.cartoon ? 2.6 : rand(5, 8);
      this.karts = [0, 1, 2, 3].map(i => ({ i, s: -.05 * ((i * 3) % 4) / 2, y: i, lane: i, v: 0, side: 0, lean: 0, think: rand(.6, 1.6), boost: -9, spin: 0, flip: 0, long: .9, rank: i, order: -1, fish: 0, news: null, wobble: rand(TAU) })); this.fish = []; for (let s = 1.7; s < this.L - .8; s += rand(.42, .85)) this.fish.push({ s, lane: rand(4) | 0, got: -9, on: true });
    }
    get over() { return this.phase === 'cup' && this.since > 6.4; }
    free(k, lane) { return this.karts.every(o => o === k || Math.abs(o.lane - lane) > .6 || Math.abs(o.s - k.s) > .27); }
    step(dt) {
      this.t += dt; this.since += dt; const { t, karts } = this;
      if (this.phase === 'line') { if (this.wait) this.since = Math.min(this.since, .4); if (this.since > 3.4) { this.turn('go'); this.tell('go'); } return; }
      const mean = karts.reduce((a, k) => a + k.s, 0) / 4, lead = Math.max(...karts.map(k => k.s)); this.bend = .62 * Math.sin(this.cam * 1.35 + this.seed) + .38 * Math.sin(this.cam * .63 + 1);
      for (const k of karts) {
        const last = k.order >= 0, end = this.L + .66 - .2 * k.order; if (k.spin > 0) k.spin = Math.max(0, k.spin - dt); if (k.flip > 0) k.flip = Math.max(0, k.flip - dt);
        const to = last ? clamp((end - k.s) * 2.2, 0, .6) : k.spin || k.flip ? .12 : .57 + .05 * Math.sin(t * .9 + k.i * 2.1 + this.seed) + .055 * Math.sin(t * .37 + k.i * 4.7 + this.seed) + (t - k.boost < 1 ? .2 : 0) - clamp((k.s - mean) * .3, -.11, .11); k.v = damp(k.v, to, k.spin || k.flip ? 6 : 2.3, dt); k.s += k.v * dt;
        /* another lane: where a fish is, or past somebody */
        if (!last && (k.think -= dt) < 0) { k.think = rand(.9, 2.3); const f = this.fish.find(f => f.on && f.s - k.s > .16 && f.s - k.s < .85 && this.free(k, f.lane)), l = f && chance(.75) ? f.lane : clamp(Math.round(k.lane) + pick([-1, 1]), 0, 3); if (this.free(k, l)) k.lane = l; }
        const y = k.y; k.y = damp(k.y, k.lane, 3.4, dt); k.side = (k.y - y) / dt; k.lean = damp(k.lean, clamp(this.bend * .55 + k.side * .42, -1, 1), 7, dt);
        for (const f of this.fish) if (f.on && Math.abs(f.s - k.s) < .075 && Math.abs(f.lane - k.y) < .5) { f.on = false; f.got = t; k.boost = t; k.fish++; this.tell('fish', k); }
        for (const b of this.balls) if (!b.hit && Math.abs(b.s - k.s) < .07 && Math.abs(b.y - k.y) < .55 && !k.spin && !k.flip && !last) { b.hit = t; b.v = -.1; if (this.cartoon && chance(.5)) { k.flip = k.long = 1.9; } else k.spin = k.long = this.cartoon ? 1.3 : .95; this.tell('spin', k); }
        if (!last && k.s > this.L) { k.order = karts.filter(o => o.order >= 0).length; if (!k.order) { this.first = k; this.tell('win', k); } else k.news = { what: 'late', who: k, t, n: ++count }; }
      }
      /* who is where; to have passed somebody one has to stay ahead for a moment */
      const rank = [...karts].sort((a, b) => b.s - a.s); rank.forEach((k, r) => { if (r === k.rank || this.phase !== 'go' || this.first) { k.held = 0; return; } if ((k.held = (k.held || 0) + dt) < .5) return; k.held = 0; const up = r < k.rank; k.rank = r; if (this.since > 2) k.news = { what: up ? (r ? 'pass' : 'lead') : 'passed', who: k, t, n: ++count }; });
      /* a ball of wool rolls towards them */
      if (this.phase === 'go' && !this.first && t > (this.ballDue ||= t + this.ballAt)) { this.ballDue = t + (this.cartoon ? rand(3.2, 4.6) : rand(6, 10)); const k = pick(karts); this.balls.push({ s: this.cam + .7, y: k.lane, v: -.16, a: 0, hit: 0 }); if (this.cartoon) { k.think = 2.4; this.tell('oh', k); } }
      for (const b of this.balls) { b.s += b.v * dt; b.a -= dt * 9; } this.balls = this.balls.filter(b => b.s > this.cam - .8 && !(b.hit && t - b.hit > 1.1));
      const to = this.first ? this.L + .28 : lerp(mean, lead, .4) + .1; this.cam += clamp((to - this.cam) * 2.6, 0, .85) * dt;
      if (this.phase === 'go' && this.first && t - this.first.news.t > 0 && (karts.every(k => k.order >= 0) || this.late_ && t > this.late_)) { this.turn('cup'); this.late_ = 0; this.ballDue = 0; this.tell('cup', this.first); } else if (this.first && !this.late_ && this.phase === 'go') this.late_ = t + 3.6;
      if (this.phase === 'cup') for (const k of karts) if (k.order < 0) k.order = karts.filter(o => o.order >= 0).length; if (this.over && !this.cartoon) { this.rounds++; this.line(); }
    }
    paint(g) {
      const { t, cam, karts, phase, since } = this, w = .795, x = cam * w, hill = .012 * this.bend, on = u => .5 + u - cam, foot = y => .635 + .1 * y, big = y => .285 + .022 * y;
      /* the country goes by more slowly than the road */ g.film([x * .34, .37 + hill, x * .34 + w, .655 + hill], 0, V0); g.film([x, .655, x + w, .97], V0, 1);
      if (Math.abs(on(this.L)) < 2) g.put('arch', on(this.L), .4, .62);
      for (const f of this.fish) { const u = on(f.s), late = t - f.got; if (u < -.1 || u > 1.1) continue; if (f.on) g.put('fish', u, foot(f.lane) - .085 + .012 * Math.sin(t * 4 + f.s * 9), .12, { turn: .12 * Math.sin(t * 3 + f.s * 5) }); else if (late < .45) { g.dot(u, foot(f.lane) - .1 - late * .2, .03 + late * .16, [1, .93, .6], 1 - late / .45, true); } }
      const list = [...karts.map(k => ({ y: k.y, k })), ...this.balls.map(b => ({ y: b.y, b }))].sort((a, b) => a.y - b.y);
      for (const { k, b } of list) {
        if (b) { const h = b.hit ? (t - b.hit) * .9 - (t - b.hit) ** 2 * 1.3 : Math.abs(Math.sin(t * 5)) * .07; g.dot(on(b.s), foot(b.y) - .004, .03, [.35, .28, .2], .22); g.put('ball', on(b.s), foot(b.y) - .045 - h, .09, { turn: b.a }); continue; }
        const T = big(k.y), u = on(k.s), run = clamp(k.v / .5), q = k.spin ? 1 - k.spin / k.long : 0, r = k.flip ? 1 - k.flip / k.long : 0; if (u < -.3 || u > 1.3) continue;
        /* thrown over: half a turn, lies on its head for a moment, the wheels in the air, and gets up again */
        const turn = k.spin ? TAU * smooth(0, 1, q) : k.flip ? Math.PI * (smooth(0, .3, r) + smooth(.72, 1, r)) : 0, hop = k.spin ? .1 * bump(q) : k.flip ? .13 * bump(r / .32) + .09 * bump((r - .7) / .3) : phase === 'cup' && k === this.first ? .05 * Math.abs(Math.sin(t * 6)) : .006 * Math.sin(t * 15 + k.wobble) * run;
        g.dot(u, foot(k.y) - .004, .1, [.35, .28, .2], .2, false, .22); if (run > .3 && !k.flip) for (let j = 0; j < 3; j++) { const a = (t * 2.6 + j / 3 + k.wobble) % 1; g.dot(u - .085 - a * .1, foot(k.y) - .014 - a * .035, .014 + a * .024, SAND, (1 - a) * .75 * run); } if (t - k.boost < 1 && phase === 'go') for (let j = 0; j < 4; j++) { const a = (t * 3.4 + j / 4) % 1; g.dot(u - .1 - a * .16, foot(k.y) - .05 - .04 * ((j * 7) % 3), .012 * (1 - a) + .004, [1, .86, .42], 1 - a); }
        g.put('kart' + k.i, u, foot(k.y) - T / 2 - hop, T, { turn: turn + .05 * k.lean + .02 * Math.sin(t * 9 + k.wobble) * run, lean: .1 * k.lean }); if (k.flip && r > .25 && r < .8) for (let j = 0; j < 3; j++) { const a = t * 5 + j * TAU / 3; g.dot(u + .055 * Math.cos(a), foot(k.y) - T - .02 + .014 * Math.sin(a), .012, [1, .9, .45], 1); }
      }
      if (phase === 'line') { /* three lamps, one after the other, then green */ const n = clamp(Math.floor(since - .4), 0, 3); g.dot(.5, .13, .17, [.2, .22, .26], .55, false, .36); for (let j = 0; j < 3; j++) g.dot(.42 + .08 * j, .13, .035, j < n ? [.95, .33, .27] : [.42, .42, .44], 1); }
      else if (phase === 'go' && since < 1) for (let j = 0; j < 3; j++) g.dot(.42 + .08 * j, .13, .035, [.42, .85, .42], 1 - since);
      if (phase === 'go') { /* how far each of them has got */ g.dot(.5, .06, .32, [1, 1, 1], .3, false, .035); for (const k of [...karts].sort((a, b) => a.s - b.s)) g.dot(.2 + .6 * clamp(k.s / this.L), .06, .024, SCARF[k.i], 1); }
      if (phase === 'cup') { const u = on(this.first.s), a = smooth(.2, .8, since), b = a < 1 ? 0 : .02 * Math.abs(Math.sin((since - .8) * 7)) * Math.exp(-(since - .8) * 2.4); g.put('cup', clamp(u, .2, .8), lerp(-.3, .24, a * a) - b, .3, { turn: .06 * Math.sin(t * 3) }); confetti(g, t, since); }
      g.star(on((this.first || this.karts.reduce((a, k) => (k.s > a.s ? k : a))).s), .72);
    }
  }
  /* bits of coloured paper come down */
  const confetti = (g, t, since) => { const a = smooth(.3, 1, since) * smooth(6.4, 5.6, since); if (a > 0) for (let j = 0; j < 16; j++) { const v = ((t * (.16 + .05 * (j % 4)) + j * .37) % 1.15) - .05; g.dot((j * .6180339 + .02 * Math.sin(t * 2 + j)) % 1, v, .011 + .003 * (j % 3), SCARF[j % 4], a); } };

  /* ---------- tennis ---------- */
  /* x: -1 to 1 across the court, z: 0 at our base line, 1 at the far one, h: how high; as it is painted in perspective */
  const place = (x, z, h = 0) => { const k = 1 / (1 + 1.688 * z); return [.5 + x * .411 * k, 1.2856 * k - .3456 - h * k, k]; };
  /* `side`: 1 when the ball comes to the right hand of the one who hits it, -1 when to the left; `way`: a stroke, or from above */
  class Tennis extends Show {
    constructor(double) { super(4); this.kind = 'tennis'; this.double = double; this.sets = 0; this.wait = false; this.f = (double ? [0, 1, 2, 3] : [0, 2]).map(id => { const near = id < 2, home = double ? (id % 2 ? .46 : -.46) : 0; return { id, near, home, x: home, to: home, z: near ? -.03 : 1.02, hit: -9, side: 1, way: 'drive', due: 0, turn: 0, hop: 0, news: null }; }); this.fresh(); }
    fresh() { this.score = [0, 0]; this.serves = rand(2) | 0; this.last = null; this.ball = null; this.toss(1.2); }
    side(n) { return this.f.filter(f => f.near === !n); }
    /* somebody serves: `late` after so many seconds */
    toss(late = 0) { this.turn('serve'); this.long = 1.5 + late; const f = this.server = pick(this.side(this.serves)); this.ball = null; f.due = this.t + this.long; f.way = 'over'; f.side = 1; this.rally = 0; for (const o of this.f) o.to = o === f ? o.home + .1 : o.home; }
    strike(f) {
      const others = this.f.filter(o => o.near !== f.near), over = f.way === 'over', x = clamp(rand(-.82, .82), -.8, .8), o = others.reduce((a, b) => (Math.abs(a.home - x) < Math.abs(b.home - x) ? a : b)), T = over && this.rally ? .8 : over ? 1.05 : rand(1.12, 1.4); this.rally++; f.hit = this.t; this.beat = this.t;
      const from = this.ball ? [this.ball.x, this.ball.z, this.ball.h] : [f.x + .12 * (f.near ? 1 : -1), f.z, .34]; this.ball = { from, t0: this.t, T, X: x, Z: o.near ? .02 : .97, x: from[0], z: from[1], h: from[2], for: o, past: 0, miss: chance(.07 + .05 * this.rally) };
      o.way = !this.ball.miss && chance(.16) ? 'over' : 'drive'; o.side = (x - o.x) * (o.near ? 1 : -1) >= 0 ? 1 : -1; o.due = this.t + T; o.to = x - .17 * o.side * (o.near ? 1 : -1) - (this.ball.miss ? .3 * Math.sign(x - o.x || 1) : 0);
    }
    step(dt) {
      this.t += dt; this.since += dt; const { t, ball: b } = this;
      for (const f of this.f) { const v = clamp((f.to - f.x) * 4.4, -1.15, 1.15); f.x += v * dt; f.go = damp(f.go || 0, Math.abs(v), 9, dt); const q = (t - f.hit) / .34, s = f.near ? 1 : -1; f.turn = damp(f.turn, q >= 0 && q < 1 ? -.42 * f.side * s * bump(q) : t > f.due - .34 && t < f.due ? .3 * f.side * s : 0, 20, dt); f.hop = Math.abs(Math.sin(t * 7 + f.id)) * (.012 + .03 * clamp(f.go)) + (q >= 0 && q < 1 && f.way === 'over' ? .07 * bump(q) : 0); }
      if (this.phase === 'serve') { if (this.wait) { this.since = Math.min(this.since, this.long - 1.5); this.server.due = t + this.long - this.since; } if (this.since > this.long) { this.turn('rally'); this.strike(this.server); } return; }
      if (b) { const u = (t - b.t0) / b.T; if (u < 1 || b.miss) { /* over the net in an arc, down on the grass, and up to the racket */ b.x = lerp(b.from[0], b.X, u); b.z = lerp(b.from[1], b.Z, u); const w = .74; b.h = u < w ? lerp(b.from[2], 0, u / w) + (b.T > .9 ? .34 : .12) * 4 * (u / w) * (1 - u / w) : .16 * 4 * .5 * bump((u - w) / (1 - w) * .5) ; if (u > w && !b.down) { b.down = true; this.pat = t; } }
        if (u >= 1 && !b.miss && this.phase === 'rally') this.strike(b.for); else if (u > 1.06 && b.miss && this.phase === 'rally') { b.for.hit = t; this.point(b.for.near ? 1 : 0); } }
      if (this.phase === 'point' && this.since > 2.6) { if (Math.max(...this.score) > 2) { this.turn('cup'); this.won = this.score[0] > this.score[1] ? 0 : 1; this.ball = null; this.tell('set'); } else this.toss(); }
      if (this.phase === 'cup' && this.since > 6.4) { this.sets++; this.fresh(); }
    }
    point(n) { this.score[n]++; this.serves = n; this.last = n; this.turn('point'); this.tell('point'); for (const f of this.f) f.to = f.home; }
    paint(g) {
      const { t, ball: b, phase, since } = this; g.film([0, .22, 1, .97], 0, 1); const won = phase === 'point' ? this.last : phase === 'cup' ? this.won : -1;
      const figure = f => { const [u, v, k] = place(f.x, f.z), T = f.near ? .43 : .205, joy = won === (f.near ? 0 : 1), sad = won >= 0 && !joy, h = joy ? .05 * k * Math.abs(Math.sin(t * 8 + f.id)) : f.hop * k; g.dot(u, v - .004, .11 * (f.near ? 1 : .48), [.12, .25, .08], .25, false, .25); g.put((f.near ? 'back' : 'front') + f.id, u, v - T / 2 - h + (sad ? .008 : 0), T * (sad ? .965 : 1), { turn: joy ? .12 * Math.sin(t * 8 + f.id) : f.turn, lean: 0 }); };
      const ball = () => { if (!b || phase === 'cup') return; const [u, v, k] = place(b.x, b.z, 0), [, w] = place(b.x, b.z, b.h + .05); g.dot(u, v, .03 * k + .006, [.12, .25, .08], .3, false, .4); g.put('ball', u, w, .075 * k + .022, { turn: t * 9 }); };
      for (const f of this.f) if (!f.near) figure(f); if (b && b.z > .5) ball(); for (const f of this.f) if (f.near) figure(f); if (b && b.z <= .5) ball();
      /* the points, a ball for each */ for (let n = 0; n < 2; n++) for (let j = 0; j < 3; j++) { const u = n ? .94 - .06 * j : .06 + .06 * j; if (j < this.score[n]) g.put('ball', u, .09, .075 + (won === n && j === this.score[n] - 1 && phase === 'point' ? .03 * bump(since / .5) : 0)); else g.dot(u, .09, .02, [1, 1, 1], .55); }
      if (phase === 'cup') { const a = smooth(.2, .8, since); g.put('cup', .5, lerp(-.3, .36, a * a), .36, { turn: .06 * Math.sin(t * 3) }); confetti(g, t, since); }
      if (b) { const [u, , ] = place(b.x, b.z), [, w] = place(b.x, b.z, b.h); g.star(u, w); } else g.star(.5, .6);
    }
  }

  /* ---------- the news ---------- */
  /* A kitten with glasses reads the news of a town of cats: three reports, each of them first told in the studio and then shown, and at the end what the weather will be tomorrow. That comes true, for it is the weather the yard has drawn for its next day (yard-sky.js). */
  class News extends Show {
    constructor() { super(5); this.kind = 'news'; this.seed = rand(9); this.old = []; this.open(); }
    open() { this.turn('open'); const l = [0, 1, 2, 3].sort(() => Math.random() - .5); /* what came last does not come first again */ if (l[0] === this.old.at(-1)) l.push(l.shift()); this.items = this.old = l.slice(0, 3); this.at = 0; this.tell('open'); this.long = 2.8; this.odd = 1 + rand(2) | 0; this.sky = CT.yardSky.weather(Math.floor(CT.yardSky.clock / 1440) + 1); }
    get item() { return this.items[this.at]; }
    on(phase, long) { this.turn(phase); this.long = long; }
    next() { this.since = this.long; }
    step(dt) {
      this.t += dt; this.since += dt; const { phase, since, long } = this;
      if (phase === 'tell' && this.at === this.odd && !this.lapse && since > 1.8) { /* once in every edition something goes wrong */ this.lapse = this.t; this.tell('oh'); }
      if (since < long) return;
      if (phase === 'open' || phase === 'film') { if (phase === 'film' && ++this.at > 2) { this.on('map', 9.5); this.tell('map'); return; } this.on('tell', rand(4.2, 5.4)); this.tell('item'); }
      else if (phase === 'tell') { this.lapse = 0; this.on('film', rand(5, 6.4)); this.tell('film'); } else if (phase === 'map') { this.on('bye', 4.4); this.tell('bye'); } else this.open();
    }
    /* the mouth: sentences with a pause after each; answers whether it is open now */
    mouth(t) { const w = (t * .37 + this.seed) % 1; return w < .82 && Math.sin(t * 17) + .8 * Math.sin(t * 10.7 + 1) > .1; }
    paint(g) {
      const { t, phase, since, long } = this, wink = (t + this.seed) % 3.4 < .13, talks = this.mouth(t), late = long - since;
      /* a caption: a coloured band that comes in from the left, and strokes instead of words */
      const caption = (v, a) => { const k = smooth(.25, .8, since) * smooth(0, .3, late), w = .66 * k; if (w < .02) return; g.box(0, v, w, .115, [.2, .43, .58], .93); g.box(0, v, .028 * k, .115, [.93, .55, .36]); for (const [x, l, y, h] of a) { const e = clamp((w - x - .03) / l); if (e > .05) g.bar(x, v + y, l * e, h, [1, .98, .93], .95); } }, WORDS_ = [[.055, .2, .022, .038], [.275, .13, .022, .038], [.055, .31, .071, .022]];
      const report = (rect, k) => { const n = this.item ?? 0, x = (n % 2) / 2, y = (n >> 1) / 2, z = lerp(1, .86, k), asp = (rect[2] - rect[0]) * 1.766 / (rect[3] - rect[1]), w = .5 * z, h = .5 * z * (4 / 3) / asp, dx = (.5 - w) * lerp(.2, .8, n % 2 ? 1 - k : k), dy = (.5 - h) * [.75, .45, .4, .5][n]; return g.plate(6, [x + dx, y + dy, x + dx + w, y + dy + h], rect); };
      if (phase === 'film' && report([0, 0, 1, 1], smooth(-.5, long, since))) { caption(.83, WORDS_); g.put('globe', .925, .115, .15); g.star(.5 + .3 * Math.sin(t), .5); return; }
      if (phase === 'map') {
        g.plate(7, [0, .1, 1, .85], [0, 0, 1, 1]); const [a, b] = [[.625, .33], [.475, .585]], c = [.83, .7]; [a, b, c].forEach(([u, v], i) => { const s = since - 1.3 - i * .75; if (s < 0) return; const pop = smooth(0, .22, s) * (1 + .22 * bump((s - .12) / .3)); g.put(this.sky, u, v + .012 * Math.sin(t * 2 + i), .25 * pop, { turn: .05 * Math.sin(t * 1.7 + i * 2) }); });
        const at_ = clamp((since - 1.2) / .75, 0, 2.6); g.put(talks && since > .6 ? 'tell1' : 'tell0', .16 + .008 * Math.sin(t * 2.1), .61 + .006 * Math.abs(Math.sin(t * 6)), .68, { turn: .05 * Math.sin(at_ * 2.1) }); caption(.87, [[.055, .17, .03, .05], [.245, .24, .03, .05]]); g.star(.6, .5); return;
      }
      g.plate(5, [0, .12, 1, .87], [0, 0, 1, 1]); const oh = this.lapse && t - this.lapse < 1.1, bow = phase === 'bye' ? smooth(.5, .9, since) * smooth(2.1, 1.6, since) : 0;
      if (phase === 'tell') report([.4895, .0435, .954, .636], .25 + .3 * smooth(0, long, since)); else g.put('globe', .722, .34, .5 + .02 * Math.sin(t * 2.4), { turn: .04 * Math.sin(t * 1.3) });
      /* one ear bends when the paper slips; the head goes along a little with every word */
      g.put(oh ? 'say3' : bow > .3 || wink ? 'say2' : talks && (phase === 'tell' || since > .8 && since < long - 1.4) ? 'say1' : 'say0', .25 + (oh ? .006 * Math.sin(t * 40) * smooth(1.1, .2, t - this.lapse) : 0), .9 - .35 + .05 * bow + (talks && !oh ? .004 : 0), .7, { turn: .012 * Math.sin(t * 1.9 + this.seed) });
      if (phase === 'tell') caption(.86, WORDS_);
      if (phase === 'open') { const k = smooth(0, .5, since), out = smooth(long - .5, long, since), z = lerp(1.6, .92, k) * (1 + 1.6 * out); g.box(0, 0, 1, 1, [.62, .83, .88], 1 - out); g.put('globe', .5, .5, .8 * z, { turn: -.35 * (1 - k) + .03 * Math.sin(t * 2), a: 1 - out }); }
      g.star(.25, .5);
    }
  }

  /* ---------- the evening ---------- */
  /* birds over a meadow, fish, a train: quiet pictures, now and then somebody points at something */
  class Film extends Show { constructor(film) { super(film); this.kind = 'film'; this.next = rand(3, 5); } step(dt) { this.t += dt; if ((this.next -= dt) < 0) { this.next = rand(5, 9); this.tell('look'); } } get over() { return this.t > 23; } }
  /* now the cartoon, now something quiet; a touch on the screen goes on to the next */
  class Evening { constructor(quiet = false) { this.kind = 'evening'; this.quiet = quiet; this.go(!quiet); } go(cartoon) { const old = this.now?.film; this.now = cartoon ? new Race(true) : new Film(pick([0, 1, 2].filter(n => n !== old))); } next() { this.go(this.now.kind !== 'cartoon'); } get film() { return this.now.film; } get cue() { return this.now.cue; } get phase() { return this.now.phase; } step(dt) { this.now.step(dt); if (this.now.over) this.next(); } paint(g) { this.now.paint?.(g); } }
  CT.yardGames = { Race, Tennis, News, Film, Evening, SCARF };
}

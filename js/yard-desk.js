/* The computer in the study, with its two large screens, where dad writes programs and looks things up on the internet. What stands there and
   what he does with his hands is one thing: every key he strikes makes a line of the program longer, the return key begins a new
   one, and now and then he runs his tests, five of them, which turn green or red. With the mouse he goes through three pages:
   films of cats, a shop with things for cats, and a journey. Nobody has to read any of it, so the words are strokes of the brush.
   The program is on the left screen, the pages are on the right one. The picture is art/desk.webp; yard-glass.js puts it on the screens. */
{
  const { clamp, lerp, smooth, damp, rand, pick, chance } = CT, A = CT.yardDeeds, P = CT.dollPoses, { lay, held, sip, call, front, near, some, glance, rest, stretch, spots } = CT.yardManners;

  /* ---------- the monitor ---------- */
  const PAGES = [[0, .33203], [.33398, .66602], [.66797, 1]], LONG = .75391, SEEN = .172, WINDOW = [0, .75684, .42969, 1];
  const INK = { key: [.97, .64, .45], name: [.58, .82, .96], call: [.96, .87, .56], text: [.67, .88, .56], note: [.52, .62, .66], plain: [.83, .87, .88], odd: [.87, .69, .95] };
  /* how a program looks from far away: how far in each line begins, and its words */
  const LINES = [[0, 'key .06', 'name .12', 'plain .05'], [1, 'key .05', 'plain .08', 'text .13'], [1, 'plain .07', 'call .09', 'odd .04'], [2, 'key .045', 'name .1', 'plain .03'], [3, 'call .1', 'text .17'], [3, 'plain .06', 'odd .05', 'name .08'], [2, 'plain .012'], [1, 'note .26'], [1, 'call .11', 'name .07', 'text .08'], [2, 'plain .09', 'odd .06'], [1, 'key .07', 'plain .1'], [0, 'plain .012'], [0]];
  const FIRST = .098, EACH = .0655, ROWS = 13;
  CT.YardDesk = class {
    constructor(yard) { Object.assign(this, { yard, who: null, glow: 0, mode: 'code', t: 0, lines: [], n: rand(LINES.length) | 0, top: 0, row: 0, bad: -1, tests: null, page: 0, y: 0, to: 0, load: 1, x_: .6, y_: .5, aim: [.6, .5], hit: -9 }); for (let i = 0; i < 9; i++) this.fresh(true); this.row = 8; this.lines[8].done = 0; }
    fresh(done) { const [deep, ...words] = LINES[this.n++ % LINES.length], l = { deep, words: words.map(w => { const [ink, long] = w.split(' '); return [ink, long * rand(.75, 1.3)]; }) }; l.all = l.words.reduce((a, w) => a + w[1], 0); l.done = done ? l.all : 0; this.lines.push(l); return l; }
    get line() { return this.lines[this.row]; }
    open(who, mode) { this.who = who; if (mode !== this.mode) { this.mode = mode; if (mode === 'web') this.go(rand(3) | 0); } }
    /* one key more; answers true when the line is full */
    type() { const l = this.line; l.done = Math.min(l.all, l.done + rand(.007, .014)); return l.done >= l.all; }
    back() { this.line.done = Math.max(0, this.line.done - .013); }
    enter() { if (this.row < this.lines.length - 1) { this.row = this.lines.length - 1; return; } this.fresh(); if (this.lines.length > 60) { this.lines.splice(0, 20); this.top -= 20; this.bad -= 20; } this.row = this.lines.length - 1; }
    /* five tests, one after the other; if one fails, a line gets a red mark */
    run(good) { const no = good ? -1 : 1 + rand(4) | 0; this.tests = { t: 0, no, good, end: (good ? 5 : no + 1) * .34 + .3 }; if (!good) { const l = this.lines.map((e, i) => i).filter(i => i >= this.row - 6 && i < this.row && this.lines[i].all > .15); this.bad = l.length ? pick(l) : this.row; } return this.tests.end; }
    mend() { if (this.bad >= 0) this.row = this.bad; }
    healed() { this.bad = -1; this.row = this.lines.length - 1; }
    go(n) { this.page = n; this.y = this.to = 0; this.load = 0; }
    step(dt) {
      this.t += dt; const on = this.who && !this.who.gone && this.who.seat; this.glow = damp(this.glow, on ? 1 : 0, on ? 5 : 2.4, dt); if (this.glow < .02 && !on) return; this.top = damp(this.top, Math.max(0, Math.min(this.row, this.lines.length - 3) - (ROWS - 4)), 7, dt); this.y = damp(this.y, this.to, 9, dt); this.load = Math.min(1, this.load + dt / .7); this.x_ = damp(this.x_, this.aim[0], 9, dt); this.y_ = damp(this.y_, this.aim[1], 9, dt);
      const T = this.tests; if (T) { T.t += dt; if (T.t > T.end + 2.6) this.tests = null; }
    }
    /* what is on the left screen and what on the right one; the arrow and the light are only where he is at work */
    paint(g, right) { if (right) this.web(g); else this.code(g); }
    code(g) {
      g.plate('desk', WINDOW, [0, 0, 1, 1]); const { top, t } = this; for (let i = Math.max(0, Math.floor(top)); i < this.lines.length && i < top + ROWS; i++) {
        const l = this.lines[i], v = FIRST + (i - top) * EACH, a = smooth(-.6, 0, i - top) * smooth(ROWS, ROWS - .7, i - top); if (a < .03) continue; if (i === this.row) g.box(.233, v - .016, .765, EACH - .004, [.45, .58, .68], .26 * a); if (i === this.bad) { g.box(.233, v - .016, .765, EACH - .004, [.95, .4, .35], .3 * a); g.dot(.2425, v + .015, .021, [.97, .45, .4], a); }
        g.bar(.252, v + .006, .014, .02, [.5, .58, .63], .8 * a); let x = .285 + l.deep * .042, left = l.done; for (const [ink, long] of l.words) { const w = Math.min(long, left); if (w < .004) break; g.bar(x, v, w, .032, INK[ink], a); x += w + (w === long ? .013 : 0); left -= long; }
        if (i === this.row && this.mode === 'code' && (t - this.hit < .25 || t % 1 < .55)) g.box(x + .002, v - .009, .0055, .05, [1, .97, .86], a);
      }
      const T = this.tests; if (T) { /* the tests: a small window comes up in the corner */ const k = smooth(0, .16, T.t) * smooth(T.end + 2.6, T.end + 2.3, T.t), y = .69 + .05 * (1 - k), over = T.t > T.end - .1; g.box(.592, y - .008, .386, .226, [.1, .14, .18], .5 * k); g.box(.598, y, .374, .21, over ? (T.good ? [.24, .47, .36] : [.52, .27, .27]) : [.25, .33, .4], k); g.bar(.62, y + .035, .13, .032, [.93, .95, .94], k); if (!over) g.bar(.62, y + .1, .32 * clamp(T.t / T.end), .014, [.6, .85, .95], k);
        for (let i = 0; i < 5; i++) { const s = T.t - .2 - i * .34, u = .645 + i * .069, pop = 1 + .5 * smooth(.2, 0, s); if (s < 0 || !T.good && i > T.no) g.dot(u, y + .152, .034, [.75, .8, .82], .75 * k, true); else g.dot(u, y + .152, .034 * pop, i === T.no ? [1, .5, .44] : [.62, .93, .55], k); } }
    }
    web(g) {
      const [x0, x1] = PAGES[this.page], s = this.y * (LONG - SEEN), { load } = this, more = SEEN / LONG; g.plate('desk', [x0 + .002, s, x1 - .002, s + SEEN], [0, .085, 1, 1]); if (load < 1) { const v = .085 + .915 * smooth(.25, 1, load); g.box(0, v, 1, 1 - v, [.985, .97, .94]); g.box(0, .085, load, .014, [.38, .68, .93]); }
      g.box(.986, .085 + .915 * this.y * (1 - more), .012, .915 * more, [.45, .45, .45], .45); g.box(0, 0, 1, .086, [.87, .86, .83]); [[.96, .5, .45], [.97, .8, .4], [.55, .82, .5]].forEach((c, i) => g.dot(.025 + i * .026, .043, .017, c)); g.bar(.15, .02, .7, .046, [1, 1, .985]); g.bar(.172, .034, [.17, .22, .14][this.page], .018, [.62, .62, .6]); g.dot(.9, .043, .015, [.62, .62, .6], 1, true);
      /* the arrow, as seen from here, is a white spot with a dark rim; a click makes a ring */ if (this.mode !== 'web') return; const c = this.t - this.hit; if (c < .4) g.dot(this.x_, this.y_, .02 + .1 * c, [.3, .6, .9], 1 - c / .4, true); g.dot(this.x_, this.y_, .021, [.16, .17, .2]); g.dot(this.x_, this.y_, .014, [1, 1, 1]);
    }
  };

  /* ---------- before the monitor ---------- */
  const SEAT = { x: 618, z: 131, deg: -90, lv: 1, from: [686, 136], secs: 1.4, pose: P.sit(45) }, SCREEN = { x: 588, y: 143, z: 46 }, OTHER = { x: 652, y: 143, z: 46 }, KEYS = [[598, 85], [623, 85]], MOUSE = CT.yardMouse = [575, 114, 86], MUG = [667, 114, 88], cupped = CT.yardThings.mug ? 'mug' : 'cup';
  spots.code = spots.surf = () => [618, 131, 1];
  /* He types: the hands take turns, seldom the same one twice, in bursts with a short stop to think; at the end of a line the little finger goes over to the return key. `wipe`: how many letters he takes back first */
  const type = function* (p, Y, D, secs, wipe = 0) {
    const h = KEYS.map(([x, z]) => ({ x, z, hit: 9, x_: x, z_: z })); let due = .1, hand = 0, burst = 8, ret = 0, end = false; p.stoop = 4; p.palm = null; p.gaze = SCREEN;
    for (let t = 0; t < secs || !end && t < secs + 3; t += p.dt) {
      if ((due -= p.dt) <= 0) {
        if (ret) { /* the return key */ ret = 0; hand = 1; h[1].hit = 0; h[1].hard = true; D.enter(); due = rand(.25, .6); burst = 5 + rand(16) | 0; end = true; if (t >= secs) break; }
        else { hand = chance(.8) ? 1 - hand : hand; const q = h[hand]; q.hit = 0; q.hard = false; if (chance(.45)) { q.x_ = KEYS[hand][0] + rand(-7, 7); q.z_ = KEYS[hand][1] + rand(-4, 3); } D.hit = D.t; if (wipe > 0) { wipe--; D.back(); due = .11; } else if (D.type()) { ret = 1; h[1].x_ = 630; h[1].z_ = 85; due = rand(.18, .3); } else { due = rand(.075, .15); if (--burst < 0) { burst = 6 + rand(18) | 0; due = rand(.25, .85); } } }
        Y.anew('type'); Y.sound('type', p, { v: h[hand].hard ? 1.1 : rand(.45, .85), rate: h[hand].hard ? .85 : rand(.95, 1.1) });
      }
      for (const q of h) { q.hit += p.dt; q.x = damp(q.x, q.x_, 16, p.dt); q.z = damp(q.z, q.z_, 16, p.dt); } const y = q => 120 - (q.hard ? 4.4 : 2.7) * Math.max(0, 1 - Math.abs(q.hit - .035) / .06); p.both([h[0].x, y(h[0]), h[0].z], [h[1].x, y(h[1]), h[1].z], 42); /* the eyes go along the line, now and then down to the keys */ p.bow = 3 + (t % 5.3 < .7 ? 7 : 0); p.tilt = Math.sin(t * .8) * 2; yield;
    }
    p.bow = p.tilt = 0;
  };
  /* he takes the mug, drinks and puts it back */
  const drink = function* (p, Y) { const [x, y, z] = MUG; p.stoop = 5; p.hand(1, [x - 2, y + 7, z + 2], 8); yield* p.wait(.6); if (cupped === 'mug') Y.take('mug', true); p.hold = { 1: { id: cupped, y: -3 } }; p.stoop = 0; yield* sip(p, 1); if (chance(.35)) { p.hand(1, () => p.doll.front(19, -16, -8), 6); yield* p.wait(rand(1, 2.2)); yield* sip(p, 1); } p.stoop = 5; p.hand(1, [x - 2, y + 7, z + 2], 8); yield* p.wait(.65); p.hold = {}; if (cupped === 'mug') mug(Y); Y.down('cup', p); p.stoop = 0; p.hand(1); yield* p.wait(.3); };
  const mug = Y => Y.put('mug', cupped, ...MUG, { now: true, lv: 1 });
  /* the chin in one hand, he looks at what he has written */
  const think = function* (p, s, words) { p.both(null, front(p, 9, -36, -7), 7); p.pose(held(SEAT.pose, { nw: 1, nf: 11, nu: -8, ns: 5, nod: 3, lean: 5 }), .5); p.tilt = rand(-7, 7); if (words && chance(.5)) p.say(pick(words), 1.3); yield* some(p, s, null, t => { p.bow = 2 + Math.sin(t * 1.3) * 2; }); p.tilt = p.bow = 0; p.pose(SEAT.pose, .4); p.both(); yield* p.wait(.25); };
  const chuckle = function* (p, Y, s = 1.3) { Y.voice(p, .5); const a = rand(6); yield* some(p, s, null, t => { const k = near(.2, t, s, .35); p.quake = Math.sin(t * 27 + a) * .75 * k; p.gape = k > .4 && Math.sin(t * 11 + a) > -.5 ? 1 : 0; p.shut = t > .3 && t < s - .4 ? 1 : 0; p.stoop = 5 * k; p.bow = 5 * k; }); p.quake = p.gape = p.shut = p.stoop = p.bow = 0; };
  /* shows it to somebody who is near enough */
  const look = function* (p, Y, words) { const o = Y.people.filter(e => e !== p && !e.gone && e.lv === 1 && e.far(p) < 420).sort((a, b) => a.far(p) - b.far(p))[0]; if (!o) return false; const n = call(p, o); glance(p, o, 1.8); glance(o, p, 2.2); p.say((n ? n + '，' : '') + pick(words), 1.5); yield* p.wait(1.8); return true; };

  /* ---------- writing a program ---------- */
  A.code = function* (p, Y) {
    const D = Y.desk; yield* p.sit(SEAT); D.open(p, 'code'); p.screen = 1; p.done = () => { p.screen = 0; if (D.who === p) D.who = null; if (cupped === 'mug') mug(Y); }; let n = 0, tired = 0;
    for (;;) {
      yield* type(p, Y, D, rand(4, 9)); n++; tired++;
      if (n > 1 && chance(.6)) { /* now it will be seen whether it works: the hand comes down on the key from high up */
        n = 0; let good = chance(.45); for (let k = 0; k < 3; k++) {
          p.both([596, 118, 89], [630, 131, 87], 9); p.bow = 2; yield* p.wait(.5); if (chance(.3)) p.say(pick(['跑一下试试', '这次一定行', '来，跑测试']), 1.1); p.hand(1, [630, 116, 85], 40); yield* p.wait(.1); Y.sound('type', p, { v: 1.2, rate: .8 }); const s = D.run(good); p.hand(1, [625, 120, 93], 9); p.stoop = 9; yield* some(p, s, null, t => { p.bow = -3; }); p.stoop = p.bow = 0;
          if (good) { D.healed(); p.palm = ['hold', 'hold']; const e = pick(['跑通了！', '全绿！', '搞定～', '终于好啦！']); p.say(e, 1.6); Y.voice(p, .7); if (chance(.55)) { /* both fists go up */ p.both(front(p, 6, 22, 17), front(p, 6, 22, -17), 15); p.bow = -7; p.gape = 1; yield* some(p, 1.1, null, t => { p.quake = Math.sin(t * 16) * .5; }); p.gape = p.quake = 0; } else for (let i = 0; i < 2; i++) { p.hand(1, front(p, 15, 6, -13), 17); yield* p.wait(.2); p.hand(1, front(p, 19, -13, -12), 24); p.stoop = 3; yield* p.wait(.24); p.stoop = 0; } p.palm = null; p.bow = 0; p.both(); yield* p.wait(.4); if (chance(.6)) { /* leans back, the hands behind the head */ p.pose(lay({ nw: 1, nf: -3, nu: 13, ns: 17, fw: 1, ff: -3, fu: 13, fs: -17, nod: -6, lean: -9 }, SEAT.pose), .8); yield* some(p, rand(2, 3.4), null, t => { p.tilt = Math.sin(t * 2) * 4; }); p.tilt = 0; p.pose(SEAT.pose, .7); yield* p.wait(.5); } break; }
          /* red: he scratches his head, goes back to the line, takes something away and writes it anew */
          p.say(pick(['咦，报错了？', '哪里不对……', '啊，少了个括号', '怎么又红了']), 1.4); p.both(front(p, 12, -34, 9), front(p, 1, 13, -10), 9); p.stoop = 6; yield* some(p, rand(1.3, 2), null, t => { p.tilt = 6 + Math.sin(t * 15) * 1.6; }); p.tilt = 0; p.stoop = 0; p.both(); D.mend(); yield* p.wait(.4); if (chance(.5)) yield* think(p, rand(1.2, 2.2)); yield* type(p, Y, D, rand(1.4, 2.4), 5 + rand(6) | 0); D.healed(); good = k > 0 || chance(.65);
        }
        continue;
      }
      if (tired > 5 && chance(.5)) { tired = 0; p.gaze = null; yield* stretch(p, Y, chance(.3)); p.gaze = SCREEN; continue; }
      const w = rand(1); if (w < .32) yield* think(p, rand(1.6, 3.2), ['嗯……', '这里应该这样', '原来如此']); else if (w < .52) yield* drink(p, Y); else if (w < .62) { p.say(pick(['再写一点点', '快写完了', '这段写得漂亮']), 1.2); yield* p.wait(rand(.8, 1.4)); } else yield* p.wait(rand(.3, .9));
    }
  };

  /* ---------- on the internet ---------- */
  const SAYS = [['哈哈，这只好像妹宝', '再看一个', '猫真是液体做的', '哈哈哈，它摔下来了'], ['给妹宝买个猫爬架？', '这条小鱼好可爱', '加入购物车～', '妹宝会喜欢哪个呢'], ['春天去看樱花吧', '这个温泉不错', '坐小火车去～', '全家一起去玩']];
  A.surf = function* (p, Y) {
    const D = Y.desk, base = SEAT.pose, chin = held(base, { fw: 1, ff: 11, fu: -8, fs: -5, nod: 2, lean: 5 }); yield* p.sit(SEAT); D.open(p, 'web'); p.screen = 1; p.gaze = OTHER; let dip = 0, propped = false; const rat = Y.things.get('mouse'); p.done = () => { p.screen = 0; if (D.who === p) D.who = null; if (rat) { rat.x = MOUSE[0]; rat.z = MOUSE[2]; } if (cupped === 'mug') mug(Y); };
    /* Dad is left-handed: hand, mouse and the arrow on the screen go the same way */
    const go = () => { const x = MOUSE[0] + (D.x_ - .5) * 9, z = MOUSE[2] + (D.y_ - .5) * 6; if (rat) { rat.x = x; rat.z = z; } dip = Math.max(0, dip - p.dt * 9); p.stoop = 8; p.palm = ['flat', null]; p.hand(0, [x - 2.5, 117 - 1.4 * dip, z - 2.5], 34); if (!propped) p.hand(1, [625, 117, 94], 9); }, move = function* (u, v) { D.aim = [u, v]; yield* some(p, rand(.45, .7), null, go); }, click = function* () { dip = 1; D.hit = D.t; Y.sound('type', p, { v: .6, rate: 1.5 }); yield* some(p, .22, null, go); }, prop = to => { propped = to; p.pose(to ? chin : base, .5); if (to) p.hand(1); };
    prop(chance(.5)); for (;;) {
      const n = D.page; for (let k = 0, m = 3 + rand(4) | 0; k < m; k++) {
        /* down the page in small steps, one finger on the wheel; then he looks at it */
        yield* move(rand(.25, .8), rand(.3, .85)); if (k) { const s = 1 + rand(3) | 0; for (let i = 0; i < s && D.to < 1; i++) { D.to = Math.min(1, D.to + rand(.09, .15)); dip = .5; Y.sound('tick', p, { v: .3, rate: 1.6, loose: 0 }); yield* some(p, rand(.14, .26), null, go); } } yield* some(p, rand(1, 2.6), null, t => { go(); p.bow = 2 + Math.sin(t * 1.1) * 1.6; p.tilt = Math.sin(t * .7 + k) * 3; });
        const w = rand(1); if (n === 0 && w < .42) { if (chance(.55)) p.say(pick(SAYS[0]), 1.4); yield* chuckle(p, Y); } else if (w < .55) { p.say(pick(SAYS[n]), 1.5); yield* some(p, 1.3, null, go); } else if (w < .62) yield* look(p, Y, ['你看这个！', '快来看～', '你觉得怎么样？']); else if (w < .75) prop(!propped); if (D.to >= 1) break;
      }
      p.bow = p.tilt = p.stoop = 0; if (chance(.4)) { prop(false); yield* drink(p, Y); } if (chance(.12)) { p.gaze = null; prop(false); p.both(); rest(p); yield* stretch(p, Y, false); p.gaze = OTHER; }
      yield* move(rand(.2, .75), rand(.25, .7)); yield* click(); D.go((n + 1 + (chance(.35) ? 1 : 0)) % 3); yield* some(p, .8, null, go);
    }
  };
}

/* Before the television: two, three or four of the family play together on the console, a race of kittens on the sofa and the
   cushions or tennis on their feet; grandpa and grandma have their own match every morning, and never miss the news; and in the
   evening all seven of them watch something together, with popcorn, tea, melon seeds, knitting and cats on their laps. Who plays, who sits where and who holds the popcorn is drawn by lot every day (yard-turns.js calls
   `draw`). What happens on the screen stands in yard-games.js; here is what the people do about it: they lean into the curves,
   swing at the ball in the moment when it is there, and laugh when somebody lies on its back, each of them a little sooner or
   later than the others and in a way of their own. */
{
  const { TAU, clamp, lerp, smooth, damp, rand, pick, chance, wrapAngle } = CT, S = CT.yardSet, F = S.LEVEL[1], RAD = Math.PI / 180, P = CT.dollPoses, A = CT.yardDeeds, { held, HOLD, sip, table, call, COUCH, LONG, ARM, CROSS, needles, knits, spots } = CT.yardManners, { Race, Tennis, News, Evening } = CT.yardGames, at = (h, m = 0) => h * 60 + m;

  /* ---------- places ---------- */
  /* where all of them look: the middle of the screen */
  const SCREEN = { x: -1242, y: 152, z: -493.3 }, towards = (x, z) => Math.atan2(SCREEN.z - z, SCREEN.x - x) / RAD;
  /* three on the long sofa, a little turned to the screen; the two cushions; on the rug at the end of the low table; in front, for a child; the armchair; and four on the second sofa, which stands right before the television, so that there is a soft place for all seven */
  const SEATS = [...COUCH.map(o => ({ ...o, deg: 70 })), { x: -1411.1, z: -448.1, deg: -20, lv: 1, y: F + 7, from: [-1411.1, -406.1] }, { x: -1497.1, z: -448.1, deg: -14, lv: 1, y: F + 7, from: [-1497.1, -406.1] }, { x: -1350, z: -536, deg: 16, lv: 1, y: F, floor: true, from: [-1366, -470] }, { x: -1343.1, z: -446.1, deg: -34, lv: 1, y: F, floor: true, from: [-1347.1, -410.1] }, ARM, ...LONG].map((o, i) => ({ ...o, i }));
  /* where one stands for tennis: two, or four in a row; turned to the side, as one stands with a racket, and the head to the screen */
  const STAND = { 2: [[-1545, -368], [-1398, -362]], 4: [[-1546, -380], [-1478.3, -310], [-1401, -376], [-1312.6, -297]] }, ASIDE = 46;
  /* which controller belongs to which kitten, by the colour of its scarf */ const PAD = [0, 1, 3, 2];
  spots.watch = ({ a }) => SEATS[a]; spots.play = ({ w: [, game, i, n, seat] }) => (game === 'race' ? SEATS[seat] : n === 3 && i > 1 ? SEATS[1] : [...STAND[n === 4 ? 4 : 2][i % (n === 4 ? 4 : 2)], 1]);

  const front = (p, f, u, s) => () => p.doll.front(f, u, s), near = (a, t, T, e = .16) => smooth(0, a, t) * smooth(T, T - e, t);
  /* something goes on until the time is over or something happens on the screen */
  const some = function* (p, s, stop, f) { for (let t = 0; t < s; t += p.dt) { if (stop && stop()) return false; if (f) f(t, s); yield; } return true; };
  /* those who sit or stand close by, and one of them to talk to */
  const beside = (p, r = 110) => p.yard.people.filter(o => o !== p && !o.gone && o.lv === p.lv && (o.gaze || o.ready) && o.far(p) < r).sort((a, b) => a.far(p) - b.far(p));
  const glance = (p, o, s = 1.4) => { if (o) p.sees = { o, t: s }; }, COUPLE = { grandpa: 'grandma', grandma: 'grandpa', pop: 'nana', nana: 'pop', dad: 'mum', mum: 'dad' };
  /* to which side somebody sits, seen from here: 1 to the right, -1 to the left */
  const sideOf = (p, o) => Math.sign(wrapAngle(Math.atan2(o.z - p.z, o.x - p.x) - p.h)) || 1;

  /* ---------- gestures ---------- */
  /* Laughter comes from the belly: the shoulders shake, the eyes close, and everybody does something else with their hands. */
  const HANDS = {
    belly: p => { p.palm = ['flat', 'flat']; p.both(front(p, 13, -33, 5), front(p, 13, -32, -5), 11); return () => { p.stoop = -7; p.bow = -5; }; },
    cover: p => { p.palm = ['flat', null]; p.hand(0, () => p.doll.lips(2.5, -2), 10); return () => { p.stoop = 6; p.bow = 6; }; },
    slap: (p, Y) => { p.palm = ['flat', null]; let was = 0; return t => { const u = Math.abs(Math.sin(t * 7.2)); p.hand(0, p.doll.front(23, -37 + 12 * u, 9), 30); if (u < .2 && was >= .2) Y.sound('pat', p, { v: .3, rate: 1.1 }); was = u; p.stoop = 7; p.bow = 5; }; },
    point: (p, Y) => { /* at the television, or at the table at whoever sits opposite */ const o = p.gaze === SCREEN || /^(watch|news|play)$/.test(p.deed) ? SCREEN : beside(p, 260).filter(e => Math.abs(wrapAngle(Math.atan2(e.z - p.z, e.x - p.x) - p.h)) < .9)[0]; if (!o) return HANDS.slap(p, Y); const a = Math.atan2(o.z - p.z, o.x - p.x), r = 50 * p.doll.q; p.palm = ['point', null]; return t => { p.hand(0, [p.x + Math.cos(a) * r, p.doll.front(0, -6 + Math.sin(t * 6) * 2.5, 0)[1], p.z + Math.sin(a) * r], 12); p.stoop = 5; p.bow = 1; }; },
    clap: (p, Y) => { p.palm = ['flat', 'flat']; let was = 0; const v = rand(9, 12); return t => { const u = Math.abs(Math.sin(t * v)); p.both(p.doll.front(21, -14, 1.6 + 10 * u), p.doll.front(21, -15, -1.6 - 10 * u), 34); if (u < .3 && was >= .3) Y.sound('pat', p, { v: .22, rate: rand(1.7, 2) }); was = u; p.stoop = 2; p.bow = 1; }; },
    up: p => { p.palm = ['open', 'open']; return t => { const w = Math.sin(t * 9) * 4; p.both(p.doll.front(3, 27 + w * .4, 17 + w), p.doll.front(3, 27 - w * .4, -17 + w), 13); p.stoop = -3; p.bow = -7; }; },
    lean: p => { const o = beside(p)[0], d = o ? sideOf(p, o) : 1; return () => { p.lurch = 9 * d; p.stoop = 4; p.bow = 4; }; },
    none: p => () => { p.stoop = 6; p.bow = 5; },
  };
  const WAY = { grandpa: ['slap', 'belly', 'none', 'lean'], pop: ['slap', 'belly', 'point', 'none'], dad: ['slap', 'point', 'belly', 'lean', 'clap'], grandma: ['cover', 'clap', 'lean', 'belly'], nana: ['cover', 'clap', 'lean', 'none'], mum: ['cover', 'point', 'clap', 'lean', 'belly'], girl: ['clap', 'point', 'up', 'belly', 'clap'] };
  /* has somebody the hands free? A cat on the lap, the needles or the bowl keep them busy */
  const free = p => !p.hold[0] && !p.hold.both && !p.laid, rest = p => { p.gape = p.shut = p.bow = p.stoop = p.tilt = p.lurch = p.quake = 0; p.palm = null; if (free(p)) p.both(); };
  const laugh = function* (p, Y, big = 1) {
    const s = rand(1.1, 1.9) * big, f = HANDS[free(p) ? pick(WAY[p.id]) : pick(['none', 'lean'])](p, Y), a0 = rand(6), v = rand(25, 31), blink = chance(.65); if (chance(.28)) p.say(pick(['哈哈哈', '哈哈，翻车啦！', '太好笑了', '哎哟哟～', '嘿嘿嘿']), 1.1); else if (chance(.5)) Y.voice(p, .5);
    yield* some(p, s, null, t => { const k = near(.2, t, s, .4); f(t); p.quake = Math.sin(t * v + a0) * .75 * k; p.gape = k > .4 && Math.sin(t * 11 + a0) > -.5 ? 1 : 0; p.shut = blink && t > .3 && t < s - .45 ? 1 : 0; p.tilt = Math.sin(t * 3 + a0) * 5 * k; }); rest(p); if (chance(.4)) glance(p, pick(beside(p, 200)), rand(.8, 1.5)); yield* p.wait(rand(.2, .5));
  };
  /* holds the breath: something is about to go wrong */
  const gasp = function* (p) { const s = rand(1, 1.7); if (free(p)) { if (/girl|mum|nana/.test(p.id) && chance(.6)) { p.palm = ['flat', 'flat']; p.both(() => p.doll.lips(8.5, 1.5), () => p.doll.lips(-7, 1.5), 13); } else if (chance(.5)) { p.palm = ['flat', null]; p.hand(0, () => p.doll.lips(1, -3), 13); } } if (chance(.3)) p.say(pick(['小心！', '哎呀！', '啊——']), .9); yield* some(p, s, null, t => { p.gape = t > .08 && t < .8 ? 1 : 0; p.stoop = 8 * near(.15, t, s, .35); p.bow = -5 * near(.15, t, s, .35); }); rest(p); };
  const cheer = function* (p, Y) { const s = rand(1.6, 2.6), f = free(p) ? HANDS[p.id === 'girl' && chance(.5) ? 'up' : 'clap'](p, Y) : HANDS.none(p); if (chance(.35)) p.say(pick(['好耶！', '赢啦赢啦', '真厉害！', '太棒了！']), 1.1); yield* some(p, s, null, t => { f(t); p.gape = Math.sin(t * 5) > 0 ? 1 : 0; p.quake = Math.sin(t * 13) * .5; }); rest(p); yield* p.wait(.2); };
  const SAID = [['小鸟飞起来了', '好大的草原', '看，两只一起飞'], ['好多小鱼！', '海里真蓝', '这条像金金'], ['火车来啦', '夕阳真美', '想出去旅行了']];
  /* points at something, and those close by look where the finger goes */
  const show = function* (p, Y, film) { const s = rand(1.2, 1.9), f = free(p) ? HANDS.point(p, Y) : HANDS.none(p); p.say(pick(SAID[film] || SAID[0]), 1.3); yield* some(p, s, null, t => f(t)); rest(p); };
  /* a hand goes into the bowl and to the mouth, and one chews without looking away */
  const nibble = function* (p, Y, stop) {
    const b = Y.bowl; if (!b) return; const own = b.who === p, o = b.who, side = own ? 0 : sideOf(p, o); if (!own && chance(.3)) glance(p, o, .8); p.palm = ['hold', null]; p.lurch = 5 * side; if (!own) p.stoop = 3; p.hand(0, () => b.at(), 9); yield* p.wait(own ? .45 : .7); if (Y.bowl !== b) { rest(p); return; } Y.sound('crumple', p, { v: .22, rate: 1.6 }); yield* p.wait(.2);
    p.lurch = p.stoop = 0; const n = 1 + rand(3) | 0; for (let i = 0; i < n; i++) { p.hand(0, () => p.doll.lips(3, -2), 10); yield* p.wait(.42); p.gape = 1; yield* p.wait(.12); p.gape = 0; Y.sound('crisp', p, { v: .3, rate: rand(1.3, 1.6) }); p.hand(0, front(p, 15, -13, 6), 9); if (!(yield* some(p, rand(.5, .9), stop, t => { p.bow = Math.sin(t * 15) * 1.1; }))) break; } p.bow = 0; p.palm = null; p.hand(0, own ? front(p, 18, -33, 8) : null);
  };
  /* What they say to the news. The weather comes last, and it concerns everybody: it is really what the next day will bring. */
  const REPORT = [['鱼市真热闹', '这条鱼真大！', '明天买条鱼吧'], ['新图书馆真漂亮', '改天带宝贝去看看', '这么多书啊'], ['柿子红啦', '今年是大丰收', '该晒柿饼了'], ['灯会真好看', '咱们也去看灯笼吧', '好多人呀']], SLIP = ['哎呀，稿子掉啦', '哈哈，它的耳朵！', '它也会说错呀'], TOMORROW = { sunny: ['明天是晴天', '明天晒被子吧', '天气好，出去走走'], cloudy: ['明天是阴天', '阴天也好，不晒'], breeze: ['明天有风，真舒服', '明天可以放风筝'], rain: ['明天有小雨，记得带伞', '明天下雨，先不洗衣服'], storm: ['明天有暴雨！', '明天就别出门啦', '把窗户关好'], snow: ['明天要下雪啦！', '下雪了，多穿点', '明天可以堆雪人'], hot: ['明天好热，多喝水', '明天吃西瓜吧'] };
  const hears = function* (p, Y, g, w) {
    const mate = beside(p, 190).find(o => o.id === COUPLE[p.id]) || beside(p, 190)[0], tell = function* (l, s = 1.6) { if (mate && mate.talk > 0) return; p.say(pick(l), s); if (mate) { glance(p, mate, s); glance(mate, p, s + .3); } const d = mate ? sideOf(p, mate) : 0; yield* some(p, s, null, t => { p.lurch = 4 * d * near(.3, t, s, .4); p.bow = Math.sin(t * 4) * 1.6; }); p.lurch = p.bow = 0; if (mate && !(mate.talk > 0) && chance(.6)) mate.talk = rand(.7, 1.2); };
    if (w === 'open') { p.stoop = 5; yield* p.wait(rand(1, 1.8)); p.stoop = 0; if (chance(.25)) p.say(pick(['新闻开始啦', '嘘——听听']), 1.1); }
    else if (w === 'item') { /* listens, and nods when it has understood */ p.stoop = 3; p.tilt = rand(-5, 5); yield* p.wait(rand(.8, 1.8)); if (chance(.6)) for (let i = 0, n = 2 + rand(2) | 0; i < n; i++) { p.bow = 7; yield* p.wait(.17); p.bow = -1; yield* p.wait(.17); } p.bow = p.stoop = p.tilt = 0; }
    else if (w === 'film') { const r = rand(1); if (r < .4) yield* tell(REPORT[g.item] || REPORT[0]); else if (r < .55 && free(p)) { const f = HANDS.point(p, Y); yield* some(p, 1.3, null, f); rest(p); } }
    else if (w === 'oh') { if (chance(.6)) { if (chance(.5)) p.say(pick(SLIP), 1.2); yield* laugh(p, Y, .8); } }
    else if (w === 'map') { yield* p.wait(rand(2.2, 4)); if (chance(.8)) yield* tell(TOMORROW[g.sky] || TOMORROW.sunny, 1.9); else { p.bow = 7; yield* p.wait(.25); p.bow = 0; } }
    else if (w === 'bye') { if (chance(.4)) { /* some people bow back */ p.stoop = 9; p.bow = 12; yield* p.wait(.6); p.stoop = p.bow = 0; } else if (chance(.4) && mate) yield* tell(['今天新闻真不少', '再看一遍天气？', '要不要喝茶？'], 1.4); }
  };
  /* the head sinks lower and lower; when the others laugh one is awake at once and has not slept at all */
  const doze = function* (p, Y, stop) { const s = rand(6, 11), a = rand(-6, 6); const on = yield* some(p, s, stop, t => { p.shut = t > .8 ? 1 : 0; p.bow = 15 * smooth(.6, 4, t) + Math.sin(t * 1.5) * 1.4; p.stoop = 4 * smooth(1, 5, t); p.tilt = a * smooth(1, 4, t); }); p.shut = p.bow = p.stoop = p.tilt = 0; if (!on) { p.bow = -6; yield* p.wait(.35); p.bow = 0; if (chance(.6)) p.say(pick(['嗯？我没睡', '演到哪儿了？']), 1.2); } yield* p.wait(.3); };

  /* ---------- the evening before the television ---------- */
  const LEAN = { lean: -6, nod: 1 }, BEHIND = { nw: 1, nf: -19, nu: -39, ns: 17, fw: 1, ff: -17, fu: -39, fs: -16, lean: -13, nod: 5 };
  A.watch = function* (p, Y, seat, kit = '') {
    const o = SEATS[seat], soft = !!o.pose, small = p.def.small, base = o.pose || (small && seat !== 6 ? P.kneel : small ? P.cross : table(p)), easy = kit ? held(base, { ...HOLD, ...(soft ? LEAN : {}) }) : soft ? held(base, LEAN) : base, back = !kit && !soft && !small ? held(base, BEHIND) : null;
    yield* p.sit(o, easy); p.gaze = SCREEN; const lap = !kit && soft ? Y.lap(p, 17, 53, seat > 7 ? [[o.x + 43, o.z], [o.x + 47, o.z + 14]] : [[o.x, -604.1], [o.x + 14, -600.1]]) : null; if (lap) lap.due = Y.t + rand(1, 5);
    let shared = null, clear = null; p.done = () => { if (lap) Y.unlap(lap); if (Y.bowl?.who === p) Y.bowl = null; if (clear) clear(); };
    if (kit === 'knit') needles(p); else if (kit === 'seeds') shared = CT.yardManners.sofaSeeds(p, Y, o, seat); else if (kit === 'tea') p.hold = { 0: { id: 'cup', y: -3 } }; else if (kit === 'popcorn') { const b = { id: 'popcorn', f: 19, u: -35, size: .92 }; p.hold = { both: b, grip: [0, 1] }; p.hand(1, front(p, 17, -36, -11)); p.hand(0, front(p, 18, -33, 8)); Y.bowl = { who: p, at: () => p.doll.front(18, -28, 1) }; }
    if (shared) { clear = CT.yardManners.serve(p, Y, shared, 1); p.pose(base, .3); } let seen = Y.play?.cue?.n ?? 0, dozed = 0; const stop = () => (Y.play?.cue?.n ?? 0) > seen, late = () => Y.sky.minute > at(20, 20), elder = /grand|pop|nana/.test(p.id);
    for (;;) {
      if (left(p, Y) < 7) { yield* goodnight(p, Y); return; } const g = Y.play, c = g?.cue; if (c && c.n > seen) {
        seen = c.n; const w = c.what; yield* p.wait(rand(.04, .42)); if (g.kind === 'news') { yield* hears(p, Y, g, w); continue; }
        if (w === 'spin') { if (chance(.88)) yield* laugh(p, Y, rand(.9, 1.4)); } else if (w === 'oh') { if (chance(.42)) yield* gasp(p); } else if (w === 'cup' || w === 'set') { if (chance(.8)) yield* cheer(p, Y); } else if (w === 'point') { if (chance(.5)) yield* cheer(p, Y); } else if (w === 'look') { if (chance(.3)) yield* show(p, Y, g.film); else if (chance(.5)) glance(p, beside(p, 260).find(o => o.talk > 0), 1); } else if (w === 'go') { p.stoop = 6; if (chance(.25)) p.say(pick(['开始啦！', '我猜橘猫赢', '嘘——']), 1); yield* p.wait(rand(.6, 1.4)); p.stoop = 0; } continue;
      }
      /* in between everybody has something small to do */
      const l = [[2.2, 'look']], q = beside(p), mate = q.find(o => o.id === COUPLE[p.id]), bowl = Y.bowl; if (bowl && (bowl.who === p || !kit && !p.laid && bowl.who.far(p) < 92)) l.push([bowl.who === p ? 4 : 2.6, 'nibble']); if (kit === 'tea') l.push([2.4, 'sip']); if (kit === 'knit') l.push([6, 'knit']); if (shared) l.push([7, 'seeds']); if (q.length) l.push([1.6, 'talk']); if (mate) l.push([2, 'close']); if (lap?.by?.spot === lap && lap.by.lying) l.push([4, 'stroke']); if (back) l.push([1.6, 'back']); if (late() && elder && Y.t - dozed > 25 && bowl?.who !== p) l.push([1.4, 'doze']); if (small) l.push([1.6, 'turn'], [1.4, 'rock']);
      let n = rand(l.reduce((a, e) => a + e[0], 0)); const what = (l.find(e => (n -= e[0]) < 0) || l[0])[1];
      if (what === 'look') { p.tilt = rand(-5, 5); p.bow = rand(-2, 2); yield* some(p, rand(1.4, 3.6), stop); p.tilt = p.bow = 0; }
      else if (what === 'nibble') yield* nibble(p, Y, stop); else if (what === 'seeds') yield* CT.yardManners.crack(p, Y, shared, stop); else if (what === 'sip') { yield* sip(p); p.hold = { 0: { id: 'cup', y: -3 } }; yield* some(p, rand(1, 2.5), stop); }
      else if (what === 'knit') { /* the eyes go to the needles and back to the screen */ const down = chance(.6); if (down) p.gaze = null; p.bow = down ? 9 : 1; yield* some(p, rand(1.6, 3.4), stop, t => knits(p, t, p.dt)); p.gaze = SCREEN; p.bow = 0; }
      else if (what === 'talk') { const o2 = pick(q), d = sideOf(p, o2), to = call(p, o2); glance(p, o2, 1.7); glance(o2, p, 1.9); p.lurch = 5 * d; p.tilt = rand(-3, 3); if (chance(.4)) p.say(pick(g?.kind === 'news' ? ['这里我们去过', '真的吗？', '时间过得真快', '它说得真清楚', ...(to ? [to + '，听见了吗？'] : [])] : g?.kind === 'tennis' ? ['打得真好', '你猜谁会赢？', '好球！', ...(to ? [to + '，咱们也打一局？'] : [])] : ['这个好看', '再看一集吧', '它好像妹宝', '你猜谁会赢？', ...(to && bowl ? [to + '，吃爆米花吗？'] : []), ...(to ? [to + '，你看那只'] : [])]), 1.5); else p.talk = rand(1, 1.8); yield* some(p, rand(1.5, 2.2), stop); p.lurch = p.tilt = 0; }
      else if (what === 'close') { /* a shoulder to lean on */ const d = sideOf(p, mate); p.lurch = 7 * d; yield* some(p, rand(3, 6), stop, t => { p.tilt = 7 * d * (p.doll.side < 0 ? 1 : -1) * near(.6, t, 9) * (Math.abs(p.doll.deg) < 90 ? 1 : -1); }); p.lurch = p.tilt = 0; }
      else if (what === 'stroke') { if (lap.by && lap.by.spot === lap) yield* Y.fondle(p, lap.by, rand(2, 4)); yield* some(p, rand(.4, 1), stop); }
      else if (what === 'back') { p.pose(back, .8); yield* some(p, rand(4, 8), stop); p.pose(easy, .6); yield* p.wait(.4); }
      else if (what === 'doze') { yield* doze(p, Y, stop); dozed = Y.t; }
      else if (what === 'turn') { const o2 = pick(Y.people.filter(e => e !== p && e.gaze && e.far(p) < 330)); if (o2) { glance(p, o2, 1.6); p.say(pick(['你们看你们看！', '那只是我！', '它又摔啦', '好想养一只～']), 1.3); yield* some(p, 1.6, stop); } }
      else if (what === 'rock') { yield* some(p, rand(1.6, 3), stop, (t, s) => { p.lurch = 6 * Math.sin(t * 4.4) * near(.3, t, s, .4); }); p.lurch = 0; }
      if (chance(.3)) yield* some(p, rand(.3, 1), stop);
    }
  };

  /* the news is watched in the same way */ A.news = A.watch; spots.news = spots.watch;

  /* ---------- enough for today ---------- */
  /* how many minutes, that is seconds, there are until somebody has something else to do */
  const left = (p, Y) => { const m = Y.sky.minute, t = CT.yardTurns.list.find(e => (e.kind === 'play' || e.kind === 'tv') && e.id === p.id && m >= e.from && m < e.to); return t ? t.to - m : 99; };
  const stretch = function* (p, Y, yawn) { p.palm = ['relax', 'relax']; p.both(front(p, 5, 27, 14), front(p, 5, 27, -14), 8); if (yawn) Y.sound('yawn', p, { v: .4, rate: .6 }); yield* some(p, 1.7, null, t => { const k = near(.5, t, 1.7, .5); p.bow = -9 * k; p.stoop = -5 * k; p.gape = yawn && k > .5 ? 1 : 0; p.shut = k > .6 ? 1 : 0; }); p.gape = p.shut = p.bow = p.stoop = 0; p.palm = null; p.both(); yield* p.wait(.3); };
  const ENOUGH = ['真好玩！', '下次还玩这个', '手都酸了～', '今天玩得真开心', '明天继续～'], MORE = ['再玩一局嘛～', '还想玩！', '明天还要玩！'];
  /* The controllers go back to the console, the screen turns dark, and until everybody goes there is something to laugh about */
  const enough = function* (p, Y) {
    const g = Y.play, tidy = g && (g.tidy ||= Y.people.filter(o => o.ready && !o.gone && !o.def.small).sort((a, b) => a.far(SCREEN) - b.far(SCREEN))[0] || p); p.gaze = null; rest(p); p.dip = p.want = 0; p.steps = false; p.drift = undefined; yield* p.wait(rand(.1, .7)); const mates = () => Y.people.filter(o => o !== p && !o.gone && o.deed === 'play' && o.far(p) < 280);
    if (tidy === p) {
      if (chance(.6)) p.say(pick(ENOUGH), 1.4); yield* p.wait(.5); yield* p.up(); p.hold = { 0: { id: 'wand0', y: -1, size: .9 }, 1: { id: 'wand1', y: -1, size: .9 } }; p.both(front(p, 15, -25, 9), front(p, 15, -25, -9), 9); yield* p.go(-1304, -419.5, 1, { deg: 0 });
      p.stoop = 15; p.dip = 5; p.both([-1262, F + 53, -412], [-1262, F + 53, -428], 9); yield* p.wait(.6); p.hold = {}; Y.sound('block', p, { v: .5, rate: 1.5 }); yield* p.wait(.25); p.both(); p.stoop = p.dip = 0; yield* p.wait(.3); Y.sound('snap', p, { v: .3, rate: 1.4 }); p.ready = null; yield* p.wait(.5);
    } else { p.ready = null; p.hold = {}; p.both(); if (chance(.7)) p.say(pick(p.def.small ? MORE : ENOUGH), 1.4); if (chance(.6)) yield* stretch(p, Y); else yield* p.wait(.6); }
    for (;;) { const o = pick(mates()); if (o) { if (!p.seat) yield* p.face(Math.atan2(o.z - p.z, o.x - p.x) / RAD, .3); glance(p, o, 2); if (chance(.6)) p.talk = rand(1, 1.8); if (chance(.35)) { p.quake = 0; yield* some(p, .9, null, t => { p.quake = Math.sin(t * 27) * .6; p.gape = Math.sin(t * 9) > 0 ? 1 : 0; }); p.quake = p.gape = 0; } } yield* p.wait(rand(.8, 1.8)); }
  };
  /* Bedtime: what one has in the hands is put away, one yawns, and they say good night to each other */
  const goodnight = function* (p, Y) {
    yield* p.wait(rand(0, 1.4)); if (Y.bowl?.who === p) Y.bowl = null; p.gaze = null; p.hold = {}; rest(p); p.both(); if (chance(.65) && !p.laid) yield* stretch(p, Y, true); const small = p.def.small, l = beside(p, 260), o = pick(l); if (o) glance(p, o, 1.6); p.say(pick(small ? ['还想看嘛～', '呵——好困', '大家晚安！'] : ['晚安～', '真好看', '该睡觉啦', '明天接着看']), 1.4); if (small && o && !(o.talk > 0)) { yield* p.wait(1); o.say(pick(['晚安，小宝贝', '快去刷牙～', '做个好梦']), 1.4); } for (;;) yield* p.wait(1);
  };

  /* ---------- the cats watch too ---------- */
  /* Where a cat sits before the screen without being in anybody's way */
  const MATS = [[-1337.1, -502.1], [-1361.1, -560.1], [-1365.1, -476.1], [-1353.1, -390.1]], Q = CT.poses;
  const join = function* (c, Y, [x, z]) {
    yield* c.travel(x + rand(-4, 4), z + rand(-4, 4), 'walk', 5, 1); if (c.far({ x, z }) > 24 || c.lv !== 1) return; yield* c.face(Math.atan2(SCREEN.z - c.z, SCREEN.x - c.x), .25); c.want = 0; yield* c.be(Q.sit, .5); const { name } = c.def, who = Y.people.filter(p => !p.gone && p.gaze && !(p.talk > 0) && p.far(c) < 330); if (who.length && chance(.55)) pick(who).say(pick([name + '也来看啦', name + '，挡住啦～', '快看，' + name + '在看呢', name + '，这个好看吗？']), 1.5);
    let low = false, seen = Y.play?.cue?.n ?? 0; const end = Y.t + rand(20, 48); while (Y.t < end && Y.play) {
      c.look = chance(.85) ? Y.star : Y.interest(c); const n = Y.play.cue?.n ?? 0; if (n > seen) { seen = n; pick(c.ears).kick(rand(6, 10)); if (!low && chance(.3)) { /* a paw wants to know what that is */ c.wig = 1; yield* c.wait(.3); c.punch = { leg: chance(.5) ? 'fl' : 'fr', t: 0 }; yield* c.wait(.45); c.wig = 0; } }
      if (!low && chance(.22)) { low = true; yield* c.be(Q.loaf, .8); } else if (chance(.16)) c.blinkSlow(); else if (!low && chance(.1)) yield* c.wash(1); yield* c.wait(rand(1, 2.4)); }
    c.look = null; yield* c.wait(rand(.3, 1.2));
  };
  const audience = Y => {
    if (!Y.play || Y.t < (Y.joinAt || 0)) return; Y.joinAt = Y.t + rand(6, 14); const there = Y.cats.filter(c => c.mat && c.mat.story === c.story), most = Y.play.kind === 'tennis' ? 2 : 3; if (there.length >= most) return;
    const free = MATS.filter(m => !there.some(c => c.mat.at === m) && !Y.cats.some(c => c.lv === 1 && Math.hypot(c.x - m[0], c.z - m[1]) < 40) && !Y.people.some(p => !p.gone && p.lv === 1 && Math.hypot(p.x - m[0], p.z - m[1]) < 44)); if (!free.length) return; const at = free[0], [x, z] = at;
    const c = Y.idle().filter(q => !there.includes(q) && !q.promised && !q.hoping && !(q.spot && q.spot.jump) && q.far({ x, z }) + (q.lv === 1 ? 0 : 260) < 900).map(q => [(q.far({ x, z }) + 60) * (q === Y.me ? .4 : rand(.7, 1.5)), q]).sort((a, b) => a[0] - b[0])[0]?.[1]; if (!c) return; c.tell(join(c, Y, at), 'sit'); c.mat = { at, story: c.story };
  };

  /* ---------- the race ---------- */
  const SHOUT = { go: ['出发！', '冲呀！'], fish: ['小鱼到手！', '吃到啦～'], spin: ['哎呀！', '谁的毛线球！', '转晕啦～'], lead: ['我第一啦！', '冲冲冲！'], pass: ['超过你啦！', '让一让～'], passed: ['等等我！', '别跑！'], win: ['赢啦！', '第一名！', '耶！'], late: ['差一点点', '再来一局！', '你太快啦'] }, OFTEN = { go: .3, fish: .16, spin: .75, lead: .6, pass: .4, passed: .4, win: 1, late: .5 };
  /* The controller lies in both hands. It turns with the wheel, the body goes into the curve with it, and what happens to the kitten goes through the arms. */
  const race = function* (p, Y, i, seat) {
    const o = SEATS[seat], { q } = p.doll, base = held(o.pose || (p.def.small ? P.kneel : table(p)), { ...HOLD, lean: 2 }), pad = { id: 'pad' + PAD[i], f: 20, u: -23, rot: 0, hands: true, size: .3 + .7 * q }; yield* p.sit(o, base); p.gaze = SCREEN; p.hold = { both: pad, grip: [1, 1] }; p.both(() => p.doll.front(pad.f, pad.u - .6, 10.5), () => p.doll.front(pad.f, pad.u - .6, -10.5), 38); p.ready = { game: 'race', i, at: i }; p.done = () => { p.ready = null; };
    let seen = 0, cue = 0, what = '', since = 9, looked = false; const a0 = rand(9);
    for (;;) {
      const g = Y.play; if (!g || g.kind !== 'race') { yield; continue; } if (g.finished) { yield* enough(p, Y); return; } const k = g.karts[i], { dt } = p, go = g.phase === 'go'; since += dt;
      const now = w => { what = w; since = 0; looked = false; if (chance(OFTEN[w])) p.say(pick(SHOUT[w]), w === 'win' ? 1.6 : 1); }; if (k.news && k.news.n > seen) { seen = k.news.n; if (g.t - k.news.t < .5) now(k.news.what); } if (g.cue && g.cue.n > cue) { cue = g.cue.n; if (g.t - g.cue.t < .5) { if (g.cue.what === 'go') now('go'); else if (g.cue.what === 'cup' && g.first !== k && what !== 'late') now('late'); } }
      let f = 20, u = -23, stoop = 5, bow = 2, lurch = 0, tilt = 0, rot = 0, gape = 0, shake = 0; const see = Math.abs(p.doll.deg) < 90 ? 1 : -1;
      if (g.phase === 'line') { stoop = 2 + 7 * smooth(.6, 3.2, g.since); bow = 1; } else if (go) { lurch = k.lean * 13; rot = k.lean * .4 * see * p.doll.side; stoop = 5 + 1.6 * k.rank; u += .55 * Math.sin(p.t * 21 + a0) * (Math.sin(p.t * 1.7 + a0) > 0 ? 1 : .25); tilt = -k.lean * 4 * see; }
      if (what === 'spin' && since < 1.5) { const a = near(.09, since, 1.5, .5); u += 10 * a; f += 3 * a; stoop -= 10 * a; lurch += 10 * Math.sin(since * 15) * Math.exp(-since * 2.2); gape = since < .75 ? 1 : 0; rot += .5 * Math.sin(since * 13) * a; }
      else if (what === 'go' && since < .5) { u += 4 * Math.sin(Math.PI * since / .5); stoop += 3; } else if (what === 'fish' && since < .45) u += 4.5 * Math.sin(Math.PI * since / .45);
      else if (what === 'lead' && since < 1.5) { const a = near(.2, since, 1.5, .4); stoop -= 6 * a; shake = .5 * Math.sin(since * 24) * a; gape = Math.sin(since * 9) > 0 ? 1 : 0; } else if (what === 'pass' && since < 1) stoop -= 3; else if (what === 'passed' && since < 1.8) { stoop += 5 * near(.2, since, 1.8, .5); bow += 3; }
      else if (what === 'win' && since < 3.6) { /* both arms with the controller go up over the head */ const a = near(.16, since, 3.6, .5); f = lerp(f, 5, a); u = lerp(u, 27, a) + 1.6 * Math.sin(since * 12) * a; stoop = -3 * a; bow = -6 * a; lurch = 7 * Math.sin(since * 6) * a; gape = since < 2.6 && Math.sin(since * 6) > -.4 ? 1 : 0; shake = .6 * Math.sin(since * 12) * a; }
      else if (what === 'late' && since < 3) { const a = near(.4, since, 3, .8); u = lerp(u, -33, a); stoop = lerp(stoop, 9, a); bow = lerp(bow, 11, a); tilt = 5 * a; }
      if (g.phase === 'cup' && !looked && since > (what === 'win' ? 3 : 1.4)) { looked = true; const l = beside(p, 260), w = l.find(e => e.ready && g.karts[e.ready.i] === g.first); glance(p, w || pick(l), rand(1.4, 2.4)); p.talk = rand(.8, 1.4); }
      const d = 11; pad.f = damp(pad.f, f, d, dt); pad.u = damp(pad.u, u, d, dt); pad.rot = damp(pad.rot, rot, 10, dt); p.stoop = stoop; p.bow = bow; p.tilt = tilt; p.lurch = lurch; p.gape = gape; p.quake = shake; yield;
    }
  };

  /* ---------- tennis ---------- */
  /* Where the hand goes in a stroke: seconds before or after the ball is there, then before the body, up from the neck, and out to the side of that hand */
  const STROKE = { drive: [[-.6, 21, -21, 9], [-.34, -4, -14, 40], [-.14, 4, -17, 45], [0, 36, -11, 16], [.09, 31, -1, -9], [.24, 17, 6, -20], [.62, 21, -21, 9]], back: [[-.6, 21, -21, 9], [-.34, 12, -13, -24], [-.14, 16, -17, -23], [0, 36, -11, 8], [.09, 30, -3, 30], [.24, 8, 4, 43], [.62, 21, -21, 9]], over: [[-.62, 21, -21, 9], [-.38, -4, 20, 24], [-.16, -11, 29, 17], [0, 20, 37, 9], [.09, 37, 12, 3], [.26, 24, -31, -9], [.66, 21, -21, 9]] };
  const along = (l, t) => { let i = 0; while (i < l.length - 2 && t > l[i + 1][0]) i++; const a = l[i], b = l[i + 1], k = clamp((t - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)]; };
  /* the controller goes on where the forearm points, its tip a little raised */
  const wield = p => { const w = p.hold[0]; if (!w) return; const { side, arms } = p.doll, phi = arms[side > 0 ? 0 : 1].phi, c = Math.cos(phi), to = phi + .55 * c, f = side; w.rot = (w.rot || 0) + wrapAngle(Math.atan2(-f * Math.cos(to), Math.sin(to)) - (w.rot || 0)) * (1 - Math.exp(-22 * p.dt)); };
  /* a step to the side or two, as long as one is not where one wants to be */
  const step = (p, x, z) => { const d = p.far({ x, z }); if (d > (p.steps ? 2.5 : 9)) { p.steps = true; p.g = p.gaits.walk; p.drift = Math.atan2(z - p.z, x - p.x); p.want = Math.min(44, d * 4 + 8); } else { p.steps = false; p.want = 0; p.drift = undefined; } };
  const tennis = function* (p, Y, i, n) {
    const id = () => { const g = Y.play && Y.play.kind === 'tennis' ? Y.play : null; if (n === 4) return i; if (n === 2) return i * 2; const j = (g?.pair || [0, 1]).indexOf(i); return j < 0 ? -1 : j * 2; }; p.ready = { game: 'tennis', i, n, at: -1 }; p.done = () => { p.ready = null; p.steps = false; }; let where = -9, seen = 0;
    for (;;) {
      const me = id(), g = Y.play?.kind === 'tennis' ? Y.play : null; if (g && g.finished) { yield* enough(p, Y); return; }
      /* the third one sits before them, calls out, and waits for a turn */
      if (me < 0) { if (where !== me) { where = me; p.ready.at = -1; p.hold = {}; p.both(); p.steps = false; yield* p.sit(SEATS[1], held(SEATS[1].pose, { lean: 3 })); p.gaze = SCREEN; if (!p.now) p.say(pick(['下一个是我！', '你们先打']), 1.2); } const c = g?.cue; if (c && c.n > seen) { seen = c.n; yield* p.wait(rand(.1, .4)); if (c.what === 'point') { if (chance(.7)) yield* cheer(p, Y); } else if (c.what === 'set') { yield* cheer(p, Y); } continue; } if (chance(.4)) glance(p, pick(beside(p, 160)), 1.2); if (chance(.3)) p.say(pick(['加油！', '往左往左', '接住！']), 1); yield* some(p, rand(1, 2.4), () => id() >= 0 || (g?.cue?.n ?? 0) > seen); continue; }
      const j = n === 4 ? me : me / 2, [x, z] = STAND[n === 4 ? 4 : 2][j], base = towards(x, z) + ASIDE;
      if (where !== me) { where = me; p.ready.at = -1; yield* p.go(x, z, 1, { deg: base }); p.pose(P.stand, .3); p.gaze = SCREEN; p.hold = { 0: { id: 'wand' + PAD[me], y: 1.5, rot: 0, size: .9 } }; p.hand(0, front(p, 21, -21, 9), 12); if (!p.now) { yield* p.wait(.4); if (chance(.4)) p.say(pick(['来吧！', '看我的', '准备好啦']), 1); } p.ready.at = me; seen = g?.cue?.n ?? 0; }
      if (!g) { p.dip = 1.6 + 1.4 * Math.sin(p.t * 8); wield(p); yield; continue; }
      const f = g.f.find(e => e.id === me); if (!f) { yield; continue; }
      const c = g.cue; if (c && c.n > seen) { seen = c.n; p.want = 0; p.drift = undefined; p.steps = false; p.dip = p.stoop = 0; p.aim = base * RAD; yield* p.wait(rand(.05, .22)); const won = (c.what === 'set' ? g.won : g.last) === (f.near ? 0 : 1); yield* after(p, Y, g, won, c, base, i, n); p.aim = base * RAD; p.hand(0, front(p, 21, -21, 9), 12); continue; }
      /* on the toes, always moving a little; then back with the arm, and through the ball when it is there */
      const t = g.t - (Math.abs(g.t - f.due) < Math.abs(g.t - f.hit) ? f.due : f.hit), sgn = p.doll.side < 0 ? 1 : -1, way = f.way === 'over' ? 'over' : f.side * sgn > 0 ? 'drive' : 'back', on = t > -.62 && t < .62 && g.phase !== 'cup', [a, b, s] = on ? along(STROKE[way], t + .05) : [21, -21 + Math.sin(p.t * 7.6) * 1.2, 9], turn = on ? (way === 'back' ? -.6 : 1) * sgn * (16 * smooth(-.6, -.2, t) - 52 * smooth(-.14, .16, t) + 36 * smooth(.25, .62, t)) : 0;
      p.hand(0, p.doll.front(a, b, s), on ? 40 : 12); p.hand(1, on && way === 'over' && t < 0 ? p.doll.front(14, 14, -14) : p.doll.front(15, -24, -13), 11); p.aim = (base + turn) * RAD; p.dip = on ? 2.4 + 3.4 * near(.3, t + .62, .62, .2) : 1.7 + 1.5 * Math.sin(p.t * 7.6 + i); p.stoop = on ? (way === 'over' ? (t < 0 ? -6 : 9) : 6) : 5; p.bow = 0; if (on && Math.abs(t) < p.dt * .8) Y.sound('sweep', p, { v: .42, rate: rand(1.3, 1.5) }); wield(p);
      const h = towards(x, z) * RAD, r = clamp(f.x - f.home, -1, 1) * 17 * (f.near ? 1 : -1); step(p, x - Math.sin(h) * r, z + Math.cos(h) * r); yield;
    }
  };
  /* after a point, and after a whole set: joy, or not, and always a word to the others */
  const after = function* (p, Y, g, won, c, base, i, n) {
    const set = c.what === 'set', l = beside(p, 170), partner = n === 4 ? l.find(o => o.ready && (o.ready.i ^ 1) === i) : null, wave = t => { wield(p); };
    /* whether the two of a pair clap their hands together, and when, is the same for both of them */ const five = won && partner ? ((g.fives ||= {})[c.n] ??= chance(set ? .95 : .6) ? c.t + (set ? 2.6 : 1.85) : 0) : 0, until = five ? five - 1.1 : 1e9;
    if (won) {
      if (chance(set ? .9 : .5)) p.say(pick(set ? ['赢啦！', '太棒了！', '冠军！'] : ['好球！', '漂亮！', '得分～']), 1.2);
      if (set || chance(.4)) { p.palm = [null, 'open']; p.both(front(p, 4, 29, 15), front(p, 4, 28, -15), 15); p.gape = 1; p.bow = -6; if (chance(.8)) for (let k = 0, m = p.def.small ? 3 : set ? 2 : 1; k < m && g.t < until - .3; k++) yield* p.hop(1); else yield* some(p, .8, () => g.t > until, wave); p.gape = 0; } else { /* the fist: down, and down again */ for (let k = 0; k < 2 && g.t < until - .2; k++) { p.hand(0, front(p, 17, 3, 13), 16); yield* some(p, .2, null, wave); p.hand(0, front(p, 20, -15, 12), 24); p.dip = 4; yield* some(p, .22, null, wave); p.dip = 0; } }
      p.bow = 0; p.palm = null; p.both(front(p, 17, -27, 11), null, 9);
      if (five) { /* they turn to one another, both draw back a hand, and the hands meet in the middle */
        while (g.t < until) { wield(p); yield; } const a = Math.atan2(partner.z - p.z, partner.x - p.x), c_ = Math.cos(a), s_ = Math.sin(a), mx = (p.x + partner.x) / 2, mz = (p.z + partner.z) / 2, my = F + 116 * Math.min(p.doll.q, partner.doll.q), to = (back, up, v) => p.hand(1, [mx - c_ * back, my + up, mz - s_ * back], v); let d = wrapAngle(a - base * RAD); /* who would have to turn right round turns towards us, and not quite so far */ if (Math.abs(d) > 2.2) d = (d < 0 ? d + TAU : d) - .8;
        glance(p, partner, 1.9); p.palm = [null, 'open']; to(22, -15, 8); while (g.t < five - .12) { p.aim = base * RAD + d; step(p, mx - c_ * 27, mz - s_ * 27); wield(p); yield; } p.want = 0; p.drift = undefined; p.steps = false; to(.8, 3, 36);
        while (g.t < five) { wield(p); yield; } if (i < (i ^ 1)) Y.sound('pat', p, { v: .7, rate: 1.5 }); p.gape = 1; yield* some(p, .14, null, wave); to(16, -9, 12); yield* some(p, .22, null, wave); p.gape = 0; p.palm = null; p.hand(1); }
      else if (l.length) { const o = pick(l); yield* p.face(Math.atan2(o.z - p.z, o.x - p.x) / RAD * .5 + base * .5, .3); glance(p, o, 1.4); p.talk = 1; yield* some(p, .9, null, wave); }
    } else {
      if (chance(set ? .7 : .42)) p.say(pick(set ? ['再来一局！', '恭喜恭喜', '手酸啦～'] : ['哎呀', '没打到！', '好险好险', '太快了吧']), 1.2); p.hand(0, null); p.stoop = 9; p.bow = 11; p.dip = 2; yield* some(p, rand(.5, .9), null, wave); if (chance(.5)) { p.stoop = 2; p.bow = 5; p.tilt = 6; p.hand(1, front(p, 2, 13, -10), 9); yield* some(p, .9, null, t => { p.tilt = 6 + Math.sin(t * 14) * 1.5; wield(p); }); p.tilt = 0; p.hand(1); } p.stoop = p.bow = p.dip = 0; if (l.length) { glance(p, pick(l), 1.6); p.quake = 0; yield* some(p, .7, null, t => { p.quake = Math.sin(t * 27) * .5; wield(p); }); p.quake = 0; }
    }
    if (set) { yield* p.face(lerp(base, 60, .8), .3); if (chance(.5)) p.hello = 1.3; yield* some(p, rand(1, 1.8), null, wave); }
    p.pose(P.stand, .3); while (g.phase === 'point' && g.since < 2.3) { wield(p); yield; }
  };
  A.play = function* (p, Y, game, i, n, seat) { yield* game === 'race' ? race(p, Y, i, seat) : tennis(p, Y, i, n); };

  /* ---------- what is on ---------- */
  Object.assign(CT.yardManners, { front, near, some, beside, glance, sideOf, rest, laugh, cheer, stretch, COUPLE });
  CT.yardShows = {
    SEATS, SCREEN, /* where the console stands */ CONSOLE: [-1260, F + 47, -419.5],
    /* a finger on the television in the middle of a game */
    disturb(Y) { const news = Y.play?.kind === 'news', p = pick(Y.people.filter(e => (news ? e.deed === 'news' && e.seat : e.ready))); if (p && !(p.told_ > Y.t)) { p.told_ = Y.t + 3; p.say(pick(news ? ['正看新闻呢～', '咦，怎么跳过去了？', '下一条是什么？'] : ['哎呀，正玩着呢', '别挡着呀～', '等我们打完这局']), 1.4); } },
    /* who plays and who watches with whom on a new day */
    draw({ give, lot, over, ALL }) {
      /* the match that grandpa and grandma play every morning */ ['grandpa', 'grandma'].forEach((id, i) => give({ kind: 'play', from: at(9, 50), to: at(10, 45), what: ['play', 'tennis', i, 2, i] }, id));
      const KEEN = { girl: 3, dad: 2, mum: 2, grandpa: .7, grandma: .7, pop: 1.2, nana: 1.1 }, had = this.had ||= {}, some_ = (list, n, weight) => { const l = [...list], out = []; while (out.length < n && l.length) { const e = lot(l, weight); out.push(e); l.splice(l.indexOf(e), 1); } return out; }; for (const id of ALL) had[id] = (had[id] || 0) * .6;
      const session = (from, to, n, not = []) => { const who = some_(ALL.filter(id => !not.includes(id)), n, id => KEEN[id] / (1 + 1.6 * had[id])), game = chance(this.lastly === 'race' ? .5 : .85) ? 'race' : 'tennis', seats = some_(/* on the one sofa or on the other, and on the two cushions */ pick([[0, 1, 2, 3, 4], [3, 4, 8, 9, 10, 11]]), n, () => 1); this.lastly = game; /* a child would rather sit on a cushion */ const k = who.indexOf('girl'), c = seats.findIndex(s => s === 3 || s === 4); if (k >= 0 && c >= 0 && chance(.7)) [seats[k], seats[c]] = [seats[c], seats[k]]; who.forEach((id, i) => { had[id]++; give({ kind: 'play', from, to, what: ['play', game, i, n, seats[i]] }, id); }); };
      session(at(14, 18), at(15, 28), pick([2, 3, 3, 4, 4]));
      /* The evening: all seven sit on the two sofas, with one bowl of popcorn, tea, melon seeds, some knitting. The child has a place on the first one, mostly in the middle, with one couple beside it, rather grandpa and grandma, who have seen the news there; the two other couples share the second one. */
      const PAIRS = [['grandpa', 'grandma'], ['pop', 'nana'], ['dad', 'mum']], two = l => (chance(.5) ? l : [l[1], l[0]]), first = lot([0, 1, 2], i => [3, 1, 1.5][i]), child = chance(.6) ? 1 : pick([0, 2]), by = this.places = {}, rest_ = [0, 1, 2].filter(s => s !== child); two(PAIRS[first]).forEach((id, i) => { by[id] = rest_[i]; }); two(PAIRS.filter((l, i) => i !== first)).flatMap(two).forEach((id, i) => { by[id] = 8 + i; });
      const mid = Object.keys(by).find(id => by[id] === 1), bowl = child === 1 || chance(.3) ? 'girl' : mid || 'girl', tea = some_(Object.keys(by).filter(id => id !== bowl), 2, () => 1), knit = Object.keys(by).filter(id => id !== bowl && !tea.includes(id) && /grandma|nana|grandpa|mum/.test(id)), one = knit.length && chance(.65) ? pick(knit) : null, /* melon seeds for pop and nana, wherever there is room for the bowl */ husks = ['pop', 'nana'].filter(id => id !== bowl && !tea.includes(id) && id !== one && chance(.8)); for (const id in by) give({ kind: 'tv', from: at(19, 46), to: at(20, 57), what: ['watch', by[id], id === bowl ? 'popcorn' : tea.includes(id) ? 'tea' : id === one ? 'knit' : husks.includes(id) ? 'seeds' : ''] }, id); give({ kind: 'tv', from: at(19, 46), to: at(20, 50), what: ['watch', child, bowl === 'girl' ? 'popcorn' : ''] }, 'girl');
      /* and who reads the story, and who listens */
      const [reads, hears] = some_(ALL.filter(id => id !== 'girl' && id !== 'pop' && id !== 'dad' && !over[id].some(t => t.from < at(21, 27) && t.to > at(20, 57))), 2, id => 1 / (1 + 2 * (had['read' + id] || 0))); had['read' + reads] = 1 + (had['read' + reads] || 0); give({ kind: 'story', from: at(20, 57), to: at(21, 27), what: ['story', 0] }, reads); give({ kind: 'story', from: at(20, 57), to: at(21, 27), what: ['story', 2] }, hears);
    },
    /* Everything on the screen goes on; what is on depends on who is there. Answers it, or nothing when nobody is. */
    step(Y, dt) {
      const here = Y.people.filter(p => !p.gone), on = here.filter(p => p.ready), all = Y.people.filter(p => p.deed === 'play'); let q = Y.play; const old = q;
      if (on.length && (on.length > 1 || all.length < 2 || q && q.kind === on[0].ready.game)) {
        const { game, n } = on[0].ready; if (!q || q.kind !== game || n && q.n !== n) { q = game === 'race' ? new Race() : new Tennis(n === 4); if (game === 'race') { q.left = left(on[0], Y); q.line(); } q.n = n; q.pair = [0, 1]; q.out = 2; q.opened = Y.t; q.sets_ = 0; }
        /* one after the other has a turn: whoever has lost hands over */ if (game === 'tennis' && q.n === 3 && q.sets !== q.sets_) { q.sets_ = q.sets; const k = q.won ? 0 : 1; [q.pair[k], q.out] = [q.out, q.pair[k]]; q.opened = Y.t; }
        /* They give the others a moment to come, and at tennis nobody plays without an opponent. Who comes later to a race takes the controller and joins in. */ const ago = Y.t - q.opened; q.wait = game === 'race' ? ago < 5 && on.length < all.length : ago < 20 && (on.filter(p => p.ready.at >= 0).length < 2 || ago < 7 && q.f.some(f => !on.some(p => p.ready.at === f.id)));
        /* they stop after a race or a point, and not in the middle of it, unless it gets too late */ q.left = left(on[0], Y); if (!q.finished && (q.left < 8 || (game === 'race' ? q.phase === 'cup' && q.since > 5 && q.left < 26 : q.left < 15 && (q.phase === 'serve' || q.since > 1.7 && q.phase !== 'rally')))) q.finished = true; if (q.finished) { q.wait = true; if (q.phase === 'cup' && game === 'race') q.since = Math.min(q.since, 6.2); }
      } else if (here.some(p => p.deed === 'news' && p.seat)) { if (!q || q.kind !== 'news') q = new News(); } else if (here.some(p => p.deed === 'watch' && p.seat)) { if (!q || q.kind !== 'evening') q = new Evening(here.filter(p => p.deed === 'watch').length < 2); } else q = null;
      if (q) q.step(Math.min(dt, .05)); if (q !== old) Y.toned = 0; Y.play = q; audience(Y); return q;
    },
  };
}

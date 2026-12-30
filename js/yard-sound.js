/* What there is to hear in the yard, and how loud. One listens from where one looks: what goes on in the middle of the window is
   near, what lies at its edge or beyond is far. Whoever comes closer hears the small things as well, the needles of somebody who
   knits and the chopsticks at the rim of a bowl, and then the brook and the birds stay behind the walls. What sounds with every
   movement of a hand is taken from that movement itself. The strips are made in sound-make.js and played by audio.js. */
{
  const { TAU, clamp, lerp, smooth, rand, pick, chance } = CT, S = CT.yardSet, V = CT.yardView, MAP = CT.yardMap, Sky = CT.yardSky, A = CT.audio, LEVEL = S.LEVEL, [, F, U] = LEVEL, HOUR = 60;
  /* small sounds reach only those who are near; those of the country round about are the same nearly everywhere */
  const SMALL = new Set('tread tread_mat tread_out tread_snow stair paw paw_mat paw_sand sip clink pour chop snap tile block type page broom snip needle brush stitch spade creak tick fire simmer tap tank telly robot washer hum50 cloth nibble kibble lap purr snore drip crisp'.split(' ')), WIDE = new Set('brook rain_near rain_far wind leaves frogs sizzle minmin higurashi bellcricket cricket warbler dove kite crow owl temple'.split(' ')), /* and these carry through a house */ CLEAR = new Set('piano guitar hum mew hungry trill bell furin star'.split(' '));
  /* how heavily each of them walks: the pace at which the strips of the steps are played */
  const TREAD = { grandpa: .9, pop: .95, dad: .93, grandma: 1.02, nana: 1.06, mum: 1.1, girl: 1.3 };
  /* what it sounds like when something is put down: strip, loudness, pace */
  const DOWN = { bowl: ['clink', .5, 1.05], soup: ['clink', .45, .85], cup: ['clink', .4, .78], pot: ['block', .9, .55], fish: ['clink', .6, .7], veg: ['clink', .5, .8], onigiri: ['clink', .5, .75], sweets: ['clink', .45, .9], cake: ['clink', .45, .8], teatray: ['block', .7, .7], shogi: ['block', .9, .6], deck: ['page', .5, 1.5], drawing: ['page', .5, 1.1], basket: ['creak', .4, 1.3] };
  const NOTES = Object.fromEntries(['piano', 'guitar'].map(k => [k, CT.soundFactory().tags(k)]));
  /* straw mats lie in the old room and in the first two bedrooms */
  const straw = (x, z, lv) => (lv === 1 ? x > -190 && x < 270 && z > -250 && z < 0 : lv === 2 && x < -502 && z < -687);
  /* Tells when a value that goes to and fro turns round: 1 at its lowest, -1 at its highest, otherwise 0. `far`: how far it has to come back to count. */
  const turned = (o, v, far) => { if (o.e === undefined) { o.e = v; o.s = 0; return 0; } if (o.s >= 0) { if (v > o.e) { o.e = v; if (!o.s) o.s = 1; } else if (v < o.e - far) { o.e = v; const was = o.s; o.s = -1; return was ? -1 : 0; } } else if (v < o.e) o.e = v; else if (v > o.e + far) { o.e = v; o.s = 1; return 1; } return 0; };

  /* ---------- where it comes from ---------- */
  const wood = () => ({ x: rand(-1980, 300), y: 130, z: rand(-1550, -1320) }), roof = () => pick([{ x: rand(-1650, 60), y: 640, z: -800 }, { x: 770, y: 340, z: 20 }, { x: 339.8, y: 160, z: 955.5 }, { x: rand(-1000, 280), y: 48, z: 949 }]), lawn = () => ({ x: rand(-1400, 330), y: 6, z: rand(230, 900) }), sky = () => ({ x: rand(-900, 900), y: 900, z: rand(-500, 500) });
  /* the nearest point of the brook, which runs behind the road from one edge of the picture to the other */
  const brook = (X, Y) => { const [a, b] = V.flat(0, 0, 1241.5), dx = V.right[0], dy = -V.right[2] * V.near[1], x = clamp(((X - a) * dx + (Y - b) * dy) / (dx * dx + dy * dy), -1500, 2300); return { x, y: 0, z: 1241.5 }; };
  const AT = { tank: { x: -1073.8, y: 110, z: -211.4 }, telly: { x: -1236, y: 152, z: -493.3 }, stove: { x: -293.8, y: 80, z: -169.8 }, kettle: { x: -302.8, y: 131, z: -191.8 }, pot: { x: -770, y: 128, z: -686 }, sink: { x: -933, y: 120, z: -682 }, basin: { x: 602.2, y: 120, z: 534.8 }, washer: { x: 516.2, y: 84, z: 534.8 }, fridge: { x: -660, y: 90, z: -650 }, vendor: { x: 1202, y: 80, z: 981.4 }, spout: { x: 332.4, y: 48, z: 223.4 }, basin2: { x: -1319, y: 24, z: 883 }, clock: { x: -219.8, y: 205, z: -99.8 }, sewing: { x: 772.5, y: 116, z: 453 }, bamboo: { x: 1135, y: 150, z: 300 }, grove: { x: -1600, y: 160, z: 700 } };

  /* ---------- who calls when ---------- */
  /* h: the hour; d: month and day as one number; s: the sky. gap: seconds until the next call; times: how many in a row, and how far apart */
  /* `when`: hour, day, weather, and the hours at which the sun rises and sets */
  const dry = s => s.rain < .12 && s.fall < .3, CALLS = [
    { id: 'sparrow', gap: [.8, 3.4], times: [1, 4, .17], v: .5, from: roof, when: (h, d, s, R) => h > R - .45 && h < R + 2.7 && dry(s) }, { id: 'sparrow', gap: [6, 17], times: [1, 3, .2], v: .42, from: roof, when: (h, d, s, R, E) => h >= R + 2.7 && h < E - 1 && dry(s) },
    { id: 'whiteeye', gap: [9, 24], times: [2, 5, .24], v: .55, from: wood, when: (h, d, s, R) => (d > 1201 || d < 420) && h > R + .1 && h < 11 && dry(s) }, { id: 'warbler', gap: [13, 30], v: .9, from: wood, when: (h, d, s, R) => d > 212 && d < 620 && h > R - .2 && h < 12 && dry(s) },
    { id: 'dove', gap: [15, 38], v: .8, from: wood, when: (h, d, s, R) => h > R + .2 && h < 10.6 && dry(s) }, { id: 'kite', gap: [36, 90], v: .8, from: sky, when: (h, d, s) => h > 9.6 && h < 15.7 && s.cloud < .6 && dry(s) },
    { id: 'crow', gap: [13, 34], v: .75, from: wood, when: (h, d, s, R, E) => (h > E - 1.7 && h < E + .2 || h > R - .5 && h < R + .7) && s.rain < .5 }, { id: 'owl', gap: [26, 64], v: 1, from: wood, when: (h, d, s, R, E) => (d > 1014 || d < 401) && (h > E + 1.2 || h < R - 1.2) && dry(s) },
    { id: 'minmin', gap: [8.5, 19], v: .9, from: wood, when: (h, d, s) => d > 711 && d < 901 && h > 6.4 && h < 11.3 && dry(s) }, { id: 'higurashi', gap: [4.6, 11], v: .9, from: wood, when: (h, d, s, R, E) => d > 630 && d < 913 && (h > E - 1.9 && h < E + .3 || h > R - .5 && h < R + .7) && s.rain < .3 },
    { id: 'bellcricket', gap: [4, 8.5], v: 1, from: lawn, when: (h, d, s, R, E) => d > 811 && d < 1019 && (h > E + .3 || h < R - .9) && dry(s) }, { id: 'cricket', gap: [1.8, 4.6], v: .9, from: lawn, when: (h, d, s, R, E) => d > 815 && d < 1109 && (h > E - .2 || h < R - .1) && dry(s) },
    /* on New Year's Eve the bell of the temple is rung a hundred and eight times */
    { id: 'temple', gap: [10, 12], v: 1, from: () => ({ x: -2378, y: 60, z: -870 }), when: (h, d) => d === 1231 && h > 22.7 || d === 101 && h < 1 },
    /* snow slides from a branch */
    { id: 'snow', gap: [20, 56], v: .8, rate: .55, from: () => pick([AT.bamboo, AT.grove, { x: -929.9, y: 150, z: 606.1 }, wood()]), when: (h, d, s) => s.cover > .55 && s.fall < .3 && h > 8.4 && h < 16.4 },
  ];

  const SOUND = {
    /* How loud something at a place is, 0 to a little more than 1. Distance is counted in halves of the window. */
    heard(o, name) {
      const [a, b] = this.at(o.x, o.y ?? LEVEL[o.lv], o.z), r = Math.hypot(2 * a / this.w - 1, 2 * b / this.h - 1), W = Math.max(this.w, this.h) / 2 / this.k;
      /* in a still night one hears more */ return (this.still_ || 1) * (WIDE.has(name) ? clamp((600 / W) ** .22, .75, 1.1) / (1 + .42 * r ** 1.5) : (SMALL.has(name) ? clamp((420 / W) ** 1.1, .1, 1.35) : clamp((580 / W) ** .6, .35, 1.3)) / (CLEAR.has(name) ? 1 + .6 * r ** 1.7 : 1 + 1.1 * r ** 2.4));
    },
    /* A sound at a place, or from somebody. v: loudness; rate: pitch and pace; everything else as in audio.js. */
    sound(name, o, { v = 1, ...more } = {}) {
      if (A.still || this.mute || !A.engine || Sky.hurry && SMALL.has(name)) return; const k = this.heard(o, name) * v; /* (written so that a place that is not known is silent, too) */ if (!(k >= .03)) return; /* two of the same kind at one moment would only sound hollow */ const last = this.lately_ ||= {}; if (this.t - (last[name] ?? -9) < .022) return; last[name] = this.t;
      const lv = o.lv ?? MAP.levelAt(o.y ?? 0), inside = lv === 2 || lv === 1 && MAP.indoors(o.x, o.z, 1) > .5, y = o.y ?? LEVEL[lv]; A.play(name, clamp(this.at(o.x, y, o.z)[0] / this.w), { v: k, inside, outside: !lv, wet: inside ? .34 : .08, ...more });
    },
    /* what goes on sounding */
    drone(key, name, v, o, more) { const k = v > .01 ? v * this.heard(o, name) : 0; A.bed(key, name, k < .012 ? 0 : k, k ? clamp(this.at(o.x, o.y, o.z)[0] / this.w) : undefined, more); },
    /* a voice: a word over a head, a greeting */
    voice(p, v = 1) { const [w, rate] = A.VOICE[p.id]; this.sound('hum', p, { v, i: w * 3 + rand(3) | 0, rate }); },
    /* a note of the piano or the guitar, a signal of the little robot, some birds */
    pluck(p, n, strings) { const name = strings ? 'guitar' : 'piano', m = 72 + n, i = NOTES[name].reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a)); this.sound(name, p, { i, rate: 2 ** ((m - i) / 12), wet: .4, loose: 0 }); },
    beep(b, n) { this.sound('star', { x: b.x, y: F + 6, z: b.z, lv: 1 }, { v: .6, rate: 2 ** ([0, 2, 4, 7, 9, 12][n] / 12), wet: .3, loose: 0 }); },
    tweet(o, n, high, late = 0) { const name = high ? 'whiteeye' : 'sparrow'; for (let i = 0; i < n; i++) { this.anew(name); this.sound(name, o, { v: rand(.6, 1), loose: .06, delay: late, wet: .16 }); late += rand(.11, .22); } },
    /* several of a kind on purpose */
    anew(name) { if (this.lately_) this.lately_[name] = -9; },
    down(id, o) { const q = DOWN[id]; if (q) this.sound(q[0], o, { v: q[1], rate: q[2] }); },

    /* ---------- feet and paws ---------- */
    tread(p, v) {
      const o = { v: lerp(.55, 1.25, smooth(25, 150, v)) * (p.def.small ? .66 : 1), rate: TREAD[p.id] }; if (p.onStairs) this.sound('stair', p, o); else if (p.lv) this.sound(straw(p.x, p.z, p.lv) ? 'tread_mat' : 'tread', p, o);
      else { this.sound(this.white ? 'tread_snow' : 'tread_out', p, o); if (this.sky.wet > .5 && !this.white && chance(.35)) this.sound('plip', p, { v: .14, rate: rand(1.1, 1.7) }); }
    },
    /* a paw comes down: hardly to be heard at a walk */
    pawfall(c, v) { const run = v > 120, o = { v: run ? .9 : v > 55 ? .62 : .34, rate: 1.12 - .1 * c.def.size, wet: .05 }; if (c.lv) this.sound(straw(c.x, c.z, c.lv) ? 'paw_mat' : 'paw', c, o); else if (this.white) this.sound('snow', c, { ...o, v: o.v * .5 }); else this.sound(MAP.kind(c.x, c.z, 0) === 2 ? 'paw' : 'paw_sand', c, o); },
    /* and all four of them after a leap: on a cushion, on a step of the stairs, on boards, mats, grass or snow */
    landing(c) { const q = c.spot || c.claim; if (c.onStairs) this.sound('stair', c, { v: .3, rate: 1.6 }); else if (!c.lv && c.y < 9) this.sound(this.white ? 'snow' : 'paw_sand', c, { v: 1.3, rate: .8 }); else if (q && q.soft) this.sound('paw_mat', c, { v: 1.3, rate: .75 }); else this.sound(straw(c.x, c.z, c.lv) ? 'paw_mat' : 'land', c, { v: c.lift > 0 || c.y > LEVEL[c.lv] + 12 ? .6 : .85, rate: 1.1 - .1 * c.def.size }); },

    /* ---------- hands at work ---------- */
    /* Every occupation that repeats itself: the blade touches the board where the hand turns round below, the brush leaves the paper where it turns sideways. */
    work(p, dt) {
      const Y = this, h = p.hold, B = h.both, [L, R] = p.hands, q = p.felt ||= {}, turn = (key, v, far) => turned(q[key] ||= {}, v, far), id = h[0]?.id;
      if (B && B.id === 'knit') { if (turn('knit', L.y, .5)) Y.sound('needle', p, { v: .85 }); return; } if (id === 'fan') { if (turn('fan', L.y, 1.3)) Y.sound('cloth', p, { v: .2, rate: 1.5 }); return; } if (p.fond) { const H = p.hands[h[0] || B ? 1 : 0]; if (turn('fur', H.x + H.z, 5)) Y.sound('cloth', p, { v: .12, rate: .8 }); return; }
      switch (p.deed) {
        case 'cook': if (id === 'knife') { if (turn('y', L.y, 1.3) === 1) Y.sound('chop', p, { v: rand(.7, 1) }); } else if (id === 'ladle') { Y.pot = Y.t; if (chance(dt * .7)) Y.sound('clink', p, { v: .35, rate: .6 }); } else if (p.x < -880 && L.k > .5) Y.sink = Y.t; break;
        case 'help': if (id === 'ladle' && L.k > .5 && !p.talk && chance(dt * 2.6)) Y.sound('clink', p, { v: rand(.2, .4), rate: rand(1.1, 1.25) }); break;
        case 'dishes': if (!B && L.k > .5 && p.x < -875) { Y.sink = Y.t; if (chance(dt * 1.1)) Y.sound('clink', p, { v: rand(.35, .7), rate: rand(.78, 1.1) }); } break;
        case 'wipe': if (id && L.k > .6 && turn('x', L.x + L.z, 4)) Y.sound('cloth', p, { v: .3, rate: 1.25 }); break;
        case 'drawing': case 'draw': if (id && turn('x', L.x, 2.6)) Y.sound('brush', p, { v: .55, rate: 1.15 }); break;
        case 'write': if (id && turn('x', L.x, 2.4)) Y.sound('brush', p, { v: .34, rate: .75 }); break;
        case 'easel': if (id && L.k > .6 && turn('y', L.y, 2.2)) Y.sound('brush', p, { v: .6, rate: .92 }); break;
        case 'sew': if (p.bow > 6 && L.k > .5) Y.seam = Y.t; break;
        case 'bonsai': if (h.grip && L.k > .5 && turn('y', L.y, .7) === 1 && chance(.55)) Y.sound('snip', p, { v: .85 }); break;
        case 'basin': if (id) { if (turn('x', L.x + L.z, .7)) Y.sound('brush', p, { v: .4, rate: 1.4 }); } else if (p.stoop > 11) { Y.wash = Y.t; if (chance(dt * 1.7)) Y.sound('plip', p, { v: .4, rate: rand(1, 1.6) }); } break;
        case 'sand': if (turn('y', L.y, 2.6) === 1) Y.sound('spade', p, { v: .85 }); break;
        case 'toys': if (turn('x', L.x, 5)) Y.sound('block', p, { v: .3, rate: 1.5 }); break;
        case 'sweep': if (B && turn('r', B.rot, .07)) { if (B.id === 'shovel') { Y.sound('spade', p, { v: .8, rate: .8 }); Y.sound('tread_snow', p, { v: .5, rate: 1.2 }); } else Y.sound('broom', p, { v: q.r.s > 0 ? .95 : .5, rate: p.lv ? 1.08 : .92 }); } break;
        case 'swing': { const s = p.seat && turn('s', Y.swing.x, 6); if (s) Y.sound('creak', p, { v: .3 + Y.swing.amp * .7, rate: s > 0 ? .92 : 1.08 }); break; }
        case 'snowman': if (L.k > .6 && turn('y', L.y, 7)) Y.sound('snow', p, { v: .55, rate: .8 }); break;
        case 'feather': if (p.wand && turn('w', p.wand.x, 22)) Y.sound('sweep', p, { v: .13, rate: 1.3 }); break;
      }
    },

    /* ---------- one moment ---------- */
    listen(dt) {
      if (A.still || !A.engine || this.app.toy !== this) return; const Y = this, { sky: s, t } = this, m = s.minute, h = m / HOUR, d = Sky.date, { rise, set } = CT.yardLight.today, W = Math.max(this.w, this.h) / 2 / this.k;
      for (const p of this.people) if (!p.gone && !p.now) this.work(p, dt);
      /* the washing goes up and comes down */ for (const l of this.washing) { if (l.on !== l.was && l.was !== undefined && !Sky.hurry) { const o = { x: -1910.1, y: 140, z: l.z, lv: 0 }; this.sound('cloth', o, { v: l.on ? 1 : .7, rate: rand(.85, 1.1) }); if (l.on) this.sound('snap', o, { v: .3, rate: 1.7, delay: .3 }); } l.was = l.on; }
      /* those who sleep: a cat close by purrs, two of the grandfathers snore, softly; and somebody washes */
      for (const c of this.cats) if (c.asleep && t > (c.purrs || 0)) { c.purrs = t + rand(4.8, 5.4); if (this.heard(c, 'purr') > .55) this.sound('purr', c, { v: .4, wet: 0 }); } else if (c.lick > .7 && t > (c.licks || 0)) { c.licks = t + .483; this.sound('lap', c, { v: .32, rate: .74, wet: 0 }); }
      for (const p of this.people) if (this.asleep[p.id] && p.gone && (p.id === 'grandpa' || p.id === 'pop') && t > (p.snores || 0)) { p.snores = t + rand(3.7, 4.3); this.sound('snore', { x: p.x, y: U + 24, z: p.z, lv: 2 }, { v: p.id === 'pop' ? .55 : .8, rate: p.id === 'pop' ? 1.12 : .95, wet: .2 }); }
      if (!Sky.hurry) this.calls(dt, h, d, s); if ((this.eared = (this.eared || 0) - dt) > 0) return; this.eared = .1;

      /* how far one has leant into a room: then the weather is outside, and the music goes back a little */
      const { cam } = this, g = [[0, 0], [-.45, 0], [.45, 0], [0, -.4], [0, .4]].reduce((a, [x, y]) => a + MAP.air(cam.x + x * this.w / this.k, cam.y + y * this.h / this.k)[3], 0) / 5, lean = smooth(.3, .85, g) * smooth(520, 200, W), night = Math.max(smooth(20.5, 22.5, h), 1 - smooth(rise - .55, rise + .95, h)); this.still_ = 1 + .4 * night * (1 - Math.min(1, s.rain * 2)); A.lean(lean, night, smooth(560, 220, W));

      /* the house: what burns, boils and runs */
      const on = k => (t - (this[k] ?? -9) < .4 ? 1 : 0), fire = smooth(.1, .5, this.lamps.stove), bot = this.robot; this.drone('fire', 'fire', fire, AT.stove); this.drone('kettle', 'simmer', fire * .5, AT.kettle); this.drone('pot', 'simmer', t - (this.pot ?? -99) < 40 && this.people.some(p => p.deed === 'cook') ? 1 : 0, AT.pot, { rate: .9 }); this.drone('sink', 'tap', on('sink'), AT.sink); this.drone('basin', 'tap', on('wash'), AT.basin, { rate: 1.1 });
      this.drone('tank', 'tank', .9, AT.tank); this.drone('telly', 'telly', this.lamps.tv > .4 ? 1 : 0, AT.telly); this.programme(); this.arcade(); this.drone('washer', 'washer', h > 6.6 && h < 7.86 && !this.env.wet && !this.env.snow ? 1 : 0, AT.washer); this.drone('fridge', 'hum50', .5, AT.fridge); this.drone('vendor', 'hum50', .9, AT.vendor, { rate: .985, outside: true }); this.drone('blower', 'hum50', this.laid('blower') ? .55 : 0, { x: 142, y: 90, z: -174 }, { rate: .74 }); this.drone('seam', 'stitch', on('seam'), AT.sewing); if (bot) this.drone('robot', 'robot', bot.out ? (bot.v > 2 ? 1 : .4) : 0, { x: bot.x, y: F + 5, z: bot.z });
      /* outside: water, wind and rain, and what lives in the fields */
      const out = { outside: true, slow: .5 }, here = { x: 0, y: 0, z: 0 }, [mx, mz] = V.floor(cam.x, cam.y + 40, 0); here.x = mx; here.z = mz; const soft = 1 - .4 * smooth(.3, .8, s.cover), wind = smooth(.12, 1, s.wind * (.45 + .55 * s.gust)); this.drone('brook', 'brook', 1.25 * soft, brook(cam.x, cam.y), out); this.drone('spout', 'brook', .4 * (s.cover > .6 ? .3 : 1), AT.spout, { outside: true, rate: 1.42 }); this.drone('spout2', 'brook', .32 * (s.cover > .6 ? .3 : 1), AT.basin2, { outside: true, rate: 1.5 }); this.drone('can', 'rain_near', on('can') * .8, this.canAt || AT.spout, { outside: true, rate: 1.2 });
      this.drone('rain', 'rain_far', 1.35 * s.rain ** .6, here, out); this.drone('drops', 'rain_near', 1.2 * s.rain ** .75, here, out); this.drone('wind', 'wind', 1.35 * wind, here, out); this.drone('leaves', 'leaves', 1.3 * wind * [.55, .85, 1, .9][Sky.season()] * soft, AT.bamboo, out); this.drone('grove', 'leaves', 1.2 * wind * [.6, .9, 1, .8][Sky.season()] * soft, AT.grove, out);
      this.drone('frogs', 'frogs', d > 511 && d < 723 ? Math.max(smooth(set, set + 1, h), 1 - smooth(rise - .9, rise + .1, h)) * (s.rain > .7 ? .5 : 1) : 0, { x: 590, y: 0, z: 1497.5 }, out); this.drone('sizzle', 'sizzle', d > 711 && d < 906 && dry(s) ? smooth(10, 11.4, h) * (1 - smooth(16, 17, h)) : 0, { x: -600, y: 130, z: -1300 }, out);
    },
    /* what the programme on television brings: small birds, bubbles, a train that runs over the joints of its rails */
    programme() {
      if (!(this.lamps.tv > .5) || (this.tuned_ = (this.tuned_ ?? 1.5) - .1) > 0) return; const g = CT.yardStudio()?.cats.art.glass, n = g?.film ?? 0, o = AT.telly; if (n > 2) return;
      if (n === 0) { this.tweet(o, 2 + rand(2) | 0, chance(.4)); this.tuned_ = rand(2.4, 5); } else if (n === 1) { this.sound('plip', o, { v: .2, rate: rand(1.4, 2.2) }); this.tuned_ = rand(.4, 1.5); }
      else { if (g.rolls) for (const d of [0, .13]) { this.anew('block'); this.sound('block', o, { v: .3, rate: .62, delay: d }); } this.tuned_ = .8; }
    },
    /* and what a game brings: beeps before the start, a chime for each golden fish, the ball on the racket */
    arcade() {
      const g = this.play?.now || this.play, L = this.arcade_ ||= {}, o = AT.telly; if (!g || g.film < 3 || !(this.lamps.tv > .4)) { this.drone('kart', 'robot', 0, o); L.g = null; return; } const star = (n, v = .3, delay = 0) => { this.anew('star'); this.sound('star', o, { v, rate: 2 ** (n / 12), delay, wet: .1, loose: 0 }); };
      if (L.g !== g) { L.g = g; L.n = g.cue?.n ?? 0; L.lamp = 0; L.beat = g.beat; L.pat = g.pat; } this.drone('kart', 'robot', g.phase === 'go' ? .5 : 0, o, { rate: 1.7 + .25 * (g.bend || 0) });
      if (g.phase === 'line') { const n = clamp(Math.floor(g.since - .4), 0, 3); if (n > L.lamp) star(-5, .34); L.lamp = n; } else L.lamp = 0;
      /* the newsreader is heard as well: small mews, high up and low down */ if (g.kind === 'news' && /tell|map|bye/.test(g.phase) && (L.talk = (L.talk ?? 1) - .1) < 0) { L.talk = rand(.9, 2.1); this.sound('soft_mew', o, { v: .16, rate: g.phase === 'map' ? rand(1.35, 1.6) : rand(1.02, 1.2) }); }
      if (g.beat !== L.beat) { L.beat = g.beat; this.sound('block', o, { v: .55, rate: 1.7 }); } if (g.pat !== L.pat) { L.pat = g.pat; this.sound('pat', o, { v: .4, rate: 1.9 }); }
      const c = g.cue; if (c && c.n > L.n) { L.n = c.n; const w = c.what; if (g.kind === 'news') { /* the news: a short tune at the beginning, a chime before the weather, and paper that slips */ const tune = { open: [[0, 0], [0, .12], [7, .24], [5, .48], [9, .6], [12, .84]], film: [[7, 0], [12, .1]], map: [[4, 0], [9, .14], [16, .28]], bye: [[12, 0], [7, .16], [4, .32], [0, .5]] }[w]; if (tune) for (const [n, d] of tune) star(n, w === 'open' ? .3 : .2, d); if (w === 'oh') this.sound('page', o, { v: .5, rate: 1.3 }); } else if (w === 'go') star(7, .4); else if (w === 'fish') { star(12, .22); star(16, .22, .07); } else if (w === 'spin') { this.sound('boing', o, { v: .4 }); } else if (w === 'point') { star(4, .25); star(9, .25, .12); } else if (w === 'cup' || w === 'set') [0, 4, 7, 12, 7, 12].forEach((n, i) => star(n, .34, i * .13 + (i > 3 ? .1 : 0))); }
    },
    /* what calls from time to time */
    calls(dt, h, d, s) {
      const { rise, set } = CT.yardLight.today, L = this.due ||= CALLS.map(c => rand(...c.gap) * rand(.2, 1)); CALLS.forEach((c, i) => { if ((L[i] -= dt) > 0) return; L[i] = rand(...c.gap); if (!c.when(h, d, s, rise, set)) return; const o = c.from(), [n0, n1, step] = c.times || [1, 1, 0], n = n0 + rand(n1 - n0 + 1) | 0; for (let k = 0; k < n; k++) { this.anew(c.id); this.sound(c.id, { ...o, lv: 0 }, { v: c.v * rand(.6, 1), rate: c.rate || 1, delay: k * step * rand(.8, 1.3), wet: WIDE.has(c.id) ? .3 : .16 }); } });
      /* the bell of the temple at six in the morning and at six in the evening: three strokes */
      const was = this.rung ?? h; this.rung = h; if (h > was && h - was < .1) for (const q of [6, 18]) if (was < q && h >= q) for (let k = 0; k < 3; k++) { this.anew('temple'); this.sound('temple', { x: -2378, y: 60, z: -870, lv: 0 }, { v: 1, delay: k * 9.5, wet: .3, loose: 0 }); }
      /* drops from the eaves, in the rain and for a while after it, and when snow melts; and drops on the paper of the umbrellas */
      const melt = s.cover > .08 && s.cover < .95 && s.fall < .1 && h > 9 && h < 16, wet = s.rain > .03 ? lerp(.34, .08, clamp(s.rain)) : s.wet > .45 && s.cover < .1 ? .9 : melt ? .7 : 0;
      if (wet && (this.drops = (this.drops || 0) - dt) < 0) { this.drops = rand(.4, 1.6) * wet; this.sound('drip', { x: rand(-1760, 390), y: 0, z: 130.9, lv: 0 }, { v: rand(.35, .9), rate: rand(.85, 1.2) }); if (this.pour) { const b = pick(S.WAGASA); this.sound('pat', { x: b.x, y: 60, z: b.z, lv: 0 }, { v: rand(.05, .16) * this.heard({ x: b.x, y: 60, z: b.z }, 'pat'), rate: rand(2, 2.7), wet: 0 }); } }
      /* the clock on the wall */
      if ((this.ticks = (this.ticks || 0) - dt) < 0) { this.ticks += 1; if (this.ticks < 0) this.ticks = 1; this.tock = !this.tock; this.sound('tick', { ...AT.clock, lv: 1 }, { v: .8, i: +this.tock, loose: 0 }); }
    },
  };
  for (const k of Object.keys(SOUND)) CT.Yard.prototype[k] = SOUND[k];
}

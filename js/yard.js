/* The back yard: 妹宝 and her friends at home. The set is put together on a canvas of its own (yard-scene.js) in the light of
   the minute and the weather of the day (yard-sky.js); the cats live on another canvas in front of it, and rain, snow, leaves,
   names and other small marks lie on top. A director sees to it that some cats sleep, some play, nobody gets wet for
   long and there is always something going on. */
{
  const { TAU, clamp, lerp, smooth, damp, rand, pick, chance, noise, ease, Spring, FX, alpha, line } = CT, S = CT.yardSet, V = CT.yardView, P = CT.poses, sfx = CT.sfx, seen = CT.yardSeen, level = CT.yardLevel, F = S.FLOOR, Sky = CT.yardSky;
  const CAST = ['meibao', 'orange', 'calico', 'black', 'white', 'point', 'tuxedo'], $ = id => document.getElementById(id);

  /* ---------- the studio: two WebGL canvases, one for the set and one for the cats, kept from the first visit on ---------- */
  const SKETCH = new CT.Paper(), PRINTS = 260, WAIT = 'wait', REST = 'rest', GROUND = '#fbf4ea'; let studio = null;
  /* Pictures of the set and of the cats. A file is asked for once and kept; one that got lost on the way is asked for again after a while. */
  const files = {}, pictures = {}, file = name => files[name] ||= fetch(`art/${name}.webp${CT.mark}`).then(r => (r.ok ? r.blob() : Promise.reject(r.status)));
  /* by way of a blob, for in an embedded page WebGL would take the picture for a foreign one */
  const image = b => new Promise((done, fail) => { const im = new Image(); im.onload = () => { URL.revokeObjectURL(im.src); (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => done(im)); }; im.onerror = fail; im.src = URL.createObjectURL(b); });
  /* the pictures of the set are large: they are unpacked beside the page, not by it, wherever that can be done */
  const unpacked = b => (window.createImageBitmap ? createImageBitmap(b).catch(() => image(b)) : image(b)), LARGE = /^(coat|sun|zones|doors|reach|ground)/;
  const picture = name => pictures[name] ||= (p => { file(name).then(LARGE.test(name) ? unpacked : image).then(im => { p.im = im; }, () => { setTimeout(() => { delete files[name]; delete pictures[name]; }, 4000); }); return p; })({});
  /* a picture that lies on the graphics card is no longer needed here */
  const used = L => name => { L.have.add(name); const p = pictures[name]; delete pictures[name]; p?.im?.close?.(); };
  /* what the yard needs at this moment: all the cats, the coat of snow or the one without, and the place of the sun */
  const light = () => CT.yardLight.at(Sky.now.minute, Sky.now), coat = () => (Sky.now.cover >= .5 ? 'snow' : 'bare'), needs = () => { const { a, b } = light().sun; return ['masks', 'paper', ...CAST.map(id => 'cat-' + id), ...CT.YardScene.maps, ...CT.YardScene.tiles(coat()), CT.YardScene.sun(a), CT.YardScene.sun(b)]; };
  CT.yardHere = () => { const T = studio; return !!(T && T.ready) || needs().filter(n => !(T && (T.set.have.has(n) || T.cats.have.has(n)) || picture(n).im)).length === 0; };
  /* First what this moment needs. Then, while the yard is open already, whatever the day may still bring: the other coat if snow can fall
     or has to melt, the places of the sun in the order in which they come, the umbrellas. */
  const buildSet = function* (L) {
    const A = L.art = new CT.YardScene(L.gl), done = used(L); yield* A.load(picture, done); { const { a, b } = light().sun; yield* A.coat(coat(), picture, done); yield* A.sun(a, picture, done); yield* A.sun(b, picture, done); } L.ready = true; yield;
    for (;;) { const { a, b } = light().sun, n = CT.yardLight.suns, i = [a, b, ...Array.from({ length: n }, (_, j) => (b + 1 + j) % n)].find(j => !A.suns[j]), other = ['bare', 'snow'].find(id => !A.tex[id] && (id === 'bare' ? Sky.now.cover < 1 || i === undefined : Sky.now.cover > 0 || i === undefined && Sky.season() === 0)); if (other) yield* A.coat(other, picture, done); else if (i !== undefined) yield* A.sun(i, picture, done); else yield REST; }
  };
  const buildCats = function* (L) { const A = L.art = new CT.YardPaper(L.gl), done = used(L); yield* A.load(CAST, picture, done); L.ready = true; yield; yield* A.more(picture, done); };
  const open = () => {
    if (studio) return studio; const T = studio = { dpr: 1, size: [4, 4], shown: false, due: 0, get ready() { return this.set.ready && this.cats.ready; } };
    const lay = (id, see, build) => {
      const canvas = document.createElement('canvas'), L = { canvas, have: new Set(), ready: false, work: null }; canvas.id = id; canvas.width = canvas.height = 4; canvas.style.visibility = 'hidden'; $('fg').before(canvas);
      const wake = () => { L.gl = canvas.getContext('webgl2', { alpha: see, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); L.have.clear(); L.ready = false; L.work = L.gl ? build(L) : null; T.due = 0; };
      wake(); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); L.ready = false; L.work = null; }); canvas.addEventListener('webglcontextrestored', wake); return L;
    };
    T.set = lay('set', false, buildSet); T.cats = lay('yard', true, buildCats);
    /* On with the work, for so many milliseconds. Answers false when there is more to do, 'wait' while there is nothing to do but wait for pictures, and true when nothing is left. */
    T.push = (ms, enough) => { const end = performance.now() + ms; let r = true; for (const L of [T.set, T.cats]) while (L.work && !(enough && L.ready)) { const q = L.work.next(); if (q.done) { L.work = null; break; } if (q.value === REST) break; if (q.value === WAIT) { r = WAIT; break; } if (performance.now() > end) return false; } return r; };
    /* until the yard can be seen, as far as the pictures are here */
    T.finish = () => { if (!T.ready) T.push(1e6, true); }; return T;
  };
  /* Called on the home screen while nothing else is going on, a few milliseconds at a time, so that the yard can open at once. Answers like `push`. */
  CT.yardAhead = (ms, app) => { const T = open(), r = T.push(ms); if (!T.ready) return r; const Y = T.yard ||= new Yard(app); if (!Y.cats.length) { Y.fit(); Y.settle(); return false; } return r; };
  /* everything that is needed to go through the window now */
  CT.yardNow = app => { const T = open(); T.finish(); if (T.ready) CT.yardAhead(0, app); };
  /* a canvas laid behind the opening of the window */
  CT.behindGlass = (c, O, d) => { const a = Math.round(O.bw * d), b = Math.round(O.bh * d); if (c.width !== a) c.width = a; if (c.height !== b) c.height = b; Object.assign(c.style, { left: O.bx + 'px', top: O.by + 'px', width: O.bw + 'px', height: O.bh + 'px' }); };
  /* nothing of the yard is to be seen behind the window */
  CT.yardAway = () => { const T = studio; if (T && !T.shown && T.glass) { T.glass = null; T.set.canvas.style.visibility = T.cats.canvas.style.visibility = 'hidden'; } };
  /* the yard, as soon as there is something to be seen through the window */
  CT.yardWindow = () => { const T = studio, Y = T && T.yard; if (!Y || !T.ready || !Y.cats.length) return null; Y.fit(); return Y; };

  /* ---------- places a cat likes ---------- */
  const spots = () => [
    { id: 'cushion', x: 58, z: -50, y: F + 5.5, soft: true, round: true, rest: ['curl', 'curl', 'loaf', 'side'], love: { meibao: 5, white: 1.4 } },
    { id: 'pot', x: S.POT.x, z: S.POT.z, y: F + 1.6, jump: true, high: 9, round: true, from: [[92, 66], [158, 64]], rest: ['curl'], love: { orange: 6, white: 1.5 } },
    { id: 'mat', x: -98, z: -20, rest: ['curl', 'loaf'], curl: [170, 200], loaf: [60, 85] }, { id: 'lamp', x: 66, z: -112, rest: ['loaf', 'curl'] }, { id: 'sun', x: 40, z: 28, rest: ['side', 'back', 'loaf', 'curl'], love: { white: 2.5 } }, { id: 'step', x: -62, z: 60, rest: ['loaf', 'side', 'curl'] }, { id: 'corner', x: 170, z: 40, rest: ['loaf', 'curl'] },
  ];
  const SEATS = [{ x: -26, z: 70, sit: 95 }, { x: 26, z: 72, sit: 70 }, { x: 92, z: 70, sit: 110 }, { x: -108, z: 68, sit: 60 }, { x: 19, z: 111, y: S.STONE.h, jump: true, high: 5, from: [[24, 72], [24, 152]], sit: 85 }, { x: -14, z: 208 }, { x: 74, z: 226, sit: 130 }, { x: -108, z: 200, sit: 40 }, { x: 34, z: 228, sit: 100 }, { x: 34, z: -24, sit: 80 }, { x: 150, z: 262, sit: 150 }, { x: 130, z: -104, sit: 118 }, { x: -134, z: -26, sit: 62 }, { x: 34, z: -186, sit: 80 }, { x: 146, z: -186, sit: 128 }, { x: S.WAGASA[0].x - 6, z: S.WAGASA[0].z + 9, sit: 92, rain: true, high: 2 }];
  const TUCK = { x: -23, z: -38, deg: 66 }, BOX = { x: -79, z: 147, y: 1.5, jump: true, high: 12, from: [[-74, 200], [-29, 156]] }, SUPPER = [{ bowl: [-84, 21], deg: 180, water: true }, { bowl: [-122, 20], deg: 0 }, { bowl: [-104, 17], deg: 180 }];
  /* where a cat of size s stands so that its mouth is over the bowl */
  const table = CT.yardTable = (p, s = 1.3) => { const h = seen(p.deg), r = 25.5 * s; p.x = p.bowl[0] - Math.cos(h) * r; p.z = Math.max(14, p.bowl[1] - Math.sin(h) * r); return p; }; SUPPER.forEach(p => table(p));
  const PLAYGROUND = { x: 8, z: 180 }, FIELDS = [[8, 180], [30, 200], [58, 216], [102, 236], [-30, 218], [-100, 214], [150, 262], [34, 42], [-30, 46], [104, 62], [34, -20], [122, -118]], ROOMS = [[-10, 196], [40, 214], [72, 212], [14, 170], [98, 244], [130, 258], [-34, 232], [-108, 208], [-24, 46], [60, 36], [-90, 60], [100, 74], [160, 60], [36, -20], [-60, -10], [60, -104], [128, -100], [104, -176], [30, -186], [-128, -24], [160, -194]].map(([x, z]) => ({ x, z }));
  /* what the wind carries, by season: camellia petals and dry leaves, cherry blossom, green leaves, maple */
  const LEAVES = [[['petal', '#d9574c'], ['leaf', '#b98a5a'], ['leaf', '#a9714a']], [['petal', '#f6c3cc'], ['petal', '#fbdde0'], ['petal', '#f3b1bf']], [['leaf', '#7fa35d'], ['leaf', '#9ab86a'], ['leaf', '#6c9457']], [['maple', '#d8603c'], ['maple', '#e39a43'], ['maple', '#c4452f']]];
  /* looking into the room, one looks past the paper doors: so far to the side for every centimetre of depth */
  const SLANT = V.right[2] / V.right[0], SIN = Math.sin(33 * Math.PI / 180);

  /* ---------- small marks, as a cartoonist makes them: little clouds, hearts and words, all with a line of ink ---------- */
  /* how far apart two cats look: one behind the other needs more room than two side by side */
  const apart = (dx, dz) => Math.hypot(V.right[0] * dx + V.right[2] * dz, (V.right[0] * dz - V.right[2] * dx) * .72);
  const HEART = new Path2D('M0 .95C-1.35.1-1.15-.9-.52-.9-.2-.9 0-.66 0-.46 0-.66.2-.9.52-.9 1.15-.9 1.35.1 0 .95z');
  const LOBES = [[0, 0, 1], [-1.05, .3, .66], [1, .34, .7], [.42, -.5, .72], [-.6, -.28, .7]];
  class Marks {
    constructor() { this.list = []; }
    add(o) { if (this.list.length > 160) this.list.splice(0, 30); this.list.push({ x: 0, y: 0, vx: 0, vy: 0, drag: 0, rot: 0, t: 0, life: 1, size: 8, ...o }); }
    update(dt) { for (const p of this.list) { p.t += dt; if (p.t < 0) continue; const q = Math.exp(-p.drag * dt); p.vx *= q; p.vy *= q; p.x += p.vx * dt; p.y += p.vy * dt; } this.list = this.list.filter(p => p.t < p.life); }
    draw(c, k, tone) {
      const L = this.list.filter(p => p.t >= 0), poof = p => { const t = p.t / p.life; return p.size * (.4 + .6 * ease.out(Math.min(1, t * 2.6))) * (1 - smooth(.5, 1, t)); };
      /* clouds that touch have one outline */
      for (const snow of [true, false]) for (const ink of [1, 0]) { c.fillStyle = `rgb(${show((snow ? tone.puff : tone.dust)[ink])})`; c.beginPath(); for (const p of L) if (p.kind === 'poof' && p.snow === snow) { const s = poof(p); if (s > .5 * k) for (const [x, y, q] of LOBES) { const X = p.x + x * s * p.dir, Y = p.y + y * s, r = q * s + ink * .55 * k; c.moveTo(X + r, Y); c.arc(X, Y, r, 0, TAU); } } c.fill(); }
      c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const p of L) { if (p.kind === 'poof') continue; const t = p.t / p.life, s = p.size * (t < .14 ? ease.outBack(t / .14, 2) : 1 + (p.grow || 0) * t); c.save(); c.translate(p.x + (p.sway || 0) * Math.sin(p.t * 3.2 + (p.beat || 0)), p.y); c.rotate(p.rot); c.globalAlpha = 1 - smooth(.72, 1, t); if (p.kind === 'heart') { c.scale(s, s); c.strokeStyle = tone.ink; c.lineWidth = tone.pen * 1.6; c.stroke(HEART); c.fillStyle = tone.heart; c.fill(HEART); } else { c.font = `800 ${s}px ${CT.FONT}`; c.strokeStyle = tone.ink; c.lineWidth = s * tone.pen; c.strokeText(p.text, 0, 0); c.fillStyle = p.color || '#fffdf6'; c.fillText(p.text, 0, 0); } c.restore(); }
    }
  }

  const show = list => list.map(e => e | 0);
  /* a number that belongs to a drop and its turn, the same whenever one asks */
  const lot = (i, m) => { const x = Math.sin(i * 127.1 + m * 311.7) * 43758.5453; return x - Math.floor(x); };
  const SHAPES = { petal: new Path2D('M0 -1.05C.85-.8 .95.3 .28 1L0 .78-.28 1C-.95.3-.85-.8 0-1.05z'), leaf: new Path2D('M0 -1.5C.78-.75.7.6 0 1.4-.7.6-.78-.75 0-1.5z'), maple: new Path2D('M0 -1.5L.3-.62 1.02-1.02.72-.24 1.5-.02.72.3.86.98.18.66 0 1.2-.18.66-.86.98-.72.3-1.5-.02-.72-.24-1.02-1.02-.3-.62z') };
  /* line drawings for the sign: sun or moon, and what comes out of the sky */
  const SUN = 'M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z', RAYS = 'M12 3.2v1.9M12 18.9v1.9M3.2 12h1.9M18.9 12h1.9M5.8 5.8l1.3 1.3M16.9 16.9l1.3 1.3M18.2 5.8l-1.3 1.3M7.1 16.9l-1.3 1.3', MOON = 'M18.6 14.4A7.4 7.4 0 0 1 9.6 5.4a7.4 7.4 0 1 0 9 9z', CLOUD = 'M7.2 14.6a3.7 3.7 0 0 1 .3-7.4 5 5 0 0 1 9.5 1.2 3.2 3.2 0 0 1-.2 6.2z';
  const SIGNS = { sunny: n => (n ? [MOON] : [SUN, RAYS]), breeze: () => ['M3.5 9.4h10.2a2.7 2.7 0 1 0-2.6-3.4', 'M3.5 13h14.3a2.7 2.7 0 1 1-2.6 3.4', 'M5.5 16.6h5.6'], cloudy: () => ['M7.2 17.6a4 4 0 0 1 .3-8 5.4 5.4 0 0 1 10.3 1.3 3.4 3.4 0 0 1-.2 6.7z'], rain: () => [CLOUD, 'M9 17.6l-.7 2.2M13.4 17.6l-.7 2.2'], storm: () => [CLOUD, 'M7.4 17l-1.5 4M11.2 17l-1.5 4M15 17l-1.5 4M18.4 16.4l-1 2.6'], snow: () => [CLOUD, 'M8.4 18.2h.01M12 20.2h.01M15.6 18.2h.01'], hot: n => (n ? [MOON] : [SUN, RAYS, 'M10.4 12a1.7 1.7 0 0 1 1.6-1.7']) };

  class Yard {
    constructor(app) { this.app = app; this.fx = new FX(); this.marks = new Marks(); this.t = 0; this.cats = []; this.balls = []; this.prints = []; this.tags = []; this.flakes = []; this.steam = []; this.play = PLAYGROUND; this.lure = { x: 0, y: 0, z: 0, on: false, v: 0, sx: 0, sy: 0, lag: 0, puff: 0 }; this.tip = [new Spring(0, 90, 13), new Spring(0, 90, 13)]; this.sky = Sky.now; this.tone = light(); this.toned = 0; this.fresh = true; this.leaves = []; this.brolly = S.WAGASA.map(() => new Spring(0, 120, 12)); this.pour = false; this.spots = spots(); this.duetAt = 0; this.hush = 0; this.buf = new Float32Array(PRINTS * 4); }

    /* ---- size and set ---- */
    resize(w, h, u) {
      this.w = w; this.h = h; this.u = u; this.dpr = this.app.dpr; this.fresh = true; /* two thirds of the picture or a little more, whatever its shape, are the house, and the rest is garden */ this.k = Math.sqrt(w * h / 148000); const o = V.flat(0, F, S.EDGE), q = V.flat(1, F, S.EDGE); this.cx = 22; this.cy = o[1] + (this.cx - o[0]) * (q[1] - o[1]) / (q[0] - o[0]) - h / this.k * .1 - 27; const T = open(); T.dpr = Math.min(this.app.dpr, Math.max(1, Math.sqrt(4.2e6 / (w * h)))); T.size = [Math.round(w * T.dpr), Math.round(h * T.dpr)];
      for (const p of [...this.spots, ...SEATS, BOX, TUCK, ...SUPPER]) p.out = !this.within(p.x, p.y ?? level(p.z), p.z) || !!p.bowl && !this.within(p.bowl[0], S.FLOOR, p.bowl[1], .02); /* only the feet of a cat in the box are near the edge of the picture */ BOX.out = !this.within(BOX.x, 0, BOX.z, .04); /* two cats eat with one bowl between them; the middle one is for narrow screens */ SUPPER[2].out ||= !SUPPER[1].out; if (!this.flakes.length) for (let i = 0; i < 110; i++) this.flakes.push(this.flake({}, true)); for (const c of this.cats) if (!c.air && !c.mate && !this.within(c.x, c.y, c.z, 0)) c.tell(null, 'idle');
    }
    /* after the page has changed its size */
    fit() { const { app } = this; if (this.w !== app.w || this.h !== app.h || this.dpr !== app.dpr) this.resize(app.w, app.h, app.u); }
    /* the set has a canvas of its own */
    paint() {}
    get bare() { return !studio || !studio.ready; }
    /* the time, the weather, and the light they make */
    daylight(dt) { const s = this.sky = Sky.step(dt); if ((this.toned -= dt) <= 0 || Sky.hurry) { this.toned = .1; this.tone = CT.yardLight.at(s.minute, s); } }
    at(x, y, z) { const p = V.flat(x, y, z); return [(p[0] - this.cx) * this.k + this.w / 2, (p[1] - this.cy) * this.k + this.h / 2]; }
    /* the place on the floor under a point of the screen, and how high that floor is */
    under(sx, sy, above = 0) { const a = (sx - this.w / 2) / this.k + this.cx, b = (sy - this.h / 2) / this.k + this.cy, back = S.WALL + 34; let [x, z] = V.floor(a, b, F + above); if (z < 0 && !this.open(x, z)) return { x: x + z * SLANT, z: 14, y: F }; /* on the paper doors, and then on the veranda below them */ if (z < back) return { x: x + (z - back) * SLANT, z: back, y: F }; if (z < S.EDGE - 4) return { x, z, y: F }; [x, z] = V.floor(a, b, above); return { x, z: Math.max(z, S.EDGE + 12), y: 0 }; }
    within(x, y, z, edge = .07) { const [a, b] = this.at(x, y, z), m = edge * Math.min(this.w, this.h); return a > m && a < this.w - m && b > m && b < this.h - m; }
    pan(c) { return clamp(this.at(c.x, c.y, c.z)[0] / this.w); }
    height(x, z) { if (z < 0 && Math.abs(x - 58) < 27 && Math.abs(z + 50) < 27) return F + 5.5; if (z < S.EDGE) return F; for (const [a, b, r] of S.STEPS) if (Math.hypot(x - a, z - b) < r * .9) return 6; return 0; }
    blocks(c, up, fast) { const list = [...CT.yardRound[up ? 'up' : 'down']]; for (const o of this.cats) if (o !== c && o !== c.mate && !o.afoot && !(fast && o.lying) && o.z < S.EDGE === up) list.push([o.x, o.z, 28]); return list; }

    /* is a place in the room to be seen between the paper doors? */
    open(x, z) { const a = x + z * SLANT; return a > S.OPEN[0] + 16 && a < S.OPEN[1] - 16; }
    /* the nearest place on the same floor that can be seen */
    inside(x, z) { const y = level(z); if (z < 0) { z = Math.max(z, S.WALL + 34); x = clamp(x + z * SLANT, S.OPEN[0] + 21, S.OPEN[1] - 21) - z * SLANT; } if (this.within(x, y, z, .05)) return [x, z]; const [a, b] = this.at(x, y, z), m = .06 * Math.min(this.w, this.h), p = V.floor((clamp(a, m, this.w - m) - this.w / 2) / this.k + this.cx, (clamp(b, m, this.h - m) - this.h / 2) / this.k + this.cy, y); return p[1] < S.EDGE === z < S.EDGE ? p : [p[0], z < S.EDGE ? 76 : 108]; }
    /* how many centimetres are free round a place; nothing in the way counts as 60 */
    clear(x, z, skip = [], edge = .05) { const up = z < S.EDGE; if (!this.within(x, level(z), z, edge) || (up ? z > 80 || z < S.WALL + 34 || z < 0 && !this.open(x, z) || z >= 0 && z < 12 && CT.yardDoors(x) : z < 107)) return -99; let m = 60; for (const [a, b, r] of CT.yardRound[up ? 'up' : 'down']) m = Math.min(m, Math.hypot(x - a, z - b) - r + 8); for (const c of this.cats) if (!skip.includes(c) && c.z < S.EDGE === up) { m = Math.min(m, apart(x - c.x, z - c.z) - (c.mode === 'fight' ? 58 : 33)); if (c.goal) m = Math.min(m, apart(x - c.goal.x, z - c.goal.z) - 33); } return m; }
    /* how many cats are, or soon will be, near a place of the picture */
    gap(dx, dz) { return apart(dx, dz); }
    /* are the paper doors between the two? */
    walled(a, b) { return a.z < S.EDGE && b.z < S.EDGE && a.z < 0 !== b.z < 0 && CT.yardDoors(a.x + (b.x - a.x) * a.z / (a.z - b.z)); }
    /* does it rain so hard that nobody wants to be out? */
    get raining() { return this.sky.rain > .1; }
    /* is this a place for such weather? The one beside the umbrella is there only while the umbrella is. */
    fair(p) { return p.rain ? this.pour && this.brolly[0].x > .8 : !this.raining || p.z < S.EDGE || p === BOX; }
    dry(c) { const p = c.spot || c.claim; return c.z < S.EDGE || !!p && (p === BOX || !!p.rain); }
    /* the nearest dry place that is free */
    refuge(c) { let best = null; for (const p of [...SEATS, BOX]) { if (p.by || p.out || !this.fair(p)) continue; const d = c.far(p) + rand(50) - (p.rain || p === BOX ? 30 : 0); if (!best || d < best[0]) best = [d, p]; } return best && best[1]; }
    crowd(x, z, skip = []) { const p = V.flat(x, level(z), z); let n = 0; for (const c of this.cats) { if (skip.includes(c)) continue; const g = c.goal || c, q = V.flat(g.x, level(g.z), g.z); n += smooth(80, 30, Math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.2)); } return n; }
    outside(c) { return this.cats.filter(o => o !== c && (o.goal || o).z > S.EDGE).length; }
    /* the place on a list that suits a cat best: not far, nobody else there, and always somebody out in the garden */
    best(list, c) { const few = !this.raining && this.outside(c) < 2; let best = null; for (const p of list) { const s = rand(1.1) - c.far(p) / 150 - this.crowd(p.x, p.z, [c]) * 1.5 + (few && p.z > S.EDGE ? 1 : 0); if (!best || s > best[0]) best = [s, p]; } return best && best[1]; }
    /* somewhere with room for two cats that roll about */
    field(a, b) { let best = null; for (const [x, z] of FIELDS) { if (this.raining && z > S.EDGE) continue; const r = this.clear(x, z, [a, b], .1); if (r < 15) continue; const s = Math.min(r, 34) + (z > S.EDGE ? this.outside() < 3 ? 17 : 9 : 0) - this.crowd(x, z, [a, b]) * 24 - (a.far({ x, z }) + b.far({ x, z })) / 16 + rand(9); if (!best || s > best[0]) best = [s, x, z]; } return best && [best[1], best[2]]; }
    /* a free place `d` centimetres from `c`, as near as possible to the side that `who` comes from */
    around(c, d, who) { const from = Math.atan2(who.z - c.z, who.x - c.x), up = c.z < S.EDGE; let best = null; for (let i = 0; i < 17; i++) { const a = from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .38, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; if (z < S.EDGE !== up) continue; const r = this.clear(x, z, [who, c]); if (r < -20) continue; const s = Math.min(r, 14) - i * 1.4; if (!best || s > best[0]) best = [s, x, z]; } return best ? [best[1], best[2]] : [c.x + Math.cos(from) * 40, c.z + Math.sin(from) * 40]; }

    /* ---- the cats arrive ---- */
    enter() { const T = open(); T.finish(); this.daylight(0); if (!this.cats.length) this.settle(); CT.yardAway(); T.shown = true; for (const L of [T.set, T.cats]) Object.assign(L.canvas.style, { visibility: 'visible', left: '', top: '', width: '', height: '' }); this.fresh = true; Sky.listen(); this.arrive(); this.update(1 / 60); }
    /* On the home screen 妹宝 is in the house. When somebody goes out into the yard she comes running along the veranda. */
    arrive() {
      const me = this.me, Y = this, z = 50; let x = -60; while (x > -500 && this.within(x, F, z, -.11)) x -= 6; const p = SEATS.slice(0, 4).filter(q => !q.by && !q.out && this.clear(q.x, q.z) > 6)[0] || SEATS[0];
      this.indoors(); me.set(x, z, -36, P.stand); me.pup = null; this.cats.unshift(me); me.e = Math.max(me.e, .6); me.tell((function* () { yield* me.wait(.5); yield* CT.both(me.reach(p, 'run'), (function* () { while (!Y.within(me.x, me.y, me.z, .02)) yield; Y.tag(me, 5); })()); yield* me.turnTo(88); yield* me.be(P.sit, .4); me.look = Y.viewer(me); Y.say(me, 'mew'); yield* me.wait(1.1); me.blinkSlow(); yield* me.wait(1.4); yield* me.watch(3); })(), 'call');
    }
    indoors() { const me = this.me; if (!this.cats.includes(me)) return; me.air = false; me.lift = 0; me.later = me.flight = null; me.tell(null, 'away'); me.vacate(); this.cats = this.cats.filter(c => c !== me); this.tags = this.tags.filter(q => q.c !== me); }
    settle() {
      const cat = (id, x, z, deg, pose, y) => { const c = new CT.YardCat(this, id); this.cats.push(c); c.e = rand(.5, .9); return c.set(x, z, deg, pose, y); }, spot = id => this.spots.find(p => p.id === id), rest = (c, p, kind, time) => { p.by = c; c.spot = p; c.tell((function* () { yield* c.slumber(kind, time, true); yield* c.awake(); })(), 'sleep'); };
      this.me = new CT.YardCat(this, 'meibao'); this.me.e = .8;
      this.duetAt = 14; rest(cat('orange', S.POT.x, S.POT.z, 200, P.curl, F + 1.6), spot('pot'), 'curl', 50); rest(cat('white', 40, 28, 172, P.side), spot('sun'), 'side', 34); const b = cat('black', TUCK.x, TUCK.z, TUCK.deg, P.tuck); TUCK.by = b; b.spot = TUCK; b.tell((function* () { yield* b.watch(12); yield* b.be(P.tuckdoze, 1); yield* b.wait(20); })(), 'sit'); const t = cat('tuxedo', BOX.x, BOX.z, 92, P.sit, BOX.y); BOX.by = t; t.spot = BOX; t.tell(t.peek(26), 'sit');
      const wet = this.sky.rain > .06; if (wet) { this.pour = true; for (const b of this.brolly) b.set(1); } const p = wet ? cat('point', -42, 52, 60, P.crouch) : cat('point', -2, 186, 60, P.crouch), c = wet ? cat('calico', -20, 40, 200, P.crouch) : cat('calico', 20, 174, 200, P.crouch); p.with(c, (function* () { yield* p.tussle(3, true); yield* CT.both(p.after_(), c.after_()); })(), 'fight'); for (const q of this.cats) { for (let i = 0; i < 20; i++) q.update(1 / 60); }
    }
    /* The cats stay where they are until somebody comes back. */
    leave() { const T = studio; this.indoors(); T.shown = false; T.set.canvas.style.visibility = T.cats.canvas.style.visibility = 'hidden'; this.lure.on = false; CT.audio.air(0, 0); }
    /* The yard in the window of the home screen: it lives there as it does outside, only without a sound. */
    through(x, O) { const d = this.app.dpr, f = O.f; x.setTransform(d * f, 0, 0, d * f, d * (O.px * (1 - f) - O.bx), d * (O.py * (1 - f) - O.by)); }
    behind(x, O, dt, calm) {
      const T = studio, A = CT.audio; if (dt && !calm) { A.still = true; this.update(dt); A.still = false; } else { this.daylight(dt); for (const c of this.cats) { this.body(c); this.shine(c); } } if (T.glass !== O) { T.glass = O; for (const { canvas } of [T.set, T.cats]) { CT.behindGlass(canvas, O, this.app.dpr); canvas.style.visibility = 'visible'; } this.fresh = true; }
      this.show(O); x.save(); this.through(x, O); this.fx.draw(x, true); this.weather(x); this.fx.draw(x, false); this.marks.draw(x, this.k, this.tone); x.restore();
    }

    /* ---- what the cats tell the yard ---- */
    step(c, p, i) { const v = c.speed; if (p.z > S.EDGE + 3) { this.prints.push([p.x, p.z, c.h, this.t]); if (this.prints.length > PRINTS) this.prints.shift(); if (v > 120 && chance(.5)) this.puff(p.x, p.z, .35, -c.h); if (v > 30 || chance(.4)) this.white ? sfx.snow(this.pan(c), v > 120 ? .8 : .35) : sfx.step(this.pan(c), v > 120 ? .9 : .45); } else if (v > 60) sfx.trot(this.pan(c), v > 120 ? .7 : .35); }
    /* is there snow on the ground? */
    get white() { return this.sky.cover > .4; }
    hop(c) { if (c.z > S.EDGE) this.puff(c.x, c.z, .6); sfx.whoosh(this.pan(c), .25); }
    thud(c) { if (c.z > S.EDGE && c.y < 9 && this.white) { this.puff(c.x, c.z, 1); sfx.snow(this.pan(c), 1); } else sfx.soft(this.pan(c), .5); }
    puff(x, z, n = 1) { const s = this.k, [a, b] = this.at(x, level(z), z), yard = z > S.EDGE, out = yard && this.white, u = this.fx, B = S.CARTON; if (x > B.x0 - 4 && x < B.x1 + 4 && z > B.z0 - 4 && z < B.z1 + 4) return; /* wet ground only splashes */ if (yard && !out && this.sky.wet > .35) { for (let i = 0; i < 6 * n; i++) u.add({ x: a + rand(-7, 7) * s, y: b, vx: rand(-55, 55) * s, vy: rand(-80, -25) * s, g: 300 * s, size: rand(.4, .9) * s, life: rand(.25, .5), color: `rgb(${this.tone.rain})` }); return; } /* one cloud to each side, and small ones between */ const m = Math.max(2, Math.round((out ? 3 : 2) * n)); for (let i = 0; i < m; i++) { const d = i % 2 ? 1 : -1, v = rand(20, 46) * s * (i < 2 ? 1 : .5); this.marks.add({ kind: 'poof', snow: out, dir: d, x: a + d * rand(5, 12) * s, y: b + rand(-1, 3) * s, vx: d * v, vy: -rand(3, 14) * s, drag: 4.4, size: rand(2, 3.2) * s * (out ? 1 : .7) * (.7 + .3 * n) * (i < 2 ? 1 : .7), life: rand(.36, .66) }); } if (out) for (let i = 0; i < 9 * n; i++) u.add({ x: a + rand(-8, 8) * s, y: b, vx: rand(-60, 60) * s, vy: rand(-90, -30) * s, g: 260 * s, size: rand(.5, 1.2) * s, life: rand(.4, .8), color: '#ffffff' }); }
    /* drops fly from a wet coat */
    spray(c) { const [x, y] = this.at(c.x, c.y + 17 * c.s, c.z), k = this.k; for (let i = 0; i < 26; i++) { const a = rand(TAU), v = rand(40, 120) * k; this.fx.add({ x: x + Math.cos(a) * 9 * k, y: y + Math.sin(a) * 6 * k, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - 40 * k, g: 330 * k, size: rand(.45, 1) * k, life: rand(.3, .6), delay: rand(.5), color: `rgb(${this.tone.rain})` }); } }
    say(c, kind) { const v = c.def.voice, w = { mew: '喵～', soft: '呼噜…', play: '喵！' }[kind]; if (w && c.t - (c.saidAt ?? -9) > 3 && (kind !== 'play' || chance(.4))) { c.saidAt = c.t; const [x, y] = this.top(c), k = this.k, d = c.pup && c.pup.hside < 0 ? -1 : 1; this.marks.add({ kind: 'word', text: w, x: x + d * 13 * k, y: y + 1 * k, vx: d * 5 * k, vy: -9 * k, drag: 1.4, rot: d * .14, size: 6.4 * k, life: 1.5 }); } if (kind === 'play') { if (chance(.55)) sfx.trill(this.pan(c), v); } else sfx.mew(this.pan(c), v, kind); }
    ripple(who) { const [x, y] = this.at(-84, S.FLOOR + 5.6, 21), k = this.k; if (this.cats.some(c => c !== who && c.z > 21 && Math.hypot(c.x + 84, c.z - 21) < 46)) return; this.fx.add({ kind: 'ring', x: x + rand(-1, 1) * k, y, r0: .4 * k, r1: rand(3, 4.2) * k, width: .5 * k, life: .5, color: 'rgba(255,255,255,.85)', flat: .5 }); }
    heart(c) { const [x, y] = this.top(c); for (let i = 0; i < 3; i++) this.marks.add({ kind: 'heart', x: x + (i - 1) * 6 * this.k + rand(-1.5, 1.5) * this.k, y, vx: (i - 1) * 5 * this.k, vy: -rand(11, 17) * this.k, drag: 1, size: rand(2.7, 3.8) * this.k, rot: (i - 1) * .22, life: rand(1.2, 1.7), t: -i * .16 }); }
    onto([a, b]) { return [(a - this.cx) * this.k + this.w / 2, (b - this.cy) * this.k + this.h / 2]; }
    top(c) { const p = this.body(c); if (!p.top) p.draw(SKETCH); SKETCH.n = SKETCH.m = 0; return this.onto(p.top); }
    /* the drawing that belongs to a cat */
    body(c) { if (!c.pup) { c.pup = new CT.Puppet(c); c.pup.update(0); this.shine(c); } return c.pup; }
    /* the light where a cat is */
    shine(c) { c.light = CT.yardLight.feel(this.tone, c.x, c.z, c.warm); c.tint = c.light.tint; }
    tag(c, life = 2.6) { const q = this.tags.find(t => t.c === c); if (q) q.life = Math.max(q.life, q.t + life); else this.tags.push({ c, t: 0, life }); }
    viewer(c) { return { x: c.x + V.near[0] * 300, y: c.y + 20 + V.near[1] * 300, z: c.z + V.near[2] * 300 }; }
    /* something worth looking at */
    interest(c) { if (this.lure.on && c.far(this.lure) < 190) return this.lure; const b = this.balls.find(q => q.on && Math.hypot(q.vx, q.vz) > 20 && c.far(q) < 170); if (b) return b; const lively = this.cats.filter(o => o !== c && (o.speed > 30 || o.kick || o.air) && c.far(o) < 230); if (lively.length && chance(.72)) return pick(lively).eye; const r = Math.random(); if (r < .16) return this.viewer(c); if (r < .4 && c.z > 20) { const a = c.h + rand(-.8, .8); return { x: c.x + Math.cos(a) * 70, y: rand(30, 90), z: c.z + Math.sin(a) * 70 }; } const o = pick(this.cats); if (o !== c && chance(.5)) return o.eye; const a = c.h + rand(-1, 1); return { x: c.x + Math.cos(a) * 120, y: c.y + rand(0, 40), z: c.z + Math.sin(a) * 120 }; }
    flakeAt(f) { this.bait = f; f.t = this.t; }
    touched() { const L = this.lure; if (L.t && this.t - L.t < .18) return; L.t = this.t; L.puff = 1; this.tip[0].kick(rand(-900, 900) * this.u); this.tip[1].kick(-rand(200, 700) * this.u); sfx.bell(L.sx / this.w, .8); this.fx.burst(this.tip[0].x, this.tip[1].x, { u: this.u * .55, stars: 3, color: '#fffdf6' }); }
    circuit(c) { const out = [[-100, 204], [-16, 224], [64, 222], [22, 164], [100, 240], [0, 190], [-34, 208], [132, 262]], up = [[-24, 46], [60, 30], [-96, 60], [98, 74], [150, 64], [30, -18], [126, -112], [40, -180], [-130, -20]], ok = l => l.filter(([x, z]) => this.clear(x, z, [c, c.mate]) > 2), take = (l, n, from) => { const r = []; let q = from; for (let i = 0; i < n; i++) { const far = ok(l).filter(p => !r.includes(p) && Math.hypot(p[0] - q[0], p[1] - q[1]) > 55); if (!far.length) break; r.push(q = pick(far)); } return r; }, rain = this.raining, here = c.z > S.EDGE, a = take(here && !rain ? out : up, 2, [c.x, c.z]), b = take(here || rain ? up : out, 2, a.at(-1) || [c.x, c.z]), e = take(here && !rain ? out : up, 1, b.at(-1) || [c.x, c.z]); return [...a, ...b, ...(chance(.6) ? e : [])]; }

    /* ---- balls of paper ---- */
    toss(sx, sy, kind = rand(2) | 0) { const to = this.under(sx, sy), d = V.near, b = { x: to.x + d[0] * 190, z: to.z + d[2] * 190, y: to.y + 120, h: 120, r: 5.6, kind, turn: rand(1), t: 0, on: true, fly: { t: 0, T: .55, x0: to.x + d[0] * 190, z0: to.z + d[2] * 190, y0: to.y + 130, x1: to.x, z1: to.z, y1: to.y }, vx: 0, vz: 0, vy: 0 }; this.balls.push(b); if (this.balls.length > 5) this.balls.splice(this.balls.findIndex(q => q !== b), 1)[0].on = false; sfx.whoosh(sx / this.w, .5); this.invite(b); return b; }
    /* the nearest cats that are awake come and play */
    invite(b, n = 2) { const L = this.cats.filter(c => !c.mate && !c.asleep && !c.air && !c.aside_ && c.mode !== 'ball' && c.mode !== 'call').map(c => ({ c, d: Math.hypot(c.x - (b.fly ? b.fly.x1 : b.x), c.z - (b.fly ? b.fly.z1 : b.z)) * (c === this.me ? .55 : 1) + (c.mode === 'sleep' ? 200 : 0) })).filter(o => o.d < 330).sort((p, q) => p.d - q.d).slice(0, n); L.forEach(({ c }, i) => { const me = this; c.look = b; c.tell((function* () { yield* c.wait(.2 + i * .35); yield* c.play(b); })(), 'ball'); }); }
    swat(b, a, v) { if (b.fly) return; b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.vy = v * rand(.25, .5); b.t = 0; b.held = null; sfx.paper(this.at(b.x, 0, b.z)[0] / this.w, .7); if (b.z > S.EDGE) this.puff(b.x, b.z, .4); }
    hold(b, c, belly) { b.fly = null; b.vx = b.vz = b.vy = 0; b.held = c; b.belly = belly; b.t = 0; }
    roll(b, dt) {
      b.t += dt; b.flat = null; b.age = (b.age || 0) + dt; const out = () => b.z > S.EDGE, x0 = b.x, z0 = b.z;
      if (b.fly) { const f = b.fly, u = Math.min(1, (f.t += dt) / f.T); b.x = lerp(f.x0, f.x1, u); b.z = lerp(f.z0, f.z1, u); b.y = lerp(f.y0, f.y1, u) + 150 * u * (1 - u); b.h = b.y - level(b.z); if (u >= 1) { b.fly = null; b.vx = (f.x1 - f.x0) * .32; b.vz = (f.z1 - f.z0) * .32; b.vy = 70; b.y = f.y1; sfx.crunch(this.at(b.x, b.y, b.z)[0] / this.w); this.puff(b.x, b.z, .8); } }
      else if (b.held) { const c = b.held, k = b.belly ? c.rig.J[3] : null, a = c.h; b.x = k ? c.x + (k[0] + Math.cos(a) * 3) * c.s : c.x + Math.cos(a) * 15 * c.s; b.z = k ? c.z + (k[2] + Math.sin(a) * 3) * c.s : c.z + Math.sin(a) * 15 * c.s; b.y = c.y + (k ? 15 * c.s + Math.sin(this.t * 27) * 1.4 : 0); b.h = 0; /* between the paws of the drawing */ b.flat = k && c.pup ? c.pup.spot(-62 + Math.sin(this.t * 13) * 9, 236 + Math.sin(this.t * 19) * 9) : null; b.turn += k ? dt * .8 : 0; if (b.t > .3 && !k || b.t > 4) b.held = null; return; }
      else {
        const g = level(b.z), rest = b.y <= g + .2; b.vy -= 620 * dt; b.y += b.vy * dt; b.x += b.vx * dt; b.z += b.vz * dt; if (b.z < S.EDGE !== z0 < S.EDGE && b.z < S.EDGE && b.y < F - 3) { b.z = S.EDGE + 1; b.vz = Math.abs(b.vz) * .5; } /* the paper doors stop a ball */ if (b.z < 5 && z0 > -9 && (b.x < S.OPEN[0] + 4 || b.x > S.OPEN[1] - 4)) { if (b.vz < -30) sfx.pat(this.at(b.x, b.y, 0)[0] / this.w); b.z = 5; b.vz = Math.abs(b.vz) * .55; } const G = level(b.z); if (b.y < G) { b.y = G; if (b.vy < -60) { sfx.paper(this.at(b.x, b.y, b.z)[0] / this.w, .3); b.vy *= out() ? -.3 : -.45; } else b.vy = 0; } const f = b.y > G + .5 ? .3 : out() ? 2.6 : 1.25; b.vx *= Math.exp(-f * dt); b.vz *= Math.exp(-f * dt); b.h = b.y - G;
        for (const [x, z, r] of CT.yardRound[out() ? 'down' : 'up']) { const R = r - 12, dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz); if (d < R && d > .1) { const nx = dx / d, nz = dz / d, v = b.vx * nx + b.vz * nz; b.x = x + nx * R; b.z = z + nz * R; if (v < 0) { b.vx -= 1.6 * v * nx; b.vz -= 1.6 * v * nz; } } }
        if (!this.within(b.x, b.y, b.z, .06)) { const c = V.floor(this.cx + clamp((this.at(b.x, b.y, b.z)[0] - this.w / 2) / this.k, -this.w / this.k * .4, this.w / this.k * .4), this.cy + clamp((this.at(b.x, b.y, b.z)[1] - this.h / 2) / this.k, -this.h / this.k * .36, this.h / this.k * .36), G), a = Math.atan2(c[1] - b.z, c[0] - b.x), v = Math.max(40, Math.hypot(b.vx, b.vz)) * .8; b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; }
        else if (b.z < 0) { const q = b.x + b.z * SLANT; if (q < S.OPEN[0] + 10) b.vx = Math.abs(b.vx) * .7 + 6; if (q > S.OPEN[1] - 10) b.vx = -Math.abs(b.vx) * .7 - 6; if (b.z < S.WALL + 12) b.vz = Math.abs(b.vz) * .6 + 4; }
      }
      b.turn += Math.hypot(b.x - x0, b.z - z0) / (TAU * b.r); if (b.age > 45 && !this.cats.some(c => c.look === b)) b.on = false;
    }

    /* ---- the director ---- */
    busy(kind) { return this.cats.filter(c => c.mode === kind).length; }
    /* cats that would not mind being asked to play */
    idle(awake = true) { return this.cats.filter(c => !c.mate && !c.air && !c.aside_ && !['ball', 'tease', 'call', 'in'].includes(c.mode) && (!awake || !c.asleep && c.mode !== 'sleep') && !(c.spot && c.spot.jump && c.mode === 'sleep')); }
    direct(dt) {
      for (const c of this.cats) { c.e = clamp(c.e + dt * (c.mode === 'sleep' ? .02 : c.mate || c.mode === 'ball' ? -.022 : -.004)); if (c.mate) c.mood = .9; else c.mood = damp(c.mood, c.mode === 'sleep' ? .05 : .25, 1, dt); /* whoever has nothing to do is given something, and so is a pair whose story has come to a sudden end */ if (!c.story && !c.air) { if (c.mate) c.tell(null, 'idle'); this.choose(c); } }
      /* out of the rain, one after the other; whoever is in the middle of a game with somebody may finish it */
      if (this.raining && (this.callIn = (this.callIn || 0) - dt) < 0) { const c = this.cats.find(q => !q.air && !this.dry(q) && !['ball', 'tease', 'call', 'in'].includes(q.mode)); this.callIn = rand(.1, .5); if (c) c.tell(c.comeIn(this.refuge(c)), 'in'); }
      if (this.hush > 0) { this.hush -= dt; return; } this.duetAt -= dt; if (this.duetAt < 0 && !this.cats.some(c => c.mode === 'fight')) { this.duetAt = rand(7, 15); const L = this.idle().filter(c => c.e > .2 && this.within(c.x, c.y, c.z, 0)); if (L.length > 1) { const score = (a, b) => a.e + b.e + (a === this.me || b === this.me ? .5 : 0) - a.far(b) / 260 + rand(.6); let best = null; for (const a of L) for (const b of L) if (a !== b) { const s = score(a, b); if (!best || s > best[0]) best = [s, a, b]; } this.pair(best[1], best[2], pick(['tussle', 'tussle', 'race', 'race'])); } }
      if (this.lure.on && !this.cats.some(c => c.mode === 'tease')) { this.lureFor = (this.lureFor || 0) + dt; if (this.lureFor > .7) { const L = this.idle().filter(c => c.far(this.lure) < 260).sort((a, b) => a.far(this.lure) * (a === this.me ? .5 : 1) - b.far(this.lure) * (b === this.me ? .5 : 1)).slice(0, 2); for (const c of L) c.tell(c.tease(this.lure), 'tease'); this.lureFor = 0; } }
    }
    pair(a, b, kind, fast) { if (!a || !b || a === b) return false; const me = this, here = !(b.spot && (b.spot.jump || b.spot.soft || b.spot === TUCK)) && !(this.raining && b.z > S.EDGE) && this.height(b.x, b.z) === level(b.z) && this.clear(b.x, b.z, [a, b], .1) > 16 && this.crowd(b.x, b.z, [a, b]) < .5, field = here ? null : this.field(a, b); if (!here && !field) kind = 'race'; a.with(b, (function* () { if (b.spot) yield* b.leave(); if (field && kind !== 'race') { /* a good fight needs room */ const [x, z] = field; const gait = fast ? 'run' : 'trot'; yield* CT.both(b.travel(x, z, gait, 6), a.travel(...me.around({ x, z }, 72, a), gait, 10)); if (!fast) { yield* b.face(seen(pick([40, 140])), .3); yield* b.be(P.sit, .3); } } yield* a.romp(kind, fast); })(), 'fight'); return true; }
    choose(c) {
      /* whoever has got out of the picture comes back into it first */
      if (!c.spot && !this.within(c.x, c.y, c.z, 0)) { const [x, z] = this.inside(c.x, c.z); return c.tell((function* () { yield* c.travel(x, z, 'walk', 8); yield* c.watch(rand(.6, 1.6)); })(), 'busy'); }
      const free = l => l.filter(p => !p.by && !p.out && this.fair(p)), { rain, heat, fall, wind } = this.sky, wet = this.raining, summer = Sky.season() === 2, e = c.e * (1 - .35 * heat), here = c.z > S.EDGE, nappers = this.busy('sleep'), few = !wet && this.outside(c) < 2, /* in the heat one lies as long and flat as one can */ lie = p => (heat > .5 && !p.jump ? pick(['side', 'side', 'back']) : undefined), o = [], add = (w, mode, make) => { if (w > 0) o.push([w, mode, make]); }, beds = free(this.spots), seats = free(SEATS), bed = () => { let best = null; for (const p of beds) { const s = (p.love?.[c.id] || 1) * rand(.4, 1) / (1 + c.far(p) / 300) / (1 + this.crowd(p.x, p.z, [c]) * 1.3); if (!best || s > best[0]) best = [s, p]; } return best[1]; };
      if (this.hush > 0) { if (beds.length) { const p = bed(); return c.tell(c.nap(p, lie(p), this.hush + rand(8, 20)), 'sleep'); } return c.tell((function* () { yield* c.be(P.loaf, .8, .6); yield* c.slumber(pick(['curl', 'side']), rand(20, 40)); yield* c.awake(); })(), 'sleep'); }
      if (beds.length) { add(nappers < 3 ? 2.6 * (1.15 - e) : .2 * (1 - e), 'sleep', () => { const p = bed(); return c.nap(p, lie(p)); }); add(.7, 'sit', () => c.lounge(bed())); } if (seats.length) add(1.5, 'sit', () => { return c.guard(this.best(seats, c)); }); add(.45, 'sit', () => c.wash(3)); if (!BOX.by && !BOX.out) add((c.id === 'tuxedo' ? 2 : .8) * (few ? 1.6 : 1), 'sit', () => c.box(BOX)); /* the quilt is for cold days */ if (!TUCK.by && !TUCK.out && !summer) add((c.id === 'black' ? 2 : .7) * (fall > .5 || wet ? 1.5 : 1), 'sit', () => c.tuck(TUCK)); const food = free(SUPPER); if (food.length) add(.5, 'sit', () => c.supper(pick(food))); if (heat > .4 && food.includes(SUPPER[0])) add(1.5 * heat, 'sit', () => c.supper(SUPPER[0]));
      /* something flies past: a snowflake, a leaf, a butterfly */ if (!wet) add(e * (here || few ? 1.5 : .5) * (fall > .3 || wind > .5 ? 1 : .6) * (1 - .6 * heat), 'busy', () => { const me = this; return (function* () { if (!here) { const q = me.best(ROOMS.filter(q => q.z > 160 && me.within(q.x, 0, q.z, .12)), c) || PLAYGROUND; yield* c.travel(q.x, q.z, 'trot'); } yield* c.flake(); })(); }); add(.22 * e, 'busy', () => c.tailspin()); add(.55, 'busy', () => { const q = this.best(ROOMS.filter(q => this.fair(q) && this.within(q.x, level(q.z), q.z, .1) && c.far(q) > 50), c) || (wet ? { x: -30, z: 46 } : PLAYGROUND); return (function* () { yield* c.travel(q.x, q.z, chance(.3) ? 'trot' : 'walk'); yield* c.watch(rand(.8, 2)); if (chance(.7)) { yield* c.be(P.sit, .45); yield* c.watch(rand(3, 8)); } })(); }); const ball = this.balls.find(b => b.on && c.far(b) < 220 && !(wet && b.z > S.EDGE)); if (ball) add(1.6 * e, 'ball', () => c.play(ball));
      const mates = this.idle().filter(b => b !== c && !b.story?.busy && c.far(b) < 200 && b.mode === 'sit' && this.dry(b) >= wet && b.to !== P.duck && !(b.spot && b.spot.jump) && b.spot !== TUCK && this.crowd(b.x, b.z, [b, c]) < 1.1); if (mates.length) { const b = pick(mates); add(.55, 'pair', () => { c.with(b, c.greet(), 'pair'); return null; }); add(c.id === 'meibao' || b.id === 'meibao' ? .5 : .3, 'pair', () => { c.with(b, c.care(), 'pair'); return null; }); }
      let sum = o.reduce((s, q) => s + q[0], 0) * Math.random(); for (const [w, mode, make] of o) { sum -= w; if (sum <= 0) { const g = make(); if (g) c.tell(g, mode); return; } }
    }

    /* ---- people ---- */
    paw({ x, y, r, kind }) {
      if (this.bare) return;
      let best = null; for (const c of this.cats) { const d = this.body(c).reach((x - this.w / 2) / this.k + this.cx, (y - this.h / 2) / this.k + this.cy) * this.k; if (d < (kind === 'mouse' ? 4 : r * .6) && (!best || c.z * V.near[2] + c.x * V.near[0] > best.z * V.near[2] + best.x * V.near[0])) best = c; }
      if (best) return this.pet(best); const b = this.balls.find(q => { const [a, e] = this.at(q.x, q.y + q.r, q.z); return !q.fly && Math.hypot(a - x, e - y) < q.r * this.k + (kind === 'mouse' ? 8 : r); }); if (b) { const p = this.under(x, y); this.swat(b, Math.atan2(b.z - p.z, b.x - p.x) + rand(-.4, .4), rand(150, 240)); this.invite(b); return; } this.toss(x, y);
    }
    pet(c) { this.tag(c); if (c.t - (c.pets || -9) < 1.2) { c.ears[0].kick(8); return; } c.pets = c.t; c.ears[0].kick(10); c.ears[1].kick(-10); if (c.asleep) sfx.purr(this.pan(c)); if (!c.aside(c.petted)) { this.say(c, 'soft'); } setTimeout(() => { if (this.app.toy === this) this.heart(c); }, 700); }
    pawMove() {} pawUp() {}
    act(name) {
      if (this.bare) return;
      const L = this.idle(false), me = this.me; if (name === 'catch') { const m = this.app.human ? [this.app.mouse.x, this.app.mouse.y] : this.at(...pick([[17, 0, 204], [40, 0, 218], [20, F, 50], [-10, 0, 226]])); this.toss(...m); }
      if (name === 'call') { const p = me.z < S.EDGE || this.raining ? [0, 74] : [22, 190]; me.tell(me.come(p[0], p[1]), 'call'); } if (name === 'wiggle' || name === 'dash') { this.hush = 0; const near = L.filter(c => c !== me).sort((a, b) => a.far(me) + (a.asleep ? 160 : 0) - b.far(me) - (b.asleep ? 160 : 0))[0], a = me.mate || me.air ? L.filter(c => !c.asleep)[0] : me, b = a === me ? near : L.filter(c => c !== a)[0]; this.duetAt = 16; this.pair(a, b, name === 'dash' ? 'race' : 'tussle', true); }
      if (name === 'hide') { this.hush = 34; for (const c of this.cats) if (c.mode !== 'sleep') { if (c.mate) c.tell(null, 'idle'); c.tell(null, 'idle'); } sfx.purr(.5); } if (name === 'swap') this.app.say(Sky.turnDay()); if (name === 'sky') this.app.say(Sky.turnWeather());
    }

    /* ---- one moment ---- */
    flake(f, anywhere) { f.x = rand(-330, 420); f.z = rand(S.EDGE + 4, 400); f.y = anywhere ? rand(0, 170) : rand(130, 180); f.top = f.y; f.v = rand(17, 34); f.r = rand(.55, 1.5); f.s = rand(100); return f; }
    steer(dt) {
      dt = Math.max(dt, .001); const L = this.lure, m = this.app.mouse, on = this.app.human && this.app.toy === this, up = 34 / V.near[1]; if (on) { const p = this.under(m.x, m.y, 15), v = L.on ? Math.hypot(m.x - L.sx, m.y - L.sy) / this.k / dt : 0; L.v = damp(L.v, v, 8, dt); L.x = p.x; L.z = p.z; L.y = p.y + 15; L.eye = { x: L.x + V.near[0] * up, y: L.y + 34, z: L.z + V.near[2] * up }; L.sx = m.x; L.sy = m.y; if (!L.on) { this.tip[0].set(m.x); this.tip[1].set(m.y); } } L.on = on; this.tip[0].to = L.sx; this.tip[1].to = L.sy; const x0 = this.tip[0].x; this.tip[0].step(dt); this.tip[1].step(dt); L.lag = damp(L.lag, clamp((this.tip[0].x - x0) / dt / (900 * this.u), -1, 1), 10, dt); L.puff = damp(L.puff, 0, 5, dt);
    }
    apart(dt) {
      for (const c of this.cats) { if (!c.afoot || c.air) continue; const up = c.z < S.EDGE; if (!c.claim && !c.spot) for (const [x, z, r] of CT.yardRound[up ? 'up' : 'down']) { const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz), R = r - 7; if (d < R && d > .1) { c.x += dx / d * (R - d) * Math.min(1, dt * 9); c.z += dz / d * (R - d) * Math.min(1, dt * 9); } } c.z = up ? Math.min(c.z, 80) : Math.max(c.z, 101); for (const o of this.cats) { if (o === c || o === c.mate || o.z < S.EDGE !== up || o.air) continue; const dx = c.x - o.x, dz = c.z - o.z, d0 = Math.hypot(dx, dz) || .1, d = apart(dx, dz), R = 36; if (d < R) { const m = (R - d) * Math.min(1, dt * 9) * (o.afoot ? .6 : 1), s = up && o.z > 44 ? Math.sign(Math.cos(c.h)) || 1 : Math.sin(c.h) * dx - Math.cos(c.h) * dz > 0 ? 1 : -1, q = c.speed > 5 ? m * .8 * s : 0; c.x += dx / d0 * m + Math.sin(c.h) * q; c.z += dz / d0 * m - Math.cos(c.h) * q; } } }
    }
    /* Somebody has come straight into the yard and the pictures are still on their way: paw prints pass the time. */
    waiting(dt) {
      this.wait = (this.wait || 0) + dt; studio.finish(); if (this.bare) return true; this.wait = 0; this.veil = 1; this.fresh = true; this.arrive(); return false;
    }
    idleDraw(c) {
      const { w, h, u } = this, n = 8, s = clamp(u * 4.6, 2.8, 5.6), at = i => [w / 2 + (i - (n - 1) / 2) * 14 * s, h / 2 - (i % 2 ? 3.6 : -3.6) * s]; c.fillStyle = GROUND; c.fillRect(0, 0, w, h); if (this.wait < .25) return; for (let i = 0; i < n; i++) { const q = (this.wait * 2.4 - i) % (n + 5), a = q < 0 ? 0 : smooth(0, .5, q) * (1 - smooth(4, 6.5, q)); if (!a) continue; const [x, y] = at(i); c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(s, s); CT.yardMark(c, 1.5); c.restore(); } c.globalAlpha = 1; c.fillStyle = '#8a6a52'; c.font = `800 ${clamp(20 * u, 15, 30)}px ${CT.FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('正在布置后院…', w / 2, h / 2 + 19 * s);
    }
    /* The paper doors are solid: whoever is in front of them stays in front, and whoever is in the room stays there, where one can see it. */
    shut() { for (const c of this.cats) { if (c.z < S.EDGE && c.side && CT.yardDoors(c.x)) c.z = c.side > 0 ? Math.max(c.z, 10) : Math.min(c.z, -10); else c.side = c.z < 0 ? -1 : 1; if (c.z < 0) { const d = c.z * SLANT; c.x = clamp(c.x + d, S.OPEN[0] + 20, S.OPEN[1] - 20) - d; } } }
    update(dt) {
      if (this.bare && studio.shown && this.waiting(dt)) return; /* what the day still needs comes in meanwhile */ if (studio.shown) studio.push(3); if (this.veil) this.veil = Math.max(0, this.veil - dt * 2.2); this.t += dt; const { fx, k } = this; this.daylight(dt); this.outdoors(dt); fx.update(dt); this.marks.update(dt); this.steer(dt); for (const c of this.cats) c.update(dt); this.apart(dt); this.shut(); for (const b of this.balls) this.roll(b, dt); this.balls = this.balls.filter(b => b.on); this.direct(dt); for (const c of this.cats) { this.body(c).update(dt); this.shine(c); }
      for (const c of this.cats) if (c.asleep && c.t > (c.zAt || 0)) { c.zAt = c.t + rand(3.2, 4.4); const [x, y] = this.top(c); for (let i = 0; i < 2; i++) this.marks.add({ kind: 'word', text: 'z', x: x + 5 * k, y: y + 5 * k, vx: 4.6 * k, vy: -8.4 * k, sway: 1.1 * k, beat: i * 2, grow: .7, size: 5.2 * k, rot: .12, life: 2.3, t: -i * .8 }); }
      for (const q of this.tags) q.t += dt; this.tags = this.tags.filter(q => q.t < q.life);
    }
    show(O) {
      const T = studio; if (!T || !T.ready) return; const { k, w, h, cx, cy } = this, mid = (p, a, n, all) => ((n / 2 + a - p * (1 - O.f)) / O.f - all / 2) / k, cam = O ? [cx + mid(O.px, O.bx, O.bw, w), -cy - mid(O.py, O.by, O.bh, h), 2 * O.f * k / O.bw, 2 * O.f * k / O.bh] : [cx, -cy, 2 * k / w, 2 * k / h]; if (!O) for (const { canvas } of [T.set, T.cats]) { const [a, b] = T.size; if (canvas.width !== a) { canvas.width = a; this.fresh = true; } if (canvas.height !== b) { canvas.height = b; this.fresh = true; } }
      /* the set moves slowly: it is painted again as often as the light, the wind and the rain ask for it */
      const now = performance.now(), { sky } = this; if (this.fresh || Sky.hurry || now >= T.due) { this.fresh = false; T.due = now + (sky.wind > .3 || sky.rain > 0 || sky.heat > 0 ? 28 : 60); T.set.art.draw(this.tone, sky, cam, this.t); }
      const { gl, canvas, art } = T.cats; gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); for (const c of this.cats) this.body(c); art.draw(this, cam);
    }
    draw(c) {
      if (this.bare) return this.idleDraw(c); this.show(); const { k, t, fx } = this; fx.draw(c, true);
      /* steam from the cup of tea */
      { const [a, b] = this.onto([-61.4, -98]); c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = (t * .22 + i / 3) % 1, h = q * 24 * k; c.strokeStyle = `rgba(${show(this.tone.vapour)},${.3 * Math.sin(Math.PI * q) * (1 - .8 * this.sky.heat)})`; c.lineWidth = (1.4 + q * 2.4) * k; c.beginPath(); c.moveTo(a + Math.sin(t * 1.4 + i * 2) * k, b - h); c.quadraticCurveTo(a + Math.sin(t * 1.7 + i * 2 + 1) * 3.4 * k, b - h - 4 * k, a + Math.sin(t * 1.3 + i * 2 + 2) * 3 * k, b - h - 8 * k); c.stroke(); } }
      this.weather(c); if (this.lure.on) this.wand(c); fx.draw(c, false); this.marks.draw(c, k, this.tone); for (const q of this.tags) this.label(c, q); if (this.veil) { c.globalAlpha = this.veil; c.fillStyle = GROUND; c.fillRect(0, 0, this.w, this.h); c.globalAlpha = 1; } this.almanac();
    }

    /* ---- the weather, in front of everything ---- */
    outdoors(dt) {
      const { sky, t, k } = this, gale = sky.wind * (.35 + .65 * sky.gust);
      /* umbrellas are put up when it begins to rain, and folded when it is over */
      if (this.pour ? sky.rain < .02 : sky.rain > .05) { this.pour = !this.pour; if (studio.shown) { sfx.rustle(.6, .8); sfx.pat(.6); } } this.brolly.forEach((b, i) => { b.to = this.pour ? 1 : 0; if (i && b.to && this.brolly[0].x < .5) return; b.step(dt); });
      if (sky.fall > 0) { const wind = Math.sin(t * .23) * 9 + noise(t * .3, 5) * 12 + gale * 26; for (const f of this.flakes) { f.y -= f.v * dt; f.x += (wind + Math.sin(t * 1.3 + f.s) * 7) * dt; f.z += Math.cos(t * 1.1 + f.s) * 5 * dt; if (f.y < 0) this.flake(f); } }
      /* leaves: they come in on the side where the wind comes from, tumble across, lie for a while and are gone */
      if (sky.wind > .34 && this.leaves.length < 16 && chance(dt * (sky.wind - .28) * 1.7 * (.4 + sky.gust))) { const y = rand(30, 150), [x, z] = V.floor(this.cx - this.w / k / 2 - 6, this.cy + rand(-.55, .42) * this.h / k, y), [kind, col] = pick(LEAVES[Sky.season()]); this.leaves.push({ kind, col, x, y, z, v: rand(.75, 1.25), a: rand(TAU), s: rand(-3, 3), f: rand(9), r: rand(1.7, 2.6), t: 0, down: 0 }); }
      for (const f of this.leaves) { f.t += dt; const g = level(f.z), v = (26 + 118 * gale) * f.v; if (f.y > g) { f.x += v * .6 * dt; f.z += v * .8 * dt; f.y = Math.max(g, f.y - (15 + 9 * Math.sin(f.t * 2.3 + f.f) - 16 * (gale - .4)) * dt); f.a += f.s * dt * (.5 + gale * 1.6); f.f += dt * (2 + 5 * gale); if (f.z > S.EDGE && f.y < 0) f.y = 0; } else { f.down += dt; if (gale > .62 && f.down < 5) { f.x += v * .34 * dt; f.z += v * .42 * dt; f.a += f.s * dt; } } } this.leaves = this.leaves.filter(f => f.down < 6 && f.t < 40 && this.at(f.x, f.y, f.z)[0] < this.w + 40);
      if (studio.shown) { CT.audio.air(sky.rain, gale); if (sky.rain > .05 && chance(dt * 1.5)) sfx.drop({ at: rand(), f: rand(820, 1500), v: .07 }); }
    }
    weather(c) { const { sky } = this; c.save(); if (this.leaves.length) this.litter(c); if (sky.rain > .01) this.rain(c); if (sky.fall > 0) this.snowfall(c); if (this.bait && this.t - this.bait.t < .05) this.morsel(c, this.bait); c.restore(); }
    litter(c) { const { k, tone: { leaf } } = this; for (const f of this.leaves) { const [x, y] = this.at(f.x, f.y, f.z); c.globalAlpha = smooth(0, .4, f.t) * (1 - smooth(4, 6, f.down)); this.foliage(c, f.kind, f.col, x, y, f.r * k, f.a, f.down ? .62 : Math.cos(f.f), leaf); } c.globalAlpha = 1; }
    /* one leaf or petal, turned over as far as `flip` says */
    foliage(c, kind, col, x, y, s, a, flip, light) { const [r, g, b] = CT.rgb(col).map((e, i) => Math.min(255, e * light[i]) | 0); c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s * (Math.abs(flip) * .8 + .2)); c.fillStyle = `rgb(${r},${g},${b})`; c.strokeStyle = `rgba(${r * .5 | 0},${g * .42 | 0},${b * .42 | 0},.55)`; c.lineWidth = .16; c.lineJoin = 'round'; c.fill(SHAPES[kind]); c.stroke(SHAPES[kind]); if (kind !== 'petal') { c.beginPath(); c.moveTo(0, -1.1); c.lineTo(0, 1.9); c.stroke(); } c.restore(); }
    snowfall(c) {
      const { sky, tone, k } = this, m = sky.fall * this.flakes.length; c.fillStyle = `rgb(${tone.snow})`; for (let i = 0; i < m; i++) { const f = this.flakes[i], [x, y] = this.at(f.x, f.y, f.z); if (x < -9 || x > this.w + 9 || y < -9 || y > this.h + 9) continue; const a = .92 * smooth(0, 14, f.y) * smooth(0, 26, f.top - f.y) * Math.min(1, m - i); c.globalAlpha = a; c.beginPath(); c.arc(x, y, f.r * k, 0, TAU); c.fill(); if (tone.ring > .02) { c.globalAlpha = a * tone.ring; c.strokeStyle = '#aabfe6'; c.lineWidth = .26 * k; c.stroke(); } } c.globalAlpha = 1;
    }
    /* what a cat jumps after */
    morsel(c, f) { const { k, sky, tone, t } = this, [x, y] = this.at(f.x, f.y, f.z), s = Sky.season(); if (sky.fall > .3) { c.fillStyle = `rgb(${tone.snow})`; c.beginPath(); c.arc(x, y, 1.7 * k, 0, TAU); c.fill(); } else if (sky.wind > .5 || s === 3 || s === 0) { const [kind, col] = LEAVES[s][0]; this.foliage(c, kind, col, x + Math.sin(t * 5) * 3 * k, y, 2.7 * k, Math.sin(t * 3.2) * .9, Math.cos(t * 4), tone.leaf); } else { /* a white butterfly */ const [r, g, b] = [255, 250, 236].map((e, i) => Math.min(255, e * tone.leaf[i]) | 0), q = Math.abs(Math.sin(t * 17)) * .85 + .15; c.save(); c.translate(x + Math.sin(t * 4.1) * 4 * k, y + Math.sin(t * 6.3) * 2.4 * k); c.rotate(Math.sin(t * 2.2) * .4); c.scale(k, k); c.fillStyle = `rgb(${r},${g},${b})`; c.strokeStyle = tone.ink; c.lineWidth = .3; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * 1.7 * q, -.9, 1.9 * q, 1.7, d * .5, 0, TAU); c.ellipse(d * 1.2 * q, 1, 1.25 * q, 1.2, 0, 0, TAU); c.fill(); c.stroke(); } c.restore(); } }
    /* Every drop falls again and again, each time somewhere else: a stroke on the way down, and a small crown where it lands. In
       front of the house it drips from the eaves in a line; over an umbrella it stops at the paper. */
    rain(c) {
      const { sky, t, k, w, h, tone } = this, q = sky.rain, n = Math.round((240 + 1500 * q ** 1.6) * Math.min(1, q * 6)), high = 320, pace = lerp(560, 900, q), T = high / pace, gone = .3, lean = sky.wind * (.3 + .7 * sky.gust) * .3, len = lerp(11, 25, q), up = V.up[1], rgb = tone.rain.join(), deep = tone.rain.map((e, i) => e * [.52, .60, .74][i] | 0).join(), fine = [[], [], [], []], rings = [[], [], []];
      /* what stands in the way: the round paper of the umbrellas, the things in the garden, the cats outside */
      const round = (x, z, ex, ey, rx, ry, tilt = 0) => { const [a, b] = V.flat(x, 0, z); return { x: a + ex, y: b + ey, rx, ry, z, tilt }; }, brims = S.WAGASA.filter((_, j) => this.brolly[j].x > .6).map(U => round(U.x, U.z, ...U.rim, -.2)), things = [...S.STAND.map(U => ({ ...round(...U.slice(0, 6)), z: U[1] + U[6] })), ...this.cats.filter(e => e.z > S.EDGE).map(e => round(e.x, e.z, 0, -17, 19, 20))], over = (B, a, b) => { const p = (a - B.x) / B.rx, q = (b - B.y) / B.ry; return p * p - 2 * B.tilt * p * q + q * q < 1 - B.tilt ** 2; };
      for (let i = 0; i < n; i++) {
        const every = T + gone + .25 * lot(i, 1), a = t / every + lot(i, 2) * 9, m = Math.floor(a), s = (a - m) * every; let [x, z] = V.floor((lot(i, m + 3.1) * 1.16 - .08 - .5) * w / k + this.cx, (lot(i, m + 5.7) * 1.62 - .5) * h / k + this.cy, 0), y = 0, bare = true; if (z < S.EDGE + 7) { if (lot(i, m + 8.3) > .12) continue; z = S.EDGE + 7; }
        if (x > S.STONE.x0 && x < S.STONE.x1 && z < S.STONE.z1) y = S.STONE.h;
        /* over an umbrella the drop bursts on the upper rim of the paper */
        for (const B of brims) { const v = (x * V.right[0] + z * V.right[2] - B.x) / B.rx; if (Math.abs(v) < 1 && z < B.z + 24 && z > B.z - 34) { y = ((z * V.right[0] - x * V.right[2]) * SIN - (B.y + B.ry * (B.tilt * v - Math.sqrt((1 - B.tilt ** 2) * (1 - v * v))))) / up; bare = false; } }
        if (s < T) { const e = high - pace * s; if (e < y - len) continue; const lo = Math.max(e, y), hi = e + len, [sx, sy] = this.at(x, 0, z), d = lean * k; /* behind the paper nothing is seen, and before it only little */ if (bare && brims.some(B => over(B, x * V.right[0] + z * V.right[2] + lo * -lean, (z * V.right[0] - x * V.right[2]) * SIN - lo * up) && (z < B.z || i % 4))) continue; fine[i % 3 ? hi < 95 ? 0 : hi < 190 ? 1 : 2 : 3].push(sx - lo * d, sy - lo * up * k, sx - hi * d, sy - hi * up * k); }
        else if (s < T + gone && this.within(x, y, z, -.02)) { const u = (s - T) / gone, [sx, sy] = this.at(x, y, z); if (bare) { const f = x * V.right[0] + z * V.right[2], g = (z * V.right[0] - x * V.right[2]) * SIN; if (brims.some(B => z < B.z && over(B, f, g))) continue; bare = !things.some(B => z < B.z && over(B, f, g)); } rings[Math.min(2, u * 3 | 0)].push(sx, sy, u, bare ? 1 : 0); }
      }
      /* light strokes, fainter high up before the house, and darker ones that show before the paper doors */ c.lineCap = 'round'; c.lineWidth = Math.max(.9, lerp(.32, .42, q) * k); fine.forEach((l, j) => { c.strokeStyle = j > 2 ? `rgba(${deep},.3)` : `rgba(${rgb},${lerp(.62, .72, q) * [1, .72, .46][j]})`; c.beginPath(); for (let i = 0; i < l.length; i += 4) { c.moveTo(l[i], l[i + 1]); c.lineTo(l[i + 2], l[i + 3]); } c.stroke(); });
      c.lineWidth = Math.max(.7, .34 * k); rings.forEach((l, j) => { c.strokeStyle = c.fillStyle = `rgba(${rgb},${[.85, .6, .28][j]})`; c.beginPath(); for (let i = 0; i < l.length; i += 4) { if (!l[i + 3]) continue; const u = l[i + 2], r = (.7 + 3.4 * u) * k; c.moveTo(l[i] + r, l[i + 1]); c.ellipse(l[i], l[i + 1], r, r * .5, 0, 0, TAU); } c.stroke(); if (j < 2) { c.beginPath(); for (let i = 0; i < l.length; i += 4) { const u = l[i + 2]; for (const d of [-1, 1]) { const X = l[i] + d * (1.1 + 4.2 * u) * k, Y = l[i + 1] - (13 * u * (1 - u) + 1) * k * (d > 0 ? 1 : .74), r = .42 * k * (1 - u * .6); c.moveTo(X + r, Y); c.arc(X, Y, r, 0, TAU); } } c.fill(); } });
    }
    /* the small sign that tells time, weather and temperature */
    almanac() { const text = `${Sky.time} ${this.sky.name}`; if (text === this.told) return; this.told = text; Sky.listen(); const { value, usual } = Sky.degrees, el = $('almanac'), [icon, clock, part, sort, warm] = el.children; clock.textContent = Sky.time; part.textContent = Sky.part; sort.textContent = this.sky.name; warm.textContent = `京都 ${usual ? '约 ' : ''}${value}°C`; el.classList.add('told'); if (this.icon !== this.sky.id + (this.sky.minute < 330 || this.sky.minute > 1110)) { const night = this.sky.minute < 330 || this.sky.minute > 1110; this.icon = this.sky.id + night; icon.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SIGNS[this.sky.id](night).map(d => `<path d="${d}"/>`).join('')}</svg>`; } }
    /* a rod, a string and three feathers, held by whoever moves the mouse */
    wand(c) {
      const { u, w, h, lure: L } = this, [X, Y] = this.tip.map(s => s.x), tx = L.sx + 70 * u, ty = L.sy - 128 * u, bx = Math.min(w + 60 * u, tx + 300 * u), by = h + 40 * u; c.save(); c.lineCap = 'round'; for (const [wd, col] of [[7, '#8a6a3a'], [4.4, '#d8bd7e']]) { c.strokeStyle = col; c.lineWidth = wd * u; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(lerp(tx, bx, .34) + 14 * u, lerp(ty, by, .22), tx, ty); c.stroke(); } c.strokeStyle = '#fdf8ec'; c.lineWidth = 2.6 * u; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo((tx + X) / 2 + 6 * u, (ty + Y) / 2 + 26 * u, X, Y - 26 * u); c.stroke(); c.translate(X, Y - 26 * u); c.scale(.4 * u, .4 * u); c.rotate(clamp(-L.lag * .8, -.9, .9)); CT.art.stringEnd(c, 'feather', { t: this.t, lag: L.lag, puff: L.puff }); c.translate(0, -12); CT.art.bell(c, 17, -L.lag * .7); c.restore();
    }
    label(c, q) { const [x, y0] = this.top(q.c), a = smooth(0, .18, q.t) * (1 - smooth(q.life - .3, q.life, q.t)), s = clamp(6.2 * this.k, 15, 34), text = q.c.def.name; c.save(); c.globalAlpha = a; c.font = `800 ${s}px ${CT.FONT}`; const wd = c.measureText(text).width + s * 1.1, y = Math.max(s * 1.4, y0 - s * .9 - (1 - a) * 6); c.translate(clamp(x, wd / 2 + 8, this.w - wd / 2 - 8), y); /* a speech bubble */ c.beginPath(); c.roundRect(-wd / 2, -s * .8, wd, s * 1.6, s * .8); c.moveTo(-s * .26, s * .7); c.lineTo(0, s * 1.2); c.lineTo(s * .3, s * .7); c.lineJoin = 'round'; c.strokeStyle = this.tone.ink; c.lineWidth = s * this.tone.pen * .75; c.stroke(); c.fillStyle = '#fffdf6'; c.fill(); c.fillStyle = this.tone.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, s * .05); c.restore(); }
  }
  CT.toys.push({ id: 'yard', name: '后院', ground: GROUND, ink: '#26324a', scene: true, keys: { catch: '扔纸团', call: '叫妹宝', wiggle: '打闹', dash: '你追我赶', hide: '都去睡觉', swap: '换天色', sky: '换天气' }, every: Infinity, tip: '挥一挥羽毛，点一下扔纸团，点猫会应你', make: app => (open().yard ||= new Yard(app)) });
}

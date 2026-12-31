/* The back yard: 妹宝 and her friends at home, in a wooden house of two floors with a garden. The set is put together on a canvas
   of its own (yard-scene.js) in the light of the minute and the weather of the day (yard-sky.js); the cats live on another canvas
   in front of it (yard-paper.js), and rain, snow, leaves, names and other small marks lie on top (yard-air.js). One looks at it
   through a window that can come nearer and move about (yard-camera.js). A director sees to it that some cats sleep, some play,
   nobody gets wet for long and there is always something going on where somebody looks. */
{
  const { TAU, clamp, lerp, smooth, damp, rand, pick, chance, ease, Spring, FX } = CT, S = CT.yardSet, V = CT.yardView, MAP = CT.yardMap, PLACES = CT.yardPlaces, P = CT.poses, sfx = CT.sfx, seen = CT.yardSeen, LEVEL = S.LEVEL, Sky = CT.yardSky;
  const CAST = ['meibao', 'orange', 'calico', 'black', 'white', 'point', 'tuxedo'], $ = id => document.getElementById(id);

  /* ---------- the studio: two WebGL canvases, one for the set and one for the cats, kept from the first visit on ---------- */
  const SKETCH = new CT.Paper(), PRINTS = 260, WAIT = 'wait', REST = 'rest', GROUND = '#fbf4ea'; let studio = null;
  /* Pictures of the set and of the cats. A file is asked for once and kept; one that got lost on the way is asked for again after a while. */
  const files = {}, pictures = {}, file = name => files[name] ||= fetch(`art/${name}${name.includes('.') ? '' : '.webp'}${CT.mark}`).then(r => (r.ok ? r.blob() : Promise.reject(r.status)));
  /* by way of a blob, for in an embedded page WebGL would take the picture for a foreign one */
  const image = b => new Promise((done, fail) => { const im = new Image(); im.onload = () => { URL.revokeObjectURL(im.src); (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => done(im)); }; im.onerror = fail; im.src = URL.createObjectURL(b); });
  /* the pictures of the set are large: they are unpacked beside the page, not by it, wherever that can be done */
  const unpacked = b => (window.createImageBitmap ? createImageBitmap(b).catch(() => image(b)) : image(b)), LARGE = /^(world|white|faces|zones|land|hide|rim|walk|lamps|t-)/, plain = name => (LARGE.test(name) ? unpacked : image);
  /* WebKit, that is Safari and every browser on an iPad, turns each point of a picture round before the graphics card gets it: thirty milliseconds for one square, a third of a second for one of the large plans, and the page stands still meanwhile. Bare numbers take a tenth of that.
     There, and wherever else it turns out to be as slow (`CT.heavy`), two helpers beside the page unpack the large pictures into numbers, and make the small copies that the page itself reads (`CT.copies`). `n`: how many of the four numbers of a point are wanted; `clear`: the picture has
     holes, and its colours are to be multiplied with them; `only`: nothing but the copies. A helper that does not answer is not asked again, and everything goes the old way. */
  CT.heavy = /AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent); const HEAVY = /^(world|white|faces|zones|land|hide|rim|walk|lamps|t-|people|cat-)/, how = name => ({ n: name === 'rim' ? 1 : /^(faces|zones)$/.test(name) ? 2 : 4, clear: /^(people|cat-)/.test(name), only: name === 'walk', also: CT.copies[name.replace(/-\d+$/, '')] || [] });
  const HELP = `postMessage([0]); let last = Promise.resolve(); const work = async ([id, b, { n, clear, only, also }]) => {
    try {
      const im = await createImageBitmap(b), w = im.width, h = im.height, sheet = (w, h, soft) => { const g = new OffscreenCanvas(w, h).getContext('2d', { alpha: clear, willReadFrequently: true }); g.imageSmoothingEnabled = soft; g.imageSmoothingQuality = 'high'; return g; };
      const small = {}; for (const [a, b, soft] of also) { const g = sheet(a, b, soft); g.drawImage(im, 0, 0, a, b); small[a + 'x' + b] = g.getImageData(0, 0, a, b).data; } let data = null;
      if (!only) { const R = 512, g = sheet(w, Math.min(R, h), false); data = new Uint8Array(w * h * n); for (let y = 0; y < h; y += R) { const m = Math.min(R, h - y); if (clear) g.clearRect(0, 0, w, R); g.drawImage(im, 0, -y); const d = g.getImageData(0, 0, w, m).data; let o = y * w * n;
        if (clear) for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; data[o++] = (d[i] * a + 127) / 255; data[o++] = (d[i + 1] * a + 127) / 255; data[o++] = (d[i + 2] * a + 127) / 255; data[o++] = a; } else if (n === 4) data.set(d, o); else for (let i = 0; i < d.length; i += 4) for (let k = 0; k < n; k++) data[o++] = d[i + k]; } }
      im.close(); postMessage([id, { width: w, height: h, data, small }], [...(data ? [data.buffer] : []), ...Object.values(small).map(d => d.buffer)]);
    } catch (x) { postMessage([id, null]); } }; onmessage = e => { last = last.then(() => work(e.data)); };`;
  const helpers = [], waits = new Map(); let asked = 0, helpless = !window.Worker || !window.OffscreenCanvas;
  const answer = (id, got) => { const q = waits.get(id); if (!q) return; waits.delete(id); q.by.jobs--; clearTimeout(q.late); if (got) q.done(got); else q.fail(); }, alone = () => { helpless = true; for (const { w } of helpers.splice(0)) w.terminate(); for (const id of [...waits.keys()]) answer(id); };
  const numbers = (b, want) => new Promise((done, fail) => {
    if (helpless) return fail(); try { while (helpers.length < 2) { const w = new Worker(URL.createObjectURL(new Blob([HELP], { type: 'text/javascript' }))), q = { w, jobs: 0, here: false }; w.onmessage = ({ data }) => { q.here = true; answer(...data); }; w.onerror = alone; helpers.push(q); /* not every page may have helpers, and not every browser says so */ setTimeout(() => setTimeout(() => { if (!q.here) alone(); }, 400), 2600); } } catch (x) { alone(); return fail(); }
    const id = ++asked, by = helpers[helpers[1].jobs < helpers[0].jobs ? 1 : 0]; by.jobs++; waits.set(id, { done, fail, by, late: setTimeout(alone, 15000) }); by.w.postMessage([id, b, want]);
  });
  const made = name => (name.endsWith('.json') ? b => b.text().then(JSON.parse) : CT.heavy && HEAVY.test(name) ? b => numbers(b, how(name)).catch(() => plain(name)(b)) : plain(name));
  const picture = name => pictures[name] ||= (p => { file(name).then(made(name)).then(im => { p.im = im; }, () => { setTimeout(() => { delete files[name]; delete pictures[name]; }, 4000); }); return p; })({});
  /* a picture that lies on the graphics card is no longer needed here, unless the other canvas still waits for it */
  const BOTH = new Set(['paper', 'zones', 'land']), used = L => name => { L.have.add(name); const o = L === studio.set ? studio.cats : studio.set; if (BOTH.has(name) && !o.have.has(name)) return; const p = pictures[name]; delete pictures[name]; p?.im?.close?.(); };
  /* what the yard needs at this moment: the plan of the house, all the cats, the whole picture, bare or under snow, and what throws shadows */
  const light = () => CT.yardLight.at(Sky.now.minute, Sky.now), snowy = () => CT.YardScene.snowy && Sky.now.cover > 0, needs = () => { const Q = CT.YardScene; return ['walk', 'hide', 'dishes', 'people', 'rings.json', 'cat-rings.json', ...CAST.map(id => 'cat-' + id), ...Q.maps, ...CT.YardSun.needs, ...Q.halves, ...(snowy() ? Q.white : [])]; };
  CT.yardHere = () => { const T = studio; return !!(T && T.ready) || needs().filter(n => !(T && (T.set.have.has(n) || T.cats.have.has(n)) || picture(n).im)).length === 0; };
  /* First what this moment needs. Then, while the yard is open already, whatever the day may still bring: the picture with snow if any can fall. */
  const buildSet = function* (L) {
    const A = L.art = new CT.YardScene(L.gl), done = used(L); yield* A.load(picture, done); yield* A.coat('bare', picture, done); if (snowy()) yield* A.coat('white', picture, done); yield* A.sun.load(picture, done); { const { sun } = light(); yield* A.sun.begin(sun.dir, sun.soft); } CT.yardLight.ask(A.sun); L.ready = true; yield; yield* A.beds(picture, done);
    for (;;) { if (CT.YardScene.snowy && !A.tex.white && (Sky.now.cover > 0 || Sky.season() === 0)) yield* A.coat('white', picture, done); else yield REST; }
  };
  const buildCats = function* (L) { const A = L.art = new CT.YardPaper(L.gl), done = used(L); A.food = studio.food; A.food.forget(); yield* A.load(CAST, picture, done); L.ready = true; yield; yield* A.more(picture, done); };
  const open = () => {
    if (studio) return studio; const T = studio = { food: new CT.YardFood(), dpr: 1, size: [4, 4], shown: false, /* how far down the set has been painted in this turn (below 0: not at all yet), and when that was */ row: -1, at: 0, get ready() { return this.set.ready && this.cats.ready; } };
    const lay = (id, see, build) => {
      const canvas = document.createElement('canvas'), L = { canvas, have: new Set(), ready: false, work: null }; canvas.id = id; canvas.width = canvas.height = 4; canvas.style.visibility = 'hidden'; $('fg').before(canvas);
      const wake = () => { L.gl = canvas.getContext('webgl2', { alpha: see, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', /* the set is painted stripe by stripe: what was there stays */ preserveDrawingBuffer: !see }); L.have.clear(); L.ready = false; L.work = L.gl ? build(L) : null; T.row = -1; };
      wake(); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); L.ready = false; L.work = null; if (id !== 'set') return; const t = performance.now(); CT.lost = (CT.lost || []).filter(q => t - q < 18e4).concat(t); /* short of memory */ if (CT.lost.length > 1) CT.lean = true; }); canvas.addEventListener('webglcontextrestored', wake); return L;
    };
    T.set = lay('set', false, buildSet); T.cats = lay('yard', true, buildCats);
    /* On with the work, for so many milliseconds. Answers false when there is more to do, 'wait' while there is nothing to do but wait for pictures, and true when nothing is left. */
    T.push = (ms, enough) => { const end = performance.now() + ms; let r = true; for (const L of [T.set, T.cats]) while (L.work && !(enough && L.ready)) { const q = L.work.next(); if (q.done) { L.work = null; break; } if (q.value === REST) break; if (q.value === WAIT) { r = WAIT; break; } if (performance.now() > end) return false; } return r; };
    /* until the yard can be seen, as far as the pictures are here */
    T.finish = () => { if (!T.ready) T.push(1e6, true); }; return T;
  };
  /* Called on the home screen while nothing else is going on, a few milliseconds at a time, so that the yard can open at once. Answers like `push`. */
  CT.yardAhead = (ms, app) => { const T = open(), r = T.push(ms); if (!T.ready) return r; const Y = T.yard ||= new Yard(app); if (!Y.cats.length) { Y.fit(); Y.daylight(0); Y.settle(); return false; } return r; };
  /* everything that is needed to go through the window now */
  CT.yardNow = app => { const T = open(); T.finish(); if (T.ready) CT.yardAhead(0, app); };
  /* a canvas laid behind the opening of the window */
  CT.behindGlass = (c, O, d) => { const a = Math.round(O.bw * d), b = Math.round(O.bh * d); if (c.width !== a) c.width = a; if (c.height !== b) c.height = b; Object.assign(c.style, { left: O.bx + 'px', top: O.by + 'px', width: O.bw + 'px', height: O.bh + 'px' }); };
  /* nothing of the yard is to be seen behind the window */
  CT.yardAway = () => { const T = studio; if (T && !T.shown && T.glass) { T.glass = null; T.set.canvas.style.visibility = T.cats.canvas.style.visibility = 'hidden'; } };
  /* the yard, as soon as there is something to be seen through the window */
  CT.yardStudio = () => studio;
  CT.yardWindow = () => { const T = studio, Y = T && T.yard; if (!Y || !T.ready || !Y.cats.length) return null; Y.fit(); return Y; };

  /* ---------- how things look ---------- */
  /* how far apart two cats look: one behind the other needs more room than two side by side */
  const apart = (dx, dz) => Math.hypot(V.right[0] * dx + V.right[2] * dz, (V.right[0] * dz - V.right[2] * dx) * .72), MEALS = [7 * 60, 12 * 60, 18 * 60], AWAY = [0, 0], RINGS = S.LAMPS;

  /* the rooms with lamps of their own: floor, from where to where; and who sleeps in the three upstairs */
  const ROOMS = { kitchen: [1, -1100, -600, -1260, -480], work: [1, 420, 1110, -900, 497], wash: [1, 420, 1110, 497, 1000], living: [1, -1710, -1100, -740, 70], hall: [1, -1100, -220, -480, 70], andon: [1, -220, 260, -900, 12], landing: [2, -502.5, 130, -626, 900] }, OWN = [[[2, -1710, -1099, -1260, 900], ['grandpa', 'grandma']], [[2, -1099, -502.5, -1260, 900], ['nana', 'pop']], [[2, -502.5, 130, -1260, -626], ['mum', 'dad', 'girl']]];
  /* what stays on when the whole family is asleep: a little light in most of the rooms downstairs, on the landing, and for the cats */
  const LOW = { hall: .52, living: .58, work: .46, wash: .56, landing: .42, andon: .36 };
  class Yard {
    constructor(app) {
      Object.assign(this, { app, cam: new CT.YardCamera(), hands: new Map(), fx: new FX(), sparks: new FX(), marks: new CT.YardMarks(), t: 0, cats: [], people: [], things: new Map(), balls: [], prints: [], tags: [], flakes: [], leaves: [], sky: Sky.now, tone: light(), toned: 0, fresh: true, pour: false, duetAt: 0, hush: 0, pours: {}, falling: [], mealFor: 0, lamps: Object.fromEntries([...Object.keys(RINGS), 'farm', 'heater'].map(k => [k, 0])) }); this.tank = new CT.YardTank(); this.star = { x: -1242.4, y: 152, z: -493.3, lv: 1 }; this.lure = { x: 0, y: 0, z: 0, lv: 1, on: false, v: 0, sx: 0, sy: 0, lag: 0, puff: 0 }; this.tip = [new Spring(0, 90, 13), new Spring(0, 90, 13)]; this.brolly = S.WAGASA.map(() => new Spring(0, 120, 12));
      this.beds = PLACES.beds(); this.seats = PLACES.seats(); this.tuck = PLACES.tuck(); this.box = PLACES.box(); this.boards = PLACES.tables().map(l => l.map(p => { const d = this.food.dishes[p.dish]; return { ...p, lv: d.lv, bowl: [d.x, d.z] }; })); this.boards.flat().forEach(p => this.table(p));
    }
    get food() { return open().food; }

    /* ---- size, and where one looks ---- */
    get k() { return this.cam.k; } get cx() { return this.cam.x; } get cy() { return this.cam.y; }
    resize(w, h, u) { if (this.w !== w || this.h !== h) { this.cam.resize(w, h); this.hands.clear(); } this.w = w; this.h = h; this.u = u; this.dpr = this.app.dpr; this.fresh = true; const T = open(); T.dpr = Math.min(this.app.dpr, Math.max(1, Math.sqrt(4.2e6 / (w * h)))); T.size = [Math.round(w * T.dpr), Math.round(h * T.dpr)]; }
    /* after the page has changed its size */
    fit() { const { app } = this; if (this.w !== app.w || this.h !== app.h || this.dpr !== app.dpr) this.resize(app.w, app.h, app.u); }
    /* the set has a canvas of its own */
    paint() {}
    get bare() { return !studio || !studio.ready; }
    /* the time, the weather, and the light they make; the lamps go on and off softly */
    daylight(dt) {
      const s = this.sky = Sky.step(dt); if ((this.toned -= dt) <= 0 || Sky.hurry) { this.toned = .1; this.tone = CT.yardLight.at(s.minute, s); this.lit = this.lighting(CT.yardLight.house(s.minute), Sky.hurry || !dt); }
      const { dusk } = this.tone, quick = Sky.hurry || !dt; for (const k in this.lamps) { const out = CT.yardLight.out.has(k), to = this.lit[k] * (k === 'heater' ? .5 + .5 * dusk : k === 'stove' ? .4 + .6 * dusk : /* these two shine by day as well */ k === 'tv' || k === 'aqua' ? 1 : out ? Math.max(this.tone.stone, k === 'street' ? this.tone.night : 0) : dusk); this.lamps[k] = quick ? to : damp(this.lamps[k], to, 3.2, dt); }
    }
    /* What burns at this minute; how much one sees of it by day is seen to in daylight(). In the warm part of the year not the stove. Once it is dark every room has its lamps lit, whether anybody is in it or not, and they go out only when those who belong there are asleep:
       in a bedroom the two or three who sleep there, everywhere else the whole family. When the first of them has fallen asleep the small lamp beside the bed is enough, and whoever is still about in there has the large one half as bright. The last one puts out the light, a few seconds
       later. In the morning a common room gets its light with the first who comes in, and keeps it until it is day. */
    lighting(on, quick) {
      if (Sky.degrees.value > 15 || Sky.season() === 2) on.stove = 0; const { people, t } = this, h = this.sky.minute / 60 % 24, up = people.filter(p => !this.asleep[p.id]), inside = ([lv, x0, x1, z0, z1], who) => up.some(p => p.lv === lv && p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1 && (!who || who.includes(p.id)));
      if (people.length) {
        /* until when it is lit, and in which rooms somebody has been since they got up */ const last = this.lamped ||= {}, been = this.entered ||= {}, still = (k, awake) => { if (awake) last[k] = t; return awake || !quick && t - (last[k] ?? -99) < 5 && t >= last[k]; };
        OWN.forEach(([room, ids], i) => { const n = ids.filter(id => this.asleep[id]).length, k = i + 1, here = inside(room, ids), lit = still(k, n < ids.length); on['room' + k] = !n ? 1 : here ? .55 : 0; on['bed' + k] = lit && (!n || here || h > 16 || h < 4) ? 1 : 0; });
        const house = still('all', up.length > 0); for (const k in ROOMS) { if (!house || quick) been[k] = false; else if (inside(ROOMS[k])) been[k] = true; on[k] = house && (been[k] || h > 6.5 || h < 4) ? 1 : 0; }
      } /* and the television while somebody watches */ on.tv = t < (this.tuned || 0) || up.some(p => /^(watch|news)$/.test(p.deed) && p.seat || p.ready) ? 1 : 0;
      for (const k in LOW) on[k] = Math.max(on[k], LOW[k]); if (!this.laid('heater')) on.heater = 0; return on;
    }
    at(x, y, z) { const p = V.flat(x, y, z); return [(p[0] - this.cx) * this.k + this.w / 2, (p[1] - this.cy) * this.k + this.h / 2]; }
    /* from the picture to the window */
    onto([a, b]) { return [(a - this.cx) * this.k + this.w / 2, (b - this.cy) * this.k + this.h / 2]; }
    /* The place on a floor under a point of the window: on the floor that is seen there, or at the foot of the wall or thing; null in the fields, where nobody goes. */
    under(sx, sy, above = 0, room = 9) {
      const [X, Y] = this.cam.flat(sx, sy), h = MAP.hit(X, Y + above * V.up[1]); if (!h) return null; let lv = MAP.levelAt(h.y + 4); if (h.kind) { h.x += V.near[0] * 14; h.z += V.near[2] * 14; } while (lv && !MAP.kind(h.x, h.z, lv)) lv--; const p = MAP.nearest(h.x, h.z, lv, room, false, 150); return p && { x: p[0], z: p[1], y: LEVEL[lv], lv };
    }
    /* does a place lie in the window, so far from its edge? */
    within(x, y, z, edge = .07) { const [a, b] = this.at(x, y, z), m = edge * Math.min(this.w, this.h); return a > m && a < this.w - m && b > m && b < this.h - m; }
    /* 1 where somebody looks, 0 far away from there */
    stage(p) { const [a, b] = this.at(p.x, p.y ?? LEVEL[p.lv], p.z), m = .07 * Math.min(this.w, this.h), d = Math.max(m - a, a - this.w + m, m * 1.4 - b, b - this.h + m, 0) / this.k; return 1 - smooth(0, 240, d); }
    /* how many cats are to be seen now */
    get shown() { return this.cats.filter(c => this.within(c.x, c.y, c.z, .03)).length; }
    pan(c) { return clamp(this.at(c.x, c.y, c.z)[0] / this.w); }
    /* the ground is not quite level everywhere */
    height(x, z, lv) { if (lv === 1) { if (z < 0 && Math.abs(x - 58) < 27 && Math.abs(z + 50) < 27) return LEVEL[1] + 5.5; for (const [a, b] of S.SEATS) if (Math.abs(x - a) < 23 && Math.abs(z - b) < 23) return LEVEL[1] + 7; } else if (!lv) for (const [a, b, r] of S.STEPS) if (Math.hypot(x - a, z - b) < r * .9) return 6; if (!lv) for (const [a, b, c, d] of S.BLOCKS) if (x > a && x < b && z > c && z < d) return 20; for (const [l, a, b, h] of S.PADS) if (l === lv && Math.abs(x - a) < 22 && Math.abs(z - b) < 21) return LEVEL[lv] + h; return LEVEL[lv]; }
    /* no cushion and no stone under those who roll about there */
    even(x, z, lv, r = 25) { for (let i = 0; i < 9; i++) { const a = i * TAU / 8, q = i < 8 ? r : 0; if (this.height(x + Math.cos(a) * q, z + Math.sin(a) * q, lv) !== LEVEL[lv]) return false; } return true; }
    /* those who lie or sit in the way */
    blocks(c, fast) { const list = []; for (const o of this.cats) if (o !== c && o !== c.mate && !o.afoot && !(fast && o.lying)) list.push([o.x, o.z, 28, o.lv]); for (const p of this.people) if (!p.gone && p.want < 1) list.push([p.x, p.z, 26, p.lv]); if (this.robot?.out && this.robot.seat !== c.claim) list.push([this.robot.x, this.robot.z, 30, 1]); /* nobody goes through the paper of an open umbrella: it stands across the picture, a little behind its foot */ this.brolly.forEach((b, i) => { const U = S.WAGASA[i]; if (b.x > .3) for (let t = -60; t <= 60; t += 7.5) list.push([U.x + .809 * t + 3, U.z + .588 * t - 4, 13, 0, 60]); }); return list; }
    /* how many centimetres are free round a place; nothing in the way counts as 60 */
    clear(x, z, lv, skip = []) { if (MAP.seen(x, z, lv) < .5) return -99; let m = Math.min(60, MAP.free(x, z, lv) - 8); for (const c of this.cats) { if (skip.includes(c)) continue; if (c.lv === lv) m = Math.min(m, apart(x - c.x, z - c.z) - (c.mode === 'fight' ? 58 : 33)); if (c.goal && c.goal.lv === lv) m = Math.min(m, apart(x - c.goal.x, z - c.goal.z) - 33); } for (const p of this.people) if (p.lv === lv && !p.gone) m = Math.min(m, Math.hypot(x - p.x, z - p.z) - 40); return m; }
    /* is there a wall or a table between the two? */
    walled(a, b) { return (b.lv ?? a.lv) !== a.lv || !MAP.sight(a.x, a.z, b.x, b.z, a.lv, 3); }
    /* does it rain so hard that nobody wants to be out? */
    get raining() { return this.sky.rain > .1; }
    /* is this a place for such weather? The one beside the umbrella is there only while the umbrella is. */
    fair(p) { if (p.warm && this.lamps.stove < .1 || p.summer && Sky.season() !== 2 || p.winter && !this.laid('heater') || p.rest && !p.lv && !p.box && this.sky.cover > .06) return false; return p.rain ? this.pour && this.brolly[0].x > .8 : !this.raining || p.lv > 0 || !!p.box; }
    dry(c) { const p = c.spot || c.claim; return c.lv > 0 || !!p && (!!p.box || !!p.rain); }
    /* the nearest dry place that is free */
    refuge(c, indoors) { let best = null; for (const p of [...this.seats, this.box]) { if (p.by || !this.fair(p) || p.lv === 2 || p.stairs || indoors && !p.lv && !p.box) continue; const d = c.far(p) + rand(50) - (p.rain || p.box ? 30 : 0); if (!best || d < best[0]) best = [d, p]; } return best && best[1]; }
    crowd(x, z, lv, skip = []) { const p = V.flat(x, LEVEL[lv], z); let n = 0; for (const c of this.cats) { if (skip.includes(c)) continue; const g = c.goal || c, q = V.flat(g.x, LEVEL[g.lv], g.z); n += smooth(80, 30, Math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.2)); } return n; }
    outside(c) { return this.cats.filter(o => o !== c && !(o.goal || o).lv).length; }
    /* what speaks for a place: that it is near, that nobody else is there, and that somebody would see the cat there */
    taste(p, c) { const few = this.shown < 4; return rand(1.1) - c.far(p) / 420 - (p.lv === c.lv ? 0 : .3) - this.crowd(p.x, p.z, p.lv, [c]) * 1.5 + this.stage(p) * (few ? 2.4 : .9) + (!p.lv && !this.raining && this.outside(c) < 2 ? .7 : 0); }
    best(list, c) { let best = null; for (const p of list) { const s = this.taste(p, c); if (!best || s > best[0]) best = [s, p]; } return best && best[1]; }
    /* somewhere with room for two cats that roll about */
    field(a, b) { const x0 = (a.x + b.x) / 2, z0 = (a.z + b.z) / 2, R = 520, q = MAP.lot(70, (x, z, lv) => { if (!lv && this.raining || MAP.seen(x, z, lv) < .85) return null; const r = this.clear(x, z, lv, [a, b]); return r < 18 || !this.even(x, z, lv) ? null : Math.min(r, 34) + 26 * this.stage({ x, z, lv }) - this.crowd(x, z, lv, [a, b]) * 24 - (a.far({ x, z }) + b.far({ x, z })) / 22 + rand(9); }, [x0 - R, x0 + R, z0 - R, z0 + R], [...new Set([a.lv, b.lv, ...(a.lv < 2 && b.lv < 2 ? [0, 1] : [])])]); return q && [q.x, q.z, q.lv]; }
    /* a free place `d` centimetres from `c`, as near as possible to the side that `who` comes from */
    around(c, d, who) { const from = Math.atan2(who.z - c.z, who.x - c.x), lv = c.lv ?? who.lv; let best = null; for (let i = 0; i < 17; i++) { const a = from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .38, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, r = this.clear(x, z, lv, [who, c]); if (r < -4 || !MAP.sight(c.x, c.z, x, z, lv, 2)) continue; const s = Math.min(r, 14) - i * 1.4; if (!best || s > best[0]) best = [s, x, z]; } return best ? [best[1], best[2]] : MAP.nearest(c.x + Math.cos(from) * 40, c.z + Math.sin(from) * 40, lv, 10) || [c.x, c.z]; }
    /* and one right beside a place */
    beside(x, z, lv) { return MAP.nearest(x - 40, z - 8, lv, 14) || [x, z]; }

    /* ---- the cats arrive ---- */
    enter() { const T = open(); T.finish(); this.daylight(0); if (!this.cats.length) this.settle(); CT.yardAway(); T.shown = true; for (const L of [T.set, T.cats]) Object.assign(L.canvas.style, { visibility: 'visible', left: '', top: '', width: '', height: '' }); this.fresh = true; Sky.listen(); this.arrive(); this.update(1 / 60); }
    /* On the home screen 妹宝 is in the house. When somebody goes out into the yard she comes running along the veranda. */
    arrive() {
      this.came = this.t; const me = this.me, Y = this, z = 50; let x = -40; while (x > -1740 && this.within(x, LEVEL[1], z, -.11)) x -= 6; const p = this.seats.slice(0, 4).filter(q => !q.by && this.clear(q.x, q.z, 1) > 6)[0] || this.seats[0];
      this.indoors(); me.set(x, z, -36, P.stand); me.pup = null; this.cats.unshift(me); me.e = Math.max(me.e, .6); me.tell((function* () { yield* me.wait(.5); yield* CT.both(me.reach(p, 'run'), (function* () { while (!Y.within(me.x, me.y, me.z, .02)) yield; Y.tag(me, 5); })()); yield* me.turnTo(88); yield* me.be(P.sit, .4); me.look = Y.viewer(me); Y.say(me, 'mew'); yield* me.wait(1.1); me.blinkSlow(); yield* me.wait(1.4); yield* me.watch(3); })(), 'call');
    }
    indoors() { const me = this.me; if (!this.cats.includes(me)) return; me.air = false; me.lift = 0; me.later = me.flight = null; me.tell(null, 'away'); me.vacate(); this.cats = this.cats.filter(c => c !== me); this.tags = this.tags.filter(q => q.c !== me); }
    settle() {
      const cat = (id, x, z, deg, pose, y, lv = 1) => { const c = new CT.YardCat(this, id); this.cats.push(c); c.e = rand(.5, .9); return c.set(x, z, deg, pose, y, lv); }, rest = (c, id, kind, time) => { const p = this.beds.find(q => q.id === id); p.by = c; c.spot = p; c.tell((function* () { yield* c.slumber(kind, time, true); yield* c.awake(); })(), 'sleep'); }, B = this.box, U = this.tuck;
      this.me = new CT.YardCat(this, 'meibao'); this.me.e = .8; this.duetAt = 14; rest(cat('orange', S.POT.x, S.POT.z, 200, P.curl, LEVEL[1] + 1.6), 'pot', 'curl', 50); if (this.lamps.stove > .1) rest(cat('white', -292, -112, 186, P.curl), 'stove', 'curl', 40); else rest(cat('white', 40, 28, 172, P.side), 'sun', 'side', 34); const b = cat('black', U.x, U.z, U.deg, P.tuck); U.by = b; b.spot = U; b.tell((function* () { yield* b.watch(12); yield* b.be(P.tuckdoze, 1); yield* b.wait(20); })(), 'sit'); const t = cat('tuxedo', B.x, B.z, 92, P.sit, B.y, 0); B.by = t; t.spot = B; t.tell(t.peek(26), 'sit');
      const wet = this.sky.rain > .06; if (wet) { this.pour = true; for (const b of this.brolly) b.set(1); } const p = wet ? cat('point', -42, 52, 60, P.crouch) : cat('point', -2, 186, 60, P.crouch, 0, 0), c = wet ? cat('calico', -20, 40, 200, P.crouch) : cat('calico', 20, 174, 200, P.crouch, 0, 0); p.with(c, (function* () { yield* p.tussle(3, true); yield* CT.both(p.after_(), c.after_()); })(), 'fight'); for (const q of this.cats) { for (let i = 0; i < 20; i++) q.update(1 / 60); } this.family();
    }
    /* The cats stay where they are until somebody comes back. */
    leave() { const T = studio; this.leaving = this.leads = false; this.sign = 0; if (T.cats.art?.cloths) T.cats.art.cloths.gone = false; this.indoors(); T.shown = false; T.set.canvas.style.visibility = T.cats.canvas.style.visibility = 'hidden'; this.lure.on = false; this.hands.clear(); CT.audio.hush(); CT.audio.lean(0); }
    /* The yard in the window of the home screen: it lives there as it does outside, only without a sound, and is seen from where one first looks at it. */
    through(x, O) { const d = this.app.dpr, f = O.f; x.setTransform(d * f, 0, 0, d * f, d * (O.px * (1 - f) - O.bx), d * (O.py * (1 - f) - O.by)); }
    behind(x, O, dt, calm) {
      const T = studio, A = CT.audio; if (this.cam.away && !this.cam.goal) this.cam.look(); if (dt && !calm) { A.still = true; this.update(dt); A.still = false; } else { this.daylight(dt); if (this.cam.step(dt || 1)) this.fresh = true; for (const c of this.cats) { this.body(c); this.shine(c); } for (const p of this.people) { p.doll.update(0); this.glow(p); } } if (T.glass !== O) { T.glass = O; for (const { canvas } of [T.set, T.cats]) { CT.behindGlass(canvas, O, this.app.dpr); canvas.style.visibility = 'visible'; } this.fresh = true; }
      this.show(O); x.save(); this.through(x, O); this.scenery(x); x.restore();
    }

    /* ---- what the cats tell the yard ---- */
    step(c, p, i) { const v = c.speed; if (!c.lv) { this.prints.push([p.x, p.z, c.h, this.t]); if (this.prints.length > PRINTS) this.prints.shift(); if (v > 120 && chance(.5)) this.puff(p.x, p.z, 0, .35); } this.pawfall(c, v); }
    /* is there snow on the ground? */
    get white() { return this.sky.cover > .4; }
    hop(c) { if (!c.lv) this.puff(c.x, c.z, 0, .6); this.sound('sweep', c, { v: .22, rate: rand(.9, 1.1) }); }
    thud(c) { if (!c.lv && c.y < 9 && this.white) this.puff(c.x, c.z, 0, 1); this.landing(c); }
    /* dust, snow or water where somebody lands; all these marks lie in centimetres of the picture */
    puff(x, z, lv, n = 1) { const [a, b] = V.flat(x, LEVEL[lv], z), yard = !lv, out = yard && this.white, u = this.fx, B = S.CARTON; if (yard && x > B.x0 - 4 && x < B.x1 + 4 && z > B.z0 - 4 && z < B.z1 + 4) return; /* wet ground only splashes */ if (yard && !out && this.sky.wet > .35) { for (let i = 0; i < 6 * n; i++) u.add({ x: a + rand(-7, 7), y: b, vx: rand(-55, 55), vy: rand(-80, -25), g: 300, size: rand(.4, .9), life: rand(.25, .5), color: `rgb(${this.tone.rain})` }); return; } /* one cloud to each side, and small ones between */ const m = Math.max(2, Math.round((out ? 3 : 2) * n)); for (let i = 0; i < m; i++) { const d = i % 2 ? 1 : -1, v = rand(20, 46) * (i < 2 ? 1 : .5); this.marks.add({ kind: 'poof', snow: out, dir: d, x: a + d * rand(5, 12), y: b + rand(-1, 3), vx: d * v, vy: -rand(3, 14), drag: 4.4, size: rand(2, 3.2) * (out ? 1 : .7) * (.7 + .3 * n) * (i < 2 ? 1 : .7), life: rand(.36, .66) }); } if (out) for (let i = 0; i < 9 * n; i++) u.add({ x: a + rand(-8, 8), y: b, vx: rand(-60, 60), vy: rand(-90, -30), g: 260, size: rand(.5, 1.2), life: rand(.4, .8), color: '#ffffff' }); }
    /* drops fly from a wet coat */
    spray(c) { const [x, y] = V.flat(c.x, c.y + 17 * c.s, c.z); for (let i = 0; i < 26; i++) { const a = rand(TAU), v = rand(40, 120); this.fx.add({ x: x + Math.cos(a) * 9, y: y + Math.sin(a) * 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - 40, g: 330, size: rand(.45, 1), life: rand(.3, .6), delay: rand(.5), color: `rgb(${this.tone.rain})` }); } }
    /* words and hearts are written larger the farther away one is */
    get big() { return clamp(2.7 / this.k, 1, 2.3); }
    say(c, kind) { const v = c.def.voice, w = { mew: '喵～', soft: '呼噜…', play: '喵！', hungry: '饿了～', chatter: '咔咔咔' }[kind]; if (w && c.t - (c.saidAt ?? -9) > 3 && (kind !== 'play' || chance(.4))) { c.saidAt = c.t; const [x, y] = this.top(c), k = this.big, d = c.pup && c.pup.hside < 0 ? -1 : 1; this.marks.add({ kind: 'word', text: w, x: x + d * 13 * k, y: y + 1 * k, vx: d * 5 * k, vy: -9 * k, drag: 1.4, rot: d * .14, size: 6.4 * k, life: 1.5 }); } if (kind === 'chatter') this.sound('chatter', c, { rate: v }); else if (kind === 'play') { if (chance(.55)) this.sound('trill', c, { rate: v }); } else if (this.t > (this.mewed || 0)) { this.mewed = this.t + .35; this.sound(kind === 'soft' ? 'soft_mew' : kind === 'hungry' && chance(.5) ? 'hungry' : 'mew', c, { rate: v, wet: .2 }); } }

    /* ---- food ---- */
    /* where a cat of size s stands so that its mouth is over the bowl */
    table(p, s = 1.3) { const h = seen(p.deg), r = 25.5 * s; p.x = p.bowl[0] - Math.cos(h) * r; p.z = p.bowl[1] - Math.sin(h) * r; if (p.dish < 3) p.z = Math.max(14, p.z); return p; }
    /* The bowls stand close together: at each table there is room for one cat at the food, where more of it is left, and for one at the water, unless both would stand in the same place. */
    tables(c, want) {
      const f = this.food, taken = p => p.by && p.by !== c; let dry = null, water = null; const way = p => (c ? c.far(p) + (c.lv === p.lv ? 0 : 260) : 0) - 160 * this.stage(p);
      for (const g of this.boards) { const eat = g.filter(p => !p.water), w = g.find(p => p.water), same = p => p.deg === w.deg; if (!eat.some(taken)) for (const p of eat) { if (same(p) && taken(w)) continue; const s = (p.dish === want ? 1e4 : 0) + (f.any(p.dish) ? 300 : 0) + f.get(p.dish) * 2 - way(p); if (!dry || s > dry[0]) dry = [s, p]; } if (!taken(w) && f.any(w.dish) && !eat.some(p => taken(p) && same(p))) { const s = -way(w); if (!water || s > water[0]) water = [s, w]; } } return { dry: dry && dry[1], water: water && water[1] };
    }
    /* Somebody fills a bowl: piece after piece falls in, and those who are hungry hear it. */
    feed(i, call = true) { const f = this.food; if (this.pours[i] || f.get(i) >= f.full(i) - .02) return false; this.pours[i] = { due: 0, n: Math.ceil(f.get(i)) }; f.tint(this.tone.cats.lit[1]); if (call && f.dishes[i].heap) { this.mealFor = 45; const d = f.dishes[i], c = this.idle().filter(q => q.hunger > .25 && q.far(d) + (q.lv === d.lv ? 0 : 300) < 900).sort((a, b) => a.far(d) - 160 * a.hunger - b.far(d) + 160 * b.hunger)[0], p = c && this.tables(c, i).dry; if (p && p.dish === i && c.spot !== p) { c.look = { x: d.x, y: d.y, z: d.z }; c.tell((function* () { yield* c.wait(.7); if (!p.by || p.by === c) yield* c.supper(p); })(), 'sit'); } } return true; }
    filling(dt) {
      const f = this.food; for (const c of this.cats) c.hunger = Math.min(1, c.hunger + dt / 330); this.mealFor = Math.max(0, this.mealFor - dt);
      /* breakfast, dinner and supper: people see to it, and when nobody has come by a quarter of an hour later the bowls are filled all the same */ const m = this.sky.minute, was = this.wasMinute; this.wasMinute = m; if (was !== undefined && m > was && m - was < 60 && MEALS.some(q => was < q + 14 && m >= q + 14)) f.dishes.forEach(d => { if (f.get(d.id) < f.full(d.id) * .5) this.feed(d.id); });
      for (const i in this.pours) { const p = this.pours[i], d = f.dishes[i]; p.due -= dt; while (p.due < 0 && this.pours[i]) { if (!d.heap) { p.due += .045; if (!f.add(d.id)) delete this.pours[i]; else if (chance(.3)) { this.ripple(d.id); this.sound('plip', d, { v: .4, rate: rand(.7, 1.3) }); } } else { p.due += rand(.02, .06); if (p.n >= f.full(d.id)) { delete this.pours[i]; break; } const q = f.spot(d.id, p.n++); this.falling.push({ ...q, i: d.id, h: rand(30, 40), v: 0, spin: rand(-9, 9), side: rand(-3, 3) }); } } }
      for (const q of this.falling) { q.v += 420 * dt; q.h -= q.v * dt; q.turn += q.spin * dt; if (q.h <= 0) { q.done = true; f.add(q.i); if (chance(.8)) this.sound('kibble', f.dishes[q.i], { v: rand(.5, 1), rate: rand(.85, 1.2) }); } } this.falling = this.falling.filter(q => !q.done);
    }
    crumb(i) { const [x, y] = this.food.top(i); for (let n = 1 + rand(3) | 0; n > 0; n--) this.fx.add({ x: x + rand(-2, 2), y: y - 1, vx: rand(-26, 26), vy: rand(-46, -22), g: 260, size: rand(.3, .6), life: rand(.22, .36), color: this.food.dishes[i].kind > 1 ? '#c9622f' : '#c98f2f' }); }
    ripple(i, who) { const [x, y] = this.food.rim(i), d = this.food.dishes[i]; if (this.cats.some(c => c !== who && c.lv === d.lv && c.z > d.z && Math.hypot(c.x - d.x, c.z - d.z) < 46)) return; this.fx.add({ kind: 'ring', x: x + rand(-1, 1), y: y + 1, r0: .4, r1: rand(3, 4.2), width: .5, life: .5, color: 'rgba(255,255,255,.85)', flat: .5 }); }
    heart(c) { const [x, y] = this.top(c), k = this.big; for (let i = 0; i < 3; i++) this.marks.add({ kind: 'heart', x: x + ((i - 1) * 6 + rand(-1.5, 1.5)) * k, y, vx: (i - 1) * 5 * k, vy: -rand(11, 17) * k, drag: 1, size: rand(2.7, 3.8) * k, rot: (i - 1) * .22, life: rand(1.2, 1.7), t: -i * .16 }); }
    /* the top of a head, in centimetres of the picture */
    top(c) { if (c.doll) { if (!c.doll.top) { c.doll.draw(SKETCH); SKETCH.n = SKETCH.m = 0; } return c.doll.top; } const p = this.body(c); if (!p.top) p.draw(SKETCH); SKETCH.n = SKETCH.m = 0; return p.top; }
    /* the drawing that belongs to a cat */
    body(c) { if (!c.pup) { c.pup = new CT.Puppet(c); c.pup.update(0); this.shine(c); } return c.pup; }
    /* the light at a place */
    lightAt(o, in_) { return CT.yardLight.feel(this.tone, o.x, o.y, o.z, in_, this.lamps, o.doll && o.seat ? 46 * o.s * (o.doll.K || 0) : 0); }
    shine(c) { c.light = this.lightAt(c, c.warm); c.tint = c.light.tint; }
    tag(c, life = 2.6) { const q = this.tags.find(t => t.c === c); if (q) q.life = Math.max(q.life, q.t + life); else this.tags.push({ c, t: 0, life }); }
    viewer(c) { return { x: c.x + V.near[0] * 300, y: c.y + 20 + V.near[1] * 300, z: c.z + V.near[2] * 300 }; }
    /* something worth looking at */
    interest(c) { if (this.lure.on && c.far(this.lure) < 190) return this.lure; /* what flies and swims on television */ if (this.lamps.tv > .5 && c.lv === 1 && c.x < -1150 && c.far(this.star) < 400 && chance(.75)) return this.star; if (this.robot?.out && c.lv === 1 && c.spot !== this.robot.seat && c.far(this.robot) < 280 && chance(.7)) return this.robot.eye; { const b = this.prey(c, 380); if (b && chance(.8)) return b; } { const w = this.people.find(p => p.wand && p.wand.lv === c.lv && c.far(p.wand) < 260); if (w && chance(.7)) return w.wand; const l = this.people.filter(p => !p.gone && c.far(p) < 300 && Math.abs(p.lv - c.lv) < 2); if (l.length && chance(.3)) return pick(l).eye; } const b = this.balls.find(q => q.on && Math.hypot(q.vx, q.vz) > 20 && c.far(q) < 170); if (b) return b; const lively = this.cats.filter(o => o !== c && (o.speed > 30 || o.kick || o.air) && c.far(o) < 230); if (lively.length && chance(.72)) return pick(lively).eye; const r = Math.random(); if (r < .16) return this.viewer(c); if (r < .4 && c.lv < 2 && MAP.kind(c.x, c.z, c.lv) < 4) { const a = c.h + rand(-.8, .8); return { x: c.x + Math.cos(a) * 70, y: c.y + rand(30, 90), z: c.z + Math.sin(a) * 70 }; } const o = pick(this.cats); if (o !== c && c.far(o) < 700 && chance(.5)) return o.eye; const a = c.h + rand(-1, 1); return { x: c.x + Math.cos(a) * 120, y: c.y + rand(0, 40), z: c.z + Math.sin(a) * 120 }; }
    flakeAt(f) { this.bait = f; f.t = this.t; }
    touched(c, o) { if (o && o.who) { if (this.t - (o.t ?? -9) < .18) return; o.t = this.t; o.kick = 1; this.sound('bell', c, { v: .55, wet: .25 }); return; } const L = this.lure; if (L.t && this.t - L.t < .18) return; L.t = this.t; L.puff = 1; this.tip[0].kick(rand(-900, 900) * this.u); this.tip[1].kick(-rand(200, 700) * this.u); this.sound('bell', c, { v: .85, wet: .25 }); this.sparks.burst(this.tip[0].x, this.tip[1].x, { u: this.u * .55, stars: 3, color: '#fffdf6' }); }
    /* a round for two cats that chase each other: from one place to the next, now and then up the stairs */
    circuit(c) {
      const list = [], up = chance(.2); let q = { x: c.x, z: c.z, lv: c.lv }; for (let i = 0, n = 4 + rand(2) | 0; i < n; i++) { const o = q, lvs = up && i === 1 ? [2] : o.lv === 2 ? [2, 1] : this.raining ? [1] : [0, 1], R = up && i === 1 ? 900 : 430; q = MAP.lot(46, (x, z, lv) => { const d = Math.hypot(x - o.x, z - o.z); return MAP.seen(x, z, lv) < .75 || lv === o.lv && (d < 110 || d > R) || this.clear(x, z, lv, [c, c.mate]) < 4 ? null : this.stage({ x, z, lv }) * 1.5 + rand(1) - (lv === o.lv ? 0 : .25); }, [o.x - R, o.x + R, o.z - R, o.z + R], lvs); if (!q) break; list.push([q.x, q.z, q.lv]); } return list.length ? list : [[...this.beside(c.x + 90, c.z, c.lv), c.lv]];
    }

    /* ---- balls of paper ---- */
    toss(sx, sy, kind = rand(2) | 0) { const to = this.under(sx, sy, 0, 7); if (!to) { sfx.bell(sx / this.w, .4); return null; } const d = V.near, x0 = to.x + d[0] * 190, z0 = to.z + d[2] * 190, y0 = to.y + 130, b = { x: x0, z: z0, y: y0, lv: to.lv, floor: to.y, h: 120, r: 5.6, kind, turn: rand(1), t: 0, on: true, fly: { t: 0, T: .55, x0, z0, y0, x1: to.x, z1: to.z, y1: to.y }, vx: 0, vz: 0, vy: 0 }; this.balls.push(b); if (this.balls.length > 5) this.balls.splice(this.balls.findIndex(q => q !== b), 1)[0].on = false; sfx.whoosh(sx / this.w, .5); this.invite(b); this.thrown = b; return b; }
    /* the nearest cats that are awake come and play */
    invite(b, n = 2) { const to = b.fly ? { x: b.fly.x1, z: b.fly.z1 } : b, up = c => !c.mate && !c.asleep && !c.air && !c.aside_ && c.mode !== 'ball', L = this.cats.filter(c => up(c) && c.mode !== 'call').map(c => ({ c, d: (c.far(to) + (c.lv === b.lv ? 0 : 140)) * (c === this.me ? .55 : 1) + (c.mode === 'sleep' ? 200 : 0) })).filter(o => o.d < 1200).sort((p, q) => p.d - q.d).filter((o, i) => i < n && (o.d < 460 || !i)); /* two from nearby, or one from far away; if all the others are busy, 妹宝 comes even though she has just been called */ if (!L.length && up(this.me)) L.push({ c: this.me }); L.forEach(({ c }, i) => { c.look = b; c.tell((function* () { yield* c.wait(.2 + i * .35); yield* c.play(b); })(), 'ball'); }); }
    swat(b, a, v) { if (b.fly) return; b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.vy = v * rand(.25, .5); b.t = 0; b.held = null; this.sound('crumple', b, { v: .85, rate: rand(1.05, 1.3) }); if (!b.lv) this.puff(b.x, b.z, 0, .4); }
    /* between the paws; `belly` 1: on its belly, while it lies on its back */ hold(b, c, belly = 0) { b.fly = null; b.vx = b.vz = b.vy = 0; b.held = c; b.belly = belly; b.t = 0; }
    roll(b, dt) {
      b.t += dt; b.flat = null; b.age = (b.age || 0) + dt; const x0 = b.x, z0 = b.z;
      if (b.fly) { const f = b.fly, u = Math.min(1, (f.t += dt) / f.T); b.x = lerp(f.x0, f.x1, u); b.z = lerp(f.z0, f.z1, u); b.y = lerp(f.y0, f.y1, u) + 150 * u * (1 - u); b.h = b.y - b.floor; if (u >= 1) { b.fly = null; b.vx = (f.x1 - f.x0) * .32; b.vz = (f.z1 - f.z0) * .32; b.vy = 70; b.y = f.y1; this.sound('crumple', b, { v: 1.2, rate: rand(.9, 1.05) }); this.puff(b.x, b.z, b.lv, .8); } }
      else if (b.held) { const c = b.held, u = b.up = !b.belly ? 0 : c.pup ? smooth(.3, .95, c.pup.of('play')) : b.belly, k = u ? c.rig.J[3] : null, ca = Math.cos(c.h) * c.s, sa = Math.sin(c.h) * c.s, E = 1 - Math.exp(-32 * dt), x1 = c.x + ca * 15 + V.near[0] * 4.3, z1 = c.z + sa * 15 + V.near[2] * 4.3, x = u ? x1 : b.x + (x1 - b.x) * E, z = u ? z1 : b.z + (z1 - b.z) * E; b.lv = c.lv; b.floor = LEVEL[c.lv]; b.x = k ? lerp(x, c.x + k[0] * c.s + ca * 3, u) : x; b.z = k ? lerp(z, c.z + k[2] * c.s + sa * 3, u) : z; b.y = c.y + (k ? (15 * c.s + Math.sin(this.t * 27) * 1.4) * u : 0); b.h = 0; /* between the paws of the drawing, and on the way there or back */ if (k && c.pup) { const p = V.flat(x, c.y + b.r * .92, z), q = c.pup.spot(-62 + Math.sin(this.t * 13) * 9, 236 + Math.sin(this.t * 19) * 9); b.flat = [lerp(p[0], q[0], u), lerp(p[1], q[1], u)]; } else b.flat = null; b.turn += k ? dt * .8 : 0; if (b.t > .3 && !k || b.t > 4) b.held = null; return; }
      else {
        b.vy -= 620 * dt; b.y += b.vy * dt; b.x += b.vx * dt; b.z += b.vz * dt; /* over the edge of the veranda it drops into the garden; where there is no floor at all it turns back */ if (!MAP.kind(b.x, b.z, b.lv)) { if (b.lv === 1 && MAP.kind(b.x, b.z, 0)) b.lv = 0; else { b.x = x0; b.z = z0; b.vx *= -.6; b.vz *= -.6; } }
        const G = b.floor = LEVEL[b.lv], out = !b.lv; if (b.y < G) { b.y = G; if (b.vy < -60) { this.sound('crisp', b, { v: .9, rate: rand(.8, 1.1) }); b.vy *= out ? -.3 : -.45; } else b.vy = 0; } const f = b.y > G + .5 ? .3 : out ? 2.6 : 1.25; b.vx *= Math.exp(-f * dt); b.vz *= Math.exp(-f * dt); b.h = b.y - G;
        /* furniture, walls and stones stop it, but not the edge of the boards */
        const r = MAP.free(b.x, b.z, b.lv); if (r < 5 && b.h < 40) { const [a, c] = MAP.away(b.x, b.z, b.lv, false, AWAY), px = b.x - a * 13, pz = b.z - c * 13; if (!(b.lv === 1 && !MAP.kind(px, pz, 1) && MAP.kind(px, pz, 0))) { const v = b.vx * a + b.vz * c, e = (5 - r) * Math.min(1, dt * 16); b.x += a * e; b.z += c * e; if (v < 0) { b.vx -= 1.55 * v * a; b.vz -= 1.55 * v * c; if (v < -40) this.sound('pat', b, { v: .5, rate: 1.2 }); } } }
        /* it stays where somebody looks, if it was there */
        if (this.within(b.x, b.y, b.z, .05)) b.in = true; else if (b.in) { const { cam } = this, [X, Y] = V.flat(b.x, b.y, b.z), a = this.w / this.k * .4, e = this.h / this.k * .38, q = V.floor(clamp(X, cam.x - a, cam.x + a), clamp(Y, cam.y - e, cam.y + e), b.y), h = Math.atan2(q[1] - b.z, q[0] - b.x), v = Math.max(30, Math.hypot(b.vx, b.vz)) * .8; b.vx = lerp(b.vx, Math.cos(h) * v, .5); b.vz = lerp(b.vz, Math.sin(h) * v, .5); if ((b.lost = (b.lost || 0) + dt) > 2) b.in = false; }
      }
      b.turn += Math.hypot(b.x - x0, b.z - z0) / (TAU * b.r); if (b.age > 45 && !this.cats.some(c => c.look === b)) b.on = false;
    }

    /* ---- the director ---- */
    busy(kind) { return this.cats.filter(c => c.mode === kind).length; }
    /* cats that would not mind being asked to play */
    idle(awake = true) { return this.cats.filter(c => !c.mate && !c.air && !c.aside_ && !['ball', 'tease', 'call', 'in', 'hunt', 'ride'].includes(c.mode) && (!awake || !c.asleep && c.mode !== 'sleep') && !(c.spot && c.spot.jump && c.mode === 'sleep')); }
    direct(dt) {
      /* whoever has been pushed into a wall jumps out again */ for (const c of this.cats) if (c.spot || c.claim || c.air || c.onStairs || MAP.free(c.x, c.z, c.lv) > .5) c.lost = 0; else if ((c.lost = (c.lost || 0) + dt) > 2) { c.lost = 0; const q = MAP.nearest(c.x, c.z, c.lv, 12); if (q) { this.rescued = (this.rescued || 0) + 1; c.tell(c.leap(q[0], q[1], { high: 14, quick: true }), 'idle'); } }
      for (const c of this.cats) { c.e = clamp(c.e + dt * (c.mode === 'sleep' ? .02 : c.mate || c.mode === 'ball' ? -.022 : -.004)); if (c.mate) c.mood = .9; else c.mood = damp(c.mood, c.mode === 'sleep' ? .05 : .25, 1, dt); /* whoever has nothing to do is given something, and so is a pair whose story has come to a sudden end */ if (!c.story && !c.air) { if (c.mate) c.tell(null, 'idle'); this.choose(c); } }
      /* out of the rain, one after the other; whoever is in the middle of a game with somebody may finish it */
      if (this.raining && (this.callIn = (this.callIn || 0) - dt) < 0) { const c = this.cats.find(q => !q.air && !this.dry(q) && !['ball', 'tease', 'call', 'in'].includes(q.mode)); this.callIn = rand(.1, .5); if (c) c.tell(c.comeIn(this.refuge(c)), 'in'); }
      /* and off the benches when snow comes to lie on them */
      if (this.sky.cover > .06 && !this.raining) { const c = this.cats.find(q => !q.air && q.mode !== 'in' && q.spot && q.spot.rest && !q.spot.lv && !q.spot.box); if (c) c.tell(c.comeIn(this.refuge(c, true)), 'in'); }
      if (this.hush > 0) { this.hush -= dt; return; } /* birds on the ground, and somebody has seen them */ if ((this.birdAt = (this.birdAt ?? 3) - dt) < 0) { this.birdAt = rand(2.5, 6); if (!this.raining && !this.busy('hunt')) { const c = this.idle().filter(q => q.e > .2 && q.lv < 2 && !q.spot?.lap && !q.hoping && this.prey(q, 520)).sort((a, b) => a.far(this.prey(a, 520)) - b.far(this.prey(b, 520)))[0]; if (c && chance(.8)) c.tell(c.hunt(), 'hunt'); } } this.duetAt -= dt; if (this.duetAt < 0 && !this.cats.some(c => c.mode === 'fight')) { this.duetAt = rand(7, 15); const L = this.idle().filter(c => c.e > .2 && !c.spot?.stairs); if (L.length > 1) { const score = (a, b) => a.e + b.e + (a === this.me || b === this.me ? .5 : 0) - a.far(b) / 260 - (a.lv === b.lv ? 0 : .8) + (this.stage(a) + this.stage(b)) * .7 + rand(.6); let best = null; for (const a of L) for (const b of L) if (a !== b) { const s = score(a, b); if (!best || s > best[0]) best = [s, a, b]; } if (best[0] > .2) this.pair(best[1], best[2], pick(['tussle', 'tussle', 'race', 'race'])); } }
      if (!this.lure.on) this.lureFor = 0; else if (!this.cats.some(c => c.mode === 'tease')) { /* whoever is near comes at once; the longer the feather dances, the farther away it is noticed, for the house is large */ this.lureFor = (this.lureFor || 0) + dt; if (this.lureFor > .7) { const way = c => c.far(this.lure) + (c.lv === this.lure.lv ? 0 : 180), rank = c => way(c) * (c === this.me ? .5 : 1), L = this.idle().filter(c => way(c) < 260 + (this.lureFor - .7) * 450); if (!L.length && this.lureFor > 3 && !this.me.mate && !this.me.air && !this.me.asleep) L.push(this.me); for (const c of L.sort((a, b) => rank(a) - rank(b)).slice(0, 2)) c.tell(c.tease(this.lure), 'tease'); if (L.length) this.lureFor = 0; } }
    }
    pair(a, b, kind, fast) {
      if (!a || !b || a === b) return false; const me = this, here = !(b.spot && (b.spot.jump || b.spot.soft || b.spot.tuck)) && !(this.raining && !b.lv) && this.even(b.x, b.z, b.lv) && this.clear(b.x, b.z, b.lv, [a, b]) > 17 && this.crowd(b.x, b.z, b.lv, [a, b]) < .5, field = here ? null : this.field(a, b); if (!here && !field) kind = 'race';
      a.with(b, (function* () { if (b.spot) yield* b.leave(); if (field && kind !== 'race') { /* a good fight needs room */ const [x, z, lv] = field, gait = fast ? 'run' : 'trot'; yield* CT.both(b.travel(x, z, gait, 6, lv), a.travel(...me.around({ x, z, lv }, 72, a), gait, 10, lv)); if (!fast) { yield* b.face(seen(pick([40, 140])), .3); yield* b.be(P.sit, .3); } } yield* a.romp(kind, fast); })(), 'fight'); return true;
    }
    choose(c) {
      const free = l => l.filter(p => !p.by && this.fair(p) && !this.sat(p)), { rain, heat, fall, wind } = this.sky, wet = this.raining, summer = Sky.season() === 2, e = c.e * (1 - .35 * heat), here = !c.lv, nappers = this.busy('sleep'), few = !wet && this.outside(c) < 2, /* in the heat one lies as long and flat as one can */ lie = p => (heat > .5 && !p.jump ? pick(['side', 'side', 'back']) : undefined), o = [], add = (w, mode, make) => { if (w > 0) o.push([w, mode, make]); }, beds = free(this.beds), seats = free(this.seats);
      const lonely = this.shown < 4, bed = () => { let best = null; for (const p of beds) { const s = (p.love?.[c.id] || 1) * (p.winter ? 2.6 : 1) * rand(.4, 1) / (1 + c.far(p) / 420 + (p.lv === c.lv ? 0 : .5)) / (1 + this.crowd(p.x, p.z, p.lv, [c]) * 1.3) * (1 + this.stage(p) * (lonely ? 1.8 : .5)); if (!best || s > best[0]) best = [s, p]; } return best[1]; };
      if (this.hush > 0) { if (beds.length) { const p = bed(); return c.tell(c.nap(p, lie(p), this.hush + rand(8, 20)), 'sleep'); } return c.tell((function* () { yield* c.be(P.loaf, .8, .6); yield* c.slumber(pick(['curl', 'side']), rand(20, 40)); yield* c.awake(); })(), 'sleep'); }
      if (beds.length) { add(nappers < 3 ? 2.6 * (1.15 - e) : .2 * (1 - e), 'sleep', () => { const p = bed(); return c.nap(p, lie(p)); }); add(.7, 'sit', () => c.lounge(bed())); } if (seats.length) add(1.5, 'sit', () => c.guard(this.best(seats, c))); { const f = seats.filter(p => p.fish); if (f.length && c.lv === 1) add((c.id === 'meibao' || c.id === 'point' ? 1.1 : .55) * (.35 + .65 * this.stage(f[0])), 'sit', () => c.guard(pick(f))); } add(.45, 'sit', () => c.wash(3)); if (!this.box.by) add((c.id === 'tuxedo' ? 2 : .8) * (few ? 1.6 : 1) * (.35 + .65 * this.stage(this.box)), 'sit', () => c.box(this.box)); /* the quilt is for cold days */ if (!this.tuck.by && !summer) add((c.id === 'black' ? 2 : .7) * (fall > .5 || wet ? 1.5 : 1) * (.35 + .65 * this.stage(this.tuck)), 'sit', () => c.tuck(this.tuck)); { const { dry, water } = this.tables(c), left = dry && this.food.any(dry.dish); if (dry && (left || chance(.12))) add((.05 + 1.6 * c.hunger ** 2 + /* a hungry cat does not sit beside a full bowl for long */ (left ? 10 * smooth(.7, 1, c.hunger) : 0)) * (this.mealFor > 0 && left ? 7 : 1), 'sit', () => c.supper(dry)); if (water) add(.22 + 1.5 * (heat > .4 ? heat : 0), 'sit', () => c.supper(water)); const o = c.lv === 1 && !this.cats.some(q => q !== c && q.hoping && q.far(c) < 60) && this.host(c); if (o) add(.35 + .9 * c.hunger, 'sit', () => this.hoping(c, o)); }
      /* somewhere to go to: rather where one looks */ const stroll = (lv, n) => PLACES.stroll((x, z, l) => (c.far({ x, z }) < 60 && l === c.lv ? -9 : 0) + this.taste({ x, z, lv: l }, c), lv, n);
      /* something flies past: a snowflake, a leaf, a butterfly */ if (!wet) add(e * (here || few ? 1.5 : .3) * (fall > .3 || wind > .5 ? 1 : .6) * (1 - .6 * heat), 'busy', () => (function* () { if (!here) { const q = stroll([0]); if (!q) return; yield* c.travel(q.x, q.z, 'trot', 5, q.lv); } yield* c.flake(); })()); add(.22 * e, 'busy', () => c.tailspin()); add(.7, 'busy', () => { const q = stroll(wet ? [1, 2] : [0, 1, 1, 2]); return q && (function* () { yield* c.travel(q.x, q.z, chance(.3) ? 'trot' : 'walk', 5, q.lv); yield* c.watch(rand(.8, 2)); if (chance(.7)) { yield* c.be(P.sit, .45); yield* c.watch(rand(3, 8)); } })(); }); const ball = this.balls.find(b => b.on && b.lv === c.lv && c.far(b) < 220 && !(wet && !b.lv)); if (ball) add(1.6 * e, 'ball', () => c.play(ball));
      const mates = this.idle().filter(b => b !== c && !b.story?.busy && b.lv === c.lv && c.far(b) < 260 && b.mode === 'sit' && this.dry(b) >= wet && b.to !== P.duck && !(b.spot && (b.spot.jump || b.spot.tuck)) && this.crowd(b.x, b.z, b.lv, [b, c]) < 1.1); if (mates.length) { const b = pick(mates); add(.55, 'pair', () => { c.with(b, c.greet(), 'pair'); return null; }); add(c.id === 'meibao' || b.id === 'meibao' ? .5 : .3, 'pair', () => { c.with(b, c.care(), 'pair'); return null; }); }
      let sum = o.reduce((s, q) => s + q[0], 0) * Math.random(); for (const [w, mode, make] of o) { sum -= w; if (sum <= 0) { const g = make(); if (g) c.tell(g, mode); return; } }
    }

    /* ---- hands and paws ---- */
    /* One finger, or the mouse with its button down, moves the picture; two fingers stretch it. Whoever only taps touches what is there: when the finger is lifted, or as soon as it has rested for a moment. */
    paw({ x, y, r, id, kind }) { if (this.bare) return; const { cam, hands } = this; cam.goal = null; cam.slip = [0, 0]; hands.set(id, { id, x, y, x0: x, y0: y, r, kind, t: 0, who: this.whom(x, y, r, kind), trail: [[performance.now(), x, y]] }); if (hands.size > 1) { /* the first of two fingers that stretch the picture did not mean to throw anything: a ball still in the air is taken back */ for (const q of hands.values()) { q.gone = true; const b = q.ball, i = b?.fly ? this.balls.indexOf(b) : -1; if (i >= 0) { this.balls.splice(i, 1); b.on = false; b.fly = null; } } this.pinch = this.span(); } }
    span() { const l = [...this.hands.values()], x = l.reduce((s, q) => s + q.x, 0) / l.length, y = l.reduce((s, q) => s + q.y, 0) / l.length; return { x, y, d: l.reduce((s, q) => s + Math.hypot(q.x - x, q.y - y), 0) / l.length }; }
    pawMove({ id, x, y }) {
      const { hands, cam } = this, q = hands.get(id); if (!q) return; const dx = x - q.x, dy = y - q.y; q.x = x; q.y = y; if (hands.size > 1) { const a = this.pinch, b = this.pinch = this.span(); cam.drag(b.x - a.x, b.y - a.y); if (a.d > 8 && b.d > 8) cam.zoom(b.d / a.d, b.x, b.y, true); return; }
      if (!q.gone && Math.hypot(x - q.x0, y - q.y0) > (q.kind === 'mouse' ? 6 : 13)) q.gone = q.drag = true; if (!q.drag) return; cam.drag(dx, dy); const now = performance.now(); q.trail.push([now, x, y]); while (q.trail.length > 2 && now - q.trail[0][0] > 90) q.trail.shift(); if (!this.held) { this.held = true; document.body.classList.add('grab'); }
    }
    pawUp(id) {
      const { hands, cam } = this, q = hands.get(id); if (!q) return; hands.delete(id); if (hands.size) { for (const o of hands.values()) { o.drag = true; o.trail = [[performance.now(), o.x, o.y]]; } this.pinch = this.span(); return; } if (this.held) { this.held = false; document.body.classList.remove('grab'); }
      if (q.drag) { const [t, x, y] = q.trail[0], dt = (performance.now() - t) / 1000; if (dt > .012 && dt < .16) cam.release((q.x - x) / dt, (q.y - y) / dt); } else if (!q.gone && !q.done) this.touch(q);
    }
    /* the wheel of a mouse, two fingers on a trackpad, or a pinch there */
    wheel({ x, y, dx, dy, zoom }) { if (this.bare) return; if (zoom) this.cam.zoom(zoom, x, y); else { this.cam.drag(-dx, -dy); } }
    lens(what, button) { const { cam } = this, d = 90 / this.k; if (this.bare) return; if (what === 'home') cam.look(); else if (what === 'in' || what === 'out') { const m = this.app.human && !button ? this.app.mouse : null; cam.zoom(what === 'in' ? 1.5 : 1 / 1.5, m ? m.x : undefined, m ? m.y : undefined); } else { const g = cam.goal && !cam.goal.at ? cam.goal : cam, [a, b] = { left: [-d, 0], right: [d, 0], up: [0, -d], down: [0, d] }[what]; cam.look(g.x + a, g.y + b); cam.goal.slow = false; } }
    /* the cat or the person at a place on the screen, the nearest one if there are several */
    whom(x, y, r, kind) { const [X, Y] = this.cam.flat(x, y), far = c => c.x * V.near[0] + c.y * V.near[1] + c.z * V.near[2]; let best = null; for (const c of [...this.cats, ...this.people]) { if (c.gone) continue; const d = (c.doll || this.body(c)).reach(X, Y) * this.k; if (d < (kind === 'mouse' ? 4 : r * .6) && (!best || far(c) > far(best))) best = c; } return best; }
    /* where a finger or the mouse is on the glass of the aquarium: the goldfish come to look at it */
    atGlass() { const T = CT.YardTank, m = this.app.mouse; for (const q of this.hands.values()) { const p = T.on(this.cam.flat(q.x, q.y), 3); if (p) return p; } return this.app.human && m && m.inside && this.app.mode === 'mouse' && !this.held ? T.on(this.cam.flat(m.x, m.y), 3) : null; }
    /* What is touched: a cat, a ball, a bowl, the room with the cloths, or the floor. Whoever was there when the finger came down counts, even if they run on. */
    touch(q) {
      const { x, y, r, kind, who } = q, { k } = this, mouse = kind === 'mouse', best = who && !who.gone ? who : this.whom(x, y, r, kind);
      if (best) return best.doll ? this.greet(best) : this.pet(best); { /* a knock on the aquarium; and the television: a touch turns it on, for whoever likes to watch birds, and the next one shows something else */ const at = this.cam.flat(x, y), g = CT.YardTank.on(at), s = CT.yardTV.at(at); if (g) { this.tank.knock(g); this.sound('plip', { ...g, z: -131, lv: 1 }, { v: .8, rate: .8 }); this.sound('pat', { ...g, z: -131, lv: 1 }, { v: .35, rate: 1.7 }); return; } if (s) { const o = this.star; this.sound('snap', o, { v: .45, rate: 1.5 }); if (this.play && this.play.kind !== 'evening') { /* a game goes on, the news goes to the next item */ CT.yardShows.disturb(this); if (this.play.kind !== 'news') return; } if (this.lamps.tv > .3) studio.cats.art.glass?.next(this.play); if (!this.play) this.tuned = this.t + 90; this.toned = 0; for (const c of this.idle().filter(q => q.lv === 1 && q.far(o) < 420 && !q.spot?.jump).slice(0, 2)) c.look = o; return; } }
      const b = this.balls.find(q => { const [a, e] = this.at(q.x, q.y + q.r, q.z); return !q.fly && Math.hypot(a - x, e - y) < q.r * k + (mouse ? 8 : r); }); if (b) { const p = this.under(x, y) || b; this.swat(b, Math.atan2(b.z - p.z, b.x - p.x) + rand(-.4, .4), rand(150, 240)); this.invite(b); return; }
      { /* on a bowl: somebody fills it */ let near = null; for (const { id } of this.food.dishes) { const [a, e] = this.onto(this.food.top(id)), d = Math.hypot(a - x, e - y); if (d < 7.5 * k + (mouse ? 3 : r * .4) && (!near || d < near[0])) near = [d, id]; } if (near) { if (!this.feed(near[1])) sfx.bell(x / this.w, .5); return; } } if (this.press(x, y, mouse ? 3 : r * .4) || this.startle(x, y, mouse ? 4 : r * .5)) return; if (this.inRoom(x, y)) return this.homeward(x, y, q); this.toss(x, y);
    }
    pet(c) { this.tag(c); if (c.t - (c.pets || -9) < 1.2) { c.ears[0].kick(8); return; } c.pets = c.t; c.ears[0].kick(10); c.ears[1].kick(-10); if (c.asleep) this.sound('purr', c, { v: 1 / Math.max(.6, this.heard(c, 'purr')), wet: 0 }); if (!c.aside(c.petted)) { this.say(c, 'soft'); } setTimeout(() => { if (this.app.toy === this) this.heart(c); }, 700); }
    /* a free place in the middle of the window */
    middle(edge = .25, lv = this.raining ? [1, 2] : [0, 1, 2]) { const { cam } = this, a = this.w / this.k, b = this.h / this.k; let best = null; for (let i = 0; i < 60; i++) { const X = cam.x + rand(-1, 1) * a * (.5 - edge), Y = cam.y + rand(-.8, 1) * b * (.5 - edge), h = MAP.hit(X, Y); if (!h || h.kind) continue; const l = MAP.levelAt(h.y + 4); if (Math.abs(h.y - LEVEL[l]) > 8 || !lv.includes(l)) continue; const r = this.clear(h.x, h.z, l), s = Math.min(r, 30) - Math.hypot(X - cam.x, Y - cam.y) / 14 + rand(12); if (r > 4 && (!best || s > best.s)) best = { s, x: h.x, z: h.z, lv: l }; } return best; }
    act(name) {
      if (this.bare) return;
      const L = this.idle(false), me = this.me; if (name === 'catch') { const q = this.app.human ? null : this.middle(.16), m = this.app.human ? [this.app.mouse.x, this.app.mouse.y] : q ? this.at(q.x, LEVEL[q.lv], q.z) : [this.w / 2, this.h / 2]; this.toss(...m); }
      if (name === 'call') { const p = this.middle(.2) || { x: 0, z: 84.6, lv: 1 }; me.tell(me.come(p.x, p.z, p.lv), 'call'); } if (name === 'wiggle' || name === 'dash') { this.hush = 0; const near = L.filter(c => c !== me).sort((a, b) => a.far(me) + (a.asleep ? 160 : 0) + (a.lv === me.lv ? 0 : 300) - b.far(me) - (b.asleep ? 160 : 0) - (b.lv === me.lv ? 0 : 300))[0], a = me.mate || me.air ? L.filter(c => !c.asleep)[0] : me, b = a === me ? near : L.filter(c => c !== a)[0]; this.duetAt = 16; this.pair(a, b, name === 'dash' ? 'race' : 'tussle', true); }
      if (name === 'hide') { this.hush = 34; for (const c of this.cats) if (c.mode !== 'sleep') { if (c.mate) c.tell(null, 'idle'); c.tell(null, 'idle'); } sfx.purr(.5); } if (name === 'swap') this.app.say(Sky.turnDay()); if (name === 'sky') this.app.say(Sky.turnWeather());
    }

    /* ---- one moment ---- */
    /* the feather on its string hangs over the floor under the pointer */
    steer(dt) {
      dt = Math.max(dt, .001); const L = this.lure, m = this.app.mouse, p = this.app.human && this.app.toy === this && !this.held ? this.under(m.x, m.y, 15, 4) : null, on = !!p, up = 34 / V.near[1]; if (this.app.human) { L.sx = m.x; L.sy = m.y; if (!L.held) { this.tip[0].set(m.x); this.tip[1].set(m.y); } } L.held = this.app.human && this.app.toy === this; if (on) { const v = L.on ? Math.hypot(m.x - (L.px ?? m.x), m.y - (L.py ?? m.y)) / this.k / dt : 0; L.v = damp(L.v, v, 8, dt); L.px = m.x; L.py = m.y; L.x = p.x; L.z = p.z; L.lv = p.lv; L.y = p.y + 15; L.eye = { x: L.x + V.near[0] * up, y: L.y + 34, z: L.z + V.near[2] * up }; } L.on = on;
      this.tip[0].to = L.sx; this.tip[1].to = L.sy; const x0 = this.tip[0].x; this.tip[0].step(dt); this.tip[1].step(dt); L.lag = damp(L.lag, clamp((this.tip[0].x - x0) / dt / (900 * this.u), -1, 1), 10, dt); L.puff = damp(L.puff, 0, 5, dt);
    }
    /* nobody walks through walls and furniture, or through somebody else */
    apart(dt) {
      const e = Math.min(1, dt * 9); for (const c of this.cats) {
        const s = c.shove ||= [0, 0], stays = c.onStairs || c.ledge || c.spot?.jump; let x = 0, z = 0; if (c.afoot && !c.air && !stays) {
          for (const o of this.cats) { if (o === c || o === c.mate || o.lv !== c.lv || o.air || Math.abs(o.y - c.y) > 16) continue; const dx = c.x - o.x, dz = c.z - o.z, d0 = Math.hypot(dx, dz) || .1, d = apart(dx, dz), R = 36; if (d < R) { const m = (R - d) * e * (o.afoot ? .6 : 1), side = Math.sin(c.h) * dx - Math.cos(c.h) * dz > 0 ? 1 : -1, q = c.speed > 5 ? m * .8 * side : 0; x += dx / d0 * m + Math.sin(c.h) * q; z += dz / d0 * m - Math.cos(c.h) * q; } }
          if (!c.claim && !c.spot) for (const p of this.people) { if (p.gone || p.lv !== c.lv || Math.abs(p.y - c.y) > 30) continue; const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz) || .1, R = p.speed > 20 ? 34 : 24; if (d < R) { x += dx / d * (R - d) * e; z += dz / d * (R - d) * e; } }
        } else if (!s[0] && !s[1]) continue;
        /* nobody is thrown aside: a cat gives way as fast as its own feet go */ const l = Math.hypot(x, z), most = 110 * dt, k = l > most ? most / l : 1; if (c.air || stays) s[0] = s[1] = 0; s[0] = damp(s[0], x * k, 20, dt); s[1] = damp(s[1], z * k, 20, dt); if (Math.abs(s[0]) + Math.abs(s[1]) < .004) s[0] = s[1] = 0;
        let [a, b] = s; if (!c.claim && !c.spot && !c.onStairs && c.afoot && !c.air) { const r = MAP.free(c.x, c.z, c.lv); if (r < 7) { MAP.away(c.x, c.z, c.lv, false, AWAY); const into = Math.min(0, a * AWAY[0] + b * AWAY[1]), out = (7 - r) * e - into; a += AWAY[0] * out; b += AWAY[1] * out; } } c.x += a; c.z += b;
      }
    }
    /* Somebody has come straight into the yard and the pictures are still on their way: paw prints pass the time. */
    waiting(dt) { this.wait = (this.wait || 0) + dt; studio.finish(); if (this.bare) return true; this.wait = 0; this.veil = 1; this.fresh = true; this.arrive(); return false; }
    idleDraw(c) {
      const { w, h, u } = this, n = 8, s = clamp(u * 4.6, 2.8, 5.6), at = i => [w / 2 + (i - (n - 1) / 2) * 14 * s, h / 2 - (i % 2 ? 3.6 : -3.6) * s]; c.fillStyle = GROUND; c.fillRect(0, 0, w, h); if (this.wait < .25) return; for (let i = 0; i < n; i++) { const q = (this.wait * 2.4 - i) % (n + 5), a = q < 0 ? 0 : smooth(0, .5, q) * (1 - smooth(4, 6.5, q)); if (!a) continue; const [x, y] = at(i); c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(s, s); CT.yardMark(c, 1.5); c.restore(); } c.globalAlpha = 1; c.fillStyle = '#8a6a52'; c.font = `800 ${clamp(20 * u, 15, 30)}px ${CT.FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('正在布置后院…', w / 2, h / 2 + 19 * s);
    }
    update(dt) {
      if (this.bare && studio.shown && this.waiting(dt)) return; /* what the day still needs comes in meanwhile */ /* (and as long as it does, slow pictures say nothing about the machine) */ if (studio.shown && (studio.push(3) !== true && this.app.time - this.app.swapped < 20 || performance.now() - studio.set.art.fed < 400)) this.app.settle = this.app.time; if (this.veil) this.veil = Math.max(0, this.veil - dt * 2.2); this.t += dt; const { fx } = this;
      /* when nobody has touched anything for a while, the hours of the day pass by themselves */ Sky.tour(!this.app.calm && this.app.rest > 60, dt); this.daylight(dt); if (this.cam.step(dt)) this.fresh = true; for (const q of this.hands.values()) if ((q.t += dt) > .18 && !q.gone && !q.done && !q.later && q.kind !== 'mouse') { q.done = true; this.thrown = null; if (this.touch(q) === 'later') { q.later = true; q.done = false; } q.ball = this.thrown; }
      this.dt = dt; this.waymark(dt); this.tank.update(dt, this.atGlass() || this.finger); this.outdoors(dt); fx.update(dt); this.sparks.update(dt); this.marks.update(dt); this.steer(dt); this.steward(dt); this.flutterBy(dt); for (const c of this.cats) c.update(dt); this.apart(dt); for (const b of this.balls) this.roll(b, dt); this.balls = this.balls.filter(b => b.on); this.filling(dt); this.direct(dt); for (const c of this.cats) { this.body(c).update(dt); this.shine(c); }
      for (const c of this.cats) if (c.asleep && c.t > (c.zAt || 0)) { c.zAt = c.t + rand(3.2, 4.4); if (!this.within(c.x, c.y, c.z, -.05)) continue; const [x, y] = this.top(c), k = this.big; for (let i = 0; i < 2; i++) this.marks.add({ kind: 'word', text: 'z', by: c, x: x + 5 * k, y: y + 5 * k, vx: 4.6 * k, vy: -8.4 * k, sway: 1.1 * k, beat: i * 2, grow: .7, size: 5.2 * k, rot: .12, life: 2.3, t: -i * .8 }); }
      for (const q of this.tags) q.t += dt; this.tags = this.tags.filter(q => q.t < q.life); this.listen(dt);
    }
    show(O) {
      const T = studio; if (!T || !T.ready) return; const { k, w, h, cx, cy } = this, mid = (p, a, n, all) => ((n / 2 + a - p * (1 - O.f)) / O.f - all / 2) / k, cam = O ? [cx + mid(O.px, O.bx, O.bw, w), -cy - mid(O.py, O.by, O.bh, h), 2 * O.f * k / O.bw, 2 * O.f * k / O.bh] : [cx, -cy, 2 * k / w, 2 * k / h], dpc = k * (O ? O.f * this.app.dpr : T.dpr); if (!O) for (const { canvas } of [T.set, T.cats]) { const [a, b] = T.size; if (canvas.width !== a) { canvas.width = a; this.fresh = true; } if (canvas.height !== b) { canvas.height = b; this.fresh = true; } }
      /* The set changes slowly. With every picture one broad stripe of it is painted afresh, so that all of it has had its turn after a twentieth of a second. Painted all at once now and then, it would make that one picture late,
         and everybody who walks would falter. Only when one moves about in it is it painted as a whole. */
      const now = performance.now(), { sky } = this, A = T.set.art, all = this.fresh || T.row < 0, part = all ? 1 : Math.min(1, (now - T.at) / 50), from = all ? 0 : T.row, to = from + part * 1.5 > 1 ? 1 : from + part;
      /* on with the shadows */ A.sun.step(this.tone.sun, Math.min(.1, this.t - (this.shone ?? this.t)), part > .7); this.shone = this.t; this.fresh = false; T.at = now; T.row = to < 1 ? to : 0; A.draw(this.tone, sky, cam, this.t, this.lamps, dpc, picture, used(T.set), this.asleep, from, to);
      const { gl, canvas, art } = T.cats; art.food = this.food; gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); for (const c of this.cats) this.body(c); art.draw(this, cam);
    }
    /* what lies over set and cats and moves with the picture */
    scenery(c) { const { cam, fx, tone } = this; c.save(); c.translate(cam.w / 2 - cam.x * cam.k, cam.h / 2 - cam.y * cam.k); c.scale(cam.k, cam.k); fx.draw(c, true); this.vapour(c); for (const q of this.falling) this.food.fall(c, q, q.at[0] + q.side * q.h / 40, q.at[1] - q.h, 3.45); this.weather(c); fx.draw(c, false); this.marks.draw(c, tone); c.restore(); }
    draw(c) {
      if (this.bare) return this.idleDraw(c); this.show(); this.scenery(c); if (this.lure.held && !this.held && !this.leaving) this.wand(c); this.signpost(c); this.sparks.draw(c, false); for (const q of this.tags) this.label(c, q); if (this.veil) { c.globalAlpha = this.veil; c.fillStyle = GROUND; c.fillRect(0, 0, this.w, this.h); c.globalAlpha = 1; } this.almanac();
    }
  }
  CT.Yard = Yard;
  CT.toys.push({ id: 'yard', name: '后院', ground: GROUND, ink: '#26324a', scene: true, keys: { catch: '扔纸团', call: '叫妹宝', wiggle: '打闹', dash: '你追我赶', hide: '都去睡觉', swap: '换天色', sky: '换天气' }, every: Infinity, tip: '滚轮放大缩小，按住拖动看别处，点地面扔纸团', tipTouch: '两指拉开放大，一指拖动看别处', make: app => (open().yard ||= new Yard(app)) });
}

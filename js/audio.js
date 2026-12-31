/* All sound is synthesised here: a small band of plucked and struck instruments playing four written tunes, and the effects for
   every toy and for the yard. No audio files are loaded: the strips for the effects are made by the workshop in sound-make.js. */
{
  const { clamp, lerp, rand, pick, chance } = CT;
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] * 1 + 1) * 12; };
  const hz = m => 440 * 2 ** ((m - 69) / 12);

  /* ---------- tunes, written in C (or A minor); one token is a quaver, "-" holds, "." rests ---------- */
  const TUNES = {
    veranda: {
      A: ['A4 . G4 A4 . C5 . A4', 'G4 . D4 G4 . A4 . .', 'G4 . E4 D4 . E4 . G4', 'E4 . . D4 C4 . . .', 'D4 . E4 F4 . A4 . G4', 'G4 . A4 B4 . D5 . B4', 'C5 . A4 G4 . E4 . G4', 'C5 . . . . . G4 A4'],
      a: ['A4 . G4 A4 . C5 . A4', 'G4 . D4 G4 . A4 . .', 'G4 . E4 D4 . E4 . G4', 'E4 . . D4 C4 . . .', 'D4 . E4 F4 . A4 . C5', 'D5 . C5 B4 . G4 . B4', 'C5 . . E5 . . C5 .', 'C5 . . . . . . .'],
      B: ['E5 . . D5 C5 . A4 .', 'B4 . . G4 . . E4 .', 'A4 . C5 . A4 . G4 .', 'G4 . . . E4 . G4 .', 'F4 . A4 . D5 . C5 .', 'B4 . G4 . E4 . G4 .', 'A4 . C5 . F5 . E5 .', 'D5 . . B4 . D5 . .'],
      chords: { A: 'F G Em Am Dm G C C', a: 'F G Em Am Dm G C C', B: 'Am Em F C Dm Em F G' }, form: 'A a B a',
    },
    chase: {
      A: ['E4 G4 . E4 G4 . A4 G4', 'E4 . C4 . E4 . . .', 'F4 A4 . F4 A4 . C5 A4', 'G4 . D4 . G4 . . .', 'E4 G4 . E4 G4 . A4 G4', 'C5 . A4 . E4 . A4 .', 'D5 . C5 A4 B4 . G4 A4', 'C5 . C5 . C5 . . .'],
      B: ['C5 . A4 C5 . A4 F4 .', 'G4 . E4 G4 . E4 C4 .', 'B4 . G4 B4 . D5 B4 .', 'C5 . . A4 . . E4 .', 'A4 C5 . A4 C5 . F5 .', 'E5 . C5 . G4 . E4 .', 'F4 . A4 . D5 . C5 .', 'B4 . D5 . G4 A4 B4 .'],
      C: ['A4 . E4 A4 . . . .', 'A4 . E4 A4 C5 . B4 A4', 'G4 . E4 G4 . . . .', 'G4 . E4 G4 B4 . A4 G4', 'F4 . C4 F4 . . . .', 'F4 . A4 C5 . . A4 .', 'G4 . B4 . D5 . B4 .', 'D5 . E5 . G5 . . .'],
      chords: { A: 'C C F G C Am Dm/G C', B: 'F C G Am F C Dm G', C: 'Am Am Em Em F F G G' }, form: 'A A B A C A',
    },
    breeze: {
      A: ['C5 - - A4 - - G4 A4', 'G4 - - E4 - - D4 E4', 'F4 - - A4 - - G4 F4', 'E4 - - - - - C4 E4', 'A4 - - C5 - - D5 C5', 'B4 - - D5 - - E5 D5', 'G5 - - E5 - - D5 C5', 'C5 - - - - - . .'],
      B: ['E5 - - - D5 - C5 -', 'D5 - - - B4 - G4 -', 'C5 - - - A4 - F4 -', 'G4 - - - - - G4 A4', 'C5 - - - D5 - E5 -', 'D5 - - - E5 - G5 -', 'A5 - - G5 - - E5 -', 'D5 - - - - - . .'],
      chords: { A: 'F Em Dm C F G C C', B: 'Am G F C Am G F G' }, form: 'A A B A',
    },
    moonlit: {
      A: ['A4 . C5 . A4 . E4 .', 'A4 C5 . E5 . D5 C5 .', 'D5 . F5 . D5 . A4 .', 'C5 D5 . C5 . A4 . .', 'A4 . C5 . F5 . E5 .', 'E5 D5 . B4 . G#4 . .', 'A4 . C5 . E5 . C5 .', 'A4 . A4 . A4 . . .'],
      B: ['G4 . . E4 G4 . C5 .', 'B4 . . G4 B4 . D5 .', 'C5 . . A4 C5 . F5 .', 'E5 . D5 . C5 . . .', 'D5 . . F5 . D5 A4 .', 'C5 . . E5 . C5 A4 .', 'B4 . G#4 . B4 . D5 .', 'E5 . . . . . . .'],
      chords: { A: 'Am Am Dm Am F E7 Am Am', B: 'C G F C Dm Am E7 E7' }, form: 'A A B A',
    },
  };
  /* Each scene dresses one of the tunes: key, tempo, players, rhythm. Percussion reads x loud, o soft. */
  const SCENES = {
    home: { tune: 'veranda', key: 5, bpm: 94, swing: .58, lead: ['kalimba', 'flute'], comp: 'arp', compBy: 'uke', bass: 'soft', drum: { shaker: 'o.x.o.x.', tri: 'o.......' }, soft: 1 },
    mole: { tune: 'chase', key: 7, bpm: 122, swing: .55, lead: ['marimba', 'kalimba'], comp: 'offbeat', compBy: 'uke', bass: 'oom', drum: { kick: 'x...x...', clap: '..o...x.', block: 'x..o..o.', shaker: 'o.o.o.oo' } },
    string: { tune: 'veranda', gain: 1.4, key: 2, bpm: 110, swing: .57, lead: ['koto', 'flute'], comp: 'strum', compBy: 'uke', bass: 'oom', drum: { kick: 'x...o...', shaker: 'o.xoo.xo', tri: '......o.', block: '...o....' } },
    foxtail: { tune: 'breeze', key: 7, bpm: 100, swing: .53, lead: ['flute', 'koto'], comp: 'arp', compBy: 'kalimba', bass: 'soft', drum: { shaker: 'x.o.x.oo', kick: 'o.......', tri: '....o...' } },
    critters: { tune: 'chase', key: 0, bpm: 138, swing: .52, lead: ['pizz', 'marimba'], comp: 'offbeat', compBy: 'marimba', bass: 'walk', drum: { kick: 'x...x...', shaker: 'x.oox.oo', block: '..o..o.o', clap: '....x...' } },
    water: { tune: 'breeze', key: 3, bpm: 92, swing: .54, lead: ['box', 'kalimba'], comp: 'arp', compBy: 'kalimba', bass: 'soft', drum: { drip: 'o..o..o.', shaker: '..o...o.' } },
    paper: { tune: 'chase', key: 4, bpm: 116, swing: .58, lead: ['pizz', 'kalimba'], comp: 'offbeat', compBy: 'uke', bass: 'oom', drum: { kick: 'x...o...', shaker: 'x.oxo.xo', block: '...o..o.', clap: '..o...o.' } },
    yard: { tune: 'veranda', key: 0, bpm: 84, swing: .6, lead: ['box', 'koto'], comp: 'arp', compBy: 'kalimba', bass: 'soft', drum: { tri: 'o.......', shaker: '....o...' }, soft: 1 },
    frog: { tune: 'moonlit', key: 0, bpm: 106, swing: .64, lead: ['marimba', 'flute'], comp: 'offbeat', compBy: 'pizz', bass: 'walk', drum: { guiro: '....x...', block: 'o..o....', kick: 'x...o...', shaker: '..o...o.' } },
  };
  const CHORD = { C: [0, 4, 7], Dm: [2, 5, 9], Em: [4, 7, 11], F: [5, 9, 12], G: [7, 11, 14], Am: [9, 12, 16], E7: [4, 8, 14] };

  /* ---------- instruments: one rendered buffer per pitch ---------- */
  const struck = (sr, f, len, partials, tick = .1) => {
    const n = (sr * len) | 0, d = new Float32Array(n);
    /* each partial is a decaying resonator, which needs no sine per sample */
    for (const [r, a, t] of partials) { const w = 2 * Math.PI * f * r / sr; if (f * r > sr * .45) continue; const k = Math.exp(-1 / (sr * t)), c = 2 * k * Math.cos(w), q = -k * k; let y0 = 0, y1 = a * k * Math.sin(w); for (let i = 1; i < n; i++) { d[i] += y1; const y = c * y1 + q * y0; y0 = y1; y1 = y; } }
    let lp = 0; for (let i = 0; i < sr * .012; i++) { lp += (Math.random() * 2 - 1 - lp) * .35; d[i] += lp * tick * (1 - i / (sr * .012)); } for (let i = 0; i < 60; i++) d[i] *= i / 60; for (let i = 1; i < 900; i++) d[n - i] *= i / 900; return d;
  };
  const plucked = (sr, f, len, bright, damping, pos = .18) => {
    const n = (sr * len) | 0, d = new Float32Array(n), P = sr / f - .5, N = Math.ceil(P), fr = N - P, b = new Float32Array(N + 2); let lp = 0; for (let i = 0; i < N; i++) { lp += (Math.random() * 2 - 1 - lp) * bright; b[i] = lp; }
    const q = Math.max(1, (N * pos) | 0), c = Float32Array.from(b); for (let i = 0; i < N; i++) b[i] = c[i] - c[(i + N - q) % N]; let p = 0, z = 0; for (let i = 0; i < n; i++) { const a = b[p], e = b[(p + 1) % N], v = a + (e - a) * fr; d[i] = v; z = (v + z) * .5 * damping; b[p] = z; z = v; p = (p + 1) % N; }
    let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] *= .9 / (m || 1); for (let i = 1; i < 900; i++) d[n - i] *= i / 900; return d;
  };
  const VOICES = {
    kalimba: (sr, f) => struck(sr, f, 1.5, [[1, .8, .42], [2, .07, .3], [5.42, .16, .05], [8.9, .05, .025]], .12),
    marimba: (sr, f) => struck(sr, f, .9, [[1, .85, .2], [3.93, .2, .07], [9.2, .07, .025]], .16),
    box: (sr, f) => struck(sr, f * 2, 1.7, [[1, .55, .5], [3.01, .16, .2], [6.2, .06, .08]], .05),
    koto: (sr, f) => plucked(sr, f, 1.7, .62, .9965, .13),
    uke: (sr, f) => plucked(sr, f, .9, .34, .988, .26),
    pizz: (sr, f) => plucked(sr, f, .42, .42, .966, .2),
    bass: (sr, f) => struck(sr, f, .75, [[1, .9, .22], [2, .3, .12], [3, .1, .06]], .05),
    piano: (sr, f) => struck(sr, f, 1.6, [[1, .6, .5], [2.002, .34, .34], [3.006, .17, .22], [4.012, .08, .14], [6.03, .03, .06]], .1),
  };
  const DRUMS = {
    kick: sr => { const n = sr * .16 | 0, d = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const t = i / sr; p += 2 * Math.PI * (48 + 78 * Math.exp(-t * 34)) / sr; d[i] = Math.sin(p) * Math.exp(-t * 24) * .9; } return d; },
    shaker: sr => { const n = sr * .07 | 0, d = new Float32Array(n); let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1, t = i / n; l += (w - l) * .45; d[i] = (w - l) * Math.sin(Math.PI * Math.min(1, t * 3.2)) ** .6 * (1 - t) ** 2 * .5; } return d; },
    block: sr => struck(sr, 930, .12, [[1, .6, .022], [1.52, .3, .014], [2.6, .1, .008]], .2),
    clap: sr => { const n = sr * .13 | 0, d = new Float32Array(n); let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / sr, e = [0, .011, .021].reduce((s, o) => s + (t >= o ? Math.exp(-(t - o) * (o > .02 ? 46 : 260)) : 0), 0), w = Math.random() * 2 - 1; a += (w - a) * .4; b += (a - b) * .12; d[i] = (a - b) * e * .55; } return d; },
    tri: sr => struck(sr, 2950, 1.1, [[1, .16, .3], [1.504, .1, .24], [2.74, .05, .1]], .03),
    drip: sr => { const n = sr * .13 | 0, d = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const t = i / sr; p += 2 * Math.PI * (640 * (1 + t * 11)) / sr; d[i] = Math.sin(p) * Math.exp(-t * 36) * Math.min(1, i / 50) * .6; } return d; },
    guiro: sr => { const n = sr * .3 | 0, d = new Float32Array(n), k = 11; let l = 0; for (let j = 0; j < k; j++) { const s = (j / k * .24 + (j % 2) * .003) * sr | 0; for (let i = 0; i < sr * .02 && s + i < n; i++) { const t = i / sr; d[s + i] += (Math.sin(2 * Math.PI * (640 + j * 26) * t) + Math.sin(2 * Math.PI * 1730 * t) * .5) * Math.exp(-t * 260) * (.3 + .4 * j / k); } } return d; },
  };

  /* ---------- the shelf: a few versions of every sound. They are made in a worker, away from the pictures, and what is wanted at once goes first; where no worker is allowed, one after the other between two pictures ---------- */
  const F = CT.soundFactory(), shelf = {
    kept: new Map(), asked: new Set(), line: [], out: 0, waiting: [],
    want(names, first) { for (const n of names) for (const i of F.tags(n)) this.order(n, i, first); return this; },
    order(n, i, first) { const k = n + '|' + i; if (this.asked.has(k)) return; this.asked.add(k); this.line[first ? 'unshift' : 'push']([n, i]); this.go(); },
    hire() { if (this.hand !== undefined) return this.hand; this.hand = null; try { const url = URL.createObjectURL(new Blob([`(${CT.soundFactory})`.replace(/^\(/, 'const make = (').concat('().make; onmessage = e => { const o = make(...e.data); postMessage(o, o.data.map(d => d.buffer)); };')], { type: 'text/javascript' })), w = new Worker(url); w.onmessage = e => { this.out--; this.keep(e.data); this.go(); }; w.onerror = () => { this.hand = null; this.line.unshift(...this.sent); this.sent = []; this.out = 0; this.go(); }; this.hand = w; } catch { /* then by hand */ } return this.hand; },
    sent: [],
    go() { if (this.hire()) { while (this.out < 2 && this.line.length) { const o = this.line.shift(); this.sent.push(o); this.out++; this.hand.postMessage(o); } } else if (this.line.length && !this.slow) this.slow = setTimeout(() => { this.slow = 0; const o = this.line.shift(); if (o) this.keep(F.make(...o)); this.go(); }, 30); if (!this.out && !this.line.length) this.waiting.splice(0).forEach(f => f()); },
    keep(o) { this.sent = this.sent.filter(([n, i]) => n !== o.name || i !== o.i); this.kept.set(o.name + '|' + o.i, o); },
    /* the strip itself, as a context can play it */
    take(c, n, i) { const o = this.kept.get(n + '|' + i); if (!o) { this.order(n, i, true); return null; } if (!o.buffer) { const b = o.buffer = c.createBuffer(o.data.length, o.data[0].length, o.sr); o.data.forEach((d, k) => b.copyToChannel(d, k)); if (!A.keepAll) o.data = null; } return o; },
    ready() { return new Promise(f => (this.out || this.line.length ? this.waiting.push(f) : f())); },
  };

  class Engine {
    constructor(ctx) {
      this.c = ctx; this.bufs = new Map(); this.last = {}; const c = ctx; this.master = c.createGain(); this.master.gain.value = .76; const lim = c.createDynamicsCompressor(); lim.threshold.value = -13; lim.ratio.value = 5; lim.attack.value = .003; lim.release.value = .16; lim.knee.value = 10; this.master.connect(lim); lim.connect(c.destination);
      this.music = c.createGain(); this.music.gain.value = 0; this.duck = c.createGain(); this.music.connect(this.duck); this.duck.connect(this.master); this.fx = c.createGain(); this.fx.connect(this.master);
      const n = c.sampleRate * 1.5 | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += (Math.random() * 2 - 1 - l) * lerp(.75, .12, t); d[i] = l * (1 - t) ** 2.6 * (i < 500 ? i / 500 : 1); } } this.room = c.createConvolver(); this.room.buffer = ir; const wet = c.createGain(); wet.gain.value = .42; this.room.connect(wet); wet.connect(this.master);
      const m = c.sampleRate * 2, nb = this.noise = c.createBuffer(1, m, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < m; i++) d[i] = Math.random() * 2 - 1; this.beds = new Map(); this.lately = new Map(); this.voices = 0;
      /* two more rooms to be heard in: the wooden house, whose mats and paper swallow most of it at once; and the open air behind a filter, which closes when one leans into a room */
      const h = c.sampleRate * .42 | 0, den = c.createBuffer(2, h, c.sampleRate); for (let k = 0; k < 2; k++) { const q = den.getChannelData(k); let l = 0; for (let i = 0; i < h; i++) { const u = i / h; l += (Math.random() * 2 - 1 - l) * lerp(.42, .14, u); q[i] = l * Math.exp(-u * 6.2) * (1 - u) * (i < 260 ? i / 260 : 1) * .8; } for (const [t, a] of [[.0063, .5], [.0098, -.42], [.0147, .36], [.0211, -.3], [.0304, .22], [.0418, .16]]) q[(t + k * .0013) * c.sampleRate | 0] += a; }
      this.den = c.createConvolver(); this.den.buffer = den; const dw = c.createGain(); dw.gain.value = .8; this.den.connect(dw); dw.connect(this.fx); this.open = c.createGain(); this.veil = c.createBiquadFilter(); this.veil.type = 'lowpass'; this.veil.frequency.value = 18000; this.veil.Q.value = .5; this.open.connect(this.veil); this.veil.connect(this.fx);
    }
    buffer(kind, note) { const key = kind + note; let b = this.bufs.get(key); if (!b) { const d = DRUMS[kind] ? DRUMS[kind](this.c.sampleRate) : VOICES[kind](this.c.sampleRate, hz(note)); b = this.c.createBuffer(1, d.length, this.c.sampleRate); b.copyToChannel(d, 0); this.bufs.set(key, b); } return b; }
    hit(kind, note, t, v, pan = 0, wet = .22) { const c = this.c, s = c.createBufferSource(); s.buffer = this.buffer(kind, note); if (DRUMS[kind]) s.playbackRate.value = rand(.97, 1.03); const g = c.createGain(); g.gain.value = v; const p = c.createStereoPanner(); p.pan.value = pan; s.connect(g); g.connect(p); p.connect(this.music); if (wet) { const w = c.createGain(); w.gain.value = v * wet; s.connect(w); w.connect(this.musicRoom()); } s.start(t); }
    musicRoom() { if (!this.mroom) { this.mroom = this.c.createGain(); this.mroom.gain.value = 1; const g = this.mgain = this.c.createGain(); g.gain.value = 0; this.mroom.connect(g); g.connect(this.room); } return this.mroom; }
    /* A breathy bamboo flute; it holds notes, so it is played live. */
    flute(note, t, len, v) {
      const c = this.c, f = hz(note), g = c.createGain(), a = c.createOscillator(), b = c.createOscillator(), bg = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(), ns = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain(), end = t + len;
      a.frequency.setValueAtTime(f * .985, t); a.frequency.exponentialRampToValueAtTime(f, t + .05); b.type = 'triangle'; b.frequency.value = f * 2; bg.gain.value = .1; lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .006, t + Math.min(.4, len)); lfo.connect(lg); lg.connect(a.frequency); ns.buffer = this.noise; nf.type = 'bandpass'; nf.frequency.value = f * 2.1; nf.Q.value = 2.4; ng.gain.value = .1;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .045); g.gain.setTargetAtTime(v * .72, t + .06, .16); g.gain.setTargetAtTime(0, Math.max(t + .06, end - .05), .045); a.connect(g); b.connect(bg); bg.connect(g); ns.connect(nf); nf.connect(ng); ng.connect(g); g.connect(this.music); const w = c.createGain(); w.gain.value = .5; g.connect(w); w.connect(this.musicRoom()); for (const o of [a, b, lfo]) { o.start(t); o.stop(end + .3); } ns.start(t, rand(1.2)); ns.stop(end + .3);
    }

    /* ---- the band ---- */
    play(scene, t0) { const s = SCENES[scene]; this.scene = scene; this.S = s; this.tune = TUNES[s.tune]; this.form = this.tune.form.split(' '); this.sec = 0; this.bar = 0; this.slot = 0; this.pass = 0; this.next = t0; this.parse(); }
    parse() {
      const part = this.form[this.sec], rows = this.tune[part]; this.line = rows.map(r => { const k = r.split(' '), out = []; k.forEach((n, i) => { if (n === '-' || n === '.') return; let len = 1; while (k[i + len] === '-') len++; out[i] = { n: midi(n), len }; }); return out; }); this.chords = this.tune.chords[part].split(' ').map(c => c.split('/'));
    }
    advance() {
      const S = this.S, q = 30 / S.bpm, i = this.slot, sw = i % 2 ? (S.swing - .5) * 2 * q : 0, t = this.next + sw; this.sound(i, t, q); this.next += q; if (++this.slot === 8) { this.slot = 0; if (++this.bar === 8) { this.bar = 0; if (++this.sec === this.form.length) { this.sec = 0; this.pass++; } this.parse(); } }
    }
    sound(i, t, q) {
      const S = this.S, names = this.chords[this.bar], ch = CHORD[names[names.length > 1 && i >= 4 ? 1 : 0]], key = S.key, low = key > 6 ? key - 12 : key, h = () => rand(.86, 1.08), last = this.bar === 7, part = this.form[this.sec], thin = this.pass % 3 === 2 && this.sec === 0, second = (this.pass + (part === 'B' || part === 'C' ? 1 : 0)) % 2, lead = S.lead[second], n = this.line[this.bar][i];
      if (n) { const m = n.n + low, v = (i % 4 === 0 ? 1 : .84) * h(); if (lead === 'flute') this.flute(m + (low < 0 ? 12 : 0), t, n.len * q * (n.len > 1 ? 1 : 1.5), .15 * v); else this.hit(lead, m, t, { kalimba: .5, marimba: .52, koto: .4, box: .42, pizz: .62 }[lead] * v, -.12, .3);
        /* a second voice a third or so below, on the repeat */
        if (this.pass % 2 && i % 2 === 0 && !thin) { let u = null; for (const c of ch) for (const o of [48, 60, 72]) { const k = c + o + low; if (k < m - 2 && k > m - 10 && (u === null || k > u)) u = k; } if (u !== null) this.hit(lead === 'flute' ? 'kalimba' : lead, u, t + .008, .22 * v, .2, .3); } }
      if (S.comp === 'arp') { const o = [0, 2, 1, 2, 0, 2, 1, 2][i], c = ch[o] + 48 + low + (i === 3 || i === 7 ? 12 : 0); this.hit(S.compBy, c < 50 ? c + 12 : c, t, (S.compBy === 'kalimba' ? .2 : .24) * h(), .28, .3); }
      else { const on = S.comp === 'offbeat' ? '..x...x.' : 'x.xx.xxo'; if (on[i] !== '.' && !(thin && i % 4)) ch.forEach((c, k) => { let m = c + 60 + low; while (m > 70) m -= 12; while (m < 56) m += 12; this.hit(S.compBy, m, t + (S.comp === 'strum' ? (i % 2 ? 2 - k : k) * .013 : 0), (on[i] === 'o' ? .1 : .165) * h() * (S.compBy === 'pizz' ? 1.35 : 1), .26, .18); }); }
      let r = ch[0] + 36 + low; while (r < 38) r += 12; while (r > 50) r -= 12; const fifth = r + (ch[2] - ch[0]) > 53 ? r + ch[2] - ch[0] - 12 : r + ch[2] - ch[0]; if (S.bass === 'oom' && i % 4 === 0) this.hit('bass', i ? fifth : r, t, .5 * h(), 0, .04); if (S.bass === 'soft' && (i === 0 || i === 5)) this.hit('bass', i ? fifth : r, t, (i ? .3 : .46) * h(), 0, .06); if (S.bass === 'walk' && i % 2 === 0) this.hit('bass', [r, r + ch[1] - ch[0], fifth, r + ch[1] - ch[0]][i / 2], t, (i % 4 ? .36 : .5) * h(), 0, .04);
      if (!thin) for (const k in S.drum) { const x = S.drum[k][i]; if (x === '.' || (last && k !== 'kick' && k !== 'block')) continue; this.hit(k, 0, t, { kick: .5, shaker: .2, block: .2, clap: .24, tri: .22, drip: .3, guiro: .3 }[k] * (x === 'x' ? 1 : .55) * h(), { shaker: .4, block: -.35, clap: .1, tri: -.45, drip: rand(-.6, .6), guiro: -.3 }[k] || 0, k === 'kick' ? 0 : .16); }
      if (last && i > 3 && !S.soft) this.hit('block', 0, t, .13 + (i - 4) * .04, -.35 + i * .1, .2);
    }
    /* Render the notes a scene needs ahead of time, a few per idle slice. */
    warm(scene, rest = [], slow = false) { const s = SCENES[scene], tune = TUNES[s.tune], low = s.key > 6 ? s.key - 12 : s.key, want = new Set(); for (const p of new Set(tune.form.split(' '))) for (const r of tune[p]) for (const n of r.split(' ')) if (n !== '-' && n !== '.') for (const l of s.lead) if (l !== 'flute') want.add(l + '|' + (midi(n) + low)); for (const k in s.drum) want.add(k + '|0'); const todo = [...want]; const go = () => { const t = performance.now(); while (todo.length && performance.now() - t < 2.5) { const [k, n] = todo.pop().split('|'); this.buffer(k, +n); } if (todo.length) setTimeout(go, slow ? 90 : 12); else if (rest.length) this.warm(rest[0], rest.slice(1), true); }; go(); }

    /* ---- effects ---- */
    gate(name, gap) { const t = this.c.currentTime; if (t - (this.last[name] ?? -9) < gap) return false; this.last[name] = t; return true; }
    fxroom() { if (!this.froom) { this.froom = this.c.createGain(); this.froom.connect(this.room); } return this.froom; }
    /* how much louder or softer a strip has to be so that it is as loud as LOUD says */
    level(o) { return 10 ** (((LOUD[o.name] ?? -26) - o.level) / 20); }
    /* One strip at a place between left (0) and right (1): never the same version twice running, a little quicker or slower, louder or softer every time. `v` loudness, `rate` pitch and pace, `delay` seconds, `wet` how much of the room; `inside`: in the house, `outside`: in the open. */
    emit(name, at = .5, { v = 1, rate = 1, delay = 0, wet = .2, loose = .035, i, inside, outside, len } = {}) {
      const c = this.c, k = v * (this.trim ?? 1); if (!(k >= .012 && rate > 0) || this.voices > 44 && k < .5) return null; if (!Number.isFinite(at)) at = .5; if (i === undefined) { const T = F.tags(name), was = this.lately.get(name); do i = T[Math.random() * T.length | 0]; while (T.length > 1 && i === was); this.lately.set(name, i); }
      const o = shelf.take(c, name, i); if (!o) return null; const t = c.currentTime + .002 + delay, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), a = this.level(o) * k * rand(.86, 1.08); s.buffer = o.buffer; s.playbackRate.value = rate * rand(1 - loose, 1 + loose); g.gain.value = a; p.pan.value = clamp((at - .5) * 1.3, -.8, .8); s.connect(g); g.connect(p); p.connect(outside ? this.open : this.fx);
      if (wet) { const w = c.createGain(); w.gain.value = wet; p.connect(w); w.connect(inside ? this.den : this.fxroom()); } if (len) { s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + Math.min(.4, len * .25)); g.gain.setValueAtTime(a, t + len * .7); g.gain.linearRampToValueAtTime(0, t + len); s.start(t, rand(o.buffer.duration)); s.stop(t + len + .02); } else s.start(t); this.voices++; s.onended = () => this.voices--; return s;
    }
    /* What goes on sounding: a strip that goes round, as loud as one says from moment to moment. It begins when it can first be heard and ends when it no longer can. */
    bed(key, name, v, at = .5, { outside, rate = 1, slow = .35 } = {}) {
      const c = this.c, t = c.currentTime; let b = this.beds.get(key); if (!b) { if (v < .006) return; const o = shelf.take(c, name, 0); if (!o) return; const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = o.buffer; s.loop = true; s.playbackRate.value = rate; g.gain.value = 0; s.connect(g); g.connect(p); p.pan.value = clamp((at - .5) * 1.3, -.8, .8); p.connect(outside ? this.open : this.fx); s.start(t, rand(o.buffer.duration)); b = { s, g, p, k: this.level(o), v: -1, at, idle: 0 }; this.beds.set(key, b); }
      if (Math.abs(v - b.v) > .004 + b.v * .03) { b.v = v; b.g.gain.setTargetAtTime(v * b.k, t, slow); } if (Math.abs(at - b.at) > .01) { b.at = at; b.p.pan.setTargetAtTime(clamp((at - .5) * 1.3, -.8, .8), t, .2); } if (v >= .006) b.idle = 0; else if (!b.idle) b.idle = t; else if (t - b.idle > 2.5) { b.s.stop(); this.beds.delete(key); }
    }
    hush(time = .25) { const t = this.c.currentTime; for (const b of this.beds.values()) { b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0, t, time); b.s.stop(t + time * 6); } this.beds.clear(); }
  }

  /* How loud things are, in decibels as they arrive at the ear, each measured over its loudest tenth of a second (what goes round: over all of it). The toys stand clearly in front of the music, a paw on the boards does not. */
  const LOUD = {
    /* toys */ bonk: -15.5, pop: -19, squeak: -19.5, yelp: -18.5, dust: -27.5, scratch: -32, thud: -18.5, sweep: -20.5, bell: -18, crisp: -24.5, crumple: -23, unfold: -19.5, rustle: -24.5, gust: -22.5, wing_buzz: -26.5, claw: -34, pat: -19.5, gecko: -23.5, snuffle: -29, splash: -14, plip: -19.5, quack: -21, boing: -17, croak: -15.5, tongue: -19.5, star: -19.5, slide: -19.5, cloth: -22.5,
    /* cats */ mew: -20, soft_mew: -24, hungry: -19.5, yawn: -25, trill: -22.5, chatter: -32, purr: -20, nibble: -30, lap: -31, kibble: -33, paw: -28, paw_mat: -30, paw_sand: -30, snow: -27.5, land: -20,
    /* people */ tread: -26, tread_mat: -28.5, tread_out: -27, tread_snow: -26, stair: -24, hum: -20, snore: -33, sip: -30, clink: -27, pour: -27, chop: -24, snap: -25, tile: -26, tiles: -25, block: -24, type: -31, page: -29, broom: -27, snip: -28, needle: -34, brush: -32, stitch: -30, spade: -27, creak: -31, piano: -19.5, guitar: -20.5,
    /* the house */ tick: -35, fire: -38, simmer: -38, tap: -31, tank: -37, telly: -35, robot: -33, washer: -34, hum50: -40, furin: -26, temple: -28,
    /* outside */ brook: -33, rain_near: -34, rain_far: -31, drip: -29, wind: -32, leaves: -35, sparrow: -32, whiteeye: -34, warbler: -29, dove: -30, kite: -31, crow: -30, owl: -31, wing: -39, minmin: -31, sizzle: -35, higurashi: -30, bellcricket: -33, cricket: -35, frogs: -34,
  };
  /* who hums how: man, woman or child, and how much higher or lower than others */
  const VOICE = { grandpa: [0, .92], pop: [0, 1], dad: [0, 1.1], grandma: [1, .92], nana: [1, .97], mum: [1, 1.07], girl: [2, 1] };

  /* the names by which the toys call them */
  const FXS = {
    bonk(e, at, v = 1) { e.emit('bonk', at, { v, rate: lerp(1.14, 1, v), wet: .25 }); },
    pop(e, at, k = 1) { e.emit('pop', at, { rate: k, wet: .25 }); },
    squeak(e, { at, f = 2600, delay = 0 }) { if (f < 1700) e.emit('yelp', at, { rate: f / 1130, delay, wet: .18 }); else e.emit('squeak', at, { rate: f / 2750, delay, wet: .18 }); },
    dust(e, at) { e.emit('dust', at, { wet: .1 }); },
    scratch(e, at, v = 1) { if (e.gate('scratch', .06)) e.emit('scratch', at, { v, wet: .06 }); },
    soft(e, at, v = 1) { e.emit('thud', at, { v, wet: .12 }); },
    whoosh(e, at, v = 1) { if (e.gate('whoosh', .08)) e.emit('sweep', at, { v: .3 + .7 * v, rate: .86 + .24 * v }); },
    bell(e, at, v = 1) { if (e.gate('bell', .06)) e.emit('bell', at, { v, wet: .35 }); },
    purr(e, at) { if (e.gate('purr', 4.6)) e.emit('purr', at, { wet: .08 }); },
    pluck(e, { at, f }) { const m = Math.round(69 + 12 * Math.log2(f / 440)), c = e.c, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), w = c.createGain(); s.buffer = e.buffer('koto', m); g.gain.value = .7; w.gain.value = .4; p.pan.value = clamp((at - .5) * 1.3, -.8, .8); s.connect(g); g.connect(p); p.connect(e.fx); p.connect(w); w.connect(e.fxroom()); s.start(); },
    paper(e, at, v = 1) { if (!e.gate('paper', .05)) return; if (v > .6) e.emit('crumple', at, { v: .55 + .4 * v, rate: rand(1.05, 1.3), wet: .08 }); else e.emit('crisp', at, { v: .25 + v, rate: rand(.86, 1.2), wet: .08 }); },
    crunch(e, at) { e.emit('crumple', at, { v: 1.3, rate: rand(.9, 1.05), wet: .1 }); e.emit('crisp', at, { v: .9, rate: .8, wet: .1 }); },
    unfold(e, at) { e.emit('unfold', at, { wet: .1 }); },
    rustle(e, at, v = 1, delay = 0) { if (delay || e.gate('rustle', .06)) e.emit('rustle', at, { v: .2 + .8 * v, rate: rand(.92, 1.12), delay, wet: .1 }); },
    wind(e, v = 1) { e.emit('gust', .35, { v, wet: .3 }); },
    buzz(e, at, len = 1) { e.emit('wing_buzz', at, { len: Math.max(.12, len), wet: .1 }); },
    step(e, at, v = 1) { if (e.gate('step', .028)) e.emit('claw', at, { v, rate: rand(.9, 1.15), wet: .05 }); },
    pat(e, at) { e.emit('pat', at, { wet: .16 }); },
    click(e, { at, delay = 0 }) { e.emit('gecko', at, { delay }); },
    snuffle(e, { at, delay = 0 }) { e.emit('snuffle', at, { delay, wet: .08 }); },
    splash(e, { at, v = 1 }) { if (e.gate('splash', .035)) e.emit('splash', at, { v: .35 + .65 * v, rate: lerp(1.3, .96, clamp(v)), wet: .28 }); },
    drop(e, { at, f = 700, v = 1 }) { if (e.gate('drop' + (f > 850 ? 'hi' : ''), .03)) e.emit('plip', at, { v, rate: clamp(f / 710, .34, 2.6), wet: .42, loose: .004 }); },
    rain(e, len = 3) { e.emit('rain_far', .5, { v: 1.5, len: len + 1, wet: 0 }); e.emit('rain_near', .5, { v: 1.4, len: len + 1, wet: 0 }); },
    quack(e, { at, k = 1 }) { e.emit('quack', at, { rate: k, wet: .15 }); },
    boing(e, { at, k = 1 }) { e.emit('boing', at, { rate: k }); },
    croak(e, { at, k = 1, delay = 0, short }) { e.emit('croak', at, { rate: k, delay, wet: .3, i: (short ? 2 : 0) + (Math.random() * 2 | 0) }); },
    tongue(e, at) { e.emit('tongue', at, { wet: .12 }); },
    mew(e, at, k = 1, kind = 'mew') { if (e.gate('mew', .35)) e.emit({ mew: 'mew', soft: 'soft_mew', yawn: 'yawn', hungry: 'hungry' }[kind], at, { rate: k, wet: .25 }); },
    trill(e, at, k = 1) { if (e.gate('trill', .5)) e.emit('trill', at, { rate: k, wet: .2 }); },
    snow(e, at, v = 1) { if (e.gate('snow', .05)) e.emit('snow', at, { v, wet: .05 }); },
    trot(e, at, v = 1) { if (e.gate('trot', .05)) e.emit('paw', at, { v, wet: .1 }); },
    nibble(e, at, wet) { e.emit(wet ? 'lap' : 'nibble', at, { wet: .06 }); },
    twinkle(e, at) { if (e.gate('twinkle', .08)) [7, 11, 14, 19].forEach((s, i) => e.emit('star', at, { v: .8, rate: 2 ** (s / 12), delay: i * .05, wet: .5, loose: 0 })); },
    slide(e, at) { e.emit('slide', at); },
    cloth(e, at) { e.emit('cloth', at, { wet: .1 }); },
    chime(e, at, i = 0) { e.emit('star', at, { rate: 2 ** ([0, 2, 4, 7, 9, 12][i % 6] / 12), wet: .5, loose: 0 }); },
    chirp(e, { at, n = 1, high, delay = 0 }) { if (!e.gate('chirp', .07)) return; let d = delay; for (let i = 0; i < n; i++) { e.emit(high ? 'whiteeye' : 'sparrow', at, { delay: d, v: rand(.6, 1), loose: .06, wet: .3 }); d += rand(.11, .22); } },
    flutter(e, { at, n = 1 }) { if (e.gate('flutter', .2)) e.emit('wing', at, { v: .7 + .15 * n, wet: .15 }); },
    chatter(e, at, k = 1) { if (e.gate('chatter', .5)) e.emit('chatter', at, { rate: k, wet: .12 }); },
    hey(e, at, who) { if (!e.gate('hey', .3)) return; const [w, k] = VOICE[who] || VOICE.mum; e.emit('hum', at, { i: w * 3 + (Math.random() * 3 | 0), rate: k, wet: .2 }); },
    /* a note of the piano or the guitar: the nearest strip, played a little faster or slower */
    key(e, n, at, strings) { const name = strings ? 'guitar' : 'piano', m = 72 + n, i = F.tags(name).reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a)); e.emit(name, at, { i, rate: 2 ** ((m - i) / 12), wet: .4, loose: 0 }); },
  };

  /* what each scene is likely to need, so that it is there in time */
  const NEEDS = {
    home: ['pop', 'bell', 'sweep', 'cloth', 'slide', 'thud', 'purr', 'mew', 'soft_mew'], mole: ['bonk', 'pop', 'yelp', 'dust', 'scratch', 'sweep'], string: ['sweep', 'thud', 'pop', 'bell'], foxtail: ['rustle', 'sweep', 'thud', 'pop', 'gust', 'wing_buzz'], critters: ['claw', 'squeak', 'gecko', 'snuffle', 'wing_buzz', 'thud', 'pop', 'rustle', 'bonk', 'sweep'], water: ['splash', 'plip', 'quack', 'sweep', 'thud', 'pop', 'rain_far', 'rain_near'], paper: ['crisp', 'crumple', 'unfold', 'sweep', 'thud'], frog: ['croak', 'splash', 'plip', 'boing', 'tongue', 'star', 'pat', 'pop'],
    yard: ['paw', 'paw_mat', 'paw_sand', 'land', 'sweep', 'mew', 'soft_mew', 'hungry', 'trill', 'purr', 'yawn', 'nibble', 'lap', 'tread', 'tread_mat', 'tread_out', 'stair', 'hum', 'clink', 'sparrow', 'wing', 'crisp', 'crumple', 'pat', 'rustle', 'bell', 'scratch', 'chatter', 'snow', 'plip', 'slide', 'cloth', 'brook', 'fire', 'tank', 'hum50', 'chop', 'page', 'snap', 'needle', 'brush', 'type', 'broom', 'sip', 'kibble', 'block', 'tile', 'tiles', 'creak', 'tick', 'tap', 'simmer', 'telly', 'robot', 'tread_snow', 'rain_far', 'rain_near', 'wind', 'leaves', 'drip', 'whiteeye', 'dove', 'crow', 'owl', 'kite', 'temple', 'snore', 'spade', 'snip', 'pour', 'stitch', 'washer'],
  };
  const A = CT.audio = {
    engine: null, musicOn: true, fxOn: true, scene: 'home', volume: .3, shelf,
    /* Browsers only allow sound after a tap, click or key press. */
    unlock() {
      if (!A.engine) { const X = window.AudioContext || window.webkitAudioContext; if (!X) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older Safari */ } A.engine = new Engine(new X({ latencyHint: 'interactive' })); A.engine.musicRoom(); A.timer = setInterval(A.tick, 60); A.start(A.scene); }
      const c = A.engine.c; if (c.state !== 'running') c.resume().catch(() => {});
    },
    level(v, time = .5) { const e = A.engine; if (!e) return; const t = e.c.currentTime; for (const g of [e.music.gain, e.mgain.gain]) { g.cancelScheduledValues(t); g.setTargetAtTime(g === e.music.gain ? v : v * .5, t, time / 3); } },
    start(scene) { A.scene = scene; shelf.want(NEEDS[scene] || [], scene !== 'home'); const e = A.engine; if (!e) return; e.warm(scene, scene === 'home' ? Object.keys(SCENES).filter(k => k !== 'home') : []); A.level(0, .3); clearTimeout(A.swap); A.swap = setTimeout(() => { e.play(scene, e.c.currentTime + .12); A.level(A.musicOn ? A.volume * (e.S.gain || 1) : 0, .6); }, e.tune ? 420 : 60); },
    tick() { const e = A.engine; if (!e || !e.tune || e.c.state !== 'running') return; const now = e.c.currentTime; if (e.next < now - .2) e.next = now + .05; if (!A.musicOn) { e.next = Math.max(e.next, now); return; } while (e.next < now + .28) e.advance(); },
    setMusic(on) { A.musicOn = on; if (A.engine && on) A.engine.next = Math.max(A.engine.next || 0, A.engine.c.currentTime + .05); A.level(on ? A.volume * (A.engine?.S?.gain || 1) : 0, .3); },
    setFx(on) { A.fxOn = on; const e = A.engine; if (e) for (const g of [e.fx.gain, e.fxroom().gain]) g.setTargetAtTime(on ? 1 : 0, e.c.currentTime, .03); },
    /* what goes on sounding in the yard; without a name: silence */
    bed(...a) { const e = A.engine; if (e && e.c.state === 'running') e.bed(...a); }, hush() { A.engine?.hush(); },
    /* one leans into a room: the open air is heard through walls and paper, and the band goes back a little, as it does at night */
    lean(q, night = 0, near = q) { const e = A.engine, m = (1 - .4 * near) * (1 - .42 * night); if (!e) return; if (Math.abs(m - (e.far ?? 1)) > .01) { e.far = m; e.duck.gain.setTargetAtTime(m, e.c.currentTime, .8); } if (Math.abs(q - (e.leant ?? -1)) < .02) return; e.leant = q; e.veil.frequency.setTargetAtTime(18000 * (1700 / 18000) ** q, e.c.currentTime, .25); e.open.gain.setTargetAtTime(1 - .35 * q, e.c.currentTime, .25); },
    sleep(hidden) { const e = A.engine; if (!e) return; hidden ? e.c.suspend().catch(() => {}) : e.c.resume().catch(() => {}); },
    ready: () => shelf.ready(), Engine, FXS, SCENES, LOUD, NEEDS, VOICE,
  };
  const awake = () => { const e = A.engine; return e && A.fxOn && !A.still && e.c.state === 'running' ? e : null; };
  /* a sound of the yard, by the name of its strip */
  A.play = (name, at, o) => awake()?.emit(name, at, o);
  CT.sfx = {};
  for (const name in FXS) CT.sfx[name] = (...args) => { const e = awake(); if (!e || A.loud < .03) return; e.trim = A.loud ?? 1; FXS[name](e, ...args); e.trim = 1; if (name === 'bonk' || name === 'splash' || name === 'croak') { const g = e.duck.gain, t = e.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(.62 * (e.far ?? 1), t, .02); g.setTargetAtTime(e.far ?? 1, t + .16, .18); } };
  /* the sounds of the cover are made as soon as the page has drawn itself, those of the toys after them */
  addEventListener('DOMContentLoaded', () => setTimeout(() => { shelf.want(NEEDS.home); for (const k in NEEDS) if (k !== 'yard') shelf.want(NEEDS[k]); }, 700));
}

/* All sound is synthesised here: a small band of plucked and struck instruments playing
   four written tunes, and the effects for every toy. No audio files are loaded. */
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

  class Engine {
    constructor(ctx) {
      this.c = ctx; this.bufs = new Map(); this.last = {}; const c = ctx; this.master = c.createGain(); this.master.gain.value = .76; const lim = c.createDynamicsCompressor(); lim.threshold.value = -13; lim.ratio.value = 5; lim.attack.value = .003; lim.release.value = .16; lim.knee.value = 10; this.master.connect(lim); lim.connect(c.destination);
      this.music = c.createGain(); this.music.gain.value = 0; this.duck = c.createGain(); this.music.connect(this.duck); this.duck.connect(this.master); this.fx = c.createGain(); this.fx.connect(this.master);
      const n = c.sampleRate * 1.5 | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += (Math.random() * 2 - 1 - l) * lerp(.75, .12, t); d[i] = l * (1 - t) ** 2.6 * (i < 500 ? i / 500 : 1); } } this.room = c.createConvolver(); this.room.buffer = ir; const wet = c.createGain(); wet.gain.value = .42; this.room.connect(wet); wet.connect(this.master);
      const m = c.sampleRate * 2, nb = this.noise = c.createBuffer(1, m, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < m; i++) d[i] = Math.random() * 2 - 1; this.send = c.createGain(); this.send.gain.value = .3; this.send.connect(this.room);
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
    out(at = .5, wet = .25) { const k = this.c.createGain(), p = this.c.createStereoPanner(); k.gain.value = this.trim || 1; p.pan.value = clamp((at - .5) * 1.3, -.8, .8); k.connect(p); p.connect(this.fx); if (wet) { const w = this.c.createGain(); w.gain.value = wet; p.connect(w); w.connect(this.fxroom()); } return k; }
    fxroom() { if (!this.froom) { this.froom = this.c.createGain(); this.froom.connect(this.room); } return this.froom; }
    env(g, t, a, d, v) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
    osc(to, type, t, pts, a, d, v) { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = type; pts.forEach(([dt, f], i) => (i ? o.frequency.exponentialRampToValueAtTime(f, t + dt) : o.frequency.setValueAtTime(f, t))); this.env(g, t, a, d, v); o.connect(g); g.connect(to); o.start(t); o.stop(t + a + d + .05); return o; }
    hiss(to, t, type, f, q, a, d, v) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; if (Array.isArray(f)) { b.frequency.setValueAtTime(f[0], t); f.slice(1).forEach((x, i, l) => b.frequency.exponentialRampToValueAtTime(x, t + (a + d) * (i + 1) / l.length)); } else b.frequency.value = f; b.Q.value = q; this.env(g, t, a, d, v); s.connect(b); b.connect(g); g.connect(to); s.start(t, rand(1.4)); s.stop(t + a + d + .05); }
  }

  const FXS = {
    bonk(e, t, at, v = 1) { const o = e.out(at); e.osc(o, 'sine', t, [[0, 560], [.06, 330]], .001, .09, .5 * v); e.osc(o, 'triangle', t, [[0, 210], [.12, 82]], .002, .16, .55 * v); e.hiss(o, t, 'bandpass', 1500, 1.2, .001, .03, .5 * v); },
    pop(e, t, at, k = 1) { const o = e.out(at); e.osc(o, 'sine', t, [[0, 210 * k], [.07, 620 * k]], .004, .085, .34); e.hiss(o, t, 'lowpass', 1400, .7, .001, .035, .12); },
    squeak(e, t, { at, f = 2600, delay = 0 }) { t += delay; const o = e.out(at, .18), k = rand(.94, 1.07), v = .15 * clamp(2400 / f, .5, 1.4), pts = [[0, f * k], [.035, f * 1.42 * k], [.09, f * 1.2 * k], [.14, f * .9 * k]]; e.osc(o, 'sine', t, pts, .008, .13, v); e.osc(o, 'triangle', t, pts.map(([a, b]) => [a, b * 1.005]), .008, .1, v * .4); },
    dust(e, t, at) { e.hiss(e.out(at, .1), t, 'lowpass', [900, 260], .5, .004, .13, .34); },
    scratch(e, t, at, v = 1) { if (!e.gate('scratch', .05)) return; e.hiss(e.out(at, .06), t, 'bandpass', rand(420, 900), 1.1, .006, .05, .3 * v); },
    soft(e, t, at, v = 1) { const o = e.out(at, .12); e.osc(o, 'sine', t, [[0, 190], [.09, 92]], .002, .1, .42 * v); e.hiss(o, t, 'lowpass', 620, .6, .002, .06, .24 * v); },
    whoosh(e, t, at, v = 1) { if (!e.gate('whoosh', .08)) return; e.hiss(e.out(at, .2), t, 'bandpass', [420, 1500 + 900 * v, 520], 1.3, .09, .24, .3 * v); },
    bell(e, t, at, v = 1) { if (!e.gate('bell', .06)) return; const o = e.out(at, .4), k = rand(.97, 1.04); [[2093, .11, .5], [3136 * 1.01, .07, .36], [4698, .045, .22], [6271 * 1.02, .02, .14]].forEach(([f, a, d]) => e.osc(o, 'sine', t, [[0, f * k]], .001, d, a * v)); if (v > .5) e.osc(o, 'sine', t + .055, [[0, 2349 * k]], .001, .3, .06 * v); },
    /* breath out, breath in: noise in some twenty-five small beats a second */
    purr(e, t, at) {
      if (!e.gate('purr', 2)) return; const c = e.c, o = e.out(at, .08);
      for (const [s, len, rate, f, v] of [[t, 1.2, 25, 215, 1], [t + 1.22, .9, 28, 265, .75]]) {
        const n = c.createBufferSource(), beat = c.createOscillator(), depth = c.createGain(), pulse = c.createGain(), g = c.createGain(); n.buffer = e.noise; n.loop = true; beat.type = 'sawtooth'; beat.frequency.value = rate; depth.gain.value = -.5; pulse.gain.value = .5; beat.connect(depth); depth.connect(pulse.gain);
        for (const [k, q, w] of [[f, 1.2, 1], [f * 2.6, 1.6, .5]]) { const b = c.createBiquadFilter(), m = c.createGain(); b.type = 'bandpass'; b.frequency.value = k; b.Q.value = q; m.gain.value = w; n.connect(b); b.connect(m); m.connect(pulse); }
        g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.6 * v, s + .18); g.gain.setValueAtTime(.6 * v, s + len - .35); g.gain.linearRampToValueAtTime(0, s + len); pulse.connect(g); g.connect(o); n.start(s, rand(1.4)); beat.start(s); n.stop(s + len + .02); beat.stop(s + len + .02);
      }
    },
    pluck(e, t, { at, f }) { const m = Math.round(69 + 12 * Math.log2(f / 440)), s = e.c.createBufferSource(), g = e.c.createGain(); s.buffer = e.buffer('koto', m); g.gain.value = .5; s.connect(g); g.connect(e.out(at, .4)); s.start(t); },
    /* paper: many tiny sharp clicks at uneven times, a few of them deeper */
    paper(e, t, at, v = 1) { if (!e.gate('paper', .045)) return; const o = e.out(at, .08), n = Math.round(3 + v * 9); for (let i = 0; i < n; i++) { const s = t + rand(.02 + v * .13), low = i % 4 === 0; e.hiss(o, s, 'bandpass', low ? rand(700, 1500) : rand(2400, 7800), low ? 1.4 : 2.2, .001, rand(.008, .03), (.1 + .22 * v) * rand(.4, 1)); } },
    crunch(e, t, at) { const o = e.out(at, .1); for (let i = 0; i < 20; i++) { const s = t + rand() ** 1.6 * .24; e.hiss(o, s, 'bandpass', i % 3 ? rand(2000, 7000) : rand(500, 1300), 1.8, .001, rand(.012, .04), .34 * rand(.4, 1)); } e.hiss(o, t, 'lowpass', 900, .5, .003, .09, .3); },
    unfold(e, t, at) { const o = e.out(at, .1); for (let i = 0; i < 24; i++) { const s = t + rand(.42); e.hiss(o, s, 'bandpass', rand(1800, 7600), 1.7, .001, rand(.01, .035), .24 * rand(.4, 1)); } e.hiss(o, t + .04, 'bandpass', [700, 2600, 1500], .9, .12, .3, .16); },
    rustle(e, t, at, v = 1, delay = 0) { if (!delay && !e.gate('rustle', .05)) return; const o = e.out(at, .1), n = Math.round(4 + v * 8); for (let i = 0; i < n; i++) e.hiss(o, t + delay + i * .026 + rand(.02), 'bandpass', rand(3200, 7600), .9, .006, rand(.03, .07), .13 * v * (1 - i / n * .6)); },
    wind(e, t, v = 1) { const o = e.out(.5, .3); e.hiss(o, t, 'bandpass', [300, 760, 1200, 480], .8, .8, 1.5, .26 * v); e.hiss(o, t + .1, 'highpass', 4200, .4, .8, 1.3, .035 * v); },
    buzz(e, t, at, len = 1) { const c = e.c, o = e.out(at, .1), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = 1100; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.085, t + .06); g.gain.setValueAtTime(.085, t + Math.max(.07, len - .12)); g.gain.linearRampToValueAtTime(0, t + len); f.connect(g); g.connect(o); for (const d of [0, 5]) { const s = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(); s.type = 'sawtooth'; s.frequency.value = 172 + d; l.frequency.value = 9 + d; lg.gain.value = 16; l.connect(lg); lg.connect(s.frequency); s.connect(f); s.start(t); l.start(t); s.stop(t + len + .02); l.stop(t + len + .02); } },
    step(e, t, at, v = 1) { if (!e.gate('step', .028)) return; const o = e.out(at, .04); e.hiss(o, t, 'bandpass', rand(2300, 4200), 2.2, .001, .016, .24 * v); e.osc(o, 'sine', t, [[0, rand(300, 420)]], .001, .018, .05 * v); },
    pat(e, t, at) { const o = e.out(at, .16); e.osc(o, 'sine', t, [[0, 260], [.08, 120]], .002, .09, .34); e.hiss(o, t, 'bandpass', 950, .8, .002, .05, .24); },
    click(e, t, { at, delay = 0 }) { const o = e.out(at, .2); for (let i = 0; i < 3; i++) e.osc(o, 'sine', t + delay + i * .055, [[0, 1900], [.012, 1200]], .001, .02, .2); },
    snuffle(e, t, { at, delay = 0 }) { const o = e.out(at, .08); for (let i = 0; i < 3; i++) e.hiss(o, t + delay + i * .075, 'bandpass', [900, 1700], 2, .015, .04, .2); },
    splash(e, t, { at, v = 1 }) { const o = e.out(at, .28); if (!e.gate('splash', .035)) return; e.hiss(o, t, 'lowpass', [5200, 700], .5, .004, .24 + .16 * v, .34 * v); e.hiss(o, t + .02, 'highpass', 3400, .4, .02, .2, .09 * v); e.osc(o, 'sine', t, [[0, 170], [.12, 74]], .003, .15, .34 * v); for (let i = 0; i < 4 * v; i++) { const s = t + .1 + rand(.3), f = rand(700, 1700); e.osc(o, 'sine', s, [[0, f], [.05, f * 2.1]], .003, .055, .06); } },
    drop(e, t, { at, f = 700, v = 1 }) { if (!e.gate('drop' + (f > 850 ? 'hi' : ''), .03)) return; const o = e.out(at, .45); e.osc(o, 'sine', t, [[0, f], [.028, f * .93], [.1, f * 1.85]], .003, .12, .3 * v); },
    rain(e, t, len = 3) { const o = e.out(.5, .2); e.hiss(o, t, 'highpass', 2600, .3, .5, len, .085); e.hiss(o, t, 'bandpass', 900, .5, .5, len, .07); },
    quack(e, t, { at, k = 1 }) { const c = e.c, o = e.out(at, .15); for (let i = 0; i < 2; i++) { const s = t + i * .15, a = c.createOscillator(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g = c.createGain(); a.type = 'sawtooth'; a.frequency.setValueAtTime(300 * k, s); a.frequency.exponentialRampToValueAtTime(205 * k, s + .13); f1.type = f2.type = 'bandpass'; f1.frequency.value = 1150 * k; f1.Q.value = 4; f2.frequency.value = 2500; f2.Q.value = 5; e.env(g, s, .012, .12, .62); a.connect(f1); a.connect(f2); f1.connect(g); f2.connect(g); g.connect(o); a.start(s); a.stop(s + .2); } },
    boing(e, t, { at, k = 1 }) { const c = e.c, o = e.out(at, .2), a = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(); a.type = 'triangle'; a.frequency.setValueAtTime(170 * k, t); a.frequency.exponentialRampToValueAtTime(480 * k, t + .16); a.frequency.exponentialRampToValueAtTime(390 * k, t + .32); l.frequency.value = 21; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(48 * k, t + .1); lg.gain.linearRampToValueAtTime(0, t + .34); l.connect(lg); lg.connect(a.frequency); e.env(g, t, .006, .32, .3); a.connect(g); g.connect(o); a.start(t); l.start(t); a.stop(t + .4); l.stop(t + .4); },
    croak(e, t, { at, k = 1, delay = 0, short }) {
      t += delay; const c = e.c, o = e.out(at, .3), len = short ? .17 : .27, a = c.createOscillator(), am = c.createOscillator(), amg = c.createGain(), v = c.createGain(), g = c.createGain(); a.type = 'sawtooth'; a.frequency.setValueAtTime(108 * k, t); a.frequency.linearRampToValueAtTime(142 * k, t + len * .5); a.frequency.linearRampToValueAtTime(118 * k, t + len); am.type = 'sine'; am.frequency.value = 33 * Math.sqrt(k); amg.gain.value = .5; v.gain.value = .5; am.connect(amg); amg.connect(v.gain); a.connect(v);
      for (const [f0, f1, q, w] of [[430, 860, 5, 1], [1250, 1650, 7, .55]]) { const f = c.createBiquadFilter(), fg = c.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0 * Math.sqrt(k), t); f.frequency.exponentialRampToValueAtTime(f1 * Math.sqrt(k), t + len * .6); fg.gain.value = w; v.connect(f); f.connect(fg); fg.connect(g); } g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.15, t + .03); g.gain.setValueAtTime(1.1, t + len * .6); g.gain.exponentialRampToValueAtTime(.001, t + len + .04); g.connect(o); a.start(t); am.start(t); a.stop(t + len + .08); am.stop(t + len + .08);
    },
    tongue(e, t, at) { const o = e.out(at, .12); e.osc(o, 'sine', t, [[0, 480], [.09, 1700]], .004, .1, .2); e.osc(o, 'sine', t + .13, [[0, 940], [.05, 300]], .002, .06, .3); },
    /* a mew: a voice that glides through "mi - a - u"; soft ones stay behind closed lips */
    mew(e, t, at, k = 1, kind = 'mew') {
      if (!e.gate('mew', .35)) return; const c = e.c, o = e.out(at, .3), len = { mew: .46, soft: .24, yawn: .62 }[kind] * rand(.9, 1.15), f = { mew: 640, soft: 560, yawn: 430 }[kind] * k * rand(.95, 1.06), a = c.createOscillator(), w = c.createOscillator(), wg = c.createGain(), g = c.createGain(); a.type = 'sawtooth'; a.frequency.setValueAtTime(f * .86, t); a.frequency.linearRampToValueAtTime(f * 1.12, t + len * .28); a.frequency.linearRampToValueAtTime(f, t + len * .55); a.frequency.linearRampToValueAtTime(f * .7, t + len); w.frequency.value = 7; wg.gain.value = f * .012; w.connect(wg); wg.connect(a.frequency);
      for (const [p, q, v] of kind === 'soft' ? [[[520, 700, 480], 3, 1], [[1900, 1700, 1300], 6, .25]] : [[[560, 1180, 620], 3.2, 1], [[2700, 1950, 1150], 5, .6], [[3900, 3600, 3200], 6, .16]]) { const b = c.createBiquadFilter(), m = c.createGain(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(p[0] * Math.sqrt(k), t); b.frequency.linearRampToValueAtTime(p[1] * Math.sqrt(k), t + len * .4); b.frequency.linearRampToValueAtTime(p[2] * Math.sqrt(k), t + len); m.gain.value = v; a.connect(b); b.connect(m); m.connect(g); } g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + len * .16); g.gain.linearRampToValueAtTime(.42, t + len * .6); g.gain.linearRampToValueAtTime(0, t + len); g.connect(o); e.hiss(o, t, 'bandpass', 3000, 1, .03, len * .6, .02); a.start(t); w.start(t); a.stop(t + len + .02); w.stop(t + len + .02);
    },
    /* the short rolled "prrt" of a cat in good spirits */
    trill(e, t, at, k = 1) { if (!e.gate('trill', .5)) return; const c = e.c, o = e.out(at, .22), len = rand(.2, .32), a = c.createOscillator(), r = c.createOscillator(), rg = c.createGain(), v = c.createGain(), b = c.createBiquadFilter(), g = c.createGain(); a.type = 'sawtooth'; a.frequency.setValueAtTime(330 * k, t); a.frequency.linearRampToValueAtTime(610 * k, t + len); r.frequency.value = 27; rg.gain.value = .5; v.gain.value = .5; r.connect(rg); rg.connect(v.gain); b.type = 'bandpass'; b.Q.value = 2; b.frequency.setValueAtTime(700, t); b.frequency.linearRampToValueAtTime(1300, t + len); a.connect(v); v.connect(b); b.connect(g); g.connect(o); e.env(g, t, .03, len, .5); a.start(t); r.start(t); a.stop(t + len + .1); r.stop(t + len + .1); },
    snow(e, t, at, v = 1) { if (!e.gate('snow', .045)) return; const o = e.out(at, .05); e.hiss(o, t, 'bandpass', rand(1500, 2600), .9, .012, .05 + .05 * v, .22 * v); e.hiss(o, t + .012, 'lowpass', 700, .6, .008, .05, .2 * v); },
    trot(e, t, at, v = 1) { if (!e.gate('trot', .05)) return; const o = e.out(at, .1); e.osc(o, 'sine', t, [[0, rand(200, 250)], [.05, 110]], .002, .055, .24 * v); e.hiss(o, t, 'lowpass', 800, .6, .001, .025, .12 * v); },
    nibble(e, t, at, wet) { const o = e.out(at, .06); if (wet) { const f = rand(620, 900); e.osc(o, 'sine', t, [[0, f], [.05, f * 1.7]], .003, .05, .13); } else for (let i = 0; i < 3; i++) e.hiss(o, t + rand(.06), 'bandpass', rand(1800, 3800), 2, .001, .014, .2); },
    twinkle(e, t, at) { if (!e.gate('twinkle', .08)) return; const o = e.out(at, .6); [0, 4, 7, 12].forEach((s, i) => e.osc(o, 'sine', t + i * .05, [[0, 1568 * 2 ** (s / 12)]], .002, .26, .07)); },
    /* a paper screen in its wooden groove, and the soft knock when it arrives */
    slide(e, t, at) { const o = e.out(at, .2); e.hiss(o, t, 'bandpass', [560, 1100, 700], 1.4, .06, .2, .2); e.hiss(o, t, 'lowpass', 330, .8, .06, .2, .32); e.osc(o, 'sine', t + .24, [[0, 250], [.06, 130]], .002, .08, .3); e.hiss(o, t + .24, 'bandpass', 900, 1, .001, .03, .16); },
    cloth(e, t, at) { e.hiss(e.out(at, .1), t, 'bandpass', [500, 1400, 380], .8, .05, .22, .3); },
    chime(e, t, at, i = 0) { const o = e.out(at, .6), f = 1046.5 * 2 ** ([0, 2, 4, 7, 9, 12][i % 6] / 12); e.osc(o, 'sine', t, [[0, f]], .002, .5, .1); e.osc(o, 'sine', t, [[0, f * 2.76]], .001, .16, .03); },
  };

  /* Trims in dB, set from measured loudness so that the toys sit clearly in front of the music. */
  const TRIM = { mew: -2, trill: 8, snow: 8, trot: 8, nibble: 10, paper: 9, crunch: 9, unfold: 9, bonk: 7, pop: 8, squeak: 7, dust: 11, scratch: 11, soft: 7, whoosh: 9, bell: 5, purr: 10, pluck: 3, rustle: 8, wind: 2, buzz: -4, step: 11, pat: 8, click: 6, snuffle: 11, splash: 7, drop: 7, rain: -5, quack: 9, boing: 7, croak: 7, tongue: 7, twinkle: 6, cloth: 9, chime: 8, slide: 7 };

  const A = CT.audio = {
    engine: null, musicOn: true, fxOn: true, scene: 'home', volume: .3,
    /* Browsers only allow sound after a tap, click or key press. */
    unlock() {
      if (!A.engine) { const X = window.AudioContext || window.webkitAudioContext; if (!X) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older Safari */ } A.engine = new Engine(new X({ latencyHint: 'interactive' })); A.engine.musicRoom(); A.timer = setInterval(A.tick, 60); A.start(A.scene); }
      const c = A.engine.c; if (c.state !== 'running') c.resume().catch(() => {});
    },
    level(v, time = .5) { const e = A.engine; if (!e) return; const t = e.c.currentTime; for (const g of [e.music.gain, e.mgain.gain]) { g.cancelScheduledValues(t); g.setTargetAtTime(g === e.music.gain ? v : v * .5, t, time / 3); } },
    start(scene) { A.scene = scene; const e = A.engine; if (!e) return; e.warm(scene, scene === 'home' ? Object.keys(SCENES).filter(k => k !== 'home') : []); A.level(0, .3); clearTimeout(A.swap); A.swap = setTimeout(() => { e.play(scene, e.c.currentTime + .12); A.level(A.musicOn ? A.volume * (e.S.gain || 1) : 0, .6); }, e.tune ? 420 : 60); },
    tick() { const e = A.engine; if (!e || !e.tune || e.c.state !== 'running') return; const now = e.c.currentTime; if (e.next < now - .2) e.next = now + .05; if (!A.musicOn) { e.next = Math.max(e.next, now); return; } while (e.next < now + .28) e.advance(); },
    setMusic(on) { A.musicOn = on; if (A.engine && on) A.engine.next = Math.max(A.engine.next || 0, A.engine.c.currentTime + .05); A.level(on ? A.volume * (A.engine?.S?.gain || 1) : 0, .3); },
    setFx(on) { A.fxOn = on; const e = A.engine; if (e) for (const g of [e.fx.gain, e.fxroom().gain]) g.setTargetAtTime(on ? 1 : 0, e.c.currentTime, .03); },
    /* Rain and wind in the yard: noise that swells and fades. There is no thunder, for cats do not like it. */
    air(rain, wind) {
      const e = A.engine; if (!e || A.still || e.c.state !== 'running' || !e.sky && rain < .02 && wind < .3) return; const c = e.c, t = c.currentTime;
      if (!e.sky) { const lay = (type, f, q, rate) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = e.noise; s.loop = true; s.playbackRate.value = rate; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(e.fx); s.start(); return { b, g }; }; e.sky = { high: lay('highpass', 3000, .3, 1), low: lay('bandpass', 820, .5, .83), wind: lay('bandpass', 420, .9, .61), at: 0 }; }
      if (t - e.sky.at < .12 && rain + wind > 0) return; e.sky.at = t; const { high, low, wind: w } = e.sky; high.g.gain.setTargetAtTime(.010 * rain ** .6, t, .5); low.g.gain.setTargetAtTime(.030 * rain ** .8, t, .5); w.g.gain.setTargetAtTime(.055 * Math.max(0, wind - .2) ** 1.5, t, .6); w.b.frequency.setTargetAtTime(300 + 420 * wind, t, .6);
    },
    sleep(hidden) { const e = A.engine; if (!e) return; hidden ? e.c.suspend().catch(() => {}) : e.c.resume().catch(() => {}); },
    Engine, FXS, SCENES, TRIM,
  };
  CT.sfx = {};
  for (const name in FXS) CT.sfx[name] = (...args) => { const e = A.engine; if (!e || !A.fxOn || A.still || e.c.state !== 'running') return; e.trim = 10 ** ((TRIM[name] || 0) / 20); FXS[name](e, e.c.currentTime + .002, ...args); if (name === 'bonk' || name === 'splash' || name === 'croak') { const g = e.duck.gain, t = e.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(.62, t, .02); g.setTargetAtTime(1, t + .16, .18); } };
}

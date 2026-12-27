/* The light in the back yard at any minute of the day, in any weather. The painter of the set (yard-scene.js) and the
   cats take their colours from here, so that a cat in the sun, under the eaves or beside the lamp has the light of
   its place, and its shadow falls the way all the others do. */
{
  const { clamp, lerp, smooth } = CT, S = CT.yardSet, V = CT.yardView;

  /* ---------- how much of it reaches a place ---------- */
  /* The hours at which the sun was looked at, and how far a shadow moves for every centimetre of height (x, z). Where the light gets
     to is said by the pictures art/sun-<n>.webp; a small copy of each stays here, for those who walk about. The last four belong to the moon. */
  const SUNS = [[5.2, 3.1, -1.25], [6.2, 2.55, -1.42], [7.4, 2, -1.5], [8.6, 1.5, -1.32], [9.8, 1.02, -1.05], [11, .62, -.84], [12.2, .26, -.74], [13.3, -.28, -.78], [14.4, -.8, -.93], [15.5, -1.3, -1.08], [16.4, -1.95, -1.1], [17.3, -2.75, -1.02], [18.2, -3.6, -.95], [22.6, 1.7, -1.05], [.6, 1.05, -.9], [2.6, .4, -.82], [4.6, -.3, -.84]].map(([hour, x, z]) => { const l = Math.hypot(1, Math.hypot(x, z) / 2.6); return { hour, dx: x / l, dz: z / l, map: null }; }), MOON = 13, [BX, BY, BW, BH] = S.BOX, W = 820, H = 410, LAMPS = Object.keys(S.LAMPS), glows = LAMPS.map(() => null);
  const small = (im, n) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data; return Array.from({ length: n }, (_, k) => { const o = new Uint8Array(W * H); for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + k]; return o; }); };
  const reach = (m, X, Y) => { if (!m) return 0; const u = clamp((X - BX) / BW * W - .5, 0, W - 1.001), v = clamp((Y - BY) / BH * H - .5, 0, H - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * W + i; return lerp(lerp(m[o], m[o + 1], a), lerp(m[o + W], m[o + W + 1], a), b) / 255; };
  const near = i => { for (let d = 0; d < SUNS.length; d++) for (const j of [i - d, i + d]) if (SUNS[j]?.map) return SUNS[j].map; return null; };

  /* ---------- the colours of a clear day ---------- */
  /* What becomes of white paper in the light and out of it: in the room, on the veranda, on snow, on the paper doors; `under`:
     in the dark below the boards. den: how warm the hollow under the quilt glows; pale: how much colour is lost in the dark;
     mist: over the garden; ember: how much the snow on the right side still has of the setting sun. */
  const day = (hour, lit, shade, under, more) => ({ hour, lit, shade, under, den: 0, pale: 0, mist: 0, ember: 0, night: 0, ...more });
  const NIGHT = [[[.60, .69, .90], [.57, .665, .89], [.675, .775, .965], [.60, .695, .91]], [[.345, .38, .575], [.325, .365, .57], [.385, .47, .735], [.435, .50, .73]], [.34, .37, .58], { den: .8, pale: .5, night: 1 }];
  const FIRST = [[.50, .53, .70], [.48, .52, .71], [.52, .60, .82], [.57, .61, .80]], NOON = [[[1.02, 1.01, .985], [1.02, 1.01, .985], [1, .995, .985], [1, .995, .98]], [[.985, .965, .955], [.905, .885, .925], [.755, .825, .955], [.965, .955, .965]], [1, 1, 1], {}], EVENING = [[.70, .56, .53], [.46, .44, .62], [.475, .55, .815], [.86, .66, .50]];
  const DAY = [
    day(0, ...NIGHT), day(4.3, ...NIGHT),
    day(5, FIRST, FIRST, [.46, .48, .69], { den: .5, pale: .28, mist: .22, night: .6 }),
    day(5.9, [[.97, .86, .80], [.97, .85, .80], [.98, .885, .875], [.97, .88, .85]], [[.72, .71, .83], [.69, .70, .84], [.69, .75, .925], [.78, .78, .90]], [.70, .72, .88], { den: .25, pale: .08, mist: .34, night: .2 }),
    day(7.3, [[1.04, .965, .87], [1.04, .955, .86], [1, .955, .925], [1, .955, .90]], [[.87, .87, .945], [.835, .84, .935], [.765, .82, .955], [.90, .905, .97]], [.86, .88, 1], { den: .15, mist: .30 }),
    day(9.3, [[1.03, .99, .93], [1.03, .985, .925], [1, .978, .957], [1, .977, .943]], [[.93, .92, .95], [.875, .865, .93], [.76, .823, .955], [.935, .933, .968]], [.94, .95, 1], { den: .06, mist: .06 }),
    day(11.4, ...NOON), day(13, ...NOON),
    day(15.2, [[1.05, .965, .81], [1.05, .955, .81], [1, .958, .885], [1, .945, .82]], [[.915, .865, .865], [.86, .80, .845], [.755, .775, .925], [.945, .905, .90]], [.96, .90, .94], { den: .1 }),
    day(16.4, [[1.05, .915, .745], [1.05, .90, .73], [1.01, .915, .83], [1.01, .905, .77]], [[.88, .79, .80], [.815, .725, .81], [.725, .72, .91], [.94, .845, .845]], [.85, .79, .90], { den: .28, ember: .5 }),
    day(17.4, [[1.02, .84, .69], [1.03, .82, .66], [1, .865, .785], [1, .855, .73]], [[.84, .70, .72], [.76, .64, .755], [.685, .66, .885], [.93, .775, .785]], [.72, .66, .86], { den: .5, pale: .1, ember: 1, night: .35 }),
    day(18.3, [[.86, .70, .67], [.74, .61, .74], [.72, .665, .88], [.92, .74, .66]], [[.78, .63, .64], [.61, .54, .71], [.59, .61, .87], [.90, .72, .63]], [.54, .51, .74], { den: .56, pale: .2, ember: .5, night: .7 }),
    day(19.3, EVENING, EVENING, [.36, .37, .60], { den: .6, pale: .3, night: 1 }), day(22.2, EVENING, EVENING, [.36, .37, .60], { den: .6, pale: .3, night: 1 }),
    day(23.2, ...NIGHT), day(24, ...NIGHT),
  ];
  /* the names the hours go by */
  const NAMES = [[5, '清晨'], [8.5, '上午'], [11, '中午'], [14, '下午'], [17, '傍晚'], [19, '晚上'], [23, '深夜']];
  const mixed = (a, b, k) => (Array.isArray(a) ? a.map((e, i) => mixed(e, b[i], k)) : typeof a === 'number' ? lerp(a, b, k) : b), clear = h => { let i = 1; while (DAY[i].hour < h) i++; const a = DAY[i - 1], b = DAY[i], k = clamp((h - a.hour) / (b.hour - a.hour)); return Object.fromEntries(Object.keys(a).map(n => [n, mixed(a[n], b[n], k)])); };
  const up = smooth;

  /* ---------- and of any other ---------- */
  /* `sky` is what yard-sky.js says about the weather: under clouds light and shade become one, and the darker it is outside
     the sooner somebody lights the lamp. Zones: 0 room, 1 veranda, 2 snow, 3 paper doors, 4 bare ground. */
  const tint = (c, k) => c.map((e, i) => e * k[i]), hexed = l => l.map(e => Math.round(clamp(e, 0, 1) * 255)), rgb = (l, c) => l.map((e, i) => Math.round(clamp(e * c[i] * 255, 0, 255)));
  const at = (minute, sky) => {
    const h = (((minute / 60) % 24) + 24) % 24, t = clear(h), { cloud = 0, dark = 0, heat = 0, cover = 0, wet = 0, mist = 0 } = sky || {}, q = lerp(.5, .16, t.night);
    t.lit.push(tint(t.lit[2], [1.02, 1.01, .975])); t.shade.push(tint(t.shade[2], [.93, .90, .93])); if (heat) for (const i of [0, 1, 2, 3, 4]) { t.lit[i] = tint(t.lit[i], [1 + .035 * heat, 1 + .015 * heat, 1 - .045 * heat]); t.shade[i] = tint(t.shade[i], [1 - .02 * heat, 1 - .03 * heat, 1 - .05 * heat]); }
    if (cloud) t.lit.forEach((l, i) => { const s = t.shade[i], m = mixed(s, l, q), g = m[0] * .3 + m[1] * .59 + m[2] * .11, dull = 1 - dark * (i ? .36 : .26), cool = mixed([.975, .995, 1.035], [.80, .965, 1.17], dark), over = m.map((e, j) => lerp(e, g * cool[j], (.55 + .3 * dark) * (1 - t.night * .6)) * dull); t.lit[i] = mixed(l, over, cloud); t.shade[i] = mixed(s, over, cloud); });
    if (dark) t.under = tint(t.under, [1 - .3 * dark, 1 - .28 * dark, 1 - .2 * dark]);
    /* lamps: in the evening, and in gloomy weather all day long */
    const home = up(5.6, 6, h) * (1 - up(22.95, 23.15, h)); t.lamp = Math.max((.75 * up(16.9, 17.25, h) + .25 * up(17.6, 19.2, h)) * home, home * smooth(.25, .6, dark)); t.stone = Math.max(h > 12 ? lerp(up(17.1, 17.4, h) * lerp(.7, 1, up(17.6, 19.2, h)), .5, up(22.9, 23.2, h)) : .5 * (1 - up(5, 5.7, h)), .85 * home * smooth(.36, .85, dark)); t.den *= 1 - heat;
    /* how much of a lamp one sees at all, whoever has lit it */ t.dusk = Math.max(h > 12 ? .75 * up(16.9, 17.25, h) + .25 * up(17.6, 19.2, h) : 1 - up(5.7, 6.7, h), .9 * smooth(.25, .6, dark));
    /* the two places of the sun, or of the moon, that this hour lies between */
    const n = SUNS.length; let a = 0, b = 0, k = 0; if (h >= SUNS[0].hour && h <= SUNS[MOON - 1].hour) { while (SUNS[b].hour < h) b++; a = Math.max(0, b - 1); k = b ? (h - SUNS[a].hour) / (SUNS[b].hour - SUNS[a].hour) : 0; } else if (h > SUNS[MOON - 1].hour && h < 20.4) a = b = MOON - 1; else if (h >= 5 && h < SUNS[0].hour) a = b = 0; else { const m = h < 12 ? h + 24 : h, late = i => { const e = SUNS[i].hour; return e < 12 ? e + 24 : e; }; b = MOON; while (b < n - 1 && late(b) < m) b++; a = Math.max(MOON, b - 1); k = a === b ? 0 : clamp((m - late(a)) / (late(b) - late(a))); }
    t.sun = { a, b, k, dx: lerp(SUNS[a].dx, SUNS[b].dx, k), dz: lerp(SUNS[a].dz, SUNS[b].dz, k) }; t.cloud = cloud; t.dark = dark; t.wet = wet; t.cover = cover; t.heat = heat; t.mist = Math.max(t.mist * (1 - .5 * cloud), mist);
    /* what the drawing of the cats and of all that flies about needs */
    const free = l => l.map(c => c.map(e => lerp(e, 1, .18))), g = mixed(t.shade[4], t.shade[2], cover), ground = mixed(t.lit[4], t.lit[2], cover), n_ = t.night; t.cats = { lit: free([t.lit[0], t.lit[1], ground]), shade: free([t.shade[0], t.shade[1], g]), pale: t.pale * .8 };
    t.fall = [[...tint(t.cats.shade[1], [.56, .42, .40]), lerp(.36, .5, n_)], [...tint(t.cats.shade[2], mixed([.42, .44, .52], [.68, .78, .92], cover)), lerp(lerp(.44, .56, n_), lerp(.5, .58, n_), cover) * (1 - .25 * cloud)]]; const s = t.cats.shade[2]; t.print = [...s.map((e, i) => clamp(e / [.80, .855, .965][i] * lerp([.62, .56, .50][i], [1.12, 1.08, 1.02][i], cover), 0, 1.3))]; t.track = lerp(.16, 1, cover);
    t.puff = [rgb(t.cats.lit[2], [.99, .99, 1]), rgb(s, [.62, .67, .84])]; t.dust = [rgb(t.cats.lit[1], [.98, .94, .87]), rgb(t.cats.shade[1], [.60, .39, .27])]; t.snow = hexed(mixed([1, .99, .97], [.90, .93, 1], n_)); t.ring = .75 * (1 - smooth(.1, .8, n_ + dark * .4)); t.vapour = hexed(mixed([.86, .82, .84], [.96, .90, .86], Math.max(t.lamp, n_ * .6))); t.rain = hexed(mixed([.88, .925, .985], [.70, .78, .95], n_)); t.ink = `rgb(${hexed(mixed([.48, .35, .28], [.24, .20, .29], n_))})`; t.pen = lerp(.16, .23, n_); t.heart = '#ee8074'; t.leaf = mixed(mixed(t.cats.shade[2], t.cats.lit[2], .7), [1, .97, .94], .5); /* the colour of far air: mist, and the sky in a puddle */ t.haze = mixed(mixed(t.shade[2], t.lit[2], .55), [.955, .925, .945], .5 * (1 - n_) * (1 - dark)); return t;
  };
  /* What the light does to somebody at a place; `in_` is 1 in a room, .45 on the veranda and 0 outside, `lamps` how bright each lamp is.
     tint: the colour to multiply with; warm: how much of that is lamplight; hard: how clear a shadow is; dx, dz: which way it falls, for every centimetre of height */
  const LAMP = [1.02, .93, .77], GLOW = [1.03, .88, .66], zone = (list, w, i) => (w > .45 ? lerp(list[1][i], list[0][i], (w - .45) / .55) : lerp(list[2][i], list[1][i], w / .45)), away = (ox, oz, x, z) => { const a = x - ox, b = z - oz, d = Math.hypot(a, b) || 1, k = Math.min(1.1, d / 52) / d; return [a * k, b * k]; };
  const feel = (t, x, y, z, in_, lamps) => {
    const { sun, cats } = t, [X, Y] = V.flat(x, y, z), s = lerp(reach(near(sun.a), X, Y), reach(near(sun.b), X, Y), sun.k); let l = 0, q = 0, best = 0, from = null; LAMPS.forEach((k, i) => { const on = lamps[k]; if (!(on > .01)) return; const r = reach(glows[i], X, Y), v = on * r * r; if (k === 'stone' || k === 'street') q += v; else l += k === 'tv' || k === 'aqua' ? v * .4 : v; if (v > best) { best = v; from = S.LAMPS[k]; } }); l = clamp(l); q = clamp(q);
    const tint = [0, 1, 2].map(i => lerp(lerp(lerp(zone(cats.shade, in_, i), zone(cats.lit, in_, i), s), LAMP[i], l), GLOW[i], q));
    /* a shadow is as clear as the sun is brighter than the sky */
    const c = clamp((zone(cats.lit, in_, 0) - zone(cats.shade, in_, 0)) * 5) * s, a = from ? away(from[0], from[2], x, z) : [0, 0], L = clamp(best) * .85, m = c + L + .12; return { tint, warm: clamp(l + q), hard: clamp(Math.max(c, L)), dx: (sun.dx * c + a[0] * L) / m, dz: (sun.dz * c + a[1] * L) / m };
  };
  /* When nobody sees to it, the lamps go on and off by the clock: h from, h to, how bright. The night light on the landing burns until morning, and so do the two lamps outside. */
  const HOURS = { hall: [[5.4, 8, 1], [11, 13, 1], [15, 22, 1]], kitchen: [[5.3, 7.6, 1], [11, 12.6, 1], [16.8, 19.6, 1], [21, 21.5, 1]], stove: [[5.3, 22.6, 1]], andon: [[5.6, 7, .8], [15, 23, 1], [23, 29.6, .36]], room1: [[5, 5.6, 1], [20.3, 21.7, 1]], room2: [[5.1, 5.8, 1], [20.6, 22, 1]], room3: [[6, 7, 1], [19.7, 22.7, 1]], landing: [[5, 7.4, .8], [15, 22.8, .9], [22.8, 29, .42]], work: [[9, 11.5, 1], [15, 20.8, 1]], wash: [[5.6, 7.4, 1], [19.2, 21.8, 1]], living: [[16.8, 22.4, 1]], tv: [[19, 22, 1]], aqua: [[7, 22.6, 1]], stone: [[0, 24, 1]], street: [[0, 24, 1]], farm: [[5.7, 7.2, 1], [16.8, 21.8, 1]] };
  const house = minute => { const h = (((minute / 60) % 24) + 24) % 24, o = {}; for (const k in HOURS) { o[k] = 0; for (const [a, b, v] of HOURS[k]) for (const m of [h, h + 24]) if (m >= a && m < b) o[k] = Math.max(o[k], v); } return o; };
  CT.yardLight = { at, feel, house, suns: SUNS.length, names: NAMES, /* small copies of the pictures that say where sun and lamps get to */ keep(i, im) { SUNS[i].map ||= small(im, 1)[0]; }, lamps(n, im) { small(im, 3).forEach((m, k) => { glows[n * 3 + k] = m; }); }, /* which part of the day it is */ part(minute) { const h = (minute / 60) % 24; let i = NAMES.length - 1; NAMES.forEach(([from], j) => { if (h >= from) i = j; }); return i; } };
}

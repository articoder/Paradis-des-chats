/* The cats of the back yard. All of them share one skin, grown once from simple rounded shapes, and
   one skeleton; each has a coat, a build and eyes of its own. A pose is a list of numbers (how high the
   hips are, how far the back is bent, where each paw goes ...), so any pose can melt into any other,
   and the legs are always worked out afresh from where the paws stand.
   Units are centimetres. The body looks along +x, y is up, z is the cat's right-hand side. */
{
  const { TAU, clamp, lerp, smooth, seeded, noise, rgb, mix } = CT, DEG = Math.PI / 180;

  /* ---------- small vectors, and turns written as nine numbers in rows ---------- */
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], size = a => Math.sqrt(dot(a, a)), unit = a => { const m = size(a) || 1; return [a[0] / m, a[1] / m, a[2] / m]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], blend = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const on = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const times = (a, b) => [a[0] * b[0] + a[1] * b[3] + a[2] * b[6], a[0] * b[1] + a[1] * b[4] + a[2] * b[7], a[0] * b[2] + a[1] * b[5] + a[2] * b[8], a[3] * b[0] + a[4] * b[3] + a[5] * b[6], a[3] * b[1] + a[4] * b[4] + a[5] * b[7], a[3] * b[2] + a[4] * b[5] + a[5] * b[8], a[6] * b[0] + a[7] * b[3] + a[8] * b[6], a[6] * b[1] + a[7] * b[4] + a[8] * b[7], a[6] * b[2] + a[7] * b[5] + a[8] * b[8]];
  /* leaning over to the right, turning to the right, nose up: all in radians */
  const leanBy = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, turnBy = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; }, riseBy = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
  /* the turn that has its first axis along `d` and its third as near `right` as it can be */
  const along = (d, right) => { const y = unit(cross(right, d)), z = cross(d, y); return [d[0], y[0], z[0], d[1], y[1], z[1], d[2], y[2], z[2]]; }, flip = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
  const quat = m => { const t = m[0] + m[4] + m[8]; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; } else if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; q = [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; } else if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; q = [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; } else { const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; q = [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s]; } return q; };
  const fromQuat = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
  const between = (a, b, t) => { const p = quat(a), q = quat(b), s = p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3] < 0 ? -1 : 1, r = p.map((v, i) => lerp(v * s, q[i], t)), m = Math.hypot(...r) || 1; return fromQuat(r.map(v => v / m)); };

  /* ---------- the skeleton, standing ---------- */
  const SPINE = [[-13, 18.4, 0], [-8.6, 18.9, 0], [-4.3, 18.9, 0], [0, 18.8, 0], [4.7, 19.1, 0], [9.4, 20, 0], [13.2, 22.9, 0], [16.2, 26.3, 0]], ROOT = [-15.6, 19, 0], LINK = 3.6, LINKS = 7;
  const HIND = [[-9.8, 17, 4], [-6.2, 11, 5.2], [-12.4, 6.6, 4.9], [-11.1, 1.9, 4.8], [-7.9, 1.5, 4.8]], FORE = [[8.5, 16.8, 4.1], [6.1, 10.4, 4.7], [8, 2, 4.1], [10.8, 1.5, 4.1]], other = ([x, y, z]) => [x, y, -z];
  const LEGS = [HIND.map(other), HIND, FORE.map(other), FORE], far = (a, b) => size(sub(a, b)), LF = far(HIND[0], HIND[1]), LT = far(HIND[1], HIND[2]), LM = far(HIND[2], HIND[3]), LH = far(FORE[0], FORE[1]), LR = far(FORE[1], FORE[2]);
  /* numbers of the bones: seven along the back and neck, seven in the tail, four in each hind leg, three in each foreleg, the head and the ears */
  const TAIL = 7, HINDS = [14, 18], FORES = [22, 25], HEAD = 28, EARS = [29, 30], BONES = 31, H = .16, SKULL = [3.1, 2.3, 0];
  /* One looks down on these cats, so the face sits higher on the round head than on the home screen: it is turned up by LIFT. The ears stay where they are. */
  const LIFT = 12 * DEG, LC = Math.cos(LIFT), LS = Math.sin(LIFT);
  const EARBASE = [-1, 1].map(d => [0, 24 * H, -31 * d * H]), REST = LEGS.map(l => l.slice(0, -1).map((p, i) => flip(along(unit(sub(l[i + 1], p)), [0, 0, 1])))), TAILREST = flip(along([-1, 0, 0], [0, 0, 1]));

  /* ---------- the shape: rounded cones that flow into one another ---------- */
  const TRUNK = [[-12, 16.8, 0, -7, 16.8, 0, 6.5, 7], [-7, 16.8, 0, 1.5, 16.6, 0, 7, 7.3], [1.5, 16.6, 0, 8, 17.4, 0, 7.3, 7], [8, 17.4, 0, 12, 18.2, 0, 6.8, 5.8], [9.6, 19.4, 0, 16, 25.6, 0, 6, 5.4]];
  const HINDS_ = [[...HIND[0], ...HIND[1], 5.5, 3.7], [...HIND[1], ...HIND[2], 3.4, 2.2], [...HIND[2], ...HIND[3], 2.2, 2.05], [...HIND[3], -8.3, 1.65, 4.9, 2.05, 1.95]], FORES_ = [[...FORE[0], ...FORE[1], 4.7, 3.1], [...FORE[1], ...FORE[2], 2.9, 2.15], [...FORE[2], 10.4, 1.6, 4.2, 2.15, 1.95]], TAIL_ = [ROOT[0] + 1, ROOT[1], 0, ROOT[0] - LINK * LINKS + 2, ROOT[1], 0, 2.7, 2.15];
  const cone = (x, y, z, c) => { const ux = c[3] - c[0], uy = c[4] - c[1], uz = c[5] - c[2], px = x - c[0], py = y - c[1], pz = z - c[2], t = clamp((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz)); return Math.sqrt((px - ux * t) ** 2 + (py - uy * t) ** 2 + (pz - uz * t) ** 2) - c[6] - (c[7] - c[6]) * t; };
  const join = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, group = (list, x, y, z, k) => { let d = 99; for (const c of list) d = join(d, cone(x, y, z, c), k); return d; };
  const trunk = (x, y, z) => group(TRUNK, x, y, z * 1.06, 3.4), body = (x, y, z) => { const a = Math.abs(z); return join(join(join(trunk(x, y, z), group(HINDS_, x, y, a, 1.6), 3), group(FORES_, x, y, a, 1.6), 3), cone(x, y, z, TAIL_), 2.6); };
  /* the head has the shape and the units of the cat on the home screen (x to our right when it faces us, y up, z towards us), so that all of them have one face */
  const skull = (x, y, z) => { let d = 99; for (const [a, b, c, e, f, g] of CT.cat.mass) { const p = (x - a) / e, q = (y - b) / f, r = (z - c) / g, k = Math.sqrt(p * p + q * q + r * r), m = Math.sqrt((p / e) ** 2 + (q / f) ** 2 + (r / g) ** 2) || 1e-6; d = join(d, k * (k - 1) / m, 5); } return d; };
  /* A net of points on the surface where `f` is zero, one in every cell that the surface passes through. */
  const skinOf = (f, lo, hi, s) => {
    const n = lo.map((v, i) => Math.ceil((hi[i] - v) / s) + 1), [a, b, c] = n, v = new Float32Array(a * b * c), id = new Int32Array(a * b * c).fill(-1), pos = [], nor = [], tri = []; for (let k = 0, i = 0; k < c; k++) for (let j = 0; j < b; j++) for (let e = 0; e < a; e++, i++) v[i] = f(lo[0] + e * s, lo[1] + j * s, lo[2] + k * s);
    const step = [1, a, a * b], EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], at = [0, 1, a, a + 1, a * b, a * b + 1, a * b + a, a * b + a + 1];
    for (let k = 0; k < c - 1; k++) for (let j = 0; j < b - 1; j++) for (let e = 0; e < a - 1; e++) { const o = k * a * b + j * a + e; let m = 0; for (let q = 0; q < 8; q++) if (v[o + at[q]] < 0) m |= 1 << q; if (!m || m === 255) continue; let x = 0, y = 0, z = 0, w = 0; for (const [p, q] of EDGE) { const A = v[o + at[p]], B = v[o + at[q]]; if (A < 0 === B < 0) continue; const t = A / (A - B); x += lerp(p & 1, q & 1, t); y += lerp(p >> 1 & 1, q >> 1 & 1, t); z += lerp(p >> 2, q >> 2, t); w++; } id[o] = pos.length; const P = [lo[0] + (e + x / w) * s, lo[1] + (j + y / w) * s, lo[2] + (k + z / w) * s], h = s * .5; pos.push(P); nor.push(unit([f(P[0] + h, P[1], P[2]) - f(P[0] - h, P[1], P[2]), f(P[0], P[1] + h, P[2]) - f(P[0], P[1] - h, P[2]), f(P[0], P[1], P[2] + h) - f(P[0], P[1], P[2] - h)])); }
    for (let k = 1; k < c - 1; k++) for (let j = 1; j < b - 1; j++) for (let e = 1; e < a - 1; e++) { const o = k * a * b + j * a + e; for (let d = 0; d < 3; d++) { const A = v[o] < 0; if (A === v[o + step[d]] < 0) continue; const u = step[(d + 1) % 3], w = step[(d + 2) % 3], q = [id[o], id[o - u], id[o - u - w], id[o - w]]; if (q.some(i => i < 0)) continue; tri.push(...(A ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]])); } } return { pos, nor, tri };
  };

  /* ---------- which bones hold a place on the skin, and how firmly ---------- */
  const onLine = (p, line) => { let best = 1e9, at = 0; for (let i = 0; i < line.length - 1; i++) { const u = sub(line[i + 1], line[i]), t = clamp(dot(sub(p, line[i]), u) / dot(u, u)), d = far(p, add(line[i], u, t)); if (d < best) { best = d; at = i + t; } } return at; };
  const spread = (t, n, first, w, out) => { const c = t - .5; for (let i = 0; i < n; i++) { const d = Math.abs(c - i), e = i === 0 && c < 0 || i === n - 1 && c > n - 1 ? 1 : d < .5 ? .75 - d * d : d < 1.5 ? .5 * (1.5 - d) ** 2 : 0; if (e > 0) out.push([first + i, e * w]); } };
  const held = p => {
    const a = Math.abs(p[2]), s = p[2] < 0 ? 0 : 1, dT = trunk(...p), dt = cone(...p, TAIL_), hs = HINDS_.map(c => cone(p[0], p[1], a, c)), fs = FORES_.map(c => cone(p[0], p[1], a, c)), E = (d, k) => Math.exp(-Math.max(d, -1.5) / k), wT = E(dT, 1.15), wt = E(dt, .8), wh = E(Math.min(...hs), 1.05), wf = E(Math.min(...fs), 1.05), out = []; spread(onLine(p, SPINE), 7, 0, wT, out); if (p[0] < ROOT[0] + 3.8) spread(clamp((ROOT[0] - p[0]) / LINK, 0, LINKS), LINKS, TAIL, wt, out);
    for (const [ds, w, first] of [[hs, wh, HINDS[s]], [fs, wf, FORES[s]]]) { const k = ds.map(d => Math.exp(-d / .75)), m = k.reduce((x, y) => x + y, 0); k.forEach((v, i) => out.push([first + i, w * v / m])); } out.sort((x, y) => y[1] - x[1]); out.length = 4; const m = out.reduce((x, y) => x + y[1], 0); const limb = p[0] < ROOT[0] + 1.5 && wt > wh ? 'tail' : wh > wf ? 'hind' : 'fore', body = p[0] > 11 && p[1] > 19.5 ? 'neck' : 'trunk', soft = clamp(wT / (wT + wh + wf + wt)); return { bones: out.map(o => o[0]), hold: out.map(o => o[1] / m), part: soft > .5 ? body : p[1] < 3.4 && limb !== 'tail' ? 'paw' : limb, limb, body, soft };
  };

  /* ---------- the skin of every cat: points with their bones, and the roots of the hairs ---------- */
  const toHead = p => [-p[2] / H, (p[1] * LC - p[0] * LS) / H, (p[0] * LC + p[1] * LS) / H], onEar = ([x, y, z]) => [z * H, y * H, -x * H], fromHead = ([x, y, z]) => onEar([x, y * LC + z * LS, z * LC - y * LS]);
  /* an ear is a sheet bent into a cup; a runs across it, b from the root to the tip */
  const EAR = (() => { const line = pts => b => { const u = b * (pts.length - 1), i = Math.min(pts.length - 2, u | 0); return blend(pts[i], pts[i + 1], u - i); }, I = line([[12, 35, 15], [17.5, 44.5, 11.5], [25, 53, 5], [35, 60.5, -5]]), O = line([[45, 8, -11], [51.5, 22, -16], [51.6, 37, -17.5], [45.6, 51, -13.5], [35, 60.5, -5]]); return (d, a, b) => { const p = blend(I(b), O(b), (a + 1) / 2), k = (1 - a * a) * 12 * (1 - b) ** .75; return [d * (p[0] - k * .5), p[1] - k * .06, p[2] - k * .84]; }; })();
  let skin = null;
  const grow = function* () {
    if (skin) return skin; const r = seeded(77), V = [], T = [], put = (p, n, kind, hold) => { V.push({ p, n, kind, ...hold }); }, own = i => ({ bones: [i, i, i, i], hold: [1, 0, 0, 0] }); const B = skinOf(body, [-47.4, -2.02, -11.2], [24.6, 32, 11.2], .82); yield; B.pos.forEach((p, i) => put(p, B.nor[i], 0, held(p))); T.push(...B.tri); const nb = V.length; yield;
    const S = skinOf(skull, [-49, -48, -48], [49, 48, 50], 3.5); S.pos.forEach((p, i) => put(fromHead(p), fromHead(S.nor[i]).map(v => v / H), 1, { ...own(HEAD), part: 'head', soft: 0 })); T.push(...S.tri.map(i => i + nb)); const nh = V.length; yield;
    for (const d of [-1, 1]) { const A = 8, C = 7, base = V.length, at = (i, j) => EAR(d, i / A * 2 - 1, j / C); for (let j = 0; j <= C; j++) for (let i = 0; i <= A; i++) { const e = .02, a = i / A * 2 - 1, b = Math.min(.96, j / C), n = unit(cross(sub(EAR(d, a + e, b), EAR(d, a - e, b)), sub(EAR(d, a, b + e), EAR(d, a, Math.max(0, b - e))))).map(v => v * d); put(onEar(at(i, j)), onEar(n).map(v => v / H), 2, { ...own(EARS[d < 0 ? 0 : 1]), part: 'ear', soft: 0 }); } for (let j = 0; j < C; j++) for (let i = 0; i < A; i++) { const o = base + j * (A + 1) + i; T.push(...(d > 0 ? [o, o + 1, o + A + 1, o + 1, o + A + 2, o + A + 1] : [o, o + A + 1, o + 1, o + 1, o + A + 1, o + A + 2])); } }
    /* hairs: more of them where the skin is larger */
    const hairs = [], sum = [0]; for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i], T[i + 1], T[i + 2]].map(k => V[k].p); sum.push(sum.at(-1) + size(cross(sub(b, a), sub(c, a))) * (V[T[i]].kind === 1 ? 2.6 : V[T[i]].kind === 2 ? 2 : V[T[i]].part === 'paw' ? 1.6 : 1)); } yield;
    const total = sum.at(-1), N = 8600, EYE = CT.cat.eye; for (let q = 0, i = 0; q < N; q++) {
      const want = (q + r()) / N * total; while (sum[i + 1] < want) i++; const v = [T[i * 3], T[i * 3 + 1], T[i * 3 + 2]].map(k => V[k]); let a = r(), b = r(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const mixed = k => add(add(v[0][k], sub(v[1][k], v[0][k]), a), sub(v[2][k], v[0][k]), b), p = mixed('p'), n = unit(mixed('n')), kind = v[0].kind; let way, len, wide = .165, hold = v[0], N0 = n;
      if (kind === 0) { hold = held(p); const k = hold.part; way = k === 'tail' ? [-1, -.1, 0] : k === 'paw' ? [.8, -.7, 0] : k === 'hind' || k === 'fore' ? [-.25, -1, 0] : k === 'neck' ? [-.55, -.85, 0] : [-1, -.42 - .3 * smooth(4, -3, p[1] - 14), 0]; len = k === 'tail' ? 1.9 : k === 'paw' ? .6 : k === 'hind' || k === 'fore' ? lerp(.85, 1.4, smooth(4, 12, p[1])) : 1.55; if (k === 'paw') wide = .13; }
      else if (kind === 1) { const h = toHead(p), e = Math.hypot((Math.abs(h[0]) - EYE[0]) / 13.4, (h[1] - EYE[1]) / 12); if (h[2] > 0 && (e < 1 || Math.abs(h[0]) < 6.5 && h[1] < -12.4 && h[1] > -20.4 || Math.abs(h[0]) < 9 && h[1] < -21 && h[1] > -27.6 && h[2] > 20)) continue; const u = unit(h), pole = [0, -.38, .925], k = dot(u, pole); way = fromHead(sub(add([0, 0, 0], u, k), pole)); len = (1.6 + 5.6 * smooth(.92, .1, k)) * H * 1.2; wide = .11; }
      else { const h = toHead(p), back = r() < .62; if (!back && r() < .5) continue; N0 = back ? n.map(e => -e) : n; way = onEar([Math.sign(h[0]) * .45, 1, 0]); len = back ? .75 : .95; wide = back ? .13 : .09; hold = { ...v[0], part: back ? 'ear' : 'tuft' }; }
      let d = add(way, N0, -dot(way, N0)); d = unit(add(unit(d), [r() - .5, r() - .5, r() - .5], .42)); hairs.push({ ...hold, p, n: N0, d, len: len * (.65 + r() * .7), wide: wide * (.75 + r() * .5), rnd: r(), kind });
    }
    /* the rims of the ears, the lines between the toes, and the whiskers */
    for (const d of [-1, 1]) { for (let i = 0; i < 90; i++) { const b = r() ** .8, a = r() < .5 ? -1 : 1, p = onEar(EAR(d, a * .98, b)), q = onEar(EAR(d, a * .98, Math.min(1, b + .12))), w = unit(add(unit(sub(q, p)), onEar([d * a, .2, 0]), 3.2)); hairs.push({ p, n: onEar(unit([d * .55, .35, .76])).map(v => v / H), d: w, len: .55 + r() * .5, wide: .13, rnd: r(), kind: 2, ...own(EARS[d < 0 ? 0 : 1]), part: 'ear', soft: 0 }); }
      for (const [y, drop, l] of [[-18, 6, 46], [-20, 14, 52], [-22.4, 22, 52], [-24.4, 30, 44]]) hairs.push({ p: fromHead([d * 13, y, 33]), n: [0, 1, 0], d: unit(fromHead([d * l, -drop * .7 + 6, -10])), len: l * H, wide: -.05, rnd: .5, kind: 1, ...own(HEAD), part: 'whisker', soft: 0 }); }
    for (const [x, y, z] of [HIND[4], FORE[3]]) for (const s of [-1, 1]) for (const o of [-.85, .85]) { const p = [x + 1.45 - Math.abs(o) * .25, y + .75, s * (z + .1 + o)], hold = held(p); hairs.push({ p, n: unit([1, .4, o * .2 * s]), d: unit([.45, -1, 0]), len: 1.5, wide: .13, rnd: .5, kind: 0, ...hold, part: 'toe' }); } yield;
    return (skin = { V, T, hairs, nb, nh });
  };

  /* ---------- how a pose is written down ---------- */
  /* Heights and lengths in centimetres, angles in degrees. Each paw has a place on the ground (forward, up, outward, seen
     from under the middle of the back) and a place in the air (seen from its own hip or shoulder); `free` chooses between them. */
  const BASE = {
    hip: 18.4, pitch: 0, roll: 0, flex: 0, side: 0, twist: 0, ox: 0, oz: 0, up: 0, nk: 0, ny: 0, hp: -4, hy: 0, hr: 0, level: 1, tp: 25, ty: 0, tc: 70, ts: 0, shut: 0, sleep: 0, flat: 0, prick: 0, yawn: 0, wide: 0,
    ...Object.fromEntries([['hl', -11.1, 4.8], ['hr_', -11.1, 4.8], ['fl', 8, 4.1], ['fr', 8, 4.1]].flatMap(([k, x, z], i) => [[k + 'x', x], [k + 'y', 0], [k + 'z', z], [k + 'f', 0], [k + 'a', i < 2 ? 2 : 1], [k + 'b', i < 2 ? -9 : -10], [k + 'c', 1], [k + 'h', i < 2 ? 74 : 0]])),
  };
  const NAMES = Object.keys(BASE), IX = Object.fromEntries(NAMES.map((k, i) => [k, i])), LEG = ['hl', 'hr_', 'fl', 'fr'].map(k => IX[k + 'x']);
  /* `h` and `f` stand for both hind or both fore legs: { h: { x: 3 } } moves the two hind paws */
  const pose = (o, from) => { const v = Float64Array.from(from || NAMES.map(k => BASE[k])); for (const [k, e] of Object.entries(o)) { if (typeof e === 'number') v[IX[k]] = e; else for (const [q, x] of Object.entries(e)) for (const l of k === 'h' ? ['hl', 'hr_'] : k === 'f' ? ['fl', 'fr'] : [k]) v[IX[l + q]] = x; } return v; };

  /* ---------- from a pose to the bones ---------- */
  const reach = (A, T, a, b, pole) => { const d = sub(T, A), l = size(d) || 1, L = clamp(l, Math.abs(a - b) * 1.05, (a + b) * .995), u = unit(d), x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)), p = unit(add(pole, u, -dot(pole, u))); return { u, p, K: add(add(A, u, x), p, h), E: add(A, u, L), over: l - L }; };
  class Bones {
    constructor() { this.dq = new Float32Array(BONES * 8); this.J = []; this.legs = [[], [], [], []]; this.tail = []; this.head = [0, 0, 0]; }
    put(i, R, at, rest) { const q = quat(R), r = on(R, rest), x = at[0] - r[0], y = at[1] - r[1], z = at[2] - r[2], o = i * 8, d = this.dq; d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = q[3]; d[o + 4] = .5 * (x * q[3] + y * q[2] - z * q[1]); d[o + 5] = .5 * (y * q[3] + z * q[0] - x * q[2]); d[o + 6] = .5 * (z * q[3] + x * q[1] - y * q[0]); d[o + 7] = -.5 * (x * q[0] + y * q[1] + z * q[2]); }
    /* v: the pose; h: which way the cat faces; paws: places in the world for planted feet, from the walk; gaze: a turn of the head on top of the pose */
    solve(v, h, paws, ear = [0, 0]) {
      const g = k => v[IX[k]], a = k => v[IX[k]] * DEG, face = turnBy(h), R = [], J = this.J = [[0, 0, 0]], flex = a('flex'), side = a('side'), twist = a('twist');
      R[0] = times(times(face, leanBy(a('roll') - twist / 2)), times(riseBy(a('pitch') + flex / 2), turnBy(-side / 2))); for (let i = 1; i < 5; i++) R[i] = times(R[i - 1], times(leanBy(twist / 4), times(turnBy(side / 4), riseBy(-flex / 4)))); for (let i = 5; i < 7; i++) R[i] = times(R[i - 1], times(turnBy(a('ny') / 2), riseBy(a('nk') / 2)));
      for (let i = 0; i < 7; i++) J[i + 1] = add(J[i], on(R[i], sub(SPINE[i + 1], SPINE[i]))); const o = add(on(face, [g('ox'), 0, g('oz')]), [J[3][0], 0, J[3][2]], -1); o[1] = g('hip') + g('up'); for (const p of J) { p[0] += o[0]; p[1] += o[1]; p[2] += o[2]; } for (let i = 0; i < 7; i++) this.put(i, R[i], J[i], SPINE[i]);
      /* legs: the paw first, then the joints between it and the hip or shoulder */
      for (let i = 0; i < 4; i++) {
        const hind = i < 2, k = LEG[i], s = i % 2 ? 1 : -1, G = hind ? R[0] : R[4], O = hind ? J[0] : J[4], rest = LEGS[i], out = this.legs[i], air = v[k + 3]; let A = add(O, on(G, sub(rest[0], SPINE[hind ? 0 : 4]))); const fwd = [G[0], G[3], G[6]], right = [G[2], G[5], G[8]];
        const ground = paws && paws[i] ? paws[i] : add(on(face, [v[k], 0, v[k + 2] * s]), [0, v[k + 1] + rest[3 - !hind][1], 0]), body_ = add(A, on(G, [v[k + 4], v[k + 5], v[k + 6] * s])), T = blend(ground, body_, air), flat_ = on(face, [1, 0, 0]); T[1] = Math.max(T[1], 1.6);
        if (hind) {
          const e = v[k + 7] * DEG, m = unit(blend(on(face, [-Math.cos(e), Math.sin(e), 0]), on(G, [-Math.cos(e), Math.sin(e), 0]), air)), hock = add(T, m, LM); hock[1] = Math.max(hock[1], 2.1); const q = reach(A, hock, LF, LT, add(add(fwd, right, s * .28), [0, 1, 0], .22 * (1 - air))), n = unit(cross(q.u, q.p)), ankle = q.over > 0 ? add(q.E, sub(T, hock)) : T, toe = unit(blend(add(flat_, [0, -.7 * clamp(v[k + 1] / 5), 0]), unit(add(m, fwd, -.7)).map(e => -e), air));
          out.length = 0; out.push(A, q.K, q.E, ankle, add(ankle, toe, 3.2)); [unit(sub(q.K, A)), unit(sub(q.E, q.K)), unit(sub(ankle, q.E)), toe].forEach((d, j) => this.put(HINDS[i] + j, times(along(d, n), REST[i][j]), out[j], rest[j]));
        } else {
          /* the shoulder blade slides a little towards the paw */
          const d = sub(T, A), l = size(d), slack = clamp(l - (LH + LR) * .93, 0, 4.5); A = add(add(A, unit(d), slack), fwd, clamp(dot(d, fwd) * .14, -1.6, 1.6)); /* a paw raised in front of an upright chest hangs from a low elbow */
          const q = reach(A, T, LH, LR, add(add(fwd.map(e => -e), right, s * .22), [0, -1, 0], .1 + 1.6 * air * clamp(G[4] * 1.6) * smooth(-5, 3, T[1] - A[1]))), n = unit(cross(q.p, q.u)), fore = unit(sub(q.E, q.K)), fold = v[k + 7] * DEG, toe = unit(blend(add(flat_, [0, -.8 * clamp(v[k + 1] / 5), 0]), add(fore.map(e => e * Math.cos(fold)), cross(n, fore), -Math.sin(fold)), air));
          out.length = 0; out.push(A, q.K, q.E, add(q.E, toe, 2.9)); [unit(sub(q.K, A)), fore, toe].forEach((d, j) => this.put(FORES[i - 2] + j, times(along(d, n), REST[i][j]), out[j], rest[j]));
        }
      }
      /* the tail bends link by link and lies on the ground where it meets it */
      let t = times(R[0], times(turnBy(a('ty')), riseBy(-a('tp')))), p = add(J[0], on(R[0], sub(ROOT, SPINE[0]))); const tc = a('tc') / 6, ts = a('ts') / 6; this.tail.length = 0; this.tail.push(p);
      for (let i = 0; i < LINKS; i++) { if (i) t = times(t, times(turnBy(-ts), riseBy(-tc))); let q = add(p, [t[0], t[3], t[6]], -LINK); if (q[1] < 2.1) { q[1] = 2.1; q = add(p, unit(sub(q, p)), LINK); } const d = unit(sub(q, p)); this.put(TAIL + i, times(along(d, [t[2], t[5], t[8]]), TAILREST), p, [ROOT[0] - LINK * i, ROOT[1], 0]); p = q; this.tail.push(p); }
      /* the head keeps its own balance, or lies the way the neck lies */
      const own = times(R[6], times(turnBy(a('hy')), times(riseBy(a('hp')), leanBy(a('hr'))))), free = times(turnBy(h + a('hy')), times(riseBy(a('hp')), leanBy(a('hr')))), Q = this.turn = between(own, free, g('level')), c = this.head = add(J[7], on(Q, SKULL)); if (c[1] < 5) c[1] = 5; this.put(HEAD, Q, c, [0, 0, 0]);
      for (const i of [0, 1]) { const d = i ? 1 : -1, f = clamp(g('flat') + ear[i], -.4, 1.2), q = times(Q, times(leanBy(-d * f * .75), times(turnBy(d * (f * .55 - g('prick') * .3)), riseBy(f * .55)))); this.put(EARS[i], q, add(c, on(Q, EARBASE[i])), EARBASE[i]); }
      return this;
    }
  }
  CT.catBones = { BONES, ROOT, LINK, LINKS, pose, NAMES, IX, LEG, BASE, Bones, grow, toHead, fromHead, LIFT: [LC, LS], DEG, vec: { add, sub, dot, unit, cross, on, times, blend, size, turnBy, riseBy, leanBy }, HEAD, H };
}

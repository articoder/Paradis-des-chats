/* The cat on the home screen, drawn after three photographs of the real one: a blue golden shaded
   British Shorthair of about four months. It sits side-on, as in the first photograph, so that
   everything it is known by can be seen: the warm grey back, the dark lines on the forehead, the
   amber eyes, the brick-pink nose, the pale brown bands under the chin, the barred forelegs, the
   cream patch on the thigh and the thick ringed tail.
   Body and tail are painted once and kept; the tail is bent along a line that moves. The head is a
   small solid whose hairs and features each have a place on it and are projected afresh for every
   picture, so it can turn. Units: 0,0 is on the floor under the body; see CT.cat for the size. */
{
  const { clamp, lerp, smooth, seeded, mix, alpha, rgb, spline, oval } = CT;
  const SOOT = '#3e3732', DUSK = '#61564f', ASH = '#7f7369', MIST = '#a89d91', SAND = '#c9b199', OAT = '#e6d5c0', TAN = '#b19d86', MILK = '#fdf7ed', CLAY = '#a78465', ROSE = '#b76a5b', PINK = '#d8a294';

  /* ---------- brushes ---------- */
  /* A soft-edged oval of one colour. Every gradual change in the coat is made of these. */
  const SOFT = [[0, 1], [.25, .95], [.45, .79], [.62, .53], [.78, .25], [.9, .07], [1, 0]];
  const soft = (c, col, a) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [o, k] of SOFT) g.addColorStop(o, alpha(col, a * k)); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); };
  const haze = (c, x, y, rx, ry, col, a = 1, rot = 0) => { if (a <= .004) return; c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(rx, ry); soft(c, col, a); c.restore(); };
  /* A smooth line through a few points. */
  const trace = (p, n = 18) => { const m = p.length / 2, at = i => clamp(i, 0, m - 1) * 2, out = []; for (let i = 0; i <= n; i++) { const u = i / n * (m - 1), j = Math.min(m - 2, u | 0), k = u - j, q = []; for (const o of [0, 1]) { const A = p[at(j - 1) + o], B = p[at(j) + o], D = p[at(j + 1) + o], E = p[at(j + 2) + o]; q.push(B + .5 * k * (D - A + k * (2 * A - 5 * B + 4 * D - E + k * (3 * (B - D) + E - A)))); } out.push(q); } return out; };
  /* A soft bar along such a line; `from` and `to` are how wide its ends are. */
  const bar = (c, p, w, col, a, from = .25, to = .25) => {
    const line = trace(p); c.fillStyle = alpha(col, a / 4);
    for (const s of [1.6, 1.2, .8, .45]) { const l = [], r = []; line.forEach(([x, y], i) => { const f = i / 18, b = line[Math.max(0, i - 1)], e = line[Math.min(18, i + 1)], m = Math.hypot(e[0] - b[0], e[1] - b[1]) || 1, h = w * s * .5 * (f < .5 ? lerp(from, 1, smooth(0, .5, f)) : lerp(1, to, smooth(.5, 1, f))), nx = (e[1] - b[1]) / m * h, ny = (b[0] - e[0]) / m * h; l.push([x - nx, y - ny]); r.push([x + nx, y + ny]); }); c.beginPath(); [...l, ...r.reverse()].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.fill(); }
  };
  const shape = pts => { const p = new Path2D(); spline(p, pts, true); return p; };
  const canvas = (w, h, read) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c.getContext('2d', read ? { willReadFrequently: true } : undefined); };
  /* The way the hair lies, given at a few places and blended between them. */
  const lie = marks => (x, y) => { let a = 0, b = 0; for (const [px, py, dx, dy] of marks) { const w = ((x - px) ** 2 + (y - py) ** 2 + 60) ** -1.4; a += dx * w; b += dy * w; } return Math.atan2(b, a); };
  /* One part of the animal: first its colours, then hairs that take their colour from the paint beneath them, so every marking ends in fur. */
  const part = (c, [bx, by, bw, bh], form, paint, way, n, len, seed) => {
    c.save(); c.clip(form); paint(c); c.restore();
    const s = canvas(bw, bh, true); s.translate(-bx, -by); s.save(); s.clip(form); paint(s); s.restore(); const px = s.getImageData(0, 0, bw, bh).data, r = seeded(seed);
    for (let i = 0; i < n;) {
      const x = r() * bw, y = r() * bh, k = ((y | 0) * bw + (x | 0)) * 4; if (px[k + 3] < 128) continue; i++;
      const f = r() < .5 ? .84 + r() * .12 : 1.03 + r() * .13, X = x + bx, Y = y + by, l = len(X, Y) * (.65 + r() * .7), a = way(X, Y) + (r() - .5) * .4, b = a + (r() - .5) * .5, w = .5 + r() * .22, nx = -Math.sin(a) * w, ny = Math.cos(a) * w, mx = X + Math.cos(a) * l * .45, my = Y + Math.sin(a) * l * .45, tx = mx + Math.cos(b) * l * .55, ty = my + Math.sin(b) * l * .55;
      c.fillStyle = `rgba(${Math.min(255, px[k] * f) | 0},${Math.min(255, px[k + 1] * f) | 0},${Math.min(255, px[k + 2] * f) | 0},.6)`; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(mx + nx * 1.6, my + ny * 1.6, tx, ty); c.quadraticCurveTo(mx - nx * 1.6, my - ny * 1.6, X, Y); c.fill();
    }
  };

  /* ---------- body ---------- */
  const BODY = [-92, -212, 224, 226];
  const TRUNK = shape([46, -199, 18, -194, 0, -188, -20, -180, -38, -169, -52, -156, -62, -141, -69, -123, -74, -104, -78, -84, -81, -64, -83, -44, -82, -26, -76, -11, -60, -3, -36, -1, -8, -1, 12, -6, 23, -17, 31, -31, 39, -45, 46, -53, 51, -43, 55, -31, 59, -20, 64, -9, 73, -2, 87, 0, 99, -3, 105.5, -11, 104, -21, 97, -28, 90.5, -34, 87.5, -45, 85, -59, 83.5, -74, 85, -88, 92, -101, 103, -115, 112, -130, 117, -146, 116, -164, 104, -186, 76, -199]);
  const FAR = shape([88, -120, 104, -116, 101, -98, 100, -80, 100, -62, 103, -50, 111, -44, 117, -36, 118, -26, 113, -19, 104, -16, 94, -17, 88, -23, 86, -36, 85, -56, 82, -80, 80, -100]);
  const FOOT = shape([-36, -8, -16, -12, -4, -17, 8, -20, 19, -18, 25, -9.5, 22, -.5, 11, 2.5, -4, 2, -22, .5, -38, 0]);
  const trunk = c => {
    c.fillStyle = ASH; c.fillRect(...BODY);
    haze(c, -20, -106, 100, 116, DUSK, .82); haze(c, -46, -60, 56, 78, DUSK, .55); haze(c, 16, -160, 60, 48, DUSK, .5); haze(c, -8, -118, 40, 44, SOOT, .16);
    haze(c, -30, -166, 52, 17, MIST, .5, -.56); haze(c, -62, -118, 13, 40, MIST, .32, .24); haze(c, -60, -30, 26, 20, MIST, .22);
    /* the cream patch on the thigh */
    haze(c, 6, -46, 32, 45, mix(SAND, MIST, .3), .95, .12); haze(c, 14, -33, 23, 36, mix(OAT, SAND, .35), .85, .15); haze(c, 30, -40, 12, 22, OAT, .6, .5);
    /* shoulder, chest and foreleg */
    haze(c, 52, -112, 26, 60, ASH, .8); haze(c, 90, -130, 44, 52, SAND, 1); haze(c, 84, -108, 28, 34, OAT, .95); haze(c, 78, -78, 20, 40, OAT, .95); haze(c, 74, -36, 27, 40, OAT, 1); haze(c, 112, -142, 20, 50, MILK, .95); haze(c, 86, -72, 9, 52, MILK, .95); haze(c, 84, -44, 11, 26, MILK, .8);
    haze(c, 80, -12, 34, 21, TAN, 1); haze(c, 95, -21, 11, 12, mix(TAN, OAT, .5), .8); haze(c, 76, -12, 8, 6, mix(TAN, OAT, .35), .7); haze(c, 91, -13, 8, 6, mix(TAN, OAT, .45), .7);
    /* two pale brown bands under the chin */
    haze(c, 82, -140, 34, 20, CLAY, .34); bar(c, [50, -147, 64, -139, 81, -136, 98, -139, 112, -149], 8, mix(CLAY, SOOT, .3), .8, .3, .3); bar(c, [50, -132, 64, -121.5, 81, -117.5, 98, -121, 112, -134], 6.6, mix(CLAY, SOOT, .55), 1, .3, .3);
    /* bars on the foreleg */
    for (const [p, w, a] of [[[44, -98, 56, -103, 70, -101], 4.2, .4], [[43, -87, 56, -92, 72, -90], 4.2, .46], [[44, -76, 58, -80, 75, -78], 4, .54], [[45, -66, 59, -69, 77, -67], 3.8, .58], [[47, -56, 60, -57, 77, -55], 3.6, .56], [[51, -47, 62, -45, 76, -45], 3.3, .5], [[54, -38, 63, -34, 74, -35], 3, .42]]) bar(c, p, w, SOOT, a, .5, .1);
    /* the fold behind the shoulder, and the shade under the belly and along the floor */
    bar(c, [19, -168, 25, -146, 30, -122, 35, -98, 39, -80, 45, -58], 14, SOOT, .5, .1, .5); haze(c, 45, -58, 12, 16, SOOT, .5);
    haze(c, -52, -1, 44, 11, SOOT, .62); haze(c, -84, -30, 12, 34, SOOT, .5);
  };
  const far = c => {
    c.fillStyle = OAT; c.fillRect(...BODY); haze(c, 98, -70, 9, 50, MILK, .8); haze(c, 85, -80, 12, 60, mix(ASH, SAND, .5), .85); haze(c, 90, -112, 26, 22, mix(ASH, SAND, .4), .7); haze(c, 102, -25, 23, 17, mix(TAN, SAND, .3), 1); haze(c, 108, -34, 9, 8, mix(TAN, OAT, .5), .7); haze(c, 91, -20, 14, 12, mix(ASH, TAN, .5), .8);
    for (const [p, w, a] of [[[82, -88, 90, -90, 99, -87], 4.4, .3], [[83, -75, 91, -76, 99, -73], 4, .3], [[84, -62, 91, -62, 98, -59], 3.4, .24], [[85, -50, 91, -49, 98, -47], 3, .2]]) bar(c, p, w, SOOT, a, .7, .1);
  };
  const foot = c => { c.fillStyle = TAN; c.fillRect(...BODY); haze(c, 11, -13, 13, 9, mix(TAN, OAT, .5), .8); haze(c, -34, -5, 32, 14, DUSK, .95); haze(c, -10, 1, 34, 6, SOOT, .4); };
  /* Toes are drawn over the fur, so they stay clear. */
  const toe = (c, p, w = 1.7, a = .62) => bar(c, p, w, mix(SOOT, CLAY, .25), a, .15, .8);
  const body = c => {
    part(c, BODY, FAR, far, lie([[90, -90, .1, 1], [100, -60, .2, 1], [102, -24, .4, .9]]), 1300, () => 6, 3);
    haze(c, 90, -30, 18, 42, '#5a4437', .22);
    part(c, BODY, TRUNK, trunk, lie([[50, -190, -.95, .2], [10, -184, -.95, .3], [-30, -166, -.8, .6], [-58, -138, -.5, .86], [-74, -90, -.24, .97], [-78, -40, -.05, 1], [0, -135, -.65, .76], [-30, -90, -.5, .86], [-40, -40, -.42, .9], [5, -80, -.3, .95], [8, -40, -.05, 1], [26, -30, .2, .98], [30, -120, -.35, .94], [48, -140, -.4, .9], [50, -95, -.32, .95], [56, -55, -.25, .97], [66, -30, -.1, 1], [78, -60, .12, .99], [84, -12, .35, .94], [80, -130, .02, 1], [108, -135, .3, .95], [95, -112, .25, .97], [-40, -6, -.8, .3]]), 11000, (x, y) => (y > -26 && x > 50 ? 4 : x > 40 && y > -90 ? 5.5 : 8), 7);
    for (const p of [[107, -29, 110, -25, 109, -19.5], [98, -28, 100, -24, 99, -18.5]]) toe(c, p, 1.6, .5);
    for (const [x, y, r] of [[77, -9, 9], [92, -10, 9]]) { haze(c, x - 1, y - 3, r, r * .8, MILK, .14); haze(c, x + 5, y + 6, r * .8, r * .5, '#6b574a', .22); } for (const p of [[82, -19, 86, -11, 85, -2], [95, -21, 99, -13, 98, -4.5]]) toe(c, p, 2, .7);
    part(c, BODY, FOOT, foot, lie([[-20, -6, .9, .1], [12, -12, .5, .6]]), 700, () => 4, 11);
    haze(c, 4, -11, 8, 6, MILK, .12); haze(c, 17, -11, 7, 6, MILK, .18); toe(c, [9, -15, 12.5, -8, 11.5, 1.5], 2, .7); bar(c, [-30, 0, -10, 1.5, 9, 2, 20, 0], 2.4, SOOT, .5);
    /* a few partings in the fur of the back */
    for (const p of [[-34, -165, -42, -162, -50, -157], [-28, -160, -34, -158, -42, -153], [-61, -101, -65, -94, -68, -86]]) bar(c, p, 2, SOOT, .45, .4, .1);
  };

  /* ---------- tail: painted straight, with the back of it on top, cut into slices, then laid along a bent line ---------- */
  const TAIL = [-4, -24, 146, 48], LAP = 4, SLICES = 46;
  const BRUSH = shape([-4, -15, 24, -16, 60, -17, 92, -16, 116, -13, 130, -7, 134, 0, 130, 7, 116, 12, 92, 16, 60, 17, 24, 16, -4, 15]);
  const brush = c => {
    const g = c.createLinearGradient(0, -17, 0, 17); for (const [o, col] of [[0, ASH], [.2, mix(DUSK, ASH, .5)], [.46, ASH], [.64, mix(ASH, SAND, .6)], [.8, SAND], [1, OAT]]) g.addColorStop(o, col); c.fillStyle = g; c.fillRect(...TAIL);
    for (const [x, a] of [[28, .5], [46, .62], [63, .72], [79, .8], [94, .86]]) bar(c, [x - 3, -19, x + 1, -7, x + 2, 4, x - 3, 14], 9.5, SOOT, a, 1.1, .2);
    const t = c.createLinearGradient(84, 8, 110, -4); t.addColorStop(0, alpha(SOOT, 0)); t.addColorStop(1, alpha(SOOT, .92)); c.fillStyle = t; c.fillRect(...TAIL);
  };
  /* Each slice is a small picture of its own, since Safari is slow to draw parts of a larger one. It reaches a little under the next, so that no gap opens on the outside of a curl. */
  const slices = strip => { const wide = strip.width / SLICES, k = strip.height / TAIL[3]; return Array.from({ length: SLICES }, (_, i) => { const x = canvas(Math.min(wide + LAP * k, strip.width - i * wide), strip.height); x.drawImage(strip, -i * wide, 0); return x.canvas; }); };
  const tail = (c, cut, wag) => {
    const lift = Math.abs(wag), line = trace([-58, -40, -88, -33, -116, -21, -142, -13, -164, -14 - lift * 3 - wag * 2, -180 - wag * 4, -31 - lift * 6 - wag * 9], SLICES), one = TAIL[2] / SLICES;
    cut.forEach((slice, i) => { const [x, y] = line[i], [X, Y] = line[i + 1], fit = Math.hypot(X - x, Y - y) / one; c.save(); c.translate(x, y); c.rotate(Math.atan2(Y - y, X - x)); c.scale(1, -1); c.drawImage(slice, 0, TAIL[1], slice.width / slice.height * TAIL[3] * fit, TAIL[3]); c.restore(); });
  };

  /* ---------- head ---------- */
  /* Rounded masses in the head's own space: x to our right, y up, z towards us when it faces us; centre and half sizes. */
  /* a round skull, full cheeks, and a face that is nearly flat: muzzle, chin, bridge and tip of the nose rise only a little from it */
  const MASS = [[0, .5, -2, 43, 39, 41], [13.4, -6.6, 4, 28, 25.8, 31], [-13.4, -6.6, 4, 28, 25.8, 31], [7.4, -21.8, 26.6, 11, 8.4, 12.2], [-7.4, -21.8, 26.6, 11, 8.4, 12.2], [0, -28, 20, 12.5, 8, 14], [0, -7.5, 27.6, 9, 12, 12], [0, -15.8, 34.2, 5.8, 4.8, 6.4]];
  /* From the head to the screen: the nose up by `pitch`, then round to our right by `yaw`. Gives x, y (down) and nearness. */
  const turn = (yaw, pitch) => { const a = Math.sin(yaw), b = Math.cos(yaw), p = Math.sin(pitch), q = Math.cos(pitch); return [b, -a * p, a * q, 0, -q, -p, -a, -b * p, b * q]; };
  const placed = m => ([x, y, z]) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
  const unit = v => { const m = Math.hypot(...v) || 1; return v.map(e => e / m); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /* The skin in a given direction from the middle of the head, or straight in front of a point on the face. */
  const skin = v => { let far = 0, n; for (const [x, y, z, a, b, d] of MASS) { const p = [v[0] / a, v[1] / b, v[2] / d], q = [x / a, y / b, z / d], A = dot(p, p), B = dot(p, q), D = B * B - A * (dot(q, q) - 1), t = D > 0 ? (B + Math.sqrt(D)) / A : 0; if (t > far) { far = t; n = [(v[0] * t - x) / a / a, (v[1] * t - y) / b / b, (v[2] * t - z) / d / d]; } } return { p: v.map(e => e * far), n: unit(n) }; };
  const face = (x, y) => { let best = { p: [x, y, 0], n: [0, 0, 1] }, top = -99; for (const [cx, cy, cz, a, b, d] of MASS) { const k = 1 - ((x - cx) / a) ** 2 - ((y - cy) / b) ** 2, z = k > 0 ? cz + d * Math.sqrt(k) : -99; if (z > top) { top = z; best = { p: [x, y, z], n: unit([(x - cx) / a / a, (y - cy) / b / b, (z - cz) / d / d]) }; } } return best; };
  /* Over the top of the head: x to the side, e degrees up from straight ahead. */
  const over = (x, e) => skin([x, 40 * Math.sin(e / 57.3), 40 * Math.cos(e / 57.3)]);
  /* A place with a small plane of its own on which a feature can be drawn. */
  const plane = ({ p, n }) => { const m = Math.hypot(n[2], n[0]) || 1, u = [n[2] / m, 0, -n[0] / m]; return { p, n, u, v: [n[1] * u[2], n[2] * u[0] - n[0] * u[2], -n[1] * u[0]] }; };
  const both = list => list.flatMap(([x, y, ...r]) => [[face(x, y), ...r], [face(-x, y), ...r]]);

  /* the middle of the right eye */
  const EYE = [17.8, -1.2];
  const PLAIN = '#bfaa95', CROWN = '#857a72', PEAK = '#5b4d44', LINE = '#42362e', CHEEK = '#947f6d';
  /* Large masses of colour first, then the small patches of the face: place, half sizes, colour, strength. */
  const SPOTS = [
    [over(0, 122), 46, 50, CROWN, 1, 1], [over(0, 176), 70, 58, DUSK, .95, 1], [skin([.85, -.12, -.6]), 30, 46, ASH, .95, 1], [skin([-.85, -.12, -.6]), 30, 46, ASH, .95, 1], [over(0, 80), 38, 24, CROWN, 1, 1], [over(0, 60), 30, 19, mix(CROWN, PEAK, .3), .9, 1], [over(0, 45), 18, 20, PEAK, .95, 1], [over(0, 27), 9.5, 14, PEAK, .8, 1],
    ...both([[42, 0, 15, 34, CHEEK, .6, 1], [26, -22, 22, 13, OAT, .8], [15, 12.6, 8, 6, mix(OAT, MILK, .2), .8], [18.3, -1.6, 14, 12.5, OAT, .6], [24.5, -14.4, 11, 5.6, mix(CHEEK, ASH, .5), .7], [8.4, -3, 3.6, 10, OAT, .9]]),
    [face(0, -7.6), 7.5, 12, mix(CLAY, SAND, .3), .75], [face(8.4, -23.6), 14.5, 8.6, mix(MILK, OAT, .15), 1], [face(-8.4, -23.6), 14.5, 8.6, mix(MILK, OAT, .15), 1], [face(0, -30), 17, 9, MILK, 1], [skin([0, -1, .3]), 32, 20, MILK, .95],
  ].map(([at, rx, ry, col, a, wide]) => ({ ...plane(at), rx, ry, rgb: rgb(col), a, wide }));
  /* Dark lines: the forehead, the corners of the eyes, the cheeks. Points from the back to the front, width, strength. */
  const LINES = [
    [[over(0, 104), over(0, 72), over(.3, 42), over(.5, 24), face(.5, 7)], 2, .85],
    ...[1, -1].flatMap(d => [
      [[over(d * 4.2, 100), over(d * 4.6, 70), over(d * 4, 42), over(d * 3.2, 12)], 2, .85], [[over(d * 8.6, 96), over(d * 9, 68), over(d * 7.6, 44), over(d * 6.2, 24)], 2, .75], [[over(d * 14, 88), over(d * 14.4, 66), over(d * 12.2, 44), over(d * 10.4, 26), face(d * 9.8, 11)], 2, .85], [[over(d * 24, 80), over(d * 23, 62), over(d * 19.6, 44), over(d * 17, 30)], 2, .5], [[over(d * 32, 62), over(d * 28.6, 48), over(d * 25.4, 35)], 1.9, .34],
      [[face(d * 38.6, -6.2), face(d * 34, -3.8), face(d * 29, -2.4)], 1.8, .8], [[face(d * 33, -17.4), face(d * 29.5, -15.4), face(d * 25, -13.8)], 1.7, .4], [[face(d * 41.4, 5), face(d * 38, 8.6), face(d * 33, 11)], 1.7, .3]]),
  ].map(([pts, w, a]) => { const p = pts.map(e => e.p), line = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 5; k++) line.push(p[i].map((e, j) => lerp(e, p[i + 1][j], k / 5))); line.push(p.at(-1)); return { line, w, a }; });
  /* The colour of the coat at a place on the head, with or without the lines. */
  const tint = (p, lines) => {
    let col = rgb(PLAIN); const blend = (t, w) => { col = col.map((e, j) => lerp(e, t[j], w)); };
    for (const o of SPOTS) { const d = p.map((e, j) => e - o.p[j]), q = (dot(d, o.u) / o.rx) ** 2 + (dot(d, o.v) / o.ry) ** 2 + (dot(d, o.n) / Math.max(o.rx, o.ry)) ** 2; if (q < 1) blend(o.rgb, o.a * (o.wide ? (1 - q) ** 1.2 : smooth(0, .72, 1 - q))); }
    if (lines) for (const { line, w, a } of LINES) { let near = 99, at = 0; line.forEach((q, i) => { const e = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (e < near) { near = e; at = i / (line.length - 1); } }); if (near < w) blend(rgb(LINE), a * (1 - smooth(w * .3, w, near)) * (1 - .55 * smooth(.6, 1, at))); }
    return col;
  };
  /* A small palette keeps the drawing quick. */
  const steps = (list, n) => list.slice(1).flatMap((c, i) => Array.from({ length: n }, (_, k) => mix(list[i], c, k / n))).concat(list.at(-1));
  const TINTS = [...steps([LINE, PEAK, CHEEK, PLAIN, OAT, MILK], 5), ...steps([SOOT, DUSK, CROWN, MIST, mix(MIST, OAT, .5)], 4), ...steps([CHEEK, CLAY, SAND, OAT], 3)], TONE = TINTS.map(rgb);
  const nearest = col => { let best = 0, low = 1e9; TONE.forEach((t, j) => { const d = (t[0] - col[0]) ** 2 + (t[1] - col[1]) ** 2 + (t[2] - col[2]) ** 2; if (d < low) { low = d; best = j; } }); return best; };
  /* The ground of the coat: colours known at places spread evenly over the head. For every picture they are gathered in a small image, nearer ones counting more, and that image is drawn once, enlarged: far quicker in Safari than many soft dabs. */
  const DABS = []; for (let i = 0; i < 2200; i++) { const z = 1 - (i + .5) / 1100, m = Math.sqrt(1 - z * z), a = i * 2.39996, v = [Math.cos(a) * m, z, Math.sin(a) * m]; if (v[1] < -.5 && v[2] < -.3) continue; const at = skin(v); DABS.push(...at.p, ...at.n, ...tint(at.p)); }
  const CELLS = 48, CELL = 2.4, EDGE = CELLS * CELL / 2, sum = new Float32Array(CELLS * CELLS * 4), GROUND = canvas(CELLS, CELLS), ROOTS = canvas(CELLS, CELLS), dots = GROUND.createImageData(CELLS, CELLS);
  const ground = m => {
    sum.fill(0); for (let e = 0; e < DABS.length; e += 9) {
      const nx = DABS[e + 3], ny = DABS[e + 4], nz = DABS[e + 5]; if (m[6] * nx + m[7] * ny + m[8] * nz < -.12) continue; const x = DABS[e], y = DABS[e + 1], z = DABS[e + 2], u = (m[0] * x + m[1] * y + m[2] * z + EDGE) / CELL - .5, v = (m[4] * y + m[5] * z + EDGE) / CELL - .5, near = Math.exp((m[6] * x + m[7] * y + m[8] * z) * .12);
      for (let j = Math.max(0, Math.ceil(v - 2)); j <= v + 2 && j < CELLS; j++) for (let i = Math.max(0, Math.ceil(u - 2)); i <= u + 2 && i < CELLS; i++) { const q = 1 - ((i - u) ** 2 + (j - v) ** 2) / 4; if (q <= 0) continue; const w = q * q * near, k = (j * CELLS + i) * 4; sum[k] += DABS[e + 6] * w; sum[k + 1] += DABS[e + 7] * w; sum[k + 2] += DABS[e + 8] * w; sum[k + 3] += w; }
    }
    const d = dots.data; for (let k = 0; k < sum.length; k += 4) { const w = sum[k + 3]; d[k + 3] = w ? 255 : 0; if (w) for (let j = 0; j < 3; j++) d[k + j] = sum[k + j] / w; } GROUND.putImageData(dots, 0, 0); return GROUND.canvas;
  };
  /* The same colours once more, only along the given lines and fading away from them: the fur that covers the root of an ear. */
  const cover = lines => {
    const d = dots.data; for (let j = 0, k = 3; j < CELLS; j++) for (let i = 0; i < CELLS; i++, k += 4) { if (!d[k]) continue; const x = (i + .5) * CELL - EDGE, y = (j + .5) * CELL - EDGE; let near = 99; for (const l of lines) for (let m = 1; m < l.length; m++) { const [ax, ay] = l[m - 1], bx = l[m][0] - ax, by = l[m][1] - ay, t = clamp(((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1), 0, 1); near = Math.min(near, Math.hypot(x - ax - bx * t, y - ay - by * t)); } d[k] = 255 * (1 - smooth(2, 7, near)); }
    ROOTS.putImageData(dots, 0, 0); return ROOTS.canvas;
  };
  const HAIRS = []; {
    const r = seeded(5), pole = unit([0, -.38, .925]);
    for (let i = 0; i < 4600; i++) {
      const z = r() * 2 - 1, a = r() * 6.2832, m = Math.sqrt(1 - z * z), v = [Math.cos(a) * m, Math.sin(a) * m, z]; if (v[2] < -.2 && v[1] < -.35) continue; const at = skin(v), p = at.p, k = dot(v, pole); if (k > .985) continue;
      const f = r() < .5 ? .89 + r() * .08 : 1.02 + r() * .07, t = unit(v.map((e, j) => e * k - pole[j] + (r() - .5) * .3)), low = smooth(-.85, -.3, v[1]), len = (1.4 + .8 * low + 3.6 * smooth(.92, .2, k) * low + 4 * smooth(.25, -.2, v[2]) * smooth(.3, -.1, v[1])) * (.7 + r() * .6); HAIRS.push([p, p.map((e, j) => e + t[j] * len + at.n[j] * .2 * low), at.n, nearest(tint(p, true).map(e => Math.min(255, e * f)))]);
    }
  }
  /* the same hairs as one row of numbers, which is quicker to go through: root, tip, and the way the skin faces */
  const STRANDS = Float32Array.from(HAIRS.flatMap(([p, e, n]) => [...p, ...e, ...n]));
  const EYES = [-1, 1].map(d => ({ d, ...plane({ p: [d * EYE[0], EYE[1], face(d * EYE[0], EYE[1]).p[2] + .6], n: unit([d * .4, .02, .9]) }) })), NOSE = plane({ p: [0, -16.4, 41], n: unit([0, .05, 1]) });
  /* An ear is an open cup: the edge runs from the crown over the tip to the side of the head; `back` is the round back of it. */
  const EARS = [-1, 1].map(d => ({ d, edge: [[18.5, 32.6, 10], [25.5, 39.4, 7], [34, 44.8, 3], [42.6, 48.4, -1], [47, 47.4, -3], [49.6, 41.8, -4], [49.8, 32.4, -5], [48, 22, -2], [43.5, 12.6, 3], [31, 19.6, 20]], back: [[34, 25, -12], [43, 35.6, -9]] }));
  for (const e of EARS) {
    const r = seeded(40), [I, , , , T] = e.edge, O = e.edge[8], M = e.edge[9]; e.root = [];
    for (let i = 0; i < 150; i++) { const t = r(), from = t < .5 ? O.map((v, j) => lerp(v, M[j], t * 2)) : M.map((v, j) => lerp(v, I[j], t * 2 - 1)), at = skin([e.d * from[0], from[1] - r() * 9 + 2, from[2]]), p = at.p, to = [e.d * (T[0] - 6 + (r() - .5) * 22), T[1] - 4, T[2] + 8], w = unit(to.map((v, j) => v - p[j])), l = 5 + r() * 7, f = r() < .5 ? .9 : 1.05; e.root.push([p.map((v, j) => v + (j === 2 ? 1 : 0)), p.map((v, j) => v + w[j] * l + (j === 2 ? 2 : 0)), at.n, nearest(tint(p).map(v => Math.min(255, v * f)))]); }
  }
  const toLine = (p, a, b) => { const u = b.map((v, j) => v - a[j]), t = clamp(dot(p.map((v, j) => v - a[j]), u) / dot(u, u), 0, 1); return Math.hypot(...p.map((v, j) => v - a[j] - u[j] * t)); };
  for (const e of EARS) { const at = i => skin(e.edge[i].map((v, j) => (j ? v : v * e.d))).p, O = at(8), M = at(9), I = at(0); e.root = [...HAIRS.filter(([p]) => Math.min(toLine(p, O, M), toLine(p, M, I)) < 11), ...e.root]; }
  const FLUFF = []; { const r = seeded(23); for (let i = 0; i < 70; i++) FLUFF.push([r(), .25 + r() * .5, r() - .5, r() < .2 ? MILK : r() < .6 ? OAT : mix(SAND, OAT, .5)]); }

  /* light from the upper left, shade under the cheeks and round the edge */
  const LIGHT = (() => {
    const c = canvas(216, 216); c.scale(2, 2); c.translate(54, 54); let g = c.createLinearGradient(-34, -44, 34, 46); for (const [o, t] of [[0, 'rgba(255,248,236,.12)'], [.4, 'rgba(255,248,236,0)'], [.62, 'rgba(70,48,44,0)'], [1, 'rgba(70,48,44,.08)']]) g.addColorStop(o, t); c.fillStyle = g; c.fillRect(-54, -54, 108, 108);
    g = c.createRadialGradient(0, -2, 30, 0, 0, 50); g.addColorStop(0, 'rgba(70,48,44,0)'); g.addColorStop(1, 'rgba(70,48,44,.13)'); c.fillStyle = g; c.fillRect(-54, -54, 108, 108); return c.canvas;
  })();

  const head = (c, s) => {
    const m = turn(s.yaw, s.pitch), P = placed(m), form = new Path2D();
    /* a feature on its own plane; gives how squarely it faces us */
    const on = (f, draw, from = .03) => { const n = P(f.n)[2]; if (n < from) return; const o = P(f.p), u = P(f.u), v = P(f.v); c.save(); c.transform(u[0], u[1], -v[0], -v[1], o[0], o[1]); draw(n); c.restore(); };
    for (const [x, y, z, a, b, d] of MASS) { const o = P([x, y, z]), X = P([a, 0, 0]), Y = P([0, b, 0]), Z = P([0, 0, d]), A = X[0] ** 2 + Y[0] ** 2 + Z[0] ** 2, B = X[0] * X[1] + Y[0] * Y[1] + Z[0] * Z[1], D = X[1] ** 2 + Y[1] ** 2 + Z[1] ** 2, h = (A + D) / 2, r = Math.hypot((A - D) / 2, B), t = new Path2D(); t.ellipse(o[0], o[1], Math.sqrt(h + r), Math.sqrt(Math.max(1, h - r)), .5 * Math.atan2(2 * B, A - D), 0, 6.2832); form.addPath(t); }

    const lay = image => c.drawImage(image, -EDGE, -EDGE, EDGE * 2, EDGE * 2), roots = [];
    const ear = (e, front) => {
      const { d } = e, f = s.ear[d < 0 ? 0 : 1], bend = ([x, y, z]) => { const k = smooth(16, 52, y) * f; return P([d * (x + k * 10), y - Math.abs(k) * 6, z - k * 12]); }, q = e.edge.map(bend), [I, , a, , T, , b, , O, M] = q, [K, L] = e.back.map(bend), near = (I[2] + O[2]) / 2; if (front !== near > -4) return;
      const dark = c.createLinearGradient((I[0] + O[0]) / 2, (I[1] + O[1]) / 2, T[0], T[1]); dark.addColorStop(0, mix(PLAIN, CHEEK, .3)); dark.addColorStop(.6, mix(CHEEK, ASH, .4)); dark.addColorStop(1, mix(DUSK, CHEEK, .3)); c.fillStyle = dark;
      const flat = list => list.flatMap(p => [p[0], p[1]]), rim = new Path2D(), rear = new Path2D(); spline(rim, flat(q), true); spline(rear, flat([I, L, T, b, O, K]), true, .8); c.fill(rear); c.fill(rim);
      const open = ((a[0] - I[0]) * (O[1] - I[1]) - (a[1] - I[1]) * (O[0] - I[0])) * d; if (open > 20) {
        c.save(); c.clip(rim); const g = c.createLinearGradient(I[0], I[1], lerp(O[0], b[0], .6), lerp(O[1], b[1], .6)); g.addColorStop(0, PLAIN); g.addColorStop(.4, mix(PLAIN, PINK, .45)); g.addColorStop(1, mix(PLAIN, PINK, .9)); c.fillStyle = g; c.fill(rim); haze(c, lerp(M[0], b[0], .66), lerp(M[1], b[1], .66), 8, 11, '#bb6c5a', .5);
        /* the fur of the head grows into the opening, and pale fluff across it */
        c.lineCap = 'round'; for (const [w, k] of [[14, .3], [9, .4], [5, .5]]) { c.strokeStyle = alpha(mix(PLAIN, CHEEK, .25), k); c.lineWidth = w; c.beginPath(); spline(c, flat([O, M, I])); c.stroke(); }
        c.lineWidth = .8; for (const [k, l, j, col] of FLUFF) { const from = k < .6 ? [lerp(O[0], I[0], .2 + k * 1.33) * .6 + M[0] * .4, lerp(O[1], I[1], .2 + k * 1.33) * .6 + M[1] * .4] : [lerp(I[0], a[0], k * 2.5 - 1.5), lerp(I[1], a[1], k * 2.5 - 1.5)], to = [lerp(O[0], T[0], .45 + k * .45 + j * .2), lerp(O[1], T[1], .45 + k * .45 + j * .2)]; c.strokeStyle = alpha(col, .42); c.beginPath(); c.moveTo(from[0], from[1]); c.quadraticCurveTo(lerp(from[0], to[0], l * .5) + j * 3, lerp(from[1], to[1], l * .5) - 1.5, lerp(from[0], to[0], l), lerp(from[1], to[1], l)); c.stroke(); }
        c.restore(); c.strokeStyle = dark; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); spline(c, flat(q.slice(0, 9))); c.stroke(); roots.push([e, [O, M, I]]);
      }
    };
    for (const e of EARS) ear(e, false);

    c.save(); c.clip(form); c.fillStyle = PLAIN; c.fillRect(-90, -90, 180, 180); lay(ground(m));
    /* lines fade towards the face */
    c.lineCap = c.lineJoin = 'round'; for (const { line, w, a } of LINES) { const q = line.map(P); for (const [to, k, m] of [[1, .24, .7], [.66, .2, 1.1], [.4, .12, 1.3]]) { c.strokeStyle = alpha(LINE, a * k); c.lineWidth = w * m; c.beginPath(); let pen = false; for (let i = 0; i <= (q.length - 1) * to; i++) { if (q[i][2] < 5) { pen = false; continue; } c[pen ? 'lineTo' : 'moveTo'](q[i][0], q[i][1]); pen = true; } c.stroke(); } }
    c.restore();
    const tone = TINTS.map(() => new Path2D()); for (let i = 0, k = 0; i < HAIRS.length; i++, k += 9) {
      const S = STRANDS; if (m[6] * S[k + 6] + m[7] * S[k + 7] + m[8] * S[k + 8] < .02) continue; const ax = m[0] * S[k] + m[1] * S[k + 1] + m[2] * S[k + 2], ay = m[4] * S[k + 1] + m[5] * S[k + 2], bx = m[0] * S[k + 3] + m[1] * S[k + 4] + m[2] * S[k + 5], by = m[4] * S[k + 4] + m[5] * S[k + 5];
      /* hairs that point straight at us are left out: they would only be dots */
      if ((bx - ax) ** 2 + (by - ay) ** 2 < 1) continue; const t = tone[HAIRS[i][3]]; t.moveTo(ax, ay); t.lineTo(bx, by);
    }
    c.lineWidth = .8; tone.forEach((t, i) => { c.strokeStyle = alpha(TINTS[i], .6); c.stroke(t); });
    c.save(); c.clip(form); c.drawImage(LIGHT, -54, -54, 108, 108); c.restore();
    for (const e of EARS) ear(e, true);
    if (roots.length) { c.save(); c.clip(form); lay(cover(roots.map(r => r[1]))); c.restore(); }
    const tuft = new Map(); for (const [e] of roots) for (const [p, t, n, k] of e.root) { if (P(n)[2] < .12) continue; const a = P(p), b = P(t); if (!tuft.has(k)) tuft.set(k, new Path2D()); tuft.get(k).moveTo(a[0], a[1]); tuft.get(k).lineTo(b[0], b[1]); } c.lineWidth = .85; for (const [k, t] of tuft) { c.strokeStyle = alpha(TINTS[k], .72); c.stroke(t); }

    /* eyes */
    const shut = s.blink || 0, [gx, gy] = s.gaze || [0, 0], RIM = '#3a2f2b';
    for (const e of EYES) on(e, n => {
      c.globalAlpha = smooth(.13, .32, n);
      const { d } = e, w = 9.2, h = 8.9, rim = new Path2D(); rim.moveTo(-d * 10.6, 3.2); rim.bezierCurveTo(-d * 9.2, -h + 2.6, -d * 3, -h - .6, d * 2.6, -h + .5); rim.bezierCurveTo(d * 8, -h + 1.8, d * 11, -1.8, d * 9.9, 2.2); rim.bezierCurveTo(d * 8.2, h + .2, d * 1, h + 2.4, -d * 5.6, h - 1.4); rim.quadraticCurveTo(-d * 9, 5.4, -d * 10.6, 3.2); rim.closePath();
      /* the lower lid rises first and both are arched, so a slow blink looks like a smile */
      const W = w + 7, lid = (y, k, far) => { c.beginPath(); c.moveTo(-W, y + k); c.quadraticCurveTo(0, y - k, W, y + k); if (far) { c.lineTo(W, far); c.lineTo(-W, far); c.closePath(); } }, upper = lerp(-h * 1.3, .4, shut * shut), lower = lerp(h * 1.35, .4, smooth(0, 1, shut)), arch = lerp(h * 1.25, h * .7, shut), rise = h * .7 * smooth(0, .5, shut);
      c.save(); if (shut > .01) { lid(upper, arch, h * 3); c.clip(); lid(lower, rise, -h * 3); c.clip(); } c.fillStyle = '#4d3c34'; c.fill(rim); c.clip(rim);
      const i = c.createRadialGradient(0, 3, 2, 0, 0, w); i.addColorStop(0, '#d2a968'); i.addColorStop(.55, '#b28045'); i.addColorStop(.86, '#895d34'); i.addColorStop(1, '#593c25'); oval(c, 0, .3, w - .4, h - .3, 0, i);
      const x = gx * 2.6, y = gy * 2; oval(c, x, y + .4, 4.7, 6.1, 0, '#15171d'); const sh = c.createLinearGradient(0, -h, 0, h * .1); sh.addColorStop(0, 'rgba(38,22,16,.6)'); sh.addColorStop(1, 'rgba(38,22,16,0)'); c.fillStyle = sh; c.fillRect(-w - 3, -h - 4, w * 2 + 6, h * 2); oval(c, -2.7 + x * .4, -2.8 + y * .4, 2.4, 2.2, 0, '#ffffff'); oval(c, 3.1 + x * .4, 3.8 + y * .3, 1.2, 1, 0, 'rgba(255,255,255,.65)');
      c.strokeStyle = RIM; c.lineWidth = 2; c.stroke(rim); c.restore(); if (shut > .01) { c.save(); c.clip(rim); c.strokeStyle = RIM; c.lineCap = 'round'; c.lineWidth = 2.1; lid(upper, arch); c.stroke(); c.lineWidth = 1.4; lid(lower, rise); c.stroke(); c.restore(); }
    }, .13);

    /* nose and mouth */
    on(NOSE, () => { c.scale(.92, .92); c.beginPath(); c.moveTo(-5.4, -2.4); c.quadraticCurveTo(0, -4, 5.4, -2.4); c.quadraticCurveTo(4.6, 1.2, 0, 3.6); c.quadraticCurveTo(-4.6, 1.2, -5.4, -2.4); c.closePath(); c.fillStyle = ROSE; c.strokeStyle = '#80564b'; c.lineWidth = 1.2; c.lineJoin = 'round'; c.fill(); c.stroke(); haze(c, -.6, -1.8, 2.8, 1.2, '#f3c0ae', .7); });
    const line = (pts, w, col, a) => { const q = pts.map(P); if (q.some(e => e[2] < 2)) return; c.strokeStyle = alpha(col, a); c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); spline(c, q.flatMap(e => [e[0], e[1]])); c.stroke(); }, F = (x, y) => { const p = face(x, y).p; p[2] += .4; return p; };
    line([[0, -19.6, 40.2], [0, -21, 39.4], F(0, -22.6)], 1.1, '#7c564b', .8); for (const d of [-1, 1]) line([F(0, -22.6), F(d * 2.4, -24.4), F(d * 5, -24.6), F(d * 7, -23.2)], 1.1, '#7c564b', .7);
    /* rows of small dark marks where the whiskers grow, then the whiskers */
    for (const d of [-1, 1]) for (const [x, y, l] of [[12, -18, 8], [14, -21.6, 8], [14, -25, 5]]) line([F(d * x, y), F(d * (x + l * .5), y + .5), F(d * (x + l), y + .2)], .9, mix(CLAY, SOOT, .4), .5);
    for (const d of [-1, 1]) for (const [y, drop, l] of [[-18, 6, 42], [-20, 14, 48], [-22.4, 22, 48], [-24.4, 29, 41], [-26, 33, 30]]) { const a = F(d * 13, y); if (P(a)[2] < 0) continue; for (const [w, col, k, o] of [[1.1, '#6b5b52', .28, .4], [.6, '#fffaf0', .95, 0]]) { const q = [a, [d * (13 + l * .55), y + 4 - drop * .2, 31], [d * (13 + l), y - drop, 12]].map(P); c.strokeStyle = alpha(col, k); c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(q[0][0], q[0][1] + o); c.quadraticCurveTo(q[1][0], q[1][1] + o, q[2][0], q[2][1] + o); c.stroke(); } }
  };

  /* ---------- everything together ---------- */
  const SIZE = .88, HEAD = 1.13, NECK = [70, -190];
  const FLOOR = [-196, -18, 324, 38], shade = c => { haze(c, 4, 1, 118, 13, '#5a3a24', .5); haze(c, -128, 6, 62, 8, '#5a3a24', .34); haze(c, 88, 0, 30, 7, '#4a2f1e', .4); };
  const STILL = [['floor', FLOOR, shade], ['body', BODY, body], ['tail', TAIL, c => part(c, TAIL, BRUSH, brush, (x, y) => y * (x > 84 ? .004 : .02), 1900, x => (x > 76 ? 4.5 : 7), 17)]];
  /* Body, tail and the shade on the floor are painted when the size is new, and kept. */
  const kept = { k: 0 }, keep = k => { kept.k = k; for (const [name, box, paint] of STILL) { const x = canvas(box[2] * k, box[3] * k); x.scale(x.canvas.width / box[2], x.canvas.height / box[3]); x.translate(-box[0], -box[1]); paint(x); kept[name] = name === 'tail' ? slices(x.canvas) : x.canvas; } };
  const draw = (c, s) => {
    const k = Math.abs(c.getTransform().a) * SIZE; if (Math.abs(k - kept.k) > .002) keep(k);
    const breathe = 1 + Math.sin(s.t * 2) * .01, side = Math.sin(s.yaw); c.save(); c.scale(SIZE, SIZE);
    c.drawImage(kept.floor, ...FLOOR); tail(c, kept.tail, s.tail); c.save(); c.scale(.97 / breathe, .96 * breathe); c.drawImage(kept.body, ...BODY); c.clip(TRUNK); haze(c, NECK[0] + 5 + side * 7, NECK[1] + 49, 56, 25, '#4a362c', .42); c.restore();
    c.save(); c.translate(NECK[0] + side * 6, NECK[1] * breathe); c.rotate(side * .04 + (s.roll || 0)); c.scale(HEAD, HEAD); head(c, s); c.restore(); c.restore();
  };
  /* Is this place on the body, the head or the tail? */
  const hit = (x, y) => [[12, -82, 92, 92], [62, -172, 54, 60], [-116, -20, 64, 26]].some(([a, b, rx, ry]) => Math.hypot((x - a) / rx, (y - b) / ry) < 1);
  /* The space the drawing needs: where 0,0 lies in it, and its size; how tall the kitten is, and where the middle of its head is. */
  CT.cat = { x: 176, y: 246, w: 334, h: 266, tall: 226, head: [62, 168], hit, draw, tint, mass: MASS, eye: EYE };
}

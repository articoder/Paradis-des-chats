/* What moves behind glass: the goldfish in the aquarium and the programme on television. Everything there is painted:
   art/things.webp holds the fish, a small bird with its wings up and down and a country train, and art/show-0 to show-2 a
   meadow, the bottom of the sea and an evening beside a railway, across which the camera wanders. When somebody plays on the
   console, and for the cartoon in the evening, there are a race track and a tennis court (show-3 and show-4) and the kittens in
   art/players.webp; what they do stands in yard-games.js. For the news there are a studio, four reports and a map (show-5 to
   show-7) and the newsreader (art/news.webp), and the two screens on the desk show what somebody does at the
   computer (art/desk.webp, yard-desk.js). All of it is drawn on the canvas of the cats, before the cats
   themselves, so that it moves as smoothly as these and everybody passes in front. */
{
  const { TAU, clamp, lerp, damp, smooth, rand, pick, chance } = CT, V = CT.yardView, S = CT.yardSet, [X0, X1, Y0, Y1, Z0, Z1] = S.TANK, GLASS = Z1 + .5;
  /* We look down on the tank from the left. What swims farther back is seen higher up and farther to the left on the front glass,
     by so much for every centimetre; there the lid and the corner of the tank must not be passed. */
  const LEFT = V.right[2] / V.right[0], HIGH = (V.up[2] - V.up[0] * LEFT) / V.up[1], leftmost = z => X0 + (Z1 - z) * LEFT, highest = z => Y1 + (Z1 - z) * HIGH;

  /* the bubbles rise so far back */ const BEAD = Z1 - 9;

  /* ---------- the goldfish ---------- */
  /* kind: which of the painted ones; size: how long; calm: how quietly it swims */
  const SHOAL = [['gold0', 12.5, 1], ['gold1', 13.5, .8], ['gold2', 11, 1.25], ['gold0', 9, 1.15], ['gold2', 8.5, 1.4]];
  CT.YardTank = class {
    constructor() {
      this.t = 0; this.scare = 0; this.beads = Array.from({ length: 9 }, (_, i) => ({ x: X1 - 9, y: Y0 + i * 4, r: rand(.35, .8), v: rand(9, 15), a: rand(TAU) }));
      this.fish = SHOAL.map(([kind, size, pace], i) => { const x = rand(X0 + 12, X1 - 12), to = chance(.5) ? 1 : -1; return { kind, size, pace, i, x, y: rand(Y0 + 8, Y1 - 7), z: lerp(Z1 - 13, Z1 - 2, i / (SHOAL.length - 1)), s: to, to, vx: 0, vy: 0, tilt: 0, beat: rand(TAU), rest: rand(2), goal: null }; });
    }
    /* the place on the front glass under a point of the picture, or nothing */
    static on([a, b], more = 0) { const [R, , N] = V.right, [ux, uy, uz] = V.up, x = (a - GLASS * N) / R, y = (-b - x * ux - GLASS * uz) / uy; return x > X0 - 3 - more && x < X1 + 3 + more && y > Y0 - 4 - more && y < Y1 + 9 + more ? { x, y } : null; }
    /* somebody knocks: all of them dart away, and are soon back, for they are curious */
    knock(p) { this.scare = this.t + .55; for (const f of this.fish) { const d = Math.sign(f.x - p.x) || (chance(.5) ? 1 : -1); f.goal = { x: clamp(f.x + d * rand(30, 60), leftmost(f.z) + f.size * .6, X1 - 2.6 - f.size * .6), y: rand(Y0 + 7, highest(f.z) - 5), fast: 5 }; f.rest = 0; } this.look = { ...p, until: this.t + 5 }; }
    update(dt, finger) {
      this.t += dt; const { t } = this, look = finger || (this.look && t < this.look.until && t > this.scare + .3 ? this.look : null);
      for (const f of this.fish) {
        const half = f.size * .55, x0 = leftmost(f.z) + half, x1 = X1 - 2.6 - half, y1 = highest(f.z) - f.size * .26, box = (x, y) => ({ x: clamp(x, x0 + 1, x1 - 1), y: clamp(y, Y0 + f.size * .3 + 2, y1 - 1) });
        if (look && t > this.scare) { if (!f.goal || !f.goal.near) { f.goal = { near: true, a: f.i * 2.4 + rand(-.4, .4) }; f.rest = 0; } const r = 5 + f.i * 1.6; Object.assign(f.goal, box(look.x + Math.cos(f.goal.a + t * .35) * r * 1.5, look.y + Math.sin(f.goal.a * 1.7 + t * .5) * r * .8), { fast: 1.9 }); }
        else if (f.goal && f.goal.near) f.goal = null;
        if (!f.goal && (f.rest -= dt) <= 0) f.goal = { ...box(rand(X0, X1), chance(.2) ? Y1 - 5 : rand(Y0, Y1)), fast: chance(.15) ? 2.2 : 1 };
        let ax = 0, ay = 0; if (f.goal) { const dx = f.goal.x - f.x, dy = f.goal.y - f.y, d = Math.hypot(dx, dy), v = Math.min(d * 1.5, 8.5 * f.pace * f.goal.fast); if (d > 1.2) { ax = dx / d * v; ay = dy / d * v * .8; } else if (!f.goal.near) { f.goal = null; f.rest = rand(.6, 3.6); } if (Math.abs(dx) > (f.goal && f.goal.near ? 5 : 2)) f.to = Math.sign(dx); }
        /* they do not swim into one another */ for (const o of this.fish) if (o !== f) { const dx = (f.x - f.z * LEFT) - (o.x - o.z * LEFT), dy = ((f.y + f.z * HIGH) - (o.y + o.z * HIGH)) * 1.7, r = (f.size + o.size) * .52, d = Math.hypot(dx, dy); if (d < r) { const p = (1 - d / r) * 9; ax += dx / (d + .1) * p * .6; ay += (dy || f.i - o.i) / (d + .1) * p; } }
        /* it swims only the way it looks: first it turns round */ const ready = clamp(f.s * f.to * 1.6 - .3, 0, 1); f.vx = damp(f.vx, ax * ready, f.goal?.fast > 3 ? 14 : 2.6, dt); f.vy = damp(f.vy, ay, 2.2, dt); f.x = clamp(f.x + f.vx * dt, x0, x1); f.y = clamp(f.y + f.vy * dt + Math.sin(t * .9 + f.i * 2) * .5 * dt, Y0 + 3, y1);
        f.s = clamp(f.s + (f.to - f.s) * (1 - Math.exp(-(this.scare > t ? 16 : 6.5) * dt)), -1, 1); f.tilt = damp(f.tilt, clamp(f.vy / (Math.abs(f.vx) + 6), -.5, .5), 5, dt); f.beat += dt * (4 + Math.min(16, Math.hypot(f.vx, f.vy) * .85)); f.wag = damp(f.wag ?? .3, .3 + Math.min(.7, Math.abs(f.vx) / 18), 4, dt);
      }
      for (const b of this.beads) { b.y += b.v * dt; b.a += dt * 4; if (b.y > highest(BEAD)) { b.y = Y0 + 2; b.r = rand(.35, .8); b.v = rand(9, 15); b.x = X1 - 9 + rand(-1.2, 1.2); } }
    }
  };

  /* ---------- how it is drawn ---------- */
  /* A quadrilateral with a cut from a picture. `rim`: where on the screen its corners are, for what flies beyond the edge is cut off; `wag`:
     how the tail beats; `col`: the light on it; `water`: how much water lies between. A negative cut is a bubble, or a round spot. */
  const VS = `uniform vec4 cam, cut; uniform vec2 corner[4], rim[4]; in vec2 q; out vec2 d, uv, e; void main() { d = mix(mix(rim[0], rim[1], q.x), mix(rim[2], rim[3], q.x), q.y); uv = mix(cut.xy, cut.zw, q); e = q; vec2 p = mix(mix(corner[0], corner[1], q.x), mix(corner[2], corner[3], q.x), q.y); gl_Position = vec4((p - cam.xy) * cam.zw, 0., 1.); }`;
  const FS = `uniform sampler2D film; uniform vec4 col, water, cut; uniform vec3 wag; in vec2 d, uv, e; out vec4 o;
  void main() {
    if (cut.x < -1.5) { vec2 y = smoothstep(0., .012, d) * smoothstep(1., .988, d); float r = length(e * 2. - 1.); o = vec4(col.rgb, 1.) * (cut.x < -2.5 ? smoothstep(1., .86, r) * smoothstep(.55, .75, r) : smoothstep(1., .8, r)) * col.a * y.x * y.y; return; }
    if (cut.x < 0.) { float r = length(e * 2. - 1.), a = smoothstep(1., .82, r) * (.25 + .75 * smoothstep(.45, .85, r)) + .8 * smoothstep(.3, .1, length(e - vec2(.36, .34))); o = vec4(vec3(.93, 1., 1.) * a, a) * col * .75; return; }
    vec2 v = uv; float w = e.x * e.x; v.y += wag.y * sin(wag.x - e.x * 3.4) * w * (cut.w - cut.y); v.x += wag.z * (1. - cos(wag.x * 2. - 1.)) * w * (cut.z - cut.x);
    vec4 c = texture(film, v); vec2 s = step(min(cut.xy, cut.zw), v) * step(v, max(cut.xy, cut.zw)); c *= s.x * s.y; c.rgb = mix(c.rgb, water.rgb * c.a, water.a) * col.rgb;
    /* no steps along the edges of what lies slanting on the screen */ vec2 z = smoothstep(0., .012, d) * smoothstep(1., .988, d), n = clamp(min(e, 1. - e) / fwidth(e), 0., 1.); o = c * z.x * z.y * n.x * n.y * col.a; }`;
  /* the glass over the picture: darker towards the rim, and a soft gleam by day */
  const GS = `uniform vec4 col; in vec2 d, uv, e; out vec4 o; void main() { vec2 z = smoothstep(0., .012, d) * smoothstep(1., .988, d); float r = z.x * z.y, g = .10 * smoothstep(.13, .0, abs(d.x + d.y * .45 - .52) - .07) * col.x, k = .20 * smoothstep(.35, .75, length((d - .5) * vec2(1., .9))); o = vec4(vec3(g), k + g * .4) * r * col.a; }`;

  /* the four corners of the television on the picture, and how much wider than high it is */
  const TV = [[-1357.7, -47.1], [-1229.2, 49.2], [-1357.7, 54.9], [-1229.2, 151.2]], WIDE = 1.796, spot = (u, v) => [0, 1].map(i => (TV[0][i] * (1 - u) + TV[1][i] * u) * (1 - v) + (TV[2][i] * (1 - u) + TV[3][i] * u) * v), EACH = 27;
  CT.yardTV = { at: ([a, b]) => { let u = .5, v = .5; for (let i = 0; i < 4; i++) { const [x, y] = spot(u, v), [xu, yu] = spot(u + .01, v), [xv, yv] = spot(u, v + .01), A = (xu - x) / .01, B = (xv - x) / .01, C = (yu - y) / .01, D = (yv - y) / .01, det = A * D - B * C; u += ((a - x) * D - (b - y) * B) / det; v += ((b - y) * A - (a - x) * C) / det; } return u > -.05 && u < 1.05 && v > -.05 && v < 1.05 ? [u, v] : null; }, middle: spot(.5, .5) };

  /* the fish of the sea, each in a lane of its own: kind, height, size, speed, start, swims to the right */
  const SHOAL_TV = [['reef1', .66, .19, .114, .66, true], ['reef0', .57, .15, .114, 1.11, true], ['reef2', .15, .18, .079, 1.14, true], ['reef0', .37, .13, .1, .91, false], ['reef2', .47, .14, .071, 1.63, false], ['reef1', .26, .15, .055, .22, true]];

  const AROUND = (l => [Math.min(...l.map(p => p[0])), Math.max(...l.map(p => p[0])), Math.min(...l.map(p => p[1])), Math.max(...l.map(p => p[1]))])([X0, X1].flatMap(x => [Y0, Y1].flatMap(y => [Z0, Z1].map(z => V.flat(x, y, z)))));

  /* the drivers of the race, the players of tennis, and what belongs to them, in art/players.webp; written by a program */
  const CAST = {"kart0": [0.00391, 0.00781, 0.17578, 0.38281, 0.9184], "kart1": [0.18555, 0.00781, 0.16504, 0.38281, 0.8622], "kart2": [0.35645, 0.00781, 0.17871, 0.38281, 0.9337], "kart3": [0.54102, 0.00781, 0.16211, 0.38281, 0.8469], "arch": [0.70898, 0.00781, 0.25195, 0.38281, 1.3163], "back0": [0.00391, 0.40234, 0.17676, 0.38281, 0.9235], "back1": [0.18652, 0.40234, 0.17871, 0.38281, 0.9337], "front2": [0.37109, 0.40234, 0.13574, 0.29297, 0.9267], "front3": [0.5127, 0.40234, 0.13477, 0.29297, 0.92], "cup": [0.65332, 0.40234, 0.17871, 0.29297, 1.22], "fish": [0.83789, 0.40234, 0.11816, 0.1875, 1.2604], "ball": [0.00391, 0.79688, 0.0459, 0.08984, 1.0217]};
  /* those who make the news, the signs for the weather, and a stroke of the brush for words that nobody has to read, in art/news.webp */
  const NEWS = {"say0":[0.00391,0.00417,0.26074,0.3125,0.89],"say1":[0.27051,0.00417,0.26074,0.3125,0.89],"say2":[0.53711,0.00417,0.26074,0.3125,0.89],"say3":[0.00391,0.32291,0.26074,0.3125,0.89],"tell0":[0.27051,0.32291,0.25391,0.27084,1.0],"tell1":[0.53027,0.32291,0.25391,0.27084,1.0],"globe":[0.00391,0.64166,0.2627,0.23958,1.1696],"sunny":[0.27246,0.64166,0.10449,0.10833,1.0288],"cloudy":[0.38281,0.64166,0.13574,0.10833,1.3365],"rain":[0.52441,0.64166,0.09863,0.10833,0.9712],"storm":[0.62891,0.64166,0.10938,0.10833,1.0769],"snow":[0.74414,0.64166,0.11035,0.10833,1.0865],"breeze":[0.86035,0.64166,0.11719,0.10833,1.1538],"hot":[0.00391,0.8875,0.0918,0.10833,0.9038],"moon":[0.10156,0.8875,0.10254,0.10833,1.0096],"bar":[0.84766,0.8875,0.14648,0.025,6.25]};
  /* the two screens on the desk: their corners, the same way, and the stroke in art/desk.webp */
  const MON = [[[476.7, -291.5], [525.6, -310.9], [476.7, -262.5], [525.6, -281.9]], [[530.4, -312.8], [579.3, -332.2], [530.4, -283.8], [579.3, -303.2]]], onDesk = MON.map(M => (u, v) => [0, 1].map(i => (M[0][i] * (1 - u) + M[1][i] * u) * (1 - v) + (M[2][i] * (1 - u) + M[3][i] * u) * v)), BAR = [.44922, .77148, .5957, .79492];
  const ALL_ = [0, 0, 1, 0, 0, 1, 1, 1], SPOT_ = [-2, 0, 0, 0], RING_ = [-3, 0, 0, 0], NONE = [0, 0, 0], DRY = [0, 0, 0, 0];

  CT.YardGlass = class {
    constructor(gl) { this.gl = gl; this.films = []; this.shift = this.t = 0; this.clear = 0; this.c8 = new Float32Array(8); this.r8 = new Float32Array(8); }
    program(fs) { const { gl } = this, p = gl.createProgram(); let why = ''; for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(h); gl.attachShader(p, h); why += gl.getShaderInfoLog(h) || ''; } gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(why, gl.getProgramInfoLog(p)); return { p, u: new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k))) }) }; }
    *load(picture, drop, image) { const { gl } = this; this.P = this.program(FS); yield; this.G = this.program(GS); yield; this.v = gl.createVertexArray(); gl.bindVertexArray(this.v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); let p; while (!(p = picture('things')).im) yield 'wait'; this.things = image(p.im); drop('things'); this.image = image; this.want = n => { if (this.films[n]) return this.films[n]; const name = n === 'cast' ? 'players' : typeof n === 'string' ? n : 'show-' + n, q = picture(name); if (q.im) { this.films[n] = image(q.im); /* the road goes on for ever: at its end it comes back turned over */ if (n === 3) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); this.bound = null; drop(name); } return this.films[n]; }; yield; }
    /* at: left, top, right and bottom on the screen, or the places of the four corners there */
    quad(tex, c, cut, at, col, wag, water) { const { gl, P: { u }, c8, r8 } = this; if (tex !== this.bound) gl.bindTexture(gl.TEXTURE_2D, this.bound = tex); for (let i = 0; i < 4; i++) { c8[i * 2] = c[i][0]; c8[i * 2 + 1] = -c[i][1]; } if (at.length === 8) r8.set(at); else { r8[0] = r8[4] = at[0]; r8[1] = r8[3] = at[1]; r8[2] = r8[6] = at[2]; r8[5] = r8[7] = at[3]; } gl.uniform2fv(u['corner[0]'], c8); gl.uniform2fv(u['rim[0]'], r8); gl.uniform4f(u.cut, ...cut); gl.uniform4f(u.col, ...col); gl.uniform3f(u.wag, ...wag); gl.uniform4f(u.water, ...water); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    draw(yard, cam) {
      if (!this.things) return; const { gl, P } = this, { tone, lamps } = yard, x0 = cam[0] - 1 / cam[2], x1 = cam[0] + 1 / cam[2], y0 = -cam[1] - 1 / cam[3], y1 = -cam[1] + 1 / cam[3], sees = (a, b, c, d) => b > x0 && a < x1 && d > y0 && c < y1, tank = sees(...AROUND), tv = lamps.tv > .02 && sees(-1359, -1228, -48, 152), desk = yard.desk && yard.desk.glow > .02 && sees(476, 580, -333, -262); if (!tank && !tv && !desk) return;
      gl.useProgram(P.p); gl.bindVertexArray(this.v); gl.activeTexture(gl.TEXTURE0); this.bound = null; gl.uniform4fv(P.u.cam, cam); gl.uniform1i(P.u.film, 0); if (tank) this.water(yard); if (tv) this.telly(yard, cam); if (desk) { const g = lerp(.96, 1.08, tone.dusk); onDesk.forEach((place, i) => yard.desk.paint(this.kit(yard, [g, g, g, yard.desk.glow], place, false), i)); } gl.bindVertexArray(null); gl.bindTexture(gl.TEXTURE_2D, null);
    }
    water(yard) {
      const { tank, tone, lamps } = yard, lamp = lamps.aqua * tone.dusk, base = tone.shade[0], col = [...[.98, 1.06, 1.02].map((v, i) => lerp(base[i], Math.max(base[i], v), lamp)), 1], one = [.1, .1, .9, .9], still = [0, 0, 0], F = V.flat;
      for (const f of tank.fish) { const [a, b, c, d, wide] = S.THINGS[f.kind], hl = f.size / 2, hh = hl / wide, s = Math.abs(f.s) < .16 ? .16 * (f.s < 0 ? -1 : 1) : f.s, k = Math.cos(f.tilt), n = Math.sin(f.tilt), up = Math.sign(s), at = (p, q) => F(f.x - p * hl * s * k - q * hh * up * n * Math.abs(s), f.y - p * hl * n + q * hh * k, f.z), deep = (Z1 - f.z) / (Z1 - Z0); this.quad(this.things, [at(-1, 1), at(1, 1), at(-1, -1), at(1, -1)], [a, b, a + c, b + d], one, col, [f.beat, .05 + .09 * f.wag, .05 * f.wag], [.58, .84, .86, .08 + .26 * deep]); }
      for (const b of tank.beads) { const x = b.x + Math.sin(b.a) * .6, at = (p, q) => F(x + p * b.r, b.y + q * b.r, BEAD); this.quad(this.things, [at(-1, 1), at(1, 1), at(-1, -1), at(1, -1)], [-1, 0, 0, 0], one, col, still, still.concat(0)); }
    }
    /* one programme after the other, for a while each; a touch switches to the next */
    next(play) { if (play) { play.next?.(); return; } this.shift += (Math.floor((this.t + this.shift) / EACH) + 1) * EACH - (this.t + this.shift) + .02; }
    /* What a game or a programme puts on the screen, with u from left to right and v from top to bottom. film: the country behind it; plate: a picture, or a part of it, into a rectangle; put: cut-outs, which may be turned over
       (their middle, how high they are); dot: round spots (`flat`: how much lower than wide); bar: a stroke of the brush from u, v on, so long and so high; box: the same with corners. `place`: which screen it is */
    kit(yard, light, place = spot, tv = true) {
      const cast = tv && this.film < 5 ? this.want('cast') : null, own = this.want(tv ? 'news' : 'desk'), stroke = tv ? [NEWS.bar[0], NEWS.bar[1], NEWS.bar[0] + NEWS.bar[2], NEWS.bar[1] + NEWS.bar[3]] : BAR, mid = [lerp(stroke[0], stroke[2], .4), lerp(stroke[1], stroke[3], .4), lerp(stroke[0], stroke[2], .6), lerp(stroke[1], stroke[3], .6)], [r, , , on] = light, at = new Array(8);
      const quad4 = (u, v, hx, hy, c, s, lean) => { let i = 0, out = true; const l = []; for (const y of [-hy, hy]) for (const x of [-hx, hx]) { const X = x * c - y * s - y * lean, U = u + X / WIDE, W = v + x * s + y * c; at[i++] = U; at[i++] = W; if (U > 0 && U < 1) out = false; l.push(place(U, W)); } return out && !(at[0] < 0 && at[6] > 1) ? null : l; };
      const flat = (tex, cut, [u0, v0, u1, v1], col) => { if (!tex || u1 < 0 || u0 > 1 || v1 < 0 || v0 > 1) return; this.quad(tex, [place(u0, v0), place(u1, v0), place(u0, v1), place(u1, v1)], cut, [u0, v0, u1, v1], col, NONE, DRY); }, shade = ([R, G_, B], a) => [R * r, G_ * r, B * r, a * on];
      return {
        film: (cut, v0, v1) => { const f = this.films[this.film]; if (f) flat(f, cut, [0, v0, 1, v1], light); },
        plate: (n, cut, rect, a = 1) => { const f = this.want(n); flat(f, cut, rect, a < 1 ? [r, r, r, on * a] : light); return !!f; },
        put: (kind, u, v, tall, { turn = 0, lean = 0, a: seen = 1 } = {}) => { const n = CAST[kind] ? null : NEWS[kind], tex = n ? own : cast; if (!tex) return; const [a, b, c, d, asp] = n || CAST[kind], q = quad4(u, v, tall / 2 * asp, tall / 2, Math.cos(turn), Math.sin(turn), lean); if (q) this.quad(tex, q, [a, b, a + c, b + d], at, seen < 1 ? [r, r, r, on * seen] : light, NONE, DRY); },
        dot: (u, v, size, col, a = 1, ring = false, low = 1) => { if (!(a > .01)) return; const q = quad4(u, v, size, size * low, 1, 0, 0); if (q) this.quad(this.things, q, ring ? RING_ : SPOT_, at, shade(col, a), NONE, DRY); },
        bar: (u, v, w, h, col, a = 1) => flat(own, stroke, [u, v, u + w, v + h], shade(col, a)), box: (u, v, w, h, col, a = 1) => flat(own, mid, [u, v, u + w, v + h], shade(col, a)),
        /* what a cat on the sofa looks at */ star: (u, v) => { const o = yard.star, S_ = S.SCREEN; o.z = lerp(S_.z0, S_.z1, clamp(u, .04, .96)); o.y = lerp(S_.y1, S_.y0, clamp(v, .04, .96)); },
      };
    }
    telly(yard, cam) {
      const { gl, P, G } = this, { play } = yard, t = this.t = yard.t, dt = clamp(t - (this.was ?? t), 0, .1), on = yard.lamps.tv, { dusk } = yard.tone, now = t + this.shift, part = now % EACH, next = play ? play.film : Math.floor(now / EACH) % 3; this.was = t; if (play) { if (play.kind === 'news') { this.want('news'); this.want(6); this.want(7); } else this.want('cast'); /* an evening needs them all, one after the other */ if (play.kind === 'evening') this.want(Math.floor(t * 2) % 4); } if (!play && part > EACH - 5) this.want((next + 1) % 3);
      /* another programme: the screen goes dark for a moment */ if (this.film === undefined) this.film = next; const film = this.want(next) && this.want(this.film); if (next !== this.film) { if ((this.clear -= dt / .2) <= 0) { this.clear = 0; this.film = next; } } else this.clear = film ? Math.min(1, this.clear + dt / .3) : 0;
      const n = this.film, clear = smooth(0, 1, this.clear), g = lerp(.95, 1.08, dusk), none = NONE, dry = DRY, shine = [g * clear, g * clear, g * clear, on];
      if (n > 2) { if (film && play && play.film === n && play.paint) play.paint(this.kit(yard, shine)); else if (film) this.quad(film, TV, [.1, .2, .9, .8], [0, 0, 1, 1], shine, none, dry); this.gloss(cam, dusk, on); return; }
      const [high, top] = [[.60, .22], [.60, .30], [.56, .25]][n], wide = high * .75 * WIDE, pan = (1 - wide) * (.5 - .5 * Math.cos(now * .11)), light = shine;
      if (film) this.quad(film, TV, [pan, top, pan + wide, top + high], [0, 0, 1, 1], light, none, dry);
      /* the first of them is what a cat on the sofa looks at */ let lead = false; this.led = false; const put = (kind, u, v, tall, flip = false, wag = none, tilt = 0) => { /* nothing flies or swims before the country behind it is there */ if (!film) return; const [a, b, c, d, asp] = S.THINGS[kind], hv = tall / 2, hu = hv * asp / WIDE; if (u + hu < 0 || u - hu > 1) return; if (u > .06 && u < .94 && (!this.led || !lead)) { const q = yard.star, S_ = S.SCREEN; q.z = lerp(S_.z0, S_.z1, u); q.y = lerp(S_.y1, S_.y0, v); lead = this.led = true; } const at = flip ? [u + hu, v - hv, u - hu, v + hv] : [u - hu, v - hv, u + hu, v + hv], p = (x, y) => spot(x, y + (x - u) * tilt * WIDE); this.quad(this.things, [p(at[0], at[1]), p(at[2], at[1]), p(at[0], at[3]), p(at[2], at[3])], [a, b, a + c, b + d], at, light, wag, dry); };
      if (n === 0) for (let i = 0; i < 4; i++) { const back = i === 2, v = .115 + .022 * i, m = 1.7 + .3 * i, x = (now * v + i * .43) % m, u = back ? x - .3 : 1.3 - x, wave = now * 1.5 + i * 2.1, glide = Math.sin(wave) > .45, flap = Math.sin(now * 34 + i) > 0; put(!glide && flap ? 'bird0' : 'bird1', u, .26 + .15 * ((i * .618) % 1) + .05 * Math.sin(wave + .6), .17 + .035 * (i % 3), back, none, .10 * Math.cos(wave + .6) * (back ? 1 : -1)); }
      else if (n === 1) for (const [kind, v, tall, speed, from, back] of SHOAL_TV) { const x = (now * speed + from) % 1.7; put(kind, back ? x - .35 : 1.35 - x, v + .018 * Math.sin(now * 1.1 + from * 9), tall, back, [now * (50 * speed + 3), .07, .05], .05 * Math.sin(now * .8 + from * 7)); }
      else { const x = (now * .125) % 2.1; this.rolls = x > .1 && x < 1.75; put('train', 1.45 - x, .705 - .066 + .0015 * Math.sin(now * 26), .132); }
      this.gloss(cam, dusk, on);
    }
    gloss(cam, dusk, on) { const { gl, G } = this; gl.useProgram(G.p); gl.uniform4fv(G.u.cam, cam); const c8 = this.c8; for (let i = 0; i < 4; i++) { c8[i * 2] = TV[i][0]; c8[i * 2 + 1] = -TV[i][1]; } gl.uniform2fv(G.u['corner[0]'], c8); gl.uniform2fv(G.u['rim[0]'], ALL_); gl.uniform4f(G.u.cut, 0, 0, 1, 1); gl.uniform4f(G.u.col, 1 - .8 * dusk, 0, 0, on); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  };
}

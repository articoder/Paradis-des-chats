/* What moves behind glass: the goldfish in the aquarium and the programme on television. Everything there is painted:
   art/things.webp holds the fish, a small bird with its wings up and down and a country train, and art/show-0 to show-2 a
   meadow, the bottom of the sea and an evening beside a railway, across which the camera wanders. They are drawn on the
   canvas of the cats, before the cats themselves, so that they move as smoothly as these and everybody passes in front. */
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
  /* A quadrilateral with a cut from a picture. `at`: which part of the screen it covers, for what flies beyond its edge is cut off; `wag`:
     how the tail beats; `col`: the light on it; `water`: how much water lies between. A negative cut is a bubble. */
  const VS = `uniform vec4 cam, at, cut; uniform vec2 corner[4]; in vec2 q; out vec2 d, uv, e; void main() { d = mix(at.xy, at.zw, q); uv = mix(cut.xy, cut.zw, q); e = q; vec2 p = mix(mix(corner[0], corner[1], q.x), mix(corner[2], corner[3], q.x), q.y); gl_Position = vec4((p - cam.xy) * cam.zw, 0., 1.); }`;
  const FS = `uniform sampler2D film; uniform vec4 col, water, cut; uniform vec3 wag; in vec2 d, uv, e; out vec4 o;
  void main() {
    if (cut.x < 0.) { float r = length(e * 2. - 1.), a = smoothstep(1., .82, r) * (.25 + .75 * smoothstep(.45, .85, r)) + .8 * smoothstep(.3, .1, length(e - vec2(.36, .34))); o = vec4(vec3(.93, 1., 1.) * a, a) * col * .75; return; }
    vec2 v = uv; float w = e.x * e.x; v.y += wag.y * sin(wag.x - e.x * 3.4) * w * (cut.w - cut.y); v.x += wag.z * (1. - cos(wag.x * 2. - 1.)) * w * (cut.z - cut.x);
    vec4 c = texture(film, v); vec2 s = step(min(cut.xy, cut.zw), v) * step(v, max(cut.xy, cut.zw)); c *= s.x * s.y; c.rgb = mix(c.rgb, water.rgb * c.a, water.a) * col.rgb;
    vec2 z = smoothstep(0., .012, d) * smoothstep(1., .988, d); o = c * z.x * z.y * col.a; }`;
  /* the glass over the picture: darker towards the rim, and a soft gleam by day */
  const GS = `uniform vec4 col; in vec2 d, uv, e; out vec4 o; void main() { vec2 z = smoothstep(0., .012, d) * smoothstep(1., .988, d); float r = z.x * z.y, g = .10 * smoothstep(.13, .0, abs(d.x + d.y * .45 - .52) - .07) * col.x, k = .20 * smoothstep(.35, .75, length((d - .5) * vec2(1., .9))); o = vec4(vec3(g), k + g * .4) * r * col.a; }`;

  /* the four corners of the television on the picture, and how much wider than high it is */
  const TV = [[-995, -10.8], [-924.7, 40.6], [-995, 45.1], [-924.4, 98.4]], WIDE = 1.766, spot = (u, v) => [0, 1].map(i => (TV[0][i] * (1 - u) + TV[1][i] * u) * (1 - v) + (TV[2][i] * (1 - u) + TV[3][i] * u) * v), EACH = 27;
  CT.yardTV = { at: ([a, b]) => { let u = .5, v = .5; for (let i = 0; i < 4; i++) { const [x, y] = spot(u, v), [xu, yu] = spot(u + .01, v), [xv, yv] = spot(u, v + .01), A = (xu - x) / .01, B = (xv - x) / .01, C = (yu - y) / .01, D = (yv - y) / .01, det = A * D - B * C; u += ((a - x) * D - (b - y) * B) / det; v += ((b - y) * A - (a - x) * C) / det; } return u > -.05 && u < 1.05 && v > -.05 && v < 1.05 ? [u, v] : null; }, middle: spot(.5, .5) };

  /* the fish of the sea, each in a lane of its own: kind, height, size, speed, start, swims to the right */
  const SHOAL_TV = [['reef1', .66, .19, .114, .66, true], ['reef0', .57, .15, .114, 1.11, true], ['reef2', .15, .18, .079, 1.14, true], ['reef0', .37, .13, .1, .91, false], ['reef2', .47, .14, .071, 1.63, false], ['reef1', .26, .15, .055, .22, true]];

  const AROUND = (l => [Math.min(...l.map(p => p[0])), Math.max(...l.map(p => p[0])), Math.min(...l.map(p => p[1])), Math.max(...l.map(p => p[1]))])([X0, X1].flatMap(x => [Y0, Y1].flatMap(y => [Z0, Z1].map(z => V.flat(x, y, z)))));

  CT.YardGlass = class {
    constructor(gl) { this.gl = gl; this.films = []; this.shift = this.t = 0; this.c8 = new Float32Array(8); }
    program(fs) { const { gl } = this, p = gl.createProgram(); let why = ''; for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(h); gl.attachShader(p, h); why += gl.getShaderInfoLog(h) || ''; } gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(why, gl.getProgramInfoLog(p)); return { p, u: new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k))) }) }; }
    *load(picture, drop, image) { const { gl } = this; this.P = this.program(FS); yield; this.G = this.program(GS); yield; this.v = gl.createVertexArray(); gl.bindVertexArray(this.v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); let p; while (!(p = picture('things')).im) yield 'wait'; this.things = image(p.im); drop('things'); this.image = image; this.want = n => { if (this.films[n]) return this.films[n]; const q = picture('show-' + n); if (q.im) { this.films[n] = image(q.im); this.bound = null; drop('show-' + n); } return this.films[n]; }; yield; }
    quad(tex, c, cut, at, col, wag, water) { const { gl, P: { u }, c8 } = this; if (tex !== this.bound) gl.bindTexture(gl.TEXTURE_2D, this.bound = tex); for (let i = 0; i < 4; i++) { c8[i * 2] = c[i][0]; c8[i * 2 + 1] = -c[i][1]; } gl.uniform2fv(u['corner[0]'], c8); gl.uniform4f(u.cut, ...cut); gl.uniform4f(u.at, ...at); gl.uniform4f(u.col, ...col); gl.uniform3f(u.wag, ...wag); gl.uniform4f(u.water, ...water); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    draw(yard, cam) {
      if (!this.things) return; const { gl, P } = this, { tone, lamps } = yard, x0 = cam[0] - 1 / cam[2], x1 = cam[0] + 1 / cam[2], y0 = -cam[1] - 1 / cam[3], y1 = -cam[1] + 1 / cam[3], sees = (a, b, c, d) => b > x0 && a < x1 && d > y0 && c < y1, tank = sees(...AROUND), tv = lamps.tv > .02 && sees(-996, -923, -12, 100); if (!tank && !tv) return;
      gl.useProgram(P.p); gl.bindVertexArray(this.v); gl.activeTexture(gl.TEXTURE0); this.bound = null; gl.uniform4fv(P.u.cam, cam); gl.uniform1i(P.u.film, 0); if (tank) this.water(yard); if (tv) this.telly(yard, cam); gl.bindVertexArray(null); gl.bindTexture(gl.TEXTURE_2D, null);
    }
    water(yard) {
      const { tank, tone, lamps } = yard, lamp = lamps.aqua * tone.dusk, base = tone.shade[0], col = [...[.98, 1.06, 1.02].map((v, i) => lerp(base[i], Math.max(base[i], v), lamp)), 1], one = [.1, .1, .9, .9], still = [0, 0, 0], F = V.flat;
      for (const f of tank.fish) { const [a, b, c, d, wide] = S.THINGS[f.kind], hl = f.size / 2, hh = hl / wide, s = Math.abs(f.s) < .16 ? .16 * (f.s < 0 ? -1 : 1) : f.s, k = Math.cos(f.tilt), n = Math.sin(f.tilt), up = Math.sign(s), at = (p, q) => F(f.x - p * hl * s * k - q * hh * up * n * Math.abs(s), f.y - p * hl * n + q * hh * k, f.z), deep = (Z1 - f.z) / (Z1 - Z0); this.quad(this.things, [at(-1, 1), at(1, 1), at(-1, -1), at(1, -1)], [a, b, a + c, b + d], one, col, [f.beat, .05 + .09 * f.wag, .05 * f.wag], [.58, .84, .86, .08 + .26 * deep]); }
      for (const b of tank.beads) { const x = b.x + Math.sin(b.a) * .6, at = (p, q) => F(x + p * b.r, b.y + q * b.r, BEAD); this.quad(this.things, [at(-1, 1), at(1, 1), at(-1, -1), at(1, -1)], [-1, 0, 0, 0], one, col, still, still.concat(0)); }
    }
    /* one programme after the other, for a while each; a touch switches to the next */
    next() { this.shift += (Math.floor((this.t + this.shift) / EACH) + 1) * EACH - (this.t + this.shift) + .02; }
    telly(yard, cam) {
      const { gl, P, G } = this, t = this.t = yard.t, on = yard.lamps.tv, { dusk } = yard.tone, now = t + this.shift, part = now % EACH, n = Math.floor(now / EACH) % 3, film = this.want(this.film = n); if (part > EACH - 5) this.want((n + 1) % 3); const clear = film ? smooth(0, .35, part) * (1 - smooth(EACH - .3, EACH, part)) : 0, g = lerp(.95, 1.08, dusk), col = [g, g, g, on], none = [0, 0, 0], dry = [0, 0, 0, 0];
      const [high, top] = [[.60, .22], [.60, .30], [.56, .25]][n], wide = high * .75 * WIDE, pan = (1 - wide) * (.5 - .5 * Math.cos(now * .11)), light = [g * clear, g * clear, g * clear, on];
      if (film) this.quad(film, TV, [pan, top, pan + wide, top + high], [0, 0, 1, 1], light, none, dry);
      /* the first of them is what a cat on the sofa looks at */ let lead = false; this.led = false; const put = (kind, u, v, tall, flip = false, wag = none, tilt = 0) => { const [a, b, c, d, asp] = S.THINGS[kind], hv = tall / 2, hu = hv * asp / WIDE; if (u + hu < 0 || u - hu > 1) return; if (u > .06 && u < .94 && (!this.led || !lead)) { const q = yard.star, S_ = S.SCREEN; q.z = lerp(S_.z0, S_.z1, u); q.y = lerp(S_.y1, S_.y0, v); lead = this.led = true; } const at = flip ? [u + hu, v - hv, u - hu, v + hv] : [u - hu, v - hv, u + hu, v + hv], p = (x, y) => spot(x, y + (x - u) * tilt * WIDE); this.quad(this.things, [p(at[0], at[1]), p(at[2], at[1]), p(at[0], at[3]), p(at[2], at[3])], [a, b, a + c, b + d], at, light, wag, dry); };
      if (n === 0) for (let i = 0; i < 4; i++) { const back = i === 2, v = .115 + .022 * i, m = 1.7 + .3 * i, x = (now * v + i * .43) % m, u = back ? x - .3 : 1.3 - x, wave = now * 1.5 + i * 2.1, glide = Math.sin(wave) > .45, flap = Math.sin(now * 34 + i) > 0; put(!glide && flap ? 'bird0' : 'bird1', u, .26 + .15 * ((i * .618) % 1) + .05 * Math.sin(wave + .6), .17 + .035 * (i % 3), back, none, .10 * Math.cos(wave + .6) * (back ? 1 : -1)); }
      else if (n === 1) for (const [kind, v, tall, speed, from, back] of SHOAL_TV) { const x = (now * speed + from) % 1.7; put(kind, back ? x - .35 : 1.35 - x, v + .018 * Math.sin(now * 1.1 + from * 9), tall, back, [now * (50 * speed + 3), .07, .05], .05 * Math.sin(now * .8 + from * 7)); }
      else { const x = (now * .125) % 2.1; this.rolls = x > .1 && x < 1.75; put('train', 1.45 - x, .705 - .066 + .0015 * Math.sin(now * 26), .132); }
      gl.useProgram(G.p); gl.uniform4fv(G.u.cam, cam); const c8 = this.c8; for (let i = 0; i < 4; i++) { c8[i * 2] = TV[i][0]; c8[i * 2 + 1] = -TV[i][1]; } gl.uniform2fv(G.u['corner[0]'], c8); gl.uniform4f(G.u.at, 0, 0, 1, 1); gl.uniform4f(G.u.cut, 0, 0, 1, 1); gl.uniform4f(G.u.col, 1 - .8 * dusk, 0, 0, on); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
}

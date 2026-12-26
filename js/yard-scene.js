/* The painter of the set: house, veranda and garden, put together afresh for every moment. The pictures in art/ say what
   colour everything is in plain light (coat-bare without snow, coat-snow under it), which floor or wall each point
   belongs to (zones, doors), how much of lamp, lantern and sky it gets (reach), where the ground lies open and what the
   wind moves (ground), and where the sun or the moon gets to at seventeen hours of the day (sun-00 to sun-16). The light
   itself comes from yard-light.js. */
{
  const { clamp } = CT, V = CT.yardView, TILES = [0, 1168, 2336], WIDE = [1168, 1168, 1166], TALL = 1313, SIZE = [3502, 2626], WAIT = 'wait', f = n => n.toFixed(6);
  const VS = 'uniform vec4 cam; in vec2 q; out vec2 p; void main() { p = vec2(cam.x + (q.x * 2. - 1.) / cam.z, -cam.y - (q.y * 2. - 1.) / cam.w); gl_Position = vec4(q * 2. - 1., 0., 1.); }';
  const FS = `uniform sampler2D bare, white, zones, doors, reach, ground, sunA, sunB, noise; uniform vec3 lit[5], shade[5], under, haze; uniform vec4 lamps, air, land, now; uniform vec2 has; in vec2 p; out vec4 o;
/* lamps: share of the second sun, lamp, stone lantern, warmth under the quilt; air: loss of colour, mist, clouds, last sun on the snow; land: snow, wet, rain, heat; now: time, wind, nothing, night; has: how far each coat is there, the bare one and the one of snow */
float hash(vec2 v) { v = fract(v * vec2(123.34, 345.45)); v += dot(v, v + 34.345); return fract(v.x * v.y); }
float ring(vec2 g, float size, float pace) { vec2 c = floor(g / size); float s = 0.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 k = c + vec2(i, j); float h = hash(k + 7.3), u = now.x * pace + h * 9., n = floor(u), a = fract(u); vec2 m = (k + .5 + (vec2(hash(k + n * .37), hash(k.yx + n * .73 + 3.1)) - .5) * .9) * size; float d = length(g - m), r = a * size * .62; s += (1. - a) * (1. - a) * smoothstep(1.1, .2, abs(d - r)) * step(.35, hash(k + n * 1.7 + 11.)); } return s; }
vec3 screen(vec3 c, vec2 m, vec2 r, vec3 col, float k) { float d = length((p - m) / r); return 1. - (1. - c) * (1. - k * exp(-pow(d, 1.35) * 1.9) * col); }
void main() {
  vec2 uv = (p + vec2(290., 289.)) / vec2(624., 468.); float t = now.x, d0 = p.y / ${f(Math.sin(33 * Math.PI / 180))}; vec2 g = vec2(p.x * ${f(V.right[0])} - d0 * ${f(V.right[2])}, p.x * ${f(V.right[2])} + d0 * ${f(V.right[0])});
  vec3 z = texture(zones, uv).rgb, dr = texture(doors, uv).rgb, rc = texture(reach, uv).rgb, gr = texture(ground, uv).rgb; vec3 n = texture(noise, g / vec2(420., 300.)).rgb, fine = texture(noise, g / vec2(96., 70.)).rgb;
  /* leaves sway, hot air trembles */
  vec2 q = uv; q += gr.g * now.y * vec2(sin(t * 2.1 + p.x * .06 + p.y * .04) * .0021 + sin(t * 4.3 + p.x * .19) * .0008, sin(t * 2.9 + p.x * .10) * .0008); if (land.w > 0.) q += land.w * z.b * vec2(sin(p.y * .55 + t * 5.) * .00042 + sin(p.y * .23 - t * 3.1) * .0005, sin(p.x * .3 + p.y * .4 + t * 4.) * .0004);
  /* snow comes and goes in patches with a clear edge; what lies thickest stays longest */
  float k = land.x >= 1. ? 1. : 0.; vec3 A = vec3(0.), Y = vec3(0.); if (land.x > 0. || has.x < 1.) Y = texture(white, q).rgb; if (land.x < 1. || has.y < 1.) A = texture(bare, q).rgb;
  if (land.x > 0. && land.x < 1.) { float thick = clamp((min(Y.b, Y.r + .03) - min(A.b, A.r + .03)) * 2.2, 0., 1.), melt = clamp(.5 + (n.r - .5) * 1.25 + (fine.r - .5) * .4 + (.5 - thick) * .34, 0., 1.), e = .035 + .05 * (1. - thick); k = smoothstep(-e, e, land.x * (1. + 2. * e) - e - melt); }
  k = (1. - (1. - k) * has.x) * has.y; A = mix(A, Y, k);
  float open = gr.r * (1. - k), wet = land.y * z.b * (1. - k); A = mix(A, pow(A, vec3(1.42)) * vec3(.93, .96, 1.), wet * .72);
  float rest = clamp(1. - z.r - z.g - z.b - dr.r, 0., 1.); vec3 S = shade[0] * z.r + shade[1] * z.g + mix(shade[4], shade[2], k) * z.b + shade[3] * dr.r + under * rest, L = lit[0] * z.r + lit[1] * z.g + mix(lit[4], lit[2], k) * z.b + lit[3] * dr.r + under * rest;
  S *= mix(1., .74 + .30 * rc.b, .22 + .62 * air.z * (1. - now.w)); float s = mix(texture(sunA, uv).r, texture(sunB, uv).r, lamps.x); vec3 G = mix(S, L, s); G *= 1. - .22 * s * (1. - s) * min(1., (L.r - S.r) * 4.);
  if (air.w > 0.) { float e = clamp(.5 + .55 * (uv.x - .62) + .5 * (n.b - .5), 0., 1.); G *= mix(vec3(1.), mix(vec3(.94, .94, 1.08), vec3(1.05, .99, .90), e), z.b * .5 * air.w * (1. - air.z)); }
  G *= 1. + (n.g - .5) * .05; G = mix(G, mix(vec3(1.03, .905, .665), vec3(1., .875, .61), dr.r), rc.r * lamps.y); G = mix(G, vec3(1.02, .82, .52), rc.g * lamps.z);
  float grey = dot(A, vec3(.299, .587, .114)), top = max(G.r, max(G.g, G.b)), pale = air.x * (1. - clamp((top - .45) / .5, 0., 1.) * clamp((G.r - G.b) * 3. + .2, 0., 1.)); vec3 c = mix(A, grey * vec3(1., 1., 1.04), pale) * G;
  /* rain lies on open ground: it shows the sky, and every drop draws a ring */
  if (land.y > 0. && open > 0.) { float h = gr.b, w = 1.02 - land.y * .62, in_ = smoothstep(w, w + .035, h) * open, edge = smoothstep(w - .05, w, h) * (1. - smoothstep(w, w + .05, h)) * open; c *= 1. - .16 * edge; vec3 sky = haze * (.90 + .12 * n.g); c = mix(c, sky, in_ * .50); if (land.z > 0.) { float r = ring(g, 15., .9 + land.z * .5) + ring(g + 31., 11., 1.3 + land.z * .6) * land.z; c = mix(c, haze * 1.12, min(1., r * (.34 + .5 * in_)) * open * min(1., land.z * 1.6)); } }
  c *= mix(vec3(1.), vec3(.62, .50, .46), dr.g * .55 * lamps.y * dr.r);
  if (dr.b > 0.) { if (p.y < -100.) c = mix(c, vec3(1., .955, .80), dr.b * (1. - dr.g * .8) * lamps.y); else if (p.y < -12.) { vec2 e = (p + vec2(41., 45.)) / vec2(13., 11.); c = mix(c, A * vec3(1.18, .80, .54) * clamp(1.12 - e.x * e.x * .35 - e.y * e.y * .30, .35, 1.12), dr.b * lamps.w); } else { float on = min(1., lamps.z * 1.25); c = mix(c * vec3(.93, .94, 1.08), vec3(1.04, .95, .62) * (.62 + .40 * A.g), on * dr.b); } }
  if (air.y > 0.) { float w = air.y * smoothstep(-.05, .6, .55 * uv.x + .45 * uv.y - .25 + .4 * (texture(noise, g / vec2(900., 520.) + vec2(t * .006, 0.)).b - .5)) * (z.b * .8 + .2); c = mix(c, haze, w * clamp(.75 + (n.r - .5), 0., 1.3)); }
  c = screen(c, vec2(-26., -140.), vec2(74., 62.), vec3(1., .80, .46), .34 * lamps.y); c = screen(c, vec2(-34., -38.), vec2(25., 15.), vec3(1., .52, .24), .30 * lamps.w * smoothstep(.2, .45, lamps.w)); c = screen(c, vec2(185., 0.), vec2(44., 36.), vec3(1., .74, .36), .40 * lamps.z);
  o = vec4(c, 1.); }`;
  const UNITS = ['bare', 'white', 'zones', 'doors', 'reach', 'ground', 'sunA', 'sunB', 'noise'];

  CT.YardScene = class {
    constructor(gl) { this.gl = gl; this.tex = {}; this.suns = []; this.seen = { bare: 0, snow: 0 }; this.last = 0; }
    static maps = ['zones', 'doors', 'reach', 'ground'];
    static tiles(id) { return [0, 1, 2, 3, 4, 5].map(i => `coat-${id}-${i}`); }
    static sun(i) { return 'sun-' + String(i).padStart(2, '0'); }
    /* Programs and maps, a piece at a time so that the page never stands still. While a picture is still on its way the answer is 'wait'. */
    *load(picture, drop) {
      const { gl } = this, p = this.p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float; precision highp int;\n' + s); gl.compileShader(h); gl.attachShader(p, h); this.why = (this.why || '') + (gl.getShaderInfoLog(h) || ''); } gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p); yield; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(this.why, gl.getProgramInfoLog(p)); this.u = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k))) }); yield;
      this.v = gl.createVertexArray(); gl.bindVertexArray(this.v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      this.tex.noise = this.cloudy(); this.none = this.make(1, 1, gl.RGBA8, false); yield;
      for (const id of CT.YardScene.maps) { let q; while (!(q = picture(id)).im) yield WAIT; this.tex[id] = this.image(q.im); drop(id); yield; }
    }
    /* A coat is large, so it comes in six pieces and goes to the graphics card one piece at a time. */
    *coat(id, picture, drop) { const { gl } = this; if (this.tex[id]) return; const t = this.make(...SIZE, gl.RGBA8, true), names = CT.YardScene.tiles(id); for (const name of names) picture(name); for (let i = 0; i < 6; i++) { const name = names[i]; let q; while (!(q = picture(name)).im) yield WAIT; gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, TILES[i % 3], i < 3 ? 0 : TALL, WIDE[i % 3], TALL, gl.RGBA, gl.UNSIGNED_BYTE, q.im); drop(name); yield; } gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); /* the second coat comes in softly */ this.seen[id] = this.tex.bare || this.tex.snow ? 0 : 1; this.tex[id] = t; yield; }
    *sun(i, picture, drop) { const { gl } = this, name = CT.YardScene.sun(i); if (this.suns[i]) return; let q; while (!(q = picture(name)).im) yield WAIT; if (this.suns[i]) return; const t = this.make(q.im.width, q.im.height, gl.R8, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, q.im.width, q.im.height, gl.RED, gl.UNSIGNED_BYTE, q.im); gl.generateMipmap(gl.TEXTURE_2D); this.suns[i] = t; drop(name); yield; }
    make(w, h, kind, mips) { const { gl } = this, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, kind, w, h); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
    image(im) { const { gl } = this, t = this.make(im.width, im.height, gl.RGBA8, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, im.width, im.height, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); return t; }
    /* soft clouds without a seam: red and blue coarse, green finer */
    cloudy() {
      const { gl } = this, N = 128, r = CT.seeded(12), out = new Uint8Array(N * N * 4).fill(255), lay = n => { const g = Array.from({ length: n * n }, () => r()), v = (x, y) => g[(y % n) * n + x % n], s = t => t * t * (3 - 2 * t); return (x, y) => { const a = x / N * n, b = y / N * n, i = a | 0, j = b | 0, u = s(a - i), w = s(b - j); return (v(i, j) * (1 - u) + v(i + 1, j) * u) * (1 - w) + (v(i, j + 1) * (1 - u) + v(i + 1, j + 1) * u) * w; }; };
      [[4, 9, 21], [11, 25, 49], [3, 6, 13]].forEach((ns, c) => { const L = ns.map(lay), a = new Float32Array(N * N); let lo = 9, hi = -9; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = a[y * N + x] = L[0](x, y) + L[1](x, y) * .5 + L[2](x, y) * .25; lo = Math.min(lo, q); hi = Math.max(hi, q); } for (let i = 0; i < N * N; i++) out[i * 4 + c] = (a[i] - lo) / (hi - lo) * 255; });
      const t = this.make(N, N, gl.RGBA8, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, out); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); return t;
    }
    /* the nearest place of the sun that is already here */
    near(i) { for (let d = 0; d < CT.yardLight.suns; d++) for (const j of [i - d, i + d]) if (this.suns[j]) return this.suns[j]; return this.none; }
    /* One moment. `tone`: the light; `sky`: rain and wind; `cam` as in yard-paper.js; `time` in seconds. */
    draw(tone, sky, cam, time) {
      const { gl, u, tex, seen } = this, { canvas } = gl, now = performance.now(), dt = Math.min(.1, (now - this.last) / 1000); this.last = now; for (const id in seen) if (tex[id]) seen[id] = Math.min(1, seen[id] + dt * .8); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(this.p); gl.bindVertexArray(this.v); const T = { bare: tex.bare || this.none, white: tex.snow || this.none, zones: tex.zones, doors: tex.doors, reach: tex.reach, ground: tex.ground, sunA: this.near(tone.sun.a), sunB: this.near(tone.sun.b), noise: tex.noise }; UNITS.forEach((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T[k]); gl.uniform1i(u[k], i); });
      gl.uniform4fv(u.cam, cam); gl.uniform3fv(u['lit[0]'], tone.lit.flat()); gl.uniform3fv(u['shade[0]'], tone.shade.flat()); gl.uniform3fv(u.under, tone.under); gl.uniform3fv(u.haze, tone.haze); gl.uniform4f(u.lamps, tone.sun.k, tone.lamp, tone.stone, tone.den); gl.uniform4f(u.air, tone.pale, tone.mist, tone.cloud, tone.ember); gl.uniform4f(u.land, tone.cover, tone.wet, sky.rain, tone.heat); gl.uniform4f(u.now, time % 3600, sky.wind * (.5 + .5 * sky.gust), 0, tone.night); gl.uniform2f(u.has, seen.bare, seen.snow); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
}

/* Stepping in water. A wave equation runs on a coarse grid on the CPU; the GPU bends the pond
   floor through it and draws the ripples as flat light and dark bands. Goldfish swim beneath. */
{
  const { TAU, clamp, lerp, smooth, damp, dampAngle, wrapAngle, rand, pick, chance, seeded, noise, Spring, alpha, mix, spline, oval, line, FX } = CT;
  const C = { water: '#3fb0b6', deep: '#1b7f92', pale: '#a5e3da', ink: '#26324a', white: '#fffdf6', orange: '#f27a30', orangeLo: '#d95a1e', yellow: '#ffd23f' };

  /* ---------- the pond surface ---------- */
  class Pond {
    size(w, h, u) {
      this.cell = Math.max(4.2 * u, Math.sqrt(w * h / 84000)); this.gw = Math.ceil(w / this.cell); this.gh = Math.ceil(h / this.cell); this.sx = this.gw / w; this.sy = this.gh / h; const n = this.gw * this.gh; this.a = new Float32Array(n); this.b = new Float32Array(n); this.speed = 400 * u; this.acc = 0;
    }
    /* Push the surface down in the middle and up around it, so no water is made or lost. */
    poke(x, y, r, amp) {
      const { gw, gh, a, b } = this, cx = x * this.sx, cy = y * this.sy, R = Math.max(1.4, r * this.sx), m = Math.ceil(R * 2.6), x0 = Math.max(1, Math.floor(cx - m)), x1 = Math.min(gw - 2, Math.ceil(cx + m)), y0 = Math.max(1, Math.floor(cy - m)), y1 = Math.min(gh - 2, Math.ceil(cy + m));
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const q = ((i - cx) ** 2 + (j - cy) ** 2) / (R * R), v = -amp * (1 - q) * Math.exp(-q), k = j * gw + i; a[k] += v; b[k] += v; }
    }
    step(dt) {
      const { gw, gh } = this, H = .55 * this.cell / this.speed, c = .3025, fade = Math.exp(-.95 * H); this.acc = Math.min(this.acc + dt, H * 7);
      while (this.acc >= H) {
        this.acc -= H; const a = this.a, b = this.b;
        for (let j = 1; j < gh - 1; j++) for (let k = j * gw + 1, e = k + gw - 2; k < e; k++) { const s = (a[k - 1] + a[k + 1] + a[k - gw] + a[k + gw]) * .1666667 * 4 + (a[k - gw - 1] + a[k - gw + 1] + a[k + gw - 1] + a[k + gw + 1]) * .1666667 - a[k] * 3.3333333; b[k] = (a[k] + (a[k] - b[k]) * fade + s * c) * .99985; }
        for (let i = 0; i < gw; i++) { b[i] = b[gw + i] * .5; b[(gh - 1) * gw + i] = b[(gh - 2) * gw + i] * .5; } for (let j = 0; j < gh; j++) { b[j * gw] = b[j * gw + 1] * .5; b[j * gw + gw - 1] = b[j * gw + gw - 2] * .5; }
        this.a = b; this.b = a;
      }
    }
    lean(x, y) { const { gw, gh, a } = this, X = clamp(x * this.sx, 1, gw - 3.01), Y = clamp(y * this.sy, 1, gh - 3.01), i = X | 0, j = Y | 0, f = X - i, g = Y - j, k = j * gw + i, w = [(1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g]; let p = 0, q = 0; [k, k + 1, k + gw, k + gw + 1].forEach((c, n) => { p += w[n] * (a[c + 1] - a[c - 1]); q += w[n] * (a[c + gw] - a[c - gw]); }); return [p * .5, q * .5]; }
    slope(x, y) { const { gw, gh, a } = this, i = clamp(Math.round(x * this.sx), 1, gw - 2), j = clamp(Math.round(y * this.sy), 1, gh - 2), k = j * gw + i; return [(a[k + 1] - a[k - 1]) * .5, (a[k + gw] - a[k - gw]) * .5]; }
  }

  const WET = `
uniform sampler2D H; uniform vec2 G; uniform float T, K; uniform vec2 R;
float tap(vec2 uv){ vec2 p=uv*G-.5, f=fract(p), i=p-f+.5; vec2 f2=f*f, f3=f2*f, w0=(1.-3.*f+3.*f2-f3)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3, a=w0+w1, b=w2+w3; vec4 q=vec4(i-1.+w1/a, i+1.+w3/b)/G.xyxy; return a.y*(a.x*texture(H,q.xy).r+b.x*texture(H,q.zy).r)+b.y*(a.x*texture(H,q.xw).r+b.x*texture(H,q.zw).r); }
vec2 slope(vec2 uv){ vec2 e=1./G; vec2 g=.5*vec2(tap(uv+vec2(e.x,0.))-tap(uv-vec2(e.x,0.)), tap(uv+vec2(0.,e.y))-tap(uv-vec2(0.,e.y))); vec2 p=uv*R/K; return g+.009*vec2(cos(p.x*.011+T*.9+sin(p.y*.013+T*.5)), cos(p.y*.012-T*.7+sin(p.x*.009-T*.6))); }
float band(float t,float s){ float w=fwidth(s)*1.1+1e-4; return smoothstep(t-w,t+w,s); }
vec3 wet(vec3 c, vec2 g, float k){ float s=dot(g,vec2(-.55,-.84)); c=mix(c,vec3(.07,.40,.49),k*(.30*band(.042,-s)+.30*band(.13,-s))); c=mix(c,vec3(.70,.93,.88),k*.46*band(.040,s)); return mix(c,vec3(1.,.995,.965),k*.94*band(.105,s)); }`;
  const VS_POND = `in vec2 p; out vec2 v; void main(){ v=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
  const FS_POND = WET + `
uniform sampler2D F, L; in vec2 v; out vec4 o;
void main(){ vec2 g=slope(v), px=v*R/K; vec2 d=g/(1.+3.5*length(g)); vec3 c=texture(F,v-d*.115*vec2(R.y/R.x,1.)).rgb;
 vec2 q=px/820.-d*.17+.016*vec2(sin(px.y*.012+T*.6),cos(px.x*.011-T*.5)); q+=.022*vec2(sin(q.y*17.+T*.5),cos(q.x*15.-T*.42)); float n=texture(L,q+vec2(T*.006,T*.004),1.7).r, m=smoothstep(.05,.8,.5+.5*sin(px.x*.0034+T*.13+1.6*sin(px.y*.0024+T*.05))*sin(px.y*.0041-T*.11+1.7*sin(px.x*.0019))); c=mix(c,vec3(.78,.96,.92),m*.2*smoothstep(.6,.92,n)); o=vec4(wet(c,g,1.),1.); }`;
  const VS_FISH = `in vec2 p, t; uniform vec2 R; out vec2 v, uv; void main(){ v=p/R; uv=t; gl_Position=vec4(v.x*2.-1.,1.-v.y*2.,0.,1.); }`;
  const FS_FISH = WET + `
uniform sampler2D S; uniform vec4 M; uniform float D; in vec2 v, uv; out vec4 o;
void main(){ vec4 c=texture(S,uv); if(M.a>0.){ o=vec4(M.rgb,1.)*c.a*M.a; return; } if(c.a<.004) discard; vec3 k=c.rgb/c.a; k=mix(k,vec3(.25,.69,.71),D*.5); k=wet(k,slope(v),1.-step(D,-.5)); o=vec4(k,1.)*c.a*(1.-max(D,0.)*.35); }`;

  /* Tileable cell pattern for the net of light on the pond floor. */
  const causticTile = () => {
    const n = 384, m = 46, r = seeded(9), pts = [], c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), B = 6, S = n / B, grid = Array.from({ length: B * B }, () => []);
    /* evenly scattered points: two close together would light up a whole cell */
    while (pts.length < m) { let best, far = -1; for (let k = 0; k < 14; k++) { const q = [r() * n, r() * n], d = pts.reduce((v, p) => { const x = Math.abs(p[0] - q[0]), y = Math.abs(p[1] - q[1]); return Math.min(v, Math.hypot(Math.min(x, n - x), Math.min(y, n - y))); }, 1e9); if (d > far) { far = d; best = q; } } pts.push(best); }
    pts.forEach(p => grid[(p[1] / S | 0) * B + (p[0] / S | 0)].push(p));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let a = 1e9, b = 1e9; const gx = x / S | 0, gy = y / S | 0;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = gx + i, Y = gy + j, cx = (X + B) % B, cy = (Y + B) % B; for (const p of grid[cy * B + cx]) { const dx = p[0] + (X - cx) * S - x, dy = p[1] + (Y - cy) * S - y, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; } }
      const e = clamp(1 - (Math.sqrt(b) - Math.sqrt(a)) / 21), k = (y * n + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = e * 255; im.data[k + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  };

  /* ---------- fish, painted once from above and bent along their spines ---------- */
  const SKINS = {
    sarasa: { base: '#fff4e4', spots: [[96, 160, 46, 40], [212, 128, 52, 38], [286, 178, 44, 26]], mark: C.orange, fin: '#ff9a55', eye: 47, body: 1 },
    demekin: { base: '#343b56', spots: [[150, 160, 60, 30]], mark: '#4b5479', fin: '#5b658c', eye: 60, body: 1.02, bulge: 1 },
    tancho: { base: '#fffaf0', spots: [[92, 160, 40, 36]], mark: '#e8512c', fin: '#ffe9d4', eye: 46, body: .96 },
    koi: { base: '#ffd45a', spots: [[120, 142, 40, 30], [250, 172, 50, 24]], mark: '#fffaf0', fin: '#ffe48f', eye: 37, body: .72, slim: 1 },
  };
  CT.art.fish = (ctx, name) => {
    const s = SKINS[name], b = s.body, Y = 160, fin = (pts, a) => { ctx.beginPath(); spline(ctx, pts, true); ctx.fillStyle = alpha(s.fin, a); ctx.fill(); };
    const rays = (x0, y0, list) => { ctx.strokeStyle = alpha('#ffffff', name === 'demekin' ? .28 : .6); ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); for (const [x, y] of list) { ctx.moveTo(x0, y0); ctx.quadraticCurveTo(lerp(x0, x, .5), lerp(y0, y, .3), x, y); } ctx.stroke(); };
    for (const q of [-1, 1]) {
      if (s.slim) { fin([330, Y, 410, Y + q * 12, 500, Y + q * 62, 560, Y + q * 74, 540, Y + q * 34, 520, Y + q * 6, 430, Y], .9); rays(360, Y + q * 4, [[530, Y + q * 60], [522, Y + q * 34], [505, Y + q * 14]]); }
      else { fin([318, Y, 380, Y + q * 34, 460, Y + q * 104, 560, Y + q * 146, 606, Y + q * 138, 590, Y + q * 98, 548, Y + q * 64, 560, Y + q * 34, 600, Y + q * 14, 520, Y + q * 2, 400, Y], .82); rays(350, Y + q * 5, [[575, Y + q * 132], [552, Y + q * 104], [530, Y + q * 74], [540, Y + q * 40], [560, Y + q * 18]]); }
      fin([150, Y + q * 40 * b, 178, Y + q * 74 * b, 214, Y + q * (74 * b + 44), 246, Y + q * (74 * b + 40), 236, Y + q * (74 * b + 8), 204, Y + q * 50 * b], .86); rays(168, Y + q * 52 * b, [[214, Y + q * (74 * b + 34)], [232, Y + q * (74 * b + 26)], [226, Y + q * (74 * b + 4)]]);
      fin([262, Y + q * 34 * b, 286, Y + q * 58 * b, 318, Y + q * 72 * b, 324, Y + q * 50 * b, 300, Y + q * 26 * b], .8);
    }
    if (s.bulge) for (const q of [-1, 1]) { oval(ctx, 84, Y + q * 50, 24, 21, 0, '#22283c'); oval(ctx, 80, Y + q * 57, 15, 13, 0, '#f3e3b6'); oval(ctx, 79, Y + q * 59, 9, 8.5, 0, '#161d2c'); oval(ctx, 75, Y + q * 57, 3, 3, 0, '#fffdf6'); }
    const W = s.slim ? [[24, 6], [44, 30], [90, 43], [150, 48], [220, 44], [290, 30], [350, 15], [392, 8]] : [[24, 8], [40, 30], [82, 51], [146, 66], [210, 60], [270, 38], [322, 18], [362, 9]];
    const out = []; for (const [x, w] of W) out.push(x, Y - w * (s.slim ? 1 : b)); for (const [x, w] of W.slice().reverse()) out.push(x, Y + w * (s.slim ? 1 : b)); ctx.beginPath(); spline(ctx, out, true); ctx.fillStyle = s.base; ctx.fill(); ctx.save(); ctx.clip();
    for (const [x, y, rx, ry] of s.spots) { ctx.beginPath(); spline(ctx, [x - rx, y, x - rx * .5, y - ry * .9, x + rx * .3, y - ry, x + rx, y - ry * .3, x + rx * .8, y + ry * .7, x, y + ry, x - rx * .7, y + ry * .6], true); ctx.fillStyle = s.mark; ctx.fill(); }
    ctx.strokeStyle = alpha(name === 'demekin' ? '#8e9ac4' : '#c26a34', name === 'demekin' ? .35 : .26); ctx.lineWidth = 2.4; for (let i = 0; i < 9; i++) for (let j = -3; j <= 3; j++) { const x = 138 + i * 22 + (j & 1) * 11, y = Y + j * 16; ctx.beginPath(); ctx.arc(x, y, 9.5, -1.1, 1.1); ctx.stroke(); }
    ctx.fillStyle = 'rgba(20,60,80,.13)'; ctx.beginPath(); ctx.moveTo(20, Y + 26); ctx.quadraticCurveTo(170, Y + 52, 380, Y + 4); ctx.lineTo(380, Y + 90); ctx.lineTo(20, Y + 90); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(148, Y); ctx.quadraticCurveTo(214, Y - 11, 286, Y); ctx.quadraticCurveTo(214, Y + 11, 148, Y); ctx.fillStyle = alpha(s.fin, .95); ctx.fill(); ctx.strokeStyle = alpha(C.orangeLo, name === 'demekin' ? .2 : .45); ctx.lineWidth = 2.4; line(ctx, 156, Y, 276, Y);
    if (!s.bulge) for (const q of [-1, 1]) { oval(ctx, 74, Y + q * (s.slim ? 32 : s.eye - 3), 10, 8.5, 0, '#fffdf6'); oval(ctx, 73, Y + q * (s.slim ? 33 : s.eye - 1.5), 7, 6.4, 0, '#161d2c'); oval(ctx, 70.5, Y + q * (s.slim ? 32 : s.eye - 2.5), 2.3, 2.3, 0, '#fffdf6'); }
  };

  /* ---------- things that float ---------- */
  CT.art.duck = (ctx, blink = 1, open = 0) => {
    ctx.beginPath(); spline(ctx, [40, -34, 2, -51, -42, -44, -70, -18, -94, 0, -70, 18, -42, 44, 2, 51, 40, 34], true); ctx.fillStyle = '#e8a322'; ctx.fill(); ctx.beginPath(); spline(ctx, [38, -36, 0, -49, -42, -41, -68, -17, -88, -3, -64, 9, -38, 32, 2, 40, 38, 26], true); ctx.fillStyle = '#ffc837'; ctx.fill();
    for (const s of [-1, 1]) for (const [d, c] of [[3, '#e19a1f'], [0, '#ffdc6b']]) { ctx.beginPath(); ctx.moveTo(8 + d, s * 24 + d); ctx.bezierCurveTo(0 + d, s * 50 + d, -38 + d, s * 48 + d, -70 + d, s * 9 + d); ctx.bezierCurveTo(-46 + d, s * 14 + d, -20 + d, s * 12 + d, 8 + d, s * 24 + d); ctx.fillStyle = c; ctx.fill(); }
    ctx.save(); ctx.beginPath(); spline(ctx, [40, -34, 2, -51, -42, -44, -70, -18, -94, 0, -70, 18, -42, 44, 2, 51, 40, 34], true); ctx.clip(); oval(ctx, 25, 4, 38, 37, 0, 'rgba(190,112,10,.45)'); ctx.restore(); ctx.fillStyle = '#d9641f'; ctx.beginPath(); ctx.roundRect(54, -13 - open * 3, 35 + open * 4, 26 + open * 6, 12); ctx.fill(); ctx.fillStyle = '#f78a35'; ctx.beginPath(); ctx.roundRect(54, -14 - open * 3, 32 + open * 4, 23 + open * 5, 11); ctx.fill(); if (open > .2) oval(ctx, 76, 0, 8, 7 * open, 0, '#a8441a');
    oval(ctx, 29, 0, 35, 34, 0, '#ffe37f'); oval(ctx, 22, -8, 20, 15, -.4, '#ffeeab'); for (const s of [-1, 1]) { oval(ctx, 48, s * 18, 5.4, 6 * blink, 0, '#161d2c'); oval(ctx, 49.6, s * 18 - 2, 1.9, 1.9 * blink, 0, '#fffdf6'); oval(ctx, 35, s * 25.5, 6.4, 4, 0, 'rgba(240,120,80,.5)'); }
  };
  const melon = ctx => {
    oval(ctx, 0, 0, 62, 62, 0, '#4c9550'); oval(ctx, -5, -6, 55, 54, 0, '#5fae59'); ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 62, 0, TAU); ctx.clip(); ctx.strokeStyle = '#2b6340'; ctx.lineCap = ctx.lineJoin = 'round';
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .2; ctx.lineWidth = 8.5; ctx.beginPath(); for (let k = 0; k <= 6; k++) { const r = 9 + k * 10, b = a + (k % 2 ? .13 : -.13) * (k ? 1 : 0); ctx[k ? 'lineTo' : 'moveTo'](Math.cos(b) * r, Math.sin(b) * r); } ctx.stroke(); } ctx.restore();
    oval(ctx, 0, 0, 7, 7, 0, '#a9b56a'); ctx.strokeStyle = '#7f8f45'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(12, -4, 12, -16); ctx.stroke(); oval(ctx, -24, -28, 13, 7, -.7, 'rgba(255,255,255,.42)');
  };
  const maple = (ctx, c, lo) => { ctx.strokeStyle = lo; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(-4, 34, 4, 48); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = -TAU / 4 + (i - 3) * .72, l = [24, 36, 43, 48, 43, 36, 24][i], b = a + .36; if (!i) ctx.moveTo(Math.cos(a - .36) * 12, Math.sin(a - .36) * 12); ctx.quadraticCurveTo(Math.cos(a - .16) * l * .55, Math.sin(a - .16) * l * .55, Math.cos(a) * l, Math.sin(a) * l); ctx.quadraticCurveTo(Math.cos(a + .16) * l * .55, Math.sin(a + .16) * l * .55, Math.cos(b) * 13, Math.sin(b) * 13); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = lo; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 1; i < 6; i++) { const a = -TAU / 4 + (i - 3) * .72; ctx.moveTo(0, 2); ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30); } ctx.stroke(); };

  CT.toys.push({
    id: 'water', name: '踩水', gl: true, ground: C.water, ink: '#0f3b48',
    keys: { catch: '跃出水面', call: '下一阵雨', wiggle: '一圈圈涟漪', dash: '小鱼冲刺', hide: '潜下去', swap: '换条小鱼' },
    tip: '小鱼追着鼠标游，点一下就溅水花',
    make: app => new WaterToy(app),
  });

  const NODES = 15, CUT = 4, SLICES = (NODES - 1) * CUT + 1, LEN = 296, HALF = 74, PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
  class Fish {
    constructor(skin, i) { this.skin = skin; this.i = i; this.x = this.y = 0; this.a = rand(TAU); this.v = 0; this.p = new Float32Array(NODES * 2); this.phase = rand(9); this.seed = rand(99); this.deep = 0; this.deepTo = 0; this.z = 0; this.vz = 0; this.size = rand(.82, 1.06); this.state = 'swim'; this.t = 0; this.len = 1; this.boost = 1; this.wake = 0; }
    at(x, y, a) { this.x = x; this.y = y; this.a = a; for (let i = 0; i < NODES; i++) { this.p[i * 2] = x - Math.cos(a) * i * 20; this.p[i * 2 + 1] = y - Math.sin(a) * i * 20; } }
  }

  class WaterToy {
    constructor(app) { this.app = app; this.fx = new FX(); this.pond = new Pond(); this.t = 0; this.rain = 0; this.rings = []; this.paws = new Map(); this.fish = ['sarasa', 'demekin', 'tancho', 'koi', 'sarasa'].map((s, i) => new Fish(s, i)); this.skins = {}; for (const k in SKINS) { const c = document.createElement('canvas'); c.width = 640; c.height = 320; CT.art.fish(c.getContext('2d'), k); this.skins[k] = c; } this.usesGL = true; }
    resize(w, h, u) {
      const first = !this.w; this.w = w; this.h = h; this.u = u; this.S = 1.06 * u; this.pond.size(w, h, u); this.count = clamp(Math.round(w * h / (330000 * u * u)), 2, 5); this.build();
      if (first) { this.fish.forEach((f, i) => f.at(w * (.2 + .15 * i), h * rand(.3, .7), rand(TAU))); this.floats = [{ kind: 'duck', x: w * .72, y: h * .3, r: 64 }, { kind: 'melon', x: w * .24, y: h * .3, r: 62 }, { kind: 'duck', x: w * .84, y: h * .44, r: 36, k: .56 }, { kind: 'leaf', c: '#e2612f', lo: '#b5431b', x: w * .56, y: h * .76, r: 42 }, { kind: 'leaf', c: '#f0a631', lo: '#c27a18', x: w * .84, y: h * .72, r: 42 }].map(f => Object.assign(f, { vx: 0, vy: 0, a: rand(TAU), w: 0, bob: new Spring(0, 240, 9), t: rand(9) })); this.enter(); }
      for (const f of this.floats) { f.x = clamp(f.x, 60, w - 60); f.y = clamp(f.y, 60, h - 60); }
    }
    enter() { this.fx.clear(); this.rain = 0; this.pond.a.fill(0); this.pond.b.fill(0); this.hello = .25; }
    floor(ctx, w, h) {
      const { u } = this, r = seeded(31), g = ctx.createRadialGradient(w * .42, h * .36, 0, w * .5, h * .5, Math.hypot(w, h) * .56); g.addColorStop(0, '#63c6c4'); g.addColorStop(.55, C.water); g.addColorStop(1, '#2b97a4'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      for (let i = 0, n = Math.round(w * h / (15000 * u * u)); i < n; i++) { const x = r() * w, y = r() * h, s = lerp(13, 50, r() ** 2.2) * u, a = r() * TAU, k = r(); oval(ctx, x + s * .12, y + s * .2, s, s * .72, a, 'rgba(18,98,116,.22)'); oval(ctx, x, y, s, s * .72, a, k < .4 ? '#57bdbd' : k < .7 ? '#37a4ad' : k < .9 ? '#7dd0c9' : '#e9dcae'); oval(ctx, x - s * .22, y - s * .2, s * .42, s * .24, a, 'rgba(255,255,255,.2)'); }
    }
    paint(ctx) { this.floor(ctx, this.w, this.h); }
    /* GPU resources; rebuilt after a resize or a lost context. */
    build() {
      const G = this.app.glx; this.g = null; if (!G || !G.ok) return; const { w, h } = this, q = Math.min(1.6, this.app.dpr), c = document.createElement('canvas'); c.width = Math.min(4096, w * q); c.height = Math.min(4096, h * q); const x = c.getContext('2d'); x.scale(c.width / w, c.height / h); this.floor(x, w, h);
      this.old && this.old.forEach(t => G.gl.deleteTexture(t)); this.keep = this.keep && this.keep.gl === G.gl ? this.keep : { gl: G.gl, pond: G.program(VS_POND, FS_POND), fish: G.program(VS_FISH, FS_FISH), light: G.image(causticTile(), { repeat: true }), skins: Object.fromEntries(Object.entries(this.skins).map(([k, v]) => [k, G.image(v)])) };
      this.g = { floor: G.image(c), field: G.field(this.pond.gw, this.pond.gh) }; this.old = [this.g.floor, this.g.field]; this.quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]); this.verts = new Float32Array(SLICES * 2 * 4); const id = []; for (let i = 0; i < SLICES - 1; i++) { const a = i * 2; id.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } this.index = new Uint16Array(id);
    }

    /* ---- splashes ---- */
    splash(x, y, k = 1, sound = true) {
      const { u, pond } = this; pond.poke(x, y, 27 * u * (.7 + k * .4), 5.2 * k); this.fx.drops(x, y, { u, n: Math.round(7 + 9 * k), power: .55 + .5 * k, color: '#f4fffb', onLand: (a, b, s) => { pond.poke(a, b, 9 * u, 1.1); if (chance(.3)) CT.sfx.drop({ at: a / this.w, f: rand(900, 1700), v: .22 }); } });
      this.fx.add({ kind: 'ring', x, y, r0: 10 * u, r1: 62 * u * (.7 + k * .5), flat: 1, width: 10 * u, life: .42, color: '#fbfffc', under: true }); if (sound) { CT.sfx.splash({ at: x / this.w, v: k }); CT.sfx.drop({ at: x / this.w, f: 392 * 2 ** (pick(PENTA) / 12), v: .7 }); }
    }
    paw(p) {
      const { u, S } = this; this.paws.set(p.id, { x: p.x, y: p.y, d: 0 }); let hit = null;
      for (const f of this.floats) { const d = Math.hypot(f.x - p.x, f.y - p.y); if (d < f.r * S * 1.25 + p.r) { hit = f; const a = Math.atan2(f.y - p.y, f.x - p.x) + rand(-.4, .4), v = 520 * u; f.vx += Math.cos(a) * v; f.vy += Math.sin(a) * v; f.w += rand(4, 8) * pick([-1, 1]); f.bob.kick(9); f.open = 1; if (f.kind === 'duck') { CT.sfx.quack({ at: f.x / this.w, k: f.k ? 1.6 : 1 }); this.fx.word(f.x, f.y - 100 * u, f.k ? '叽！' : '嘎！', { size: (f.k ? 44 : 56) * u }); } else CT.sfx.soft(f.x / this.w, .5); break; } }
      let best = null, bd = 1e9; for (const f of this.shoal()) { if (f.state === 'leap') continue; const d = Math.min(Math.hypot(f.p[4] - p.x, f.p[5] - p.y), Math.hypot(f.p[12] - p.x, f.p[13] - p.y)) - p.r; if (d < 74 * S && d < bd) { bd = d; best = f; } }
      this.splash(p.x, p.y, hit ? .6 : 1); if (best && !hit) this.leap(best); else if (!hit && chance(.3)) this.fx.word(p.x + rand(-30, 30) * u, p.y - 96 * u, pick(['啪嗒', '哗啦', '扑通']), { size: 50 * u }); this.fright(p.x, p.y, 1);
    }
    pawMove(p) { const q = this.paws.get(p.id); if (!q) return; const d = Math.hypot(p.x - q.x, p.y - q.y); q.d += d; q.x = p.x; q.y = p.y; this.pond.poke(p.x, p.y, 17 * this.u, clamp(d / (12 * this.u), .1, 1.5)); if (q.d > 105 * this.u) { q.d = 0; this.splash(p.x, p.y, .38); this.fright(p.x, p.y, .5); } }
    pawUp(id) { const q = this.paws.get(id); if (q) this.pond.poke(q.x, q.y, 22 * this.u, -2.2); this.paws.delete(id); }
    shoal() { return this.fish.slice(0, this.count); }
    fright(x, y, k) { for (const f of this.shoal()) { const d = Math.hypot(f.x - x, f.y - y); if (d < 420 * this.u && f.state !== 'leap') { const a = Math.atan2(f.y - y, f.x - x) + rand(-.5, .5), r = 520 * this.u; f.tx = clamp(f.x + Math.cos(a) * r, 80, this.w - 80); f.ty = clamp(f.y + Math.sin(a) * r, 80, this.h - 80); f.boost = 2.6 * k + .6; f.v += 520 * this.u * k; f.t = 0; f.len = rand(.8, 1.5); f.state = 'flee'; } } }
    leap(f) { const { u } = this; f.state = 'leap'; f.t = 0; f.deepTo = 0; f.deep = 0; f.vz = 900; f.v = 420 * u; this.fx.word(f.x + rand(-50, 50) * u, f.y - 130 * u, pick(['扑通！', '跳起来啦', '哗啦！']), { size: 60 * u }); this.fx.burst(f.x, f.y, { u: u * 1.1, r: 90, n: 10, stars: 3, star: '#fff3b8' }); CT.sfx.whoosh(f.x / this.w, .6); this.splash(f.x, f.y, 1.1); }
    act(name) {
      const f = this.fish[0], { u, w, h } = this;
      if (name === 'catch') { if (f.state !== 'leap') this.leap(f); }
      if (name === 'call') { this.rain = 3.4; CT.sfx.rain(3.2); this.fx.word(w * .5, h * .2, '滴答滴答', { size: 60 * u, life: 1.3, rot: 0 }); }
      if (name === 'wiggle') { const x = f.x, y = f.y; for (let i = 0; i < 5; i++) this.rings.push({ x, y, t: i * .24, i }); }
      if (name === 'dash') { f.tx = f.x < w / 2 ? w * .88 : w * .12; f.ty = clamp(f.y + rand(-.3, .3) * h, h * .15, h * .85); f.boost = 4; f.state = 'flee'; f.t = 0; f.len = .95; f.v = 1100 * u; CT.sfx.whoosh(f.x / w, .8); this.splash(f.x, f.y, .5); }
      if (name === 'hide') { f.deepTo = 1; f.hide = 1.7; CT.sfx.drop({ at: f.x / w, f: 240, v: .8 }); this.pond.poke(f.x, f.y, 36 * u, 3.6); for (let i = 0; i < 7; i++) this.fx.add({ kind: 'ring', x: f.x + rand(-40, 40) * u, y: f.y + rand(-40, 40) * u, r0: 2, r1: rand(8, 18) * u, width: 4 * u, life: .6, delay: .2 + i * .11, color: '#f4fffb' }); }
      if (name === 'swap') { const k = Object.keys(SKINS); f.skin = k[(k.indexOf(f.skin) + 1) % k.length]; this.splash(f.x, f.y, .7); CT.sfx.pop(f.x / w, 1.2); this.fx.dust(f.x, f.y, { u, n: 9, color: '#f4fffb', size: 26, spread: 80 }); }
    }
    update(dt) {
      this.t += dt; const { u, w, h, app, pond } = this, human = app.human; if (this.hello > 0 && (this.hello -= dt) <= 0) this.splash(w * .5, h * .5, .9);
      if (this.rain > 0) { this.rain -= dt; const n = dt * 30 * clamp(w * h / (1.4e6 * u * u), .5, 2.4) * smooth(0, .6, this.rain); for (let i = 0; i < n || chance(n - (n | 0) - i); i++) { if (i > n) break; const x = rand(w), y = rand(h); pond.poke(x, y, 9 * u, rand(.8, 1.6)); if (chance(.4)) this.fx.drops(x, y, { u, n: 2, power: .3, color: '#f4fffb' }); if (chance(.22)) CT.sfx.drop({ at: x / w, f: rand(900, 2100), v: .22 }); } }
      for (const r of this.rings) { r.t -= dt; if (r.t <= 0) { pond.poke(r.x, r.y, 24 * u, 6); CT.sfx.drop({ at: r.x / w, f: 392 * 2 ** (PENTA[r.i] / 12), v: .9 }); this.fx.add({ kind: 'ring', x: r.x, y: r.y, r0: 8 * u, r1: 50 * u, width: 6 * u, life: .4, color: '#fbfffc', under: true }); } } this.rings = this.rings.filter(r => r.t > 0);
      /* the pointer trails on the surface like a fingertip */
      if (human) { const m = app.mouse, d = Math.hypot(m.x - (this.mx ?? m.x), m.y - (this.my ?? m.y)); if (d > 1) pond.poke(m.x, m.y, 13 * u, clamp(d / (24 * u), .05, .6)); this.mx = m.x; this.my = m.y; } else this.mx = undefined;
      this.shoal().forEach((f, i) => this.swim(f, dt, human && i === 0)); pond.step(dt); for (const f of this.floats) this.float(f, dt); this.fx.update(dt);
    }
    swim(f, dt, lead) {
      const { u, w, h, app, pond, S } = this; f.t += dt; f.hide = Math.max(0, (f.hide || 0) - dt); if (!f.hide && f.state !== 'flee') f.deepTo = lead ? 0 : smooth(-.2, .8, noise(this.t * .16, f.seed)) * .5; f.deep = damp(f.deep, f.deepTo, 4, dt);
      let tx = f.tx ?? w / 2, ty = f.ty ?? h / 2, sp = 105 * f.boost, d;
      if (f.state === 'leap') { f.vz -= 2500 * dt; f.z += f.vz * dt; if (f.z <= 0 && f.t > .1) { f.z = 0; f.state = 'flee'; f.t = 0; f.len = 1.1; f.boost = 3; this.aim(f); this.splash(f.x, f.y, 1.3); } f.v = 430 * u; }
      else {
        if (lead && f.state !== 'flee') { tx = app.mouse.x; ty = app.mouse.y; d = Math.hypot(tx - f.x, ty - f.y) / u; if (d < 70) { const a = this.t * 1.4; tx += Math.cos(a) * 90 * u; ty += Math.sin(a) * 90 * u; } sp = clamp(d * 3.1, 95, 1250); }
        else if (f.state === 'flee' ? f.t > f.len : f.t > f.len || Math.hypot(tx - f.x, ty - f.y) < 80 * u) { f.state = 'swim'; this.aim(f); f.boost = rand(.8, 1.5); f.t = 0; f.len = rand(2.5, 6); }
        const a = Math.atan2(ty - f.y, tx - f.x) + noise(this.t * .8, f.seed) * .5, turn = lerp(2.1, 7.5, clamp(sp / 900)); f.a = dampAngle(f.a, a, turn, dt); f.v = damp(f.v, sp * u, f.v > sp * u ? 1.7 : 4.5, dt);
      }
      f.x += Math.cos(f.a) * f.v * dt; f.y += Math.sin(f.a) * f.v * dt; const q = f.v / u; f.phase += dt * (2.6 + q * .021); const amp = clamp(.13 + q * .00042, 0, .5), seg = LEN * S * f.size / (NODES - 1), p = f.p, ha = f.a + Math.sin(f.phase) * amp * .55;
      p[0] = f.x + Math.cos(f.a) * seg * 4; p[1] = f.y + Math.sin(f.a) * seg * 4; let last = ha;
      for (let i = 1; i < NODES; i++) {
        const j = i * 2, limit = i < 6 ? .15 : .21, wave = Math.sin(f.phase - i * .52) * amp * (i / NODES) ** 1.4 * .5; let c = i === 1 ? ha : Math.atan2(p[j - 1] - p[j + 1], p[j - 2] - p[j]);
        c = last + clamp(wrapAngle(c - last), -limit, limit); const e = c + wave * clamp(dt * 60, 0, 1) * .34; last = c; p[j] = p[j - 2] - Math.cos(e) * seg; p[j + 1] = p[j - 1] - Math.sin(e) * seg;
      }
      f.wake += q * dt; if (f.wake > 62 && f.deep < .4 && !f.z) { f.wake = 0; pond.poke(p[0], p[1], 11 * u, clamp(q / 1700, .04, .6)); }
    }
    aim(f) { const { w, h, u } = this; if (this.last && this.t - this.last.t < 14 && this.t - this.last.t > 2 && chance(.5)) { f.tx = clamp(this.last.x + rand(-170, 170) * u, 90, w - 90); f.ty = clamp(this.last.y + rand(-170, 170) * u, 90, h - 90); } else { f.tx = rand(.08, .92) * w; f.ty = rand(.12, .88) * h; } }
    float(f, dt) {
      const { u, w, h, S, pond } = this, [gx, gy] = pond.slope(f.x, f.y), r = f.r * S; f.t += dt; f.vx += (-gx * 1900 * u + noise(this.t * .12, f.r + f.t * .01) * 26 * u) * dt; f.vy += (-gy * 1900 * u + noise(this.t * .12, f.r + 40) * 26 * u) * dt; f.w += (gx - gy) * 12 * dt; const d = Math.exp(-1.25 * dt); f.vx *= d; f.vy *= d; f.w *= Math.exp(-1.5 * dt); f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.w * dt + noise(this.t * .2, f.r * 3) * .1 * dt;
      if (f.x < r && f.vx < 0 || f.x > w - r && f.vx > 0) { f.vx *= -.7; f.w += rand(-2, 2); } if (f.y < r && f.vy < 0 || f.y > h - r && f.vy > 0) { f.vy *= -.7; f.w += rand(-2, 2); } f.x = clamp(f.x, r * .6, w - r * .6); f.y = clamp(f.y, r * .6, h - r * .6);
      for (const o of this.floats) { if (o === f) continue; const dx = f.x - o.x, dy = f.y - o.y, e = Math.hypot(dx, dy) || 1, m = (f.r + o.r) * S * .82; if (e < m) { const k = (m - e) * 5; f.vx += dx / e * k; f.vy += dy / e * k; } } f.open = Math.max(0, (f.open || 0) - dt * 2.6); f.bob.step(dt); if (Math.hypot(f.vx, f.vy) > 190 * u && chance(dt * 16)) pond.poke(f.x, f.y, r * .5, .5);
    }
    draw(ctx) {
      const { u, S } = this; if (this.app.glx && this.app.glx.ok) { if (!this.g) this.build(); this.drawGL(); } else { this.shoal().forEach(f => this.fish2d(ctx, f)); } this.fx.draw(ctx, true);
      for (const f of this.floats) { const k = S * (f.k || 1) * (1 + clamp(f.bob.x, -.5, .5) * .16), shape = () => (f.kind === 'duck' ? CT.art.duck(ctx, (f.t % 4) < .12 ? .1 : 1, f.open || 0) : f.kind === 'melon' ? melon(ctx) : maple(ctx, f.c, f.lo)); const rx = f.kind === 'leaf' ? 34 : f.kind === 'duck' ? 70 : 62, ry = f.kind === 'leaf' ? 30 : f.kind === 'duck' ? 48 : 62; ctx.save(); ctx.translate(f.x + 12 * u, f.y + 17 * u); ctx.rotate(f.a); ctx.scale(k, k); oval(ctx, f.kind === 'duck' ? -4 : 0, 0, rx, ry, 0, 'rgba(12,84,102,.26)'); ctx.restore(); ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.scale(k, k); shape(); ctx.restore(); }
      this.fx.draw(ctx);
    }
    /* The spine is smoothed into a curve (a cubic B-spline) and cut into fine slices, so a hard turn bends the body and never folds it. */
    strip(f, ox, oy, k, bend) {
      const { u, S, pond } = this, p = f.p, v = this.verts, H = HALF * S * f.size * k, mx = p[8], my = p[9], n = NODES - 1, at = (i, c) => (i < 0 ? 2 * p[c] - p[2 + c] : i > n ? 2 * p[n * 2 + c] - p[n * 2 - 2 + c] : p[i * 2 + c]);
      for (let r = 0; r < SLICES; r++) {
        const i = Math.min(n - 1, r / CUT | 0), t = r / CUT - i, q = 1 - t, t2 = t * t, t3 = t2 * t, b = [q * q * q / 6, (3 * t3 - 6 * t2 + 4) / 6, (3 * t2 + 3 * t + 1 - 3 * t3) / 6, t3 / 6], g = [-q * q / 2, (3 * t2 - 4 * t) / 2, (2 * t + 1 - 3 * t2) / 2, t2 / 2]; let cx = 0, cy = 0, dx = 0, dy = 0;
        for (let e = 0; e < 4; e++) { const x = at(i - 1 + e, 0), y = at(i - 1 + e, 1); cx += b[e] * x; cy += b[e] * y; dx += g[e] * x; dy += g[e] * y; }
        const d = Math.hypot(dx, dy) || 1, x = mx + (cx - mx) * k + ox, y = my + (cy - my) * k + oy;
        for (const s of [0, 1]) { const h = s ? -H : H, j = (r * 2 + s) * 4; let X = x - dy / d * h, Y = y + dx / d * h; if (bend) { const [gx, gy] = pond.lean(X, Y), e = 74 * u / (1 + 4 * Math.hypot(gx, gy)); X -= gx * e; Y -= gy * e; } v[j] = X; v[j + 1] = Y; v[j + 2] = r / (SLICES - 1); v[j + 3] = s; }
      }
      return v;
    }
    drawGL() {
      const { app, pond, w, h, u, g, keep } = this, G = app.glx, gl = G.gl; G.begin(app.gl.width, app.gl.height); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.field); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, pond.gw, pond.gh, gl.RED, gl.FLOAT, pond.a); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const common = P => { gl.useProgram(P.p); G.bind(0, g.field, P.u.H); gl.uniform2f(P.u.G, pond.gw, pond.gh); gl.uniform1f(P.u.T, this.t % 3600); gl.uniform1f(P.u.K, u); gl.uniform2f(P.u.R, w, h); };
      common(keep.pond); G.bind(1, g.floor, keep.pond.u.F); G.bind(2, keep.light, keep.pond.u.L); G.mesh(keep.pond, this.quad, [['p', 2]]); common(keep.fish); const list = this.shoal().slice().sort((a, b) => b.deep - a.deep || a.z - b.z), U = keep.fish.u, lay = [['p', 2], ['t', 2]];
      for (const f of list) { G.bind(1, keep.skins[f.skin], U.S); gl.uniform4f(U.M, .05, .3, .38, .26 * (1 - f.deep * .5)); const o = (22 * (1 - f.deep * .6) + f.z * .16) * u; G.mesh(keep.fish, this.strip(f, o * .7, o, 1, false), lay, this.index); }
      gl.uniform4f(U.M, 0, 0, 0, 0); for (const f of list) { G.bind(1, keep.skins[f.skin], U.S); gl.uniform1f(U.D, f.z > 4 ? -1 : f.deep); G.mesh(keep.fish, this.strip(f, 0, -f.z * u * .9, 1 + f.z * .0016 - f.deep * .12, !f.z), lay, this.index); }
    }
    fish2d(ctx, f) { const img = this.skins[f.skin], H = HALF * this.S * f.size, p = f.p, n = NODES - 1; ctx.globalAlpha = 1 - f.deep * .6; for (let i = n - 1; i >= 0; i--) { const j = i * 2, d = Math.hypot(p[j] - p[j + 2], p[j + 1] - p[j + 3]); ctx.save(); ctx.translate(p[j], p[j + 1] - f.z * this.u); ctx.rotate(Math.atan2(p[j + 3] - p[j + 1], p[j + 2] - p[j])); ctx.drawImage(img, 640 * i / n, 0, 640 / n, 320, 0, -H, d + 1, H * 2); ctx.restore(); } ctx.globalAlpha = 1; }
  }
}

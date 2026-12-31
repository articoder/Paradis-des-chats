/* The page around the toys: input from paws, mouse and keyboard, scene changes, menu,
   help, sound switches and the frame loop. */
{
  const { clamp, damp, Spring } = CT, $ = id => document.getElementById(id), root = document.documentElement;
  const KEYS = { Space: 'catch', KeyA: 'call', KeyS: 'wiggle', KeyD: 'dash', KeyF: 'hide', KeyW: 'swap', KeyE: 'sky' };
  const CAP = { Space: '空格', KeyA: 'A', KeyS: 'S', KeyD: 'D', KeyF: 'F', KeyW: 'W', KeyE: 'E' };
  /* in the yard: nearer, farther, back to the first view, and to the four sides */
  const LENS = { Equal: 'in', NumpadAdd: 'in', Minus: 'out', NumpadSubtract: 'out', Digit0: 'home', Numpad0: 'home', ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
  const store = { get(k, d) { try { return localStorage.getItem('cat-toys.' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('cat-toys.' + k, v); } catch { /* private window */ } } };
  const svg = (paths, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths.split('|').map(d => `<path d="${d}"/>`).join('')}${extra}</svg>`, SLASH = '<path class="slash" d="M4 4l16 16"/>';
  const ICON = {
    home: svg('M4 11.5 12 4.5l8 7|M6.5 10v9.5h11V10|M10.3 19.5v-5h3.4v5'), swap: svg('M4 8.5h14l-3.4-3.6|M20 15.5H6l3.4 3.6'), sky: svg('M7.4 18.5a3.9 3.9 0 0 1 .3-7.8 5.2 5.2 0 0 1 10 1.3 3.3 3.3 0 0 1-.2 6.5z|M8.2 7.6a3.4 3.4 0 0 1 5-1.3M9.9 2.6v1M4.9 4.6l.7.7M3.6 9.4h1'), keys: svg('M5 6.5h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z|M7 10.4h.01M10.3 10.4h.01M13.7 10.4h.01M17 10.4h.01M8.6 14h6.8'),
    music: svg('M9 17.5V6.2l10-2v11.3|M9 17.5a2.6 2.3 0 1 1-5.2 0 2.6 2.3 0 0 1 5.2 0z|M19 15.5a2.6 2.3 0 1 1-5.2 0 2.6 2.3 0 0 1 5.2 0z', SLASH), sound: svg('M4 9.8v4.4h3.4l4.6 3.9V5.9L7.4 9.8z|M15.4 9.4a3.7 3.7 0 0 1 0 5.2|M18 6.9a7.2 7.2 0 0 1 0 10.2', SLASH), in: svg('M12 5.5v13|M5.5 12h13'), out: svg('M5.5 12h13'), full: svg('M4 9V4h5|M15 4h5v5|M20 15v5h-5|M9 20H4v-5'), lock: svg('M7.4 10.8h9.2a1.6 1.6 0 0 1 1.6 1.6v5.8a1.6 1.6 0 0 1-1.6 1.6H7.4a1.6 1.6 0 0 1-1.6-1.6v-5.8a1.6 1.6 0 0 1 1.6-1.6z|M8.6 10.8V8a3.4 3.4 0 0 1 6.8 0v2.8|M12 14.2v2.2', SLASH), help: svg('M9 9.3a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.1-1.5 2.2|M12 17.6h.01'),
  };

  class App {
    constructor() {
      this.bg = $('bg'); this.gl = $('gl'); this.fg = $('fg'); this.stage = $('stage'); this.cb = this.bg.getContext('2d'); this.cf = this.fg.getContext('2d'); this.glx = new CT.GL(this.gl);
      this.time = 0; this.rest = 0; this.mouse = { x: 0, y: 0, last: -99, inside: false }; this.touches = new Map(); this.jolt = new Spring(0, 900, 22); this.scale = 1; this.hold = 12; this.raised = -99; this.even = 0; this.beat = 1000 / 60; this.slow = false; this.room = true; this.toy = null; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.pinned = false;
      CT.audio.musicOn = store.get('music', '1') === '1'; CT.audio.fxOn = store.get('sound', '1') === '1'; this.home = new CT.Home(this, $('home')); this.tapped = -9e9; this.bolt = new CT.Lock(this, store); this.furnish(); this.setMode(matchMedia('(hover: hover) and (pointer: fine)').matches ? 'mouse' : 'touch'); this.listen(); this.resize();
      /* The round typeface comes from another server, and the page never waits for that one: its sheet is fetched as if it were for printing only (index.html), and put to use here as soon as it has come. Then what is written on the wall and on the cloths is written once more. */
      const sheet = $('font'), round = () => { sheet.media = 'all'; if (document.fonts && document.fonts.load) Promise.all(['500', '800'].map(w => document.fonts.load(`${w} 40px "Chiron GoRound TC"`, '妹宝小乐园'))).then(f => { if (f.flat().length) this.home.refresh(); }).catch(() => {}); }; if (sheet.sheet) round(); else sheet.addEventListener('load', round);
      const id = location.hash.slice(1), i = CT.toys.findIndex(t => t.id === id); if (i >= 0 && this.can(i)) { this.room = false; this.mount(i); }
    }
    get human() { return this.mode === 'mouse' && this.mouse.inside && this.time - this.mouse.last < 5; }
    get busy() { return !!this.home.moving; }
    /* the yard needs WebGL 2 */
    can(i) { return !(CT.toys[i].scene && this.home.flat); }
    shake(n) { if (!this.calm) this.jolt.kick(n * 60); }

    /* ---- furniture ---- */
    furnish() {
      $('seal').innerHTML = `<svg viewBox="0 0 58 58" aria-hidden="true"><rect x="4" y="4" width="50" height="50" rx="12" fill="${CT.RED}"/><g transform="translate(29 30) scale(17.5)" fill="${CT.PAPER}" id="paw"></g><rect class="ring" x="9" y="9" width="40" height="40" rx="8" pathLength="100"/></svg>`;
      $('paw').innerHTML = '<ellipse cx="-.66" cy="-.18" rx=".2" ry=".28" transform="rotate(-26 -.66 -.18)"/><ellipse cx="-.25" cy="-.62" rx=".21" ry=".3" transform="rotate(-7 -.25 -.62)"/><ellipse cx=".25" cy="-.62" rx=".21" ry=".3" transform="rotate(7 .25 -.62)"/><ellipse cx=".66" cy="-.18" rx=".2" ry=".28" transform="rotate(26 .66 -.18)"/><path d="M0-.2C.3-.2.36.08.52.26.7.5.5.78.24.7.1.66-.1.66-.24.7-.5.78-.7.5-.52.26-.36.08-.3-.2 0-.2z"/>';
      const add = (id, text, run, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = ICON[id] + `<span>${text}</span>`; b.onclick = () => { this.openTray(true); run(); b.blur(); }; $('tray').append(b); return b; };
      add('home', '首页', () => this.goHome(), 'toy-only'); this.bSwap = add('swap', '换一种', () => this.act('swap'), 'toy-only'); this.bSky = add('sky', '换天气', () => this.act('sky'), 'toy-only'); add('keys', '按键', () => this.toggleLegend(), 'toy-only mouse-only'); this.bMusic = add('music', '音乐', () => this.toggle('music')); this.bSound = add('sound', '音效', () => this.toggle('sound')); this.bFull = add('full', '全屏', () => this.full()); this.bLock = add('lock', '妹宝锁', () => { if (this.bolt.on) this.bolt.hint('要关掉：按住“妹宝锁”，沿木槽拉到小门', 3600, 0); else this.flipLock(); }, 'touch-only home-only'); add('help', '帮助', () => this.showHelp());
      if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) this.bFull.hidden = true; if (this.bFull.hidden) this.bFull.style.display = 'none'; this.marks();
      CT.toys.forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', t.name); b.onclick = e => this.open(i, e.detail ? { x: e.clientX, y: e.clientY } : null); b.onfocus = () => { if (b.matches(':focus-visible')) this.home.over = i; }; b.onblur = () => { this.home.over = -1; }; $('cloths').append(b); });
      const L = $('legend'); for (const code in KEYS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.code = code; b.innerHTML = `<kbd>${CAP[code]}</kbd><span></span>`; b.onclick = () => { this.act(KEYS[code]); this.showLegend(8); b.blur(); }; L.append(b); }
      for (const [id, text, icon] of [['in', '放大', 'in'], ['out', '缩小', 'out'], ['home', '回到原来的画面', 'home']]) { const b = document.createElement('button'); b.type = 'button'; b.title = text; b.setAttribute('aria-label', text); b.innerHTML = ICON[icon]; b.onclick = () => { this.toy?.lens?.(id, true); b.blur(); }; $('lens').append(b); }
      for (const [k, t, run] of [['1–8', '换玩具', () => this.next()], ['Esc', '回首页', () => this.goHome()]]) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<kbd>${k}</kbd><span>${t}</span>`; b.onclick = () => { run(); b.blur(); }; L.append(b); }
      for (const [k, t] of [['空格', '被抓到'], ['A', '叫一声'], ['S', '抖一抖'], ['D', '突然跑开'], ['F', '躲起来'], ['W', '换一种样子'], ['E', '换后院的天气'], ['+ −', '后院放大缩小'], ['0', '后院回到原样'], ['1–7', '换玩具'], ['8', '去后院'], ['Esc', '回首页'], ['M', '音乐开关'], ['N', '音效开关'], ['H', '显示按键']]) { const d = document.createElement('div'); d.innerHTML = `<dt><kbd>${k}</kbd></dt><dd>${t}</dd>`; $('keys').append(d); }
    }
    marks() { const A = CT.audio; for (const [b, on, t] of [[this.bMusic, A.musicOn, '音乐'], [this.bSound, A.fxOn, '音效'], [this.bLock, this.bolt.set, '妹宝锁']]) { b.classList.toggle('off', !on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', t + (on ? '：开' : '：关')); } }
    toggle(what) { const A = CT.audio, m = what === 'music', on = !(m ? A.musicOn : A.fxOn); m ? A.setMusic(on) : A.setFx(on); store.set(what, on ? '1' : '0'); this.marks(); this.say((m ? '音乐' : '音效') + (on ? '开了' : '关了'), 1400); }
    flipLock() { this.bolt.turn(!this.bolt.set); this.marks(); this.say(this.bolt.set ? '妹宝锁开了。要出来：' + CT.lockHow : '妹宝锁关了，按住右上角猫爪 1 秒就打开菜单', 3600); }
    hush() { $('toast').classList.remove('show'); }
    say(text, ms = 2600) { const t = $('toast'); t.textContent = text; t.style.top = this.bolt?.under || ''; t.classList.add('show'); clearTimeout(this.sayT); this.sayT = setTimeout(() => t.classList.remove('show'), ms); }
    setMode(m) { if (this.mode === m) return; this.mode = m; document.body.classList.toggle('touch', m === 'touch'); $('hint').textContent = this.home.flat ? '点一块手巾，交给猫' : '点手巾选玩具，点小窗去后院' + (m !== 'touch' ? '，也可以按 1 到 8' : navigator.standalone === false ? '。给猫玩，请从主屏幕打开，做法见“帮助”' : ''); if (m === 'touch') setTimeout(() => this.bolt.fetch(), 1200); if (m === 'mouse' && this.toy && !this.room) this.showLegend(8); }
    openTray(on) { const t = $('tray'); clearTimeout(this.trayT); t.classList.toggle('open', on); $('seal').setAttribute('aria-expanded', on); if (on) { $('toast').classList.remove('show'); this.trayT = setTimeout(() => this.openTray(false), 6000); } }
    showLegend(s) { const L = $('legend'); L.classList.add('show'); clearTimeout(this.legendT); if (!this.pinned) this.legendT = setTimeout(() => L.classList.remove('show'), s * 1000); }
    toggleLegend() { const L = $('legend'), on = !(this.pinned && L.classList.contains('show')); this.pinned = on; on ? this.showLegend(0) : L.classList.remove('show'); }
    showHelp() { const d = $('help'); if (!d.open) d.showModal(); d.scrollTop = 0; }
    async full() {
      const d = document; try { if (d.fullscreenElement || d.webkitFullscreenElement) await (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { await (root.requestFullscreen || root.webkitRequestFullscreen).call(root); /* on an iPad Safari itself closes it as soon as somebody strokes downwards */ if (this.mode === 'touch' && navigator.standalone === false) this.say('猫往下一划，全屏就关了。给猫玩，请从主屏幕打开，做法见“帮助”', 5600); if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(() => {}); } } catch { this.say('这里不能全屏，可以把网页单独打开再试'); }
    }
    async awake() { try { if (navigator.wakeLock && !this.lock) { this.lock = await navigator.wakeLock.request('screen'); this.lock.addEventListener('release', () => { this.lock = null; }); } } catch { this.lock = null; } }

    /* ---- scenes ---- */
    mount(i) {
      this.toy?.leave?.(); const def = CT.toys[i]; this.index = i; CT.yardAway(); this.toy = def.make(this); this.lay(); this.toy.enter(); if (def.scene) this.picture(); this.swapped = this.time; this.settle = this.time; this.slow = false; document.body.dataset.scene = def.id; document.body.style.background = def.ground; document.querySelector('meta[name=theme-color]').content = def.ground; CT.audio.start(def.id); this.touches.clear(); [...$('legend').children].forEach(b => { const name = KEYS[b.dataset.code]; if (!name) return; b.style.display = def.keys[name] ? '' : 'none'; b.lastChild.textContent = def.keys[name] || ''; }); this.bSky.style.display = def.keys.sky ? '' : 'none'; this.bSwap.lastChild.textContent = def.scene ? def.keys.swap : '换一种'; this.hash('#' + def.id); this.gl.style.visibility = def.gl ? 'visible' : 'hidden';
    }
    hash(h) { try { history.replaceState(history.state, '', h || location.pathname + location.search); } catch { /* embedded page */ } }
    arrived() { document.body.classList.remove('busy'); const def = CT.toys[this.index]; this.settle = this.time; if (this.mode === 'mouse') { this.say(def.tip, 4200); this.showLegend(9); } else if (def.tipTouch || !this.bolt.on) this.say(def.tipTouch || '交给猫吧，按住右上角 1 秒打开菜单', 3600); else this.say('交给猫吧。要出来：' + CT.lockHow, 5000); }
    open(i, at) {
      if (!CT.toys[i] || this.busy || (this.toy && !this.room && this.index === i)) return; if (!this.can(i)) { this.say('这台设备画不出后院', 2200); return; }
      /* the pictures of the yard are still on their way: the window opens by itself as soon as they are here */
      if (this.room && CT.toys[i].scene && !CT.yardHere()) { this.wish = i; this.say('后院的画还在路上，画到了就开窗', 4200); return; } this.wish = null;
      document.activeElement?.blur?.(); document.body.classList.add('busy'); this.openTray(false); const covered = () => { this.room = false; this.mount(i); }, done = () => this.arrived();
      if (this.calm) { covered(); done(); } else if (this.room) this.home.open(i, at, covered, done); else this.home.swap(i, covered, done);
    }
    next() { const n = CT.toys.length; let i = (this.index + 1) % n; if (!this.can(i)) i = (i + 1) % n; this.open(i); }
    /* `way`: from the cloths in the cats' room, straight to those on the pole here */
    goHome(way) {
      if (this.busy || this.room) return; document.body.classList.add('busy'); this.openTray(false); $('toast').classList.remove('show'); const covered = () => { this.room = true; this.home.fresh = true; this.toy?.leave?.(); this.toy = null; document.body.dataset.scene = 'home'; document.body.style.background = ''; document.querySelector('meta[name=theme-color]').content = '#f8f6f0'; CT.audio.start('home'); this.hash(''); this.bolt.free(); this.gl.style.visibility = 'hidden'; }, done = () => { document.body.classList.remove('busy'); this.settle = this.time; };
      if (this.calm) { covered(); done(); } else if (way) { this.settle = this.time; this.home.near(this.index, way, covered, done); } else this.home.close(this.index, covered, done);
    }
    act(name) { if (!this.toy || this.room || this.busy || !CT.toys[this.index].keys[name]) return; this.swapped = this.time; this.toy.act(name); const b = $('legend').querySelector(`[data-code="${Object.keys(KEYS).find(k => KEYS[k] === name)}"]`); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 160); }

    /* ---- input ---- */
    listen() {
      const A = CT.audio, wake = () => { A.unlock(); this.awake(); }, own = e => e.target.closest && e.target.closest('.ui, dialog'), here = () => { this.rest = 0; };
      for (const t of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart']) addEventListener(t, here, { passive: true, capture: true });
      for (const t of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, wake, { passive: true });
      addEventListener('pointerdown', e => {
        this.setMode(e.pointerType === 'mouse' ? 'mouse' : 'touch'); const x = e.clientX, y = e.clientY; if (this.room) { this.touches.set(e.pointerId, { x, y }); if (!own(e) && this.home.onCat(x, y)) this.home.pet(); return; } if (own(e) || this.busy || !this.toy || e.button > 0) return;
        const u = this.u, r = e.pointerType === 'mouse' ? 20 * u : clamp(Math.max(e.width || 0, e.height || 0) / 2, 22, 58); this.touches.set(e.pointerId, { x, y }); if (e.pointerType === 'mouse') Object.assign(this.mouse, { x, y, last: this.time, inside: true }); this.toy.last = { x, y, t: this.toy.t }; this.toy.paw({ x, y, r, id: e.pointerId, kind: e.pointerType });
      });
      addEventListener('pointermove', e => {
        const x = e.clientX, y = e.clientY, mouse = e.pointerType === 'mouse', q = this.touches.get(e.pointerId); if (mouse && (e.movementX || e.movementY || x !== this.mouse.x || y !== this.mouse.y)) this.setMode('mouse');
        if (this.room) { const from = mouse ? this.mouse : q; if (from && (mouse ? this.mouse.inside : true)) this.home.move(x, y, x - from.x, y - from.y); this.home.over = mouse ? this.home.hit(x, y) : -1; } else if (q && this.toy && !this.busy) this.toy.pawMove({ id: e.pointerId, x, y }); if (q) { q.x = x; q.y = y; } if (mouse) { const inside = !own(e); if (x !== this.mouse.x || y !== this.mouse.y || !inside) Object.assign(this.mouse, { x, y, last: inside ? this.time : -99, inside: inside || this.room }); }
      });
      const up = e => { if (this.touches.delete(e.pointerId) && this.toy && !this.room) this.toy.pawUp(e.pointerId); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); root.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { this.mouse.inside = false; this.home.over = -1; } });
      /* a paw must not scroll, zoom, select or call up menus */
      const stop = e => { if (e.cancelable && !(e.target.closest && e.target.closest('dialog'))) e.preventDefault(); }; for (const t of ['touchmove', 'gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart', 'dragstart', 'wheel']) document.addEventListener(t, stop, { passive: false }); this.stage.addEventListener('touchstart', e => { if (!this.room) e.preventDefault(); }, { passive: false });
      /* the wheel, and two fingers on a trackpad: whoever draws them apart sends a wheel with ctrl */
      document.addEventListener('wheel', e => { const { toy } = this; if (this.room || this.busy || !toy || !toy.wheel || own(e)) return; const m = [1, 33, 400][e.deltaMode] || 1, dy = e.deltaY * m, dx = e.deltaX * m; if (e.ctrlKey) toy.wheel({ x: e.clientX, y: e.clientY, zoom: Math.exp(-clamp(dy, -40, 40) * .012) }); else if (Math.abs(dx) > Math.abs(dy)) toy.wheel({ x: e.clientX, y: e.clientY, dx, dy }); else { /* one notch of a mouse on a Mac is a very small and crooked number */ const n = Math.abs(dy) >= 4 && Math.abs(dy) < 60 && dy % 1 ? 4 : 1; toy.wheel({ x: e.clientX, y: e.clientY, zoom: Math.exp(-clamp(dy * n, -140, 140) * .0024) }); } }, { passive: true });
      /* Safari tells it in its own way */
      let spread = 1; document.addEventListener('gesturestart', () => { spread = 1; }); document.addEventListener('gesturechange', e => { const { toy } = this; if (this.room || this.busy || !toy || !toy.wheel || this.touches.size) return; toy.wheel({ x: e.clientX, y: e.clientY, zoom: e.scale / spread }); spread = e.scale; });
      /* the corner needs a plain click by mouse; by touch the groove of the lock (lock.js), or a press of one second when the lock is off */
      const seal = $('seal'); let hold = 0; const end = tell => { if (!hold) return; clearTimeout(hold); hold = 0; seal.classList.remove('hold'); if (tell) this.say('按住 1 秒打开菜单', 1800); };
      seal.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; this.tapped = performance.now(); if ($('tray').classList.contains('open')) { this.openTray(false); return; } seal.classList.add('hold'); clearTimeout(hold); hold = setTimeout(() => { end(false); this.openTray(true); }, 920); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) seal.addEventListener(t, e => { if (e.pointerType !== 'mouse') this.tapped = performance.now(); end(t === 'pointerup'); }); seal.addEventListener('click', () => { if (performance.now() - this.tapped < 1600) return; this.openTray(!$('tray').classList.contains('open')); seal.blur(); });
      $('tray').addEventListener('pointermove', () => { if (!this.room) this.openTray(true); }); $('help').addEventListener('click', e => { if (e.target === $('help')) { const b = $('help').getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) $('help').close(); } });
      addEventListener('keydown', e => {
        if (e.metaKey || e.ctrlKey || e.altKey || $('help').open) return; const c = e.code, on = document.activeElement, control = on && on.closest && on.closest('.ui') && on.tagName === 'BUTTON', n = /^(?:Digit|Numpad)([1-8])$/.exec(c);
        /* a cat walks over keyboards as well: while the page is played by touch, no key leads away */ if ((n || c === 'Escape') && !this.room && this.bolt.on) { this.bolt.hint(); return; }
        if (n) { if (!e.repeat) this.open(n[1] - 1); return; } if (c === 'KeyM') { if (!e.repeat) this.toggle('music'); return; } if (c === 'KeyN') { if (!e.repeat) this.toggle('sound'); return; } if (c === 'Escape') { if (this.room) { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } else this.goHome(); return; }
        if (this.room || !this.toy) return; if (this.mode !== 'mouse' && !this.bolt.on) this.setMode('mouse'); if (c === 'KeyH') { this.toggleLegend(); return; } if (LENS[c] && this.toy.lens && !this.busy) { e.preventDefault(); this.toy.lens(LENS[c]); return; } if (KEYS[c]) { if (c === 'Space' && control) return; e.preventDefault(); if (!e.repeat) this.act(KEYS[c]); }
      });
      let queued = 0; addEventListener('resize', () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(() => this.resize()); }); addEventListener('hashchange', () => { const i = CT.toys.findIndex(t => t.id === location.hash.slice(1)); if (i >= 0) this.open(i); });
      document.addEventListener('visibilitychange', () => { const h = document.hidden; A.sleep(h); this.mouse.inside = false; this.touches.clear(); if (!h) { this.last = performance.now(); if (A.engine) this.awake(); } });
      for (const [c, back] of [[this.gl, () => { this.glx = new CT.GL(this.gl); if (this.toy && CT.toys[this.index].gl) this.mount(this.index); }], [$('home'), () => { this.home.setup(); this.home.tex = []; this.home.wallT = this.home.catT = null; this.home.ready = false; }]]) { c.addEventListener('webglcontextlost', e => e.preventDefault()); c.addEventListener('webglcontextrestored', back); }
    }

    /* ---- size and speed ---- */
    lay() { const { w, h, dpr } = this; for (const c of [this.bg, this.gl, this.fg]) { const a = Math.round(w * dpr), b = Math.round(h * dpr); if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } } if (!this.toy) return; this.toy.resize(w, h, this.u); this.cb.setTransform(dpr, 0, 0, dpr, 0, 0); this.toy.paint(this.cb); }
    resize() {
      const w = innerWidth, h = innerHeight; if (!w || !h) return; this.w = w; this.h = h; this.dpr = Math.max(.75, Math.min(devicePixelRatio || 1, 2, Math.sqrt(9.4e6 / (w * h))) * this.scale); this.u = clamp(Math.min(w * .75, h) / 1000, .42, 1.5); this.home.resize(w, h, this.u); this.lay(); [...$('cloths').children].forEach((b, i) => { const r = this.home.rects[i]; b.style.cssText = !r ? 'display:none' : `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`; });
    }
    /* That pictures come evenly matters more than how many there are: somebody who walks across the room falters when one picture stays twice as long as the next. `beat` is the time between two refreshes of the screen. A fast screen begins with
       a picture for each of them; when now and then one is late, it is `slow` from then on: every second refresh gets one, or whatever comes nearest to sixty a second, and each picture has more time. Where pictures are still often late, fewer points are drawn.
       When all has gone evenly for a while and nobody is touching anything, they come back one step at a time, the first after a while and the others soon after it; a step that proves too much is tried again only after twice as long.
       How many refreshes that are is worked out anew each time and never kept: `beat` may be wrong for a moment. */
    get every() { return this.slow ? Math.max(1, Math.round(1000 / 60 / this.beat)) : 1; }
    pace(ms) {
      const { beat, every } = this; if (this.time - (this.settle || 0) < 2 || ms > 200) { this.late = 0; this.even = this.time; return; } this.late = damp(this.late || 0, /* it came after its refresh, or the one before was not ready for its own */ ms > beat * (every + .5) || this.spent > beat * every ? 1 : 0, .8, ms / 1000); if (this.late > .05) this.even = this.time;
      if (this.scale < 1 && this.rest > 1 && this.time - this.even > (this.hold <= 12 && this.time - this.raised < 20 ? 4 : this.hold)) { this.scale = this.scale > .8 ? 1 : this.scale / .82; this.raised = this.settle = this.even = this.time; this.resize(); return; }
      const spare = !this.slow && beat < 12; if (this.late < (spare ? .06 : .4)) return;
      if (spare) this.slow = true; else if (this.dpr * .82 > .7) { if (this.time - this.raised < 15) this.hold = Math.min(this.hold * 2, 900); this.scale *= .82; this.resize(); } this.settle = this.time; this.late = 0;
    }
    picture() { const c = this.cf; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.w, this.h); this.toy.draw(c); }
    step(dt) {
      this.time += dt; this.rest += dt; const { home } = this; this.bolt.step(dt); /* the yard has to know where one is before it paints itself */ if (home.moving?.way) home.nearer(home.moving, dt); const { toy } = this;
      if (toy && !this.room) { toy.update(dt); if (!this.human && this.time - this.swapped > (CT.toys[this.index].every || 75) && !this.busy) { this.swapped = this.time; toy.act('swap', true); } this.picture(); const j = this.jolt.step(dt), on = Math.abs(j) > .08; if (on || this.shook) { this.stage.style.transform = on ? `translate3d(${(j * .7).toFixed(2)}px,${j.toFixed(2)}px,0) scale(1.012)` : ''; this.shook = on; } }
      /* while the home screen is up, the yard behind the window is made ready bit by bit */
      if (this.room && !home.moving && !home.flat && this.time > 1.4 && !CT.yardAhead(5, this)) this.settle = this.time;
      if (this.wish && this.room && !home.moving && CT.yardHere()) this.open(this.wish);
      /* somebody has come straight into the yard: the cloths of the home screen are printed meanwhile, one piece with every picture as long as the yard is being made ready (the folds of the paper ball alone take a third of a second, once), and what is left, or has to be made again, bit by bit later */ if (!home.ready && !this.room && CT.toys[this.index].scene && !home.moving && (toy.bare ? this.time > .1 : this.time > 6 && this.time - (this.printed || 0) > .35)) { this.printed = this.time; home.piece(); }
      const seen = this.room || !!home.moving; if (seen) { home.update(dt); home.draw(this.room); } if (seen !== this.hung) { this.hung = seen; $('home').style.visibility = seen ? 'visible' : 'hidden'; } /* the pane of the window: seen on the home screen, and on the way through */
      const pane = !home.hatch ? 0 : this.room ? 2 : home.moving && (home.moving.window || home.moving.way) ? 1 : 0; if (pane !== this.pane) { this.pane = pane; home.pane.style.visibility = pane ? 'visible' : 'hidden'; $('fg').style.visibility = pane > 1 ? 'hidden' : 'visible'; }
      const steer = this.human && !this.room; if (steer !== this.steer) { this.steer = steer; document.body.classList.toggle('steer', steer); }
    }
    run() {
      this.last = performance.now(); this.step(1 / 60); document.body.classList.remove('boot'); let was = this.last, sum = 0; const gaps = [];
      const f = now => {
        requestAnimationFrame(f); const gap = now - was; was = now; if (gap > 3) gaps.push(gap);
        /* Safari gives the time at which a picture really begins, so that a short gap follows every long one. The shortest of them says nothing; the length that one in five stays below does. While hardly any pictures come, as when the yard is being made ready, nothing can be learnt. */
        if ((sum += gap) > 1000) { if (gaps.length > 24) this.beat = clamp(gaps.sort((a, b) => a - b)[gaps.length / 5 | 0], 4, 34); gaps.length = 0; sum = 0; }
        const ms = now - this.last; if (this.paused || document.hidden) { this.last = now; return; } if (this.every > 1 && ms < this.beat * (this.every - .5)) return; this.last = now; this.pace(ms); this.step(clamp(ms / 1000, 0, .05)); this.spent = performance.now() - now;
      }; requestAnimationFrame(f);
    }
  }
  window.app = CT.app = new App(); app.run();
}

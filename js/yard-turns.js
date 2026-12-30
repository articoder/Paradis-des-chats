/* Whose turn it is. Cooking and washing up, the washing, the broom, the garden, the cats: the work in the house belongs to nobody
   in particular. At midnight it is drawn by lot who does what on the new day. Those who did something the last time, or have
   already got a lot to do, come out less often, and nobody does the same thing twice running as long as there are others. In the
   same way it is drawn who plays on the console, who makes up the four for mahjong, and who sits where when all of them watch
   television in the evening. Whoever has
   no turn follows a plan of their own (yard-days.js), and in a free hour does something they like, where nobody else is. */
{
  const { rand, pick, chance } = CT, PLAN = CT.yardPlans, LIKES = CT.yardLikes, spot = CT.yardSpot, { PATCH, POTS } = CT.yardRounds, DAY = 1440, at = (h, m = 0) => h * 60 + m, ALL = Object.keys(CT.yardFamily), ADULTS = ALL.filter(id => !CT.yardFamily[id].small);
  const dry = e => !e.wet && !e.snow, chilly = e => e.wet || e.cold || e.snow;

  /* ---------- the chores ---------- */
  /* what it is called, from when until when, what is done, whether the weather asks for it, and who may be drawn (otherwise every grown-up) */
  const CHORES = [
    ['cook', at(5, 20), at(6, 57), ['cook']], ['cook', at(10, 46), at(11, 57), ['cook']], ['cook', at(16, 30), at(17, 57), ['cook']],
    ['help', at(6, 24), at(6, 59), ['help']], ['help', at(11, 15), at(11, 58), ['help']], ['help', at(17, 16), at(17, 57), ['help']],
    ['wash', at(7, 52), at(8, 45), ['dishes']], ['wash', at(12, 56), at(13, 45), ['dishes']], ['wash', at(18, 56), at(19, 42), ['dishes']],
    ['wipe', at(7, 52), at(8, 32), ['wipe']], ['wipe', at(12, 56), at(13, 36), ['wipe']], ['wipe', at(18, 56), at(19, 34), ['wipe']],
    ['line', at(7, 52), at(9, 45), ['hang'], dry], ['line', at(15, 50), at(16, 50), ['unhang'], dry],
    ['floor', at(9, 40), at(10, 45), ['sweep']], ['floor', at(17, 16), at(17, 50), e => (chilly(e) ? ['stove'] : ['sweep'])],
    ['snow', at(8, 24), at(9, 35), ['sweep', 0], e => e.snow], ['water', at(8, 24), at(9, 35), ['water', PATCH], dry],
    ['early', at(6, 4), at(6, 50), e => (chilly(e) ? ['stove'] : ['water', POTS])], ['mail', at(8, 48), at(9, 40), ['mail'], e => !e.wet], ['sew', at(8, 50), at(9, 50), ['sew']],
    ['cats', at(6, 16), at(6, 58), ['feedcats', 1]], ['cats', at(9, 44), at(10, 20), ['feedcats', 2]], ['cats', at(11), at(11, 43), ['feedcats', 1], null, ALL], ['cats', at(17), at(17, 47), ['feedcats', 1], null, ALL], ['cats', at(21, 50), at(22, 22), ['feedcats', 2], null, ['pop', 'dad', 'mum']],
  ].map(([kind, from, to, what, when, who = ADULTS]) => ({ kind, from, to, what, when, who }));

  /* ---------- the lots ---------- */
  /* how often each has done each kind of work, less and less so as the days go by; what they chose in their last free hours */
  const done = {}, load = {}, lately = {}; let over = {}, chosen = {}, turns = [], day = 0;
  const meets = (a, b) => a.from < b.to && b.from < a.to;
  const lot = (list, weight) => { const w = list.map(weight); let n = rand(w.reduce((a, b) => a + b, 0)); for (let i = 0; i < list.length; i++) if ((n -= w[i]) < 0) return list[i]; return list.at(-1); };
  /* who gets this one: nobody who is busy then, and if possible nobody whose last turn it was or who would have to break off a game for two */
  const whom = c => {
    const free = c.who.filter(id => !over[id].some(t => meets(t, c))); if (!free.length) return null; const last = Object.keys(done).filter(k => k.endsWith(':' + c.kind) && done[k] >= .99).map(k => k.split(':')[0]), others = free.filter(id => !last.includes(id));
    return lot(others.length ? others : free, id => { const own = PLAN[id].filter(([m], i, l) => m < c.to && (l[i + 1] ? l[i + 1][0] : DAY) > c.from && (Array.isArray(l[i][1]) || l[i][1]?.game)).map(q => q[1].game || q[1][0]), near = over[id].some(t => Math.min(Math.abs(t.from - c.to), Math.abs(c.from - t.to)) < 30); return 1 / (1 + 3 * (done[id + ':' + c.kind] || 0) + (load[id] || 0) / 45) * (own.some(n => /^(shogi|igo|cards)$/.test(n)) ? .25 : 1) * (near ? .5 : 1); });
  };
  const give = (c, id) => { const t = { ...c, id }; over[id].push(t); turns.push(t); return t; };

  /* ---------- a new day ---------- */
  const draw = () => {
    day++; over = Object.fromEntries(ALL.map(id => [id, []])); chosen = {}; turns = []; for (const id of ALL) load[id] = 0; for (const k in done) done[k] *= .72;
    /* first what all of them do together, then the work: the long pieces first, so that they are shared out fairly */
    CT.yardHobby?.draw({ give, lot }); CT.yardShows?.draw({ give, lot, over, ALL, ADULTS });
    const count = {}; for (const c of [...CHORES].sort((a, b) => (b.to - b.from) - (a.to - a.from) || a.from - b.from)) { const id = whom(c); if (!id) continue; give(c, id); load[id] += c.to - c.from; count[id + ':' + c.kind] = 1; }
    for (const k in done) if (!count[k]) done[k] = Math.min(done[k], .9); for (const k in count) done[k] = (done[k] || 0) + 1; for (const id of ALL) over[id].sort((a, b) => a.from - b.from);
    /* Nobody begins something of their own for the last few minutes before a turn: then the turn begins at once, after what they did before or right after the turn they had last. */
    for (const id of ALL) over[id].forEach((t, i, l) => { const last = i ? l[i - 1].to : 0; if (i && t.from - last < 15) { t.from = Math.max(last, 1); return; } const own = PLAN[id].filter(q => q[0] <= t.from).at(-1), since = Math.max(own ? own[0] : 0, last); if (own && t.from - since < 12 && !(Array.isArray(own[1]) && own[1][0] === 'eat')) t.from = Math.max(since, 1); });
  };

  /* ---------- what somebody does at a minute ---------- */
  const due = (t, m, env) => m >= t.from && m < t.to && (!t.when || t.when(env));
  /* the turn somebody has then, or what their own plan says; what is left of an hour after a turn is not begun any more if it is short */
  const look = (id, m, env, deep = true) => {
    const t = over[id].find(q => due(q, m, env)); if (t) return { w: typeof t.what === 'function' ? t.what(env) : t.what, key: t.kind + t.from, from: t.from, to: t.to };
    const l = PLAN[id], end = j => (j + 1 < l.length ? l[j + 1][0] : DAY + l[0][0]); let i = l.length - 1; l.forEach((q, j) => { if (m >= q[0]) i = j; }); const late = m < l[0][0];
    if (!late) { const was = over[id].filter(q => q.to <= m && q.to > l[i][0] && (!q.when || q.when(env))).at(-1); if (was && end(i) - was.to < 15) i = (i + 1) % l.length; }
    const q = l[i][1], w = typeof q === 'function' ? q(env, o => (deep ? look(o, m, env, false).w?.[0] : '')) : q; return { w, key: String(l[i][0]), from: l[i][0], to: late ? l[0][0] : end(i) };
  };
  /* in a free hour: something one likes and has not just done, as long as nobody else needs the place meanwhile */
  const choose = (id, m, env, q) => {
    const end = Math.min(q.to, ...over[id].filter(t => t.from > m && (!t.when || t.when(env))).map(t => t.from)), taken = [], mine = lately[id] ||= [];
    for (const o of ALL) if (o !== id) for (let t = m; t < end; t += t + 4 < end ? 4 : 1) { const r = look(o, t % DAY, env), w = r.w || (chosen[o] && chosen[o].key === r.key ? chosen[o].w : null), s = w && spot(o, w, env); if (s) taken.push([s, w[0]]); }
    const l = LIKES[id].filter(([, w, when]) => { if (when && !when(env)) return false; const s = spot(id, w, env); return !s || taken.every(([t, name]) => t[2] !== s[2] || Math.hypot(t[0] - s[0], t[1] - s[1]) > (name === w[0] ? 40 : 72)); });
    const [, w, when] = l.length ? lot(l, ([k, [name]]) => k * (mine.includes(name) ? .12 : 1)) : [1, ['stroke']]; mine.push(w[0]); if (mine.length > 3) mine.shift(); return { key: q.key, w, when, n: (chosen[id]?.n || 0) + 1 };
  };
  /* the name of it, its key (it changes when something else begins) and what the story has to know */
  CT.yardPlan = (id, minute, env) => {
    if (!turns.length) draw(); const q = look(id, minute, env); if (q.w) return { name: q.w[0], key: q.key + q.w[0] + (typeof q.w[1] === 'string' ? q.w[1] : ''), args: q.w.slice(1) };
    let c = chosen[id]; if (!c || c.key !== q.key || c.when && !c.when(env)) c = chosen[id] = choose(id, minute, env, q); return { name: c.w[0], key: q.key + c.w[0] + c.n, args: c.w.slice(1) };
  };
  CT.yardTurns = {
    draw, chores: CHORES, get list() { return turns; }, get day() { return day; },
    /* who has cooked the meal of this hour, and who has helped */
    meal(minute) { const who = kind => turns.filter(t => t.kind === kind && t.from <= minute).sort((a, b) => b.from - a.from)[0]?.id; return { cook: who('cook'), help: who('help') }; },
    /* somebody for a piece of work that nobody could foresee: who is near and has nothing important to do */
    spare(people, x, z) { const l = people.filter(p => !p.def.small && !p.gone && !/^(sleep|eat|cook|dishes)$/.test(p.deed)); return l.length ? lot(l, p => 1 / (250 + p.far({ x, z }) + (p.lv === 2 ? 500 : 0)) ** 2) : null; },
  };
}

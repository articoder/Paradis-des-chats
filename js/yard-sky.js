/* Time and weather in the back yard. Its clock runs sixty times as fast as ours: a second there is a minute, a day takes
   twenty-four minutes, and it goes on while nobody looks. Every day has weather of its own, drawn by lot from what the
   season in Kyoto allows. The temperature is that of Kyoto today, at the hour the clock of the yard shows. */
{
  const { clamp, lerp, smooth } = CT, DAY = 1440, HOUR = 60;

  /* ---------- the weather ---------- */
  /* cloud: how far the sky is covered; dark: how much light that takes; rain, fall: how thickly rain and snow come down;
     wind; heat; mist; pass: clouds that pass over the sun; odds in winter, spring, summer and autumn */
  const KINDS = {
    sunny: { name: '晴天', cloud: 0, dark: 0, rain: 0, fall: 0, wind: .16, heat: 0, mist: 0, pass: 0, odds: [3, 3, 3, 3] },
    breeze: { name: '微风', cloud: .06, dark: 0, rain: 0, fall: 0, wind: .72, heat: 0, mist: 0, pass: .5, odds: [2.4, 3.4, 2.4, 3.4] },
    cloudy: { name: '阴天', cloud: 1, dark: .22, rain: 0, fall: 0, wind: .24, heat: 0, mist: .04, pass: 0, odds: [2, 2, 1.6, 2] },
    rain: { name: '小雨', cloud: 1, dark: .46, rain: .36, fall: 0, wind: .2, heat: 0, mist: .10, pass: 0, odds: [1.7, 2.6, 2.2, 2.2] },
    storm: { name: '暴雨', cloud: 1, dark: .88, rain: 1, fall: 0, wind: 1, heat: 0, mist: .24, pass: 0, odds: [1.1, 1.4, 2.2, 1.6] },
    snow: { name: '下雪', cloud: .92, dark: .16, rain: 0, fall: 1, wind: .22, heat: 0, mist: .06, pass: 0, odds: [3, 0, 0, 0] },
    hot: { name: '高温', cloud: 0, dark: 0, rain: 0, fall: 0, wind: .05, heat: 1, mist: 0, pass: 0, odds: [0, 0, 3.4, 0] },
  }, IDS = Object.keys(KINDS);
  const lot = n => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 2 ** 32; };
  /* `?day=2027-07-20` in the address shows the yard as it is on that day of the year */
  const told = /[?&]day=(\d{4}-\d\d-\d\d)/.exec(location.search), kyoto = () => new Date((told ? Date.parse(told[1] + 'T03:00:00Z') : Date.now()) + 9 * 3600e3), season = () => [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0][kyoto().getUTCMonth()];
  const asked = new Map(), draw = (d, salt, not) => { const s = season(), list = IDS.filter(k => KINDS[k].odds[s] && k !== not); let x = lot(d * 7 + salt) * list.reduce((a, k) => a + KINDS[k].odds[s], 0); for (const k of list) if ((x -= KINDS[k].odds[s]) <= 0) return k; return list[0]; };
  /* never the same twice running, as far as the lots alone can tell */
  const weather = d => asked.get(d) || draw(d, 1, d % 2 ? null : draw(d - 1, 1)), rainy = d => KINDS[weather(d)].rain;

  /* ---------- the state of the sky at a moment ---------- */
  /* Everything is worked out from the clock alone, so it does not matter when somebody starts to look. Clouds gather before
     the first drop falls and leave after the last; snow settles through the night and is gone a day later; the ground dries by itself. */
  const at = t => {
    const m = ((t % DAY) + DAY) % DAY, d = Math.floor(t / DAY), late = m > DAY / 2, a = KINDS[weather(late ? d : d - 1)], b = KINDS[weather(late ? d + 1 : d)], s = late ? m - DAY : m, go = (k, first, last) => lerp(a[k], b[k], b[k] > a[k] ? smooth(first, last, s) : smooth(-last, -first, s)), o = { t, day: d, minute: m, id: weather(d), name: KINDS[weather(d)].name };
    for (const k of ['cloud', 'dark']) o[k] = go(k, -70, 10); for (const k of ['rain', 'fall']) o[k] = go(k, 0, 45); for (const k of ['wind', 'heat', 'mist', 'pass']) o[k] = go(k, -50, 50);
    /* on a windy day clouds pass before the sun; showers come and go a little */
    o.cloud = Math.max(o.cloud, o.pass * 1.3 * smooth(.42, .8, .5 + .5 * Math.sin(t / 8.3) * Math.sin(t / 21 + 2)));
    o.rain *= .86 + .14 * Math.sin(t / 23) * Math.sin(t / 61 + 1); o.gust = .5 + .5 * Math.sin(t / 7.3 + Math.sin(t / 3.1) * .9) * Math.sin(t / 17);
    const now = weather(d), snowed = weather(d - 1) === 'snow'; if (now === 'snow') o.cover = Math.max(snowed ? 1 : 0, smooth(20, 320, m)); else { const [x, y] = { rain: [30, 400], storm: [10, 260], hot: [360, 700], sunny: [440, 1000], breeze: [430, 1040], cloudy: [480, 1260] }[now]; o.cover = snowed ? 1 - smooth(x, y, m) : 0; }
    const full = r => (r ? r > .6 ? 1 : .62 : 0), dry = { cloudy: [240, 900], snow: [0, 300] }[now] || [300, 700]; o.wet = Math.max(rainy(d) ? full(rainy(d)) * smooth(5, 90, m) : 0, rainy(d - 1) ? full(rainy(d - 1)) * (1 - smooth(...dry, m)) : 0, 2.2 * o.cover * (1 - o.cover)); return o;
  };
  const NUMS = ['cloud', 'dark', 'rain', 'fall', 'wind', 'heat', 'mist', 'pass', 'gust', 'cover', 'wet'];

  /* ---------- the clock ---------- */
  /* `ahead`: how far somebody has turned it on. When it is turned on, or other weather is asked for, the hours or the clouds hurry past. */
  let ahead = 0, clock = Date.now() / 1000, rush = null, blend = null, state = null, asleep = 0; const parts = () => CT.yardLight.names, real = () => Date.now() / 1000 + ahead, hold = () => { ahead = clock - Date.now() / 1000; }, /* while the page slept or somebody was elsewhere, the yard has gone on */ catchUp = () => { if (rush && performance.now() - asleep > 1500) { ahead += rush.b - rush.a; rush = null; } if (!rush && real() - clock > 4) { clock = real(); state = null; } };
  /* The minutes at which each part of the day looks its best, for when nobody touches anything: each is shown for about a minute, which is an hour there, then the hours hurry on to the next.
     The sun is seen to rise and to set, whenever it does so at this time of the year. In between: the news and dad at the computer, the old pairs at tennis and with their melon seeds, lunch, the console,
     mahjong, cards after dinner, the evening before the television, and the night. */
  const shown = () => { const { rise, set } = CT.yardLight.today, dawn = rise * HOUR - 14, b = set * HOUR; return [dawn, Math.max(466, dawn + 74), 595, 715, 865, 970, b > 1030 && b < 1114 ? Math.max(b - 50, 1046) : 1114, 1191, 1390]; }, STAY = 62; let stay = 0;
  const Sky = CT.yardSky = {
    kinds: KINDS, at, weather, season,
    get now() { catchUp(); return state ||= at(clock); }, get clock() { catchUp(); return clock; }, get hurry() { catchUp(); return !!(rush || blend); },
    step(dt) {
      catchUp(); asleep = performance.now(); if (rush) { rush.t += dt; const k = clamp(rush.t / rush.T); clock = lerp(rush.a, rush.b + rush.t, k * k * (3 - 2 * k)); if (k >= 1) { ahead += rush.b - rush.a; rush = null; } } else clock += dt;
      state = at(clock); if (blend) { blend.t += dt; const k = smooth(0, blend.T, blend.t); for (const n of NUMS) state[n] = lerp(blend.from[n], state[n], k); if (k >= 1) blend = null; } return state;
    },
    /* on to the next part of the day; answers its name */
    turnDay() { catchUp(); hold(); const m = (((rush ? rush.b : clock) % DAY) + DAY) % DAY / HOUR, l = parts(), i = l.findIndex(([h]) => h > m + .03), [h, name] = i < 0 ? l[0] : l[i], b = (rush ? rush.b : clock) + ((h - m + 24) % 24) * HOUR + 1; rush = { a: clock, b, t: 0, T: clamp((b - clock) / 110, 1.6, 4) }; return name; },
    tour(on, dt) { if (!on) { stay = 0; /* somebody is there again: the hours come to rest where they are */ if (rush?.auto) { hold(); rush = { a: clock, b: clock + 9, t: 0, T: .7 }; } return; } if (rush || (stay -= dt) > 0) return; stay = STAY; catchUp(); hold(); const m = ((clock % DAY) + DAY) % DAY, l = shown(), to = l.find(q => q > m + 11) ?? l[0] + DAY, b = clock + to - m; rush = { a: clock, b, t: 0, T: clamp((b - clock) / 70, 3.4, 6), auto: true }; },
    /* to the next kind of weather that the season allows, for the rest of this day; answers its name */
    turnWeather() { catchUp(); const s = season(), list = IDS.filter(k => KINDS[k].odds[s]), d = Math.floor((rush ? rush.b : clock) / DAY), id = list[(list.indexOf(weather(d)) + 1) % list.length]; Sky.ask(id, d); return KINDS[id].name; },
    ask(id, d = Math.floor(clock / DAY)) { blend = { from: { ...Sky.now }, t: 0, T: 3.2 }; asked.set(d, id); if (asked.size > 40) asked.delete(asked.keys().next().value); state = null; },
    /* for trying things out: the clock at a minute of today */
    set(minute) { clock += minute - ((clock % DAY) + DAY) % DAY; hold(); rush = blend = state = null; },
    /* what the clock shows, as people write it */
    get time() { const m = Math.floor(((Sky.clock % DAY) + DAY) % DAY); return `${String(m / HOUR | 0).padStart(2, '0')}:${String(m % HOUR).padStart(2, '0')}`; }, get part() { return parts()[CT.yardLight.part(((Sky.clock % DAY) + DAY) % DAY)][1]; },
    /* the day in Kyoto, month and day as one number */
    get date() { const d = kyoto(); return (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); },
    /* which day of the year it is there */ get nth() { const d = kyoto(); return Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5); },
    /* degrees in Kyoto at this hour of the yard, and whether they were measured or are only what is usual there in this month */
    get degrees() { const h = ((Sky.clock % DAY) + DAY) % DAY / HOUR, i = h | 0, T = warmth(); let v = lerp(T.hours[i], T.hours[(i + 1) % 24], h - i); if (T.usual) { /* what is usual there goes with the weather of the yard: colder under rain clouds, about freezing while it snows, hotter in the great heat */ const s = Sky.now, low = Math.min(...T.hours), snow = clamp(s.fall / KINDS.snow.fall); v = lerp(v - (v - low) * .45 * clamp(s.dark) + 3 * clamp(s.heat), Math.min(v, .6 + (v - low) * .14), snow); } return { value: Math.round(v) + 0, usual: T.usual }; },
  };

  /* ---------- the temperature ---------- */
  /* mean lowest and highest temperature of each month in Kyoto, 1991 to 2020 (Japan Meteorological Agency), for when there is no connection */
  const USUAL = [[1.5, 9.1], [1.6, 10], [4.3, 14.1], [9.2, 20.1], [14.5, 25.1], [19.2, 28.1], [23.6, 32], [24.7, 33.7], [20.7, 29.2], [14.4, 23.4], [8.4, 17.3], [3.5, 11.6]];
  let hours = null, today = '', last = -9e9; const date = () => kyoto().toISOString().slice(0, 10), usual = () => { const [a, b] = USUAL[kyoto().getUTCMonth()]; return Array.from({ length: 24 }, (_, h) => { const k = h >= 6 && h <= 14 ? .5 - .5 * Math.cos((h - 6) / 8 * Math.PI) : .5 + .5 * Math.cos(((h + 24 - 14) % 24) / 16 * Math.PI); return a + (b - a) * k; }); };
  const KEEP = 'cat-toys.kyoto', keep = v => { try { if (v) localStorage.setItem(KEEP, JSON.stringify(v)); else return JSON.parse(localStorage.getItem(KEEP)); } catch { return null; } };
  const warmth = () => { if (!told && today === date() && hours) return { hours, usual: false }; return { hours: usual(), usual: true }; };
  /* asks for the temperatures of today, once in half an hour at the most */
  Sky.listen = () => {
    if (told || Date.now() - last < 18e5 && today === date()) return; if (Date.now() - last < 6e4) return; last = Date.now(); const old = keep(); if (old && old.day === date() && Array.isArray(old.hours) && old.hours.length === 24) { hours = old.hours; today = old.day; if (Date.now() - old.at < 18e5) { last = old.at; return; } }
    fetch('https://api.open-meteo.com/v1/forecast?latitude=35.01&longitude=135.77&hourly=temperature_2m&timezone=Asia%2FTokyo&forecast_days=1', { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(r => (r.ok ? r.json() : Promise.reject(r.status))).then(({ hourly: { time, temperature_2m: v } }) => { if (v.length < 24 || !v.slice(0, 24).every(Number.isFinite)) return; hours = v.slice(0, 24); today = time[0].slice(0, 10); keep({ day: today, hours, at: Date.now() }); }).catch(() => {});
  };
}

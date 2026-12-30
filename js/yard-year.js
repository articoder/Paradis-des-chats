/* What stands about only for a while. At the New Year there are pine and bamboo at the gate, rice cakes in the old room and a
   wreath of straw on the post beside it; at Christmas a cake; in summer an electric fan, a wind bell under the eaves, cold tea
   on the table, and in the evening a pig of clay with a mosquito coil in it. The calendar is that of Kyoto. */
{
  const { rand, chance } = CT, S = CT.yardSet, MAP = CT.yardMap, Sky = CT.yardSky, sfx = CT.sfx, F = S.LEVEL[1], TOP = S.TABLE.h, HOUR = 60;
  /* key, picture, floor, x, y, z; room: how much of the floor it takes up; when: on which days (month and day as one number); hours; hang: it hangs, seen from the front, by its upper edge; sway: the wind moves it */
  const year = d => d >= 1226 || d <= 115, feast = d => d === 1224 || d === 1225, summer = d => d >= 615 && d <= 910, winter = d => d >= 1201 || d < 301;
  const THINGS = [
    { key: 'pine1', id: 'kadomatsu', lv: 0, x: 244, y: 0, z: 994, size: .74, room: 13, when: year }, { key: 'pine2', id: 'kadomatsu', lv: 0, x: 434, y: 0, z: 994, size: .74, room: 13, when: year },
    { key: 'cakes', id: 'kagami', lv: 1, x: 196, y: F, z: -252, size: 1.15, room: 14, when: year }, { key: 'wreath', id: 'wreath', lv: 1, x: -220, y: F + 142, z: 8.5, size: .74, hang: true, when: year },
    { key: 'heater', id: 'heater', lv: 1, x: 32, y: F, z: -240, size: 1, room: 20, when: winter },
    { key: 'cake', id: 'cake', lv: 1, x: -477.7, y: TOP, z: -150.7, when: feast, hours: [14.5, 17], instead: 'sweets' },
    { key: 'blower', id: 'blower', lv: 1, x: 142, y: F, z: -174, size: .9, room: 17, when: summer }, { key: 'windbell', id: 'windbell', lv: 1, x: 150, y: F + 139, z: 104.9, size: .9, hang: true, sway: true, when: summer },
    { key: 'pig', id: 'pig', lv: 1, x: -459, y: F, z: 85, room: 12, when: summer, hours: [17, 24], smoke: true },
  ];
  const YEAR = {
    /* what the day asks for is put there, and what it does not is taken away */
    calendar(dt, jump) {
      const d = Sky.date, h = this.sky.minute / HOUR; if (d !== this.dated) { this.dated = d; this.dated0 = true; this.now = THINGS.filter(o => o.when(d) && CT.yardThings[o.id]); for (const o of this.now) if (o.room) MAP.stand(o.x, o.z, o.lv, o.room); this.cold = summer(d) && !!CT.yardThings.icedtea; for (const o of THINGS) if (!this.now.includes(o)) this.take(o.key, true); }
      for (const o of this.now) { const on = !o.hours || h >= o.hours[0] && h < o.hours[1]; if (on !== this.laid(o.key)) { if (!on) this.take(o.key, jump); else Object.assign(this.put(o.key, o.id, o.x, o.y, o.z, { size: o.size, lv: o.lv, now: jump || this.dated0 }), { hang: o.hang, sway: o.sway }); } if (on && o.instead) this.take(o.instead, true); }
      this.dated0 = false; const pig = this.things.get('pig'); if (pig && !pig.off && this.env.dark && chance(dt * 1.6)) this.speck(pig.x - 5, pig.y + 11, pig.z + 5, { vx: rand(-2, 2) + this.sky.wind * 8, vy: -rand(5, 8), drag: .25, size: rand(.8, 1.5), life: rand(1.6, 2.6), color: 'rgba(235,238,245,.34)' });
      /* the wind bell: now and then a gust rings it */
      const bell = this.things.get('windbell'); if (bell) { const w = this.sky.wind * (.3 + .7 * this.sky.gust); bell.swing = (.04 + .3 * w) * Math.sin(this.t * 2.3) + .05 * w * Math.sin(this.t * 5.1); if ((this.ringAt = (this.ringAt ?? 4) - dt * (.25 + 2.4 * w)) < 0) { this.ringAt = rand(3, 8); this.sound('furin', bell, { v: .5 + .6 * w, wet: .2 }); } }
    },
  };
  for (const k of Object.keys(YEAR)) CT.Yard.prototype[k] = YEAR[k];
}

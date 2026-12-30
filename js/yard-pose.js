/* The postures of the cats in the yard, in the words of js/yard-bones.js. */
{
  const { pose } = CT.catBones, P = CT.poses = {}, air = { f: 1 };
  P.stand = pose({});
  P.sit = pose({ hip: 6.6, pitch: 39, flex: 46, nk: 6, tp: -28, ty: 30, tc: -6, ts: 150, h: { x: 2.6, z: 5.6, h: 8 }, f: { x: 7, z: 2.7 } });
  P.loaf = pose({ hip: 8.3, pitch: 3, flex: 18, nk: 2, hp: -2, tp: -26, ty: 40, tc: -6, ts: 170, h: { x: -3, z: 5, h: 6 }, f: { x: 6.4, z: 2.6 } });
  P.crouch = pose({ hip: 12.5, pitch: -9, flex: 20, nk: -26, hp: 4, tp: -14, tc: 26, h: { x: -5, h: 34 }, f: { x: 9.5, z: 3.6 } });
  P.stretch = pose({ hip: 19, pitch: -23, flex: -30, nk: 26, hp: 18, tp: 62, tc: 46, h: { x: -10, h: 84 }, f: { x: 21, z: 4.4 }, shut: 1, yawn: 1, flat: .3 });
  P.arch = pose({ hip: 19.5, flex: 122, nk: 34, hp: -12, tp: 142, tc: 24, h: { x: -3.5, h: 90 }, f: { x: 3, z: 3 }, flat: .85 });
  P.curl = pose({ hip: 6.4, roll: 66, flex: 176, nk: -78, hp: -20, hr: 26, level: 0, tp: -62, tc: -190, h: { ...air, a: 7, b: -4, c: -.6, h: 10 }, f: { ...air, a: 2, b: -6.5, c: -.6, h: 100 }, shut: 1, sleep: 1 });
  P.side = pose({ hip: 6.5, roll: 82, flex: 34, twist: 10, nk: -18, hp: -6, level: 0, tp: -8, tc: -40, h: { ...air, a: 5, b: -9.5, c: .2, h: 48 }, f: { ...air, a: 7, b: -8, c: .1, h: 34 }, shut: 1, sleep: 1 });
  P.back = pose({ hip: 7.2, roll: 160, flex: 44, nk: -20, hp: -14, hr: 10, level: 0, tp: -6, tc: -30, h: { ...air, a: 4.5, b: -6, c: 2.4, h: 24 }, f: { ...air, a: 5, b: -5, c: .4, h: 96 }, shut: 1, sleep: 1 });
  P.rear = pose({ hip: 15, pitch: 66, flex: 26, nk: -14, tp: -52, tc: 44, h: { x: 2, z: 5, h: 40 }, f: { ...air, a: 9, b: -2, c: .6, h: 40 } });
  P.groom = pose({ hp: -22, hy: 14, nk: -6, frf: 1, fra: 15.4, frb: 2.2, frc: -.8, frh: 40, shut: 1 }, P.sit);
  P.wipe = pose({ hp: -30, hy: 22, hr: 16, nk: -10, frf: 1, fra: 13.8, frb: 5.4, frc: 4.6, frh: 14, shut: 1 }, P.sit);
  P.bat = pose({ hp: -12, frf: 1, fra: 12, frb: 0, frc: 0, frh: 30 }, P.sit);
  P.eat = pose({ hip: 11, pitch: -9, flex: 24, nk: -54, hp: -44, tp: -10, ty: 24, tc: 0, ts: 110, h: { x: -3, h: 20 }, f: { x: 7.5, z: 3.4 } });
  /* in the air, and coming down */
  P.leap = pose({ hip: 17, flex: -20, nk: -4, hp: 2, tp: 4, tc: 16, h: { ...air, a: -7.5, b: -11, c: .4, h: 130 }, f: { ...air, a: 9, b: -7, c: .1, h: 0 }, wide: 1 });
  P.land = pose({ hip: 17, pitch: -8, flex: 26, nk: 2, tp: 30, tc: 20, h: { ...air, a: 1, b: -10, h: 60 }, f: { ...air, a: 5, b: -12, h: 0 }, wide: 1 });
  /* play fighting: on her back with all paws up, and standing over her */
  P.under = pose({ hip: 7.4, roll: 172, flex: 62, nk: -44, hp: -26, level: 0, tp: -4, tc: -30, h: { ...air, a: 6, b: -9, c: 1.8, h: 30 }, f: { ...air, a: 8, b: -9.5, c: 1, h: 50 }, flat: .55, wide: 1 });
  P.over = pose({ hip: 16.4, pitch: 2, flex: 40, nk: -26, hp: -30, tp: 34, tc: 50, h: { x: -8, z: 7, h: 62 }, f: { f: 1, a: 7, b: -8, c: 2.6, h: 24 }, flat: .35, wide: 1 });
  P.pin = pose({ hip: 14.5, pitch: -12, flex: 22, nk: -34, hp: -22, tp: 26, tc: 30, h: { x: -7, h: 44 }, f: { x: 13.5, z: 2.4 }, wide: 1 });
  /* half asleep, and looking up from sleep */
  P.doze = pose({ shut: .82, sleep: .55, hp: -10, nk: -4 }, P.loaf);
  P.wake = pose({ roll: 34, flex: 92, hip: 7.4, nk: 26, hp: 0, hr: 0, level: 1, shut: .3, sleep: 0 }, P.curl);
  /* on its side with the head up */
  P.recline = pose({ roll: 60, nk: 24, hp: 0, level: 1, shut: 0, sleep: 0 }, P.side);
  /* curled up with the head still up; and in both ways of lying the moment in which the eyes grow heavy and the head sinks */
  /* boxing: forward with the blow, and back from it */
  P.jab = pose({ hip: 14.6, pitch: 60, nk: -22, hp: -6 }, P.rear); P.dodge = pose({ hip: 14.4, pitch: 72, nk: 2, hp: -12 }, P.rear);
  P.snug = pose({ shut: 0, sleep: 0 }, P.wake); P.nodside = pose({ nk: 8, hp: -14, shut: .82, sleep: .2 }, P.recline); P.nodcurl = pose({ nk: 8, hp: -14, shut: .82, sleep: .2 }, P.wake);
}
/* small variations that belong to one story each */
{
  const { pose } = CT.catBones, P = CT.poses, air = { f: 1 };
  P.swat = pose({ hip: 13, pitch: -6, flex: 22, nk: -30, hp: -16, tp: 20, tc: 40, h: { x: -5, h: 40 }, f: { x: 10, z: 3.4 }, wide: 1 });
  P.duck = pose({ hip: 7.4, pitch: -3, flex: 16, nk: -16, hp: 6, tp: -26, ty: 40, tc: -6, ts: 160, h: { x: -3, z: 5, h: 6 }, f: { x: 6.4, z: 2.6 }, wide: 1 });
  P.tuck = pose({ hip: 7, pitch: -7, flex: 6, nk: -20, hp: 6, tp: -26, tc: -6, h: { x: -3, z: 5, h: 6 }, f: { x: 21, z: 3.6 } });
  P.tuckdoze = pose({ hip: 6.6, pitch: -9, flex: 6, nk: -30, hp: -4, level: .7, tp: -26, tc: -6, h: { x: -3, z: 5, h: 6 }, f: { x: 21, z: 3.6 }, shut: 1, sleep: 1 });
  P.bliss = pose({ hp: 6, nk: 6, shut: 1 }, P.loaf);
  const kiss = {}; for (const s of [-1, 1]) kiss[s] = pose({ nk: -26, ny: -s * 26, hp: -30, hy: -s * 40, shut: .75 }, P.sit); P.kiss = s => kiss[s];
}

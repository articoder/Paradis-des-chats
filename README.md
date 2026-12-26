# 妹宝小乐园 · Paradis des chats

A page of toys for cats, and for the people who play with them.

**Play it here: <https://articoder.github.io/Paradis-des-chats/>**

There are seven toys: whack-a-mole, a string, foxtail grass, small animals, a pond, a frog and a paper ball. The small window on the wall leads to a back yard, painted like a picture book in watercolours, where the kitten Meibao (妹宝) and her six friends chase, squabble, eat, wash and sleep. Add `#yard` to the address to go straight there. The page itself is in Chinese.

The yard has a clock and weather of its own. One second here is one minute there, so a day takes twenty-four minutes, and the light passes from dawn to night without a break. Each day draws its weather by lot: sunny, breezy, overcast, light rain or a downpour, with snow only in winter and great heat only in summer. When it rains, two paper umbrellas open in the garden and the cats run for shelter. The sign at the top left shows the time, the weather and the temperature in Kyoto today at that hour.

## How to play

**On an iPad, for the cat.** Choose a toy and lay the iPad flat on the floor. A paw that touches a toy makes it dodge and squeak. The menu opens only when somebody holds the paw at the top right for one second, so that a cat does not open it by chance. From the share menu of Safari the page can be put on the home screen, and then it runs without the bars of the browser.

**With a mouse, for the person.** The toy follows the pointer, and a click is a paw that strikes there. The keys make it react:

| Key | Toys | Back yard |
| --- | --- | --- |
| Space | it is caught | throw a paper ball |
| A | it calls | call Meibao |
| S | it wiggles | play fighting |
| D | it dashes away | a chase |
| F | it hides | everybody sleeps |
| W | another kind | on to the next part of the day |
| E |  | other weather |

The keys 1 to 7 choose a toy, 8 opens the yard, Esc goes home, M and N switch music and sounds, and H shows the keys on the screen.

## Files

The page is plain HTML, CSS and JavaScript without a framework. It needs a web server, because it fetches the pictures in `art/`; for a look at home, `python3 -m http.server` in this folder will do. Opened straight from the disk, the toys work but the cats and the yard stay away.

The toys and all sounds are made by the page while it runs (Canvas, WebGL 2, Web Audio). The watercolours are files:

| File in `art/` | What it holds |
| --- | --- |
| `coat-bare-*.webp` | the yard without snow, in plain colours and without light, cut into six tiles |
| `coat-snow-*.webp` | the same under snow |
| `sun-*.webp` | which places the sun or the moon reaches, for seventeen moments of the day |
| `zones.webp`, `doors.webp`, `reach.webp`, `ground.webp` | what belongs to the room, the paper doors and the garden, where the lamps reach, and where puddles gather |
| `wagasa.webp` | the two paper umbrellas |
| `cat-*.webp` | the pieces of each cat: heads, bodies, legs and tail, which `js/yard-puppet.js` bends and moves |
| `cover.webp` | the pieces of Meibao on the home screen, painted larger |
| `masks.webp` | outlines of the things in the yard that a cat can walk behind |
| `paper.webp` | the grain of the paper |

The page puts the yard together as it goes: `js/yard-light.js` works out the light for every minute of the day and every kind of weather, `js/yard-scene.js` lays it over the painting, and the cats get the same light. `js/yard-sky.js` keeps the clock and the weather. To see another season, put a date in the address, for instance `?day=2027-07-20#yard`.

Two things come from elsewhere. The typeface comes from Google Fonts. The temperature comes from [Open-Meteo](https://open-meteo.com/) (CC BY 4.0): the page asks for the hourly temperatures of Kyoto and sends nothing about the visitor. Without a connection it shows what is usual in that month, after the tables of the Japan Meteorological Agency for 1991 to 2020.

After every change, run `node build.mjs`. It asks Google Fonts for the characters that are now used, and gives all files a new mark in their addresses (`?v=…`), so that a browser never puts old and new files together.

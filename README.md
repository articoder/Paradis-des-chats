# 妹宝小乐园 · Paradis des chats

A page of toys for cats, and for the people who play with them.

**Play it here: <https://articoder.github.io/Paradis-des-chats/>**

There are seven toys: whack-a-mole, a string, foxtail grass, small animals, a pond, a frog and a paper ball. The small window on the wall leads to a back yard, painted like a picture book in watercolours: a large wooden house of two floors, a garden with a pond, and fields behind. Downstairs are the living room, the kitchen, the big table and the veranda, with a study and a washroom to the right; upstairs are three wide bedrooms. Seven people live there (two pairs of grandparents, the parents and a girl of five) with the kitten Meibao (妹宝) and her six friends. Add `#yard` to the address to go straight there. The page itself is in Chinese.

The people keep their hours: they get up, cook, eat together at the big table, play shogi, cards and the piano, watch television, look after the goldfish, hang out the washing, sweep, push the swing and tell a story before bed. The cats chase, squabble, wash and sleep, eat from their bowls until these are empty, beg at the table and lie down on a lap. Somebody in the family fills the bowls a few times a day; a tap on an empty bowl fills it at once. Twice a day a small machine sweeps the ground floor, often with a cat sitting on it; a tap sends it out at another hour, or stops it for a moment.

The yard has a clock and weather of its own. One second here is one minute there, so a day takes twenty-four minutes, and the light passes from dawn to night without a break. Each day draws its weather by lot: sunny, breezy, overcast, light rain or a downpour, with snow only in winter and great heat only in summer. When it rains, two paper umbrellas open in the garden, the washing is taken in, and people and cats run for shelter. When nobody has touched anything for a minute, the page moves on by itself from one part of the day to the next and stays about a minute at each; any touch brings back the ordinary pace. The sign at the top left shows the time, the weather and the temperature in Kyoto today at that hour.

## How to play

**In the back yard.** Turn the wheel of the mouse, or spread two fingers, to come nearer; hold and drag to look elsewhere. The three buttons at the bottom right do the same and lead back to the first view. A wide screen shows more of the house to both sides. A tap on a person or a cat gets an answer, a tap on the ground throws a paper ball. A tap on the television turns it on, and another one changes the programme; cats like to watch it too. The goldfish come to a finger on the glass of the aquarium and scatter when somebody knocks. What is near is heard clearly, what is far away only softly: come nearer to the kitchen, and the knife and the pot are there.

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
| + − 0 |  | nearer, farther, first view |
| arrows |  | look to the side, up and down |

The keys 1 to 7 choose a toy, 8 opens the yard, Esc goes home, M and N switch music and sounds, and H shows the keys on the screen.

## Files

The page is plain HTML, CSS and JavaScript without a framework. It needs a web server, because it fetches the pictures in `art/`; for a look at home, `python3 -m http.server` in this folder will do. Opened straight from the disk, the toys work but the cats and the yard stay away.

The toys and all sounds are made by the page while it runs (Canvas, WebGL 2, Web Audio). The watercolours are files:

| File in `art/` | What it holds |
| --- | --- |
| `world-*.webp` | house, garden and fields in plain colours and without light, in two halves |
| `t-*.webp` | the same in seventy-two squares and much finer, fetched only where somebody looks closely |
| `white-*.webp` | the same under snow, in two halves, fetched only in winter |
| `sun-*.webp` | which places the sun or the moon reaches, for seventeen moments of the day |
| `lamps-*.webp` | where the light of each of the fifteen lamps gets to, the television and the aquarium among them |
| `zones.webp`, `land.webp` | what is room, veranda, paper door or garden; how much sky each place sees, where leaves sway and where puddles gather |
| `hide.webp`, `walk.webp` | what stands before whom, and where people and cats can walk |
| `people.webp` | the pieces of the seven people, of the things they hold, of the carp and of the small birds, which `js/yard-doll.js` bends and moves |
| `rim.webp` | the exact outlines of everything that can hide somebody, fetched only when somebody looks closely |
| `beds.webp` | the seven of them asleep in their beds |
| `things.webp`, `show-*.webp` | the goldfish, and what is on television: birds over a meadow, fish of the sea, an evening train |
| `cat-*.webp` | the pieces of each cat, for `js/yard-puppet.js` |
| `dishes.webp`, `wagasa.webp` | the bowls with their food, and the two paper umbrellas |
| `cover.webp` | the pieces of Meibao on the home screen, painted larger |
| `paper.webp` | the grain of the paper |

The page puts the yard together as it goes: `js/yard-light.js` works out the light for every minute of the day and every kind of weather, `js/yard-scene.js` lays it over the painting, and the cats get the same light. `js/yard-sky.js` keeps the clock and the weather, `js/yard-days.js` the plan of the day for each of the seven people, `js/yard-play.js` what cats do, `js/yard-robot.js` the machine that sweeps, `js/yard-birds.js` the sparrows and white-eyes that the cats never catch, and `js/yard-glass.js` the goldfish and the television. `js/yard-sound.js` lets everything sound from its place, and `js/sound-make.js` works out the sounds themselves. `js/yard-year.js` puts out what belongs to the season: pine and rice cakes at the New Year, a cake at Christmas, and in summer a fan, a wind bell and iced tea. To see another season, put a date in the address, for instance `?day=2027-07-20#yard`.

Two things come from elsewhere. The typeface comes from Google Fonts. The temperature comes from [Open-Meteo](https://open-meteo.com/) (CC BY 4.0): the page asks for the hourly temperatures of Kyoto and sends nothing about the visitor. Without a connection it shows what is usual in that month, after the tables of the Japan Meteorological Agency for 1991 to 2020.

After every change, run `node build.mjs`. It asks Google Fonts for the characters that are now used, and gives all files a new mark in their addresses (`?v=…`), so that a browser never puts old and new files together.

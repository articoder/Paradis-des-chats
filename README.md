# 妹宝小乐园 · Paradis des chats

A page of toys for cats, and for the people who play with them.

**Play it here: <https://articoder.github.io/Paradis-des-chats/>**

There are seven toys: whack-a-mole, a string, foxtail grass, small animals, a pond, a frog and a paper ball. The small window on the wall leads to a snowy back yard, where the kitten Meibao (妹宝) and her six friends chase, squabble, eat, wash and sleep. Add `#yard` to the address to go straight there. The page itself is in Chinese.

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
| W | another kind | day, dusk or night |

The keys 1 to 7 choose a toy, 8 opens the yard, Esc goes home, M and N switch music and sounds, and H shows the keys on the screen.

## Files

The page is plain HTML, CSS and JavaScript without a framework. Serve this folder with any web server, or open `index.html` directly. All pictures and sounds are made by the page while it runs (Canvas, WebGL 2, Web Audio); only one typeface comes from elsewhere, from Google Fonts.

After a change of the Chinese text, run `node build.mjs`, which asks Google Fonts for the characters that are now used. `node build.mjs one.html` also writes the whole page into a single file.

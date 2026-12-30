/* node build.mjs
   Run it after every change. It puts the characters that are drawn in the round typeface into the font link of
   index.html, and marks the addresses of the scripts, the styles and the icon with a short sum of all files. When
   anything has changed, every address is new, and a browser never puts old and new files together. The pictures in
   art/ get the same mark from js/core.js. */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const at = p => new URL(p, import.meta.url), read = p => readFileSync(at(p), 'utf8');
let html = read('index.html');
const scripts = [...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(m => m[1]);
const code = scripts.map(read), quoted = code.join('\n').match(/'[^'\n]*'|`[^`]*`/g).join('') + (html.match(/<h[123][^>]*>[^<]*|class="close"[^<]*/g) || []).join('');
const chars = [...new Set([...quoted].filter(c => c > '\u2010' && !'、。，：；“”'.includes(c)))].sort().join('') + '0123456789–ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz ';
const font = 'https://fonts.googleapis.com/css2?family=Chiron+GoRound+TC:wght@500;800&display=swap&text=' + encodeURIComponent(chars);
const sum = createHash('sha256'); for (const p of [...scripts, 'css/style.css', 'icon.png', ...readdirSync(at('art')).filter(f => /\.(webp|json)$/.test(f)).sort().map(f => 'art/' + f)]) sum.update(p).update(readFileSync(at(p)));
const mark = sum.digest('hex').slice(0, 8);
html = html.replace(/(<link id="font" rel="stylesheet" href=")[^"]*/, (_, a) => a + font.replace(/&/g, '&amp;')).replace(/((?:src|href)="(?:js\/[^"?]+|css\/[^"?]+|icon\.png))[^"]*"/g, (_, a) => `${a}?v=${mark}"`);
writeFileSync(at('index.html'), html);
console.log(`${chars.length} characters in the font link (${font.length} bytes), files marked ${mark}`);

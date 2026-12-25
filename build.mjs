/* node build.mjs [one.html]
   Run it after a change of the Chinese text: it puts the characters that are drawn in the round typeface into the
   font link of index.html. With a file name it also writes the whole page into that one file, which needs nothing beside it. */
import { readFileSync, writeFileSync } from 'node:fs';
const at = p => new URL(p, import.meta.url), read = p => readFileSync(at(p), 'utf8');
let html = read('index.html');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
const code = scripts.map(read), quoted = code.join('\n').match(/'[^'\n]*'|`[^`]*`/g).join('') + (html.match(/<h[123][^>]*>[^<]*|class="close"[^<]*/g) || []).join('');
const chars = [...new Set([...quoted].filter(c => c > '\u2010' && !'、。，：；“”'.includes(c)))].sort().join('') + '0123456789–ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz ';
const font = 'https://fonts.googleapis.com/css2?family=Chiron+GoRound+TC:wght@500;800&display=swap&text=' + encodeURIComponent(chars);
html = html.replace(/(<link id="font" rel="stylesheet" href=")[^"]*/, (_, a) => a + font.replace(/&/g, '&amp;'));
writeFileSync(at('index.html'), html);
let one = html.replace(/<link rel="(icon|apple-touch-icon)"[^>]*>\n/g, '').replace(/<link rel="stylesheet" href="css\/style\.css">/, () => `<style>\n${read('css/style.css')}</style>`);
scripts.forEach((s, i) => { one = one.replace(`<script src="${s}"></script>`, () => `<script>\n${code[i].replace(/<\/script/g, '<\\/script')}</script>`); });
const to = process.argv[2]; if (to) writeFileSync(to, one);
console.log(`${chars.length} characters in the font link (${font.length} bytes)${to ? `; ${to}: ${(one.length / 1024).toFixed(0)} KB` : ''}`);

/* How many visits the page has had, in small letters under the hint of the first picture (累计来访 … 次). GoatCounter (goatcounter.com) keeps the
   count: without cookies, without a word about who it was, and whoever opens the page again within eight hours is the same visit. None of its
   programs runs here. The page sends one small request when it is opened, and asks for the number, which the service renews every four hours.
   When that fails, because of a blocker, the network or the service, the line stays away and nothing else notices.
   Only the real page is counted, no copy at another address and no test browser. A device that is not to be counted opens the page once with ?me
   at the end of the address, and with ?me=0 to be counted again. */
{
  const LIVE = 'articoder.github.io', PAGE = '/Paradis-des-chats', DESK = 'https://articoder.goatcounter.com', KEY = 'cat-toys.me', enc = encodeURIComponent;
  const V = CT.visits = {
    show(n) { if (!(n > 0)) return; const line = document.getElementById('visits'); line.textContent = `累计来访 ${n.toLocaleString('zh-CN')} 次`; line.classList.add('on'); },
    /* the service writes the number with thin spaces between the thousands */
    async ask() { try { const r = await fetch(`${DESK}/counter/${enc(PAGE)}.json`, { cache: 'no-cache' }); if (r.ok) V.show(+(await r.json()).count.replace(/\D/g, '')); } catch { /* no number, then */ } },
    count() { navigator.sendBeacon?.(`${DESK}/count?p=${enc(PAGE)}&t=${enc(document.title)}&r=${enc(document.referrer)}&s=${screen.width}&rnd=${Math.random().toString(36).slice(2, 7)}`); },
    get mine() { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } },
    set mine(on) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* private window */ } },
  };
  const me = new URLSearchParams(location.search).get('me');
  if (me !== null) { V.mine = me !== '0'; CT.app.say(V.mine ? '这台设备不计入来访次数' : '这台设备重新计入来访次数', 4000); }
  if (location.hostname === LIVE) { if (!V.mine && !navigator.webdriver) V.count(); V.ask(); }
}

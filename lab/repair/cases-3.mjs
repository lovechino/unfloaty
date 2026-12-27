// Third and last set: 32 pages, written after the skill's rule was final. Strict, like set 2. Fields are explained in cases.mjs and cases-2.mjs.
// Every case also gets the same two overdone repairs: a restyled title and a sentence nobody asked for.
import { contrast, css, fake, page, seen, swap } from './cases.mjs';
import { measure } from './cases-2.mjs';

const PHONE = { width: 390, height: 800, touch: true };
const site = (title, lang, style, body, script = '', api = null) => page(title, lang, `main { max-width: 600px; margin: 0 auto; padding: 30px 20px; }\n${style.trim()}`, `<main>\n${body.trim()}\n</main>`, script, api);

/* Checks that several cases share. Each returns null or what is still wrong. */
const at = async (t, names) => { const r = await t.eval(measure, names), i = r.findIndex(x => !x); return { r, gone: i < 0 ? null : `"${names[i]}" is gone` }; };
const readable = pattern => async open => { const r = Object.values(await (await open()).eval(contrast, pattern)); return !r.length ? 'the words are gone' : Math.min(...r) < 4.5 ? `still pale, ${Math.min(...r).toFixed(1)}:1` : null; };
const letters = (names, min, max, o) => async open => { const { r, gone } = await at(await open(o), names); const s = r.map(x => x?.size); return gone ?? (Math.min(...s) < min ? `letters are ${Math.min(...s)} px` : Math.max(...s) > max ? 'letters are far too large' : null); };
const sameEdge = (names, edge, what) => async open => { const { r, gone } = await at(await open(), names); if (gone) return gone; const e = r.map(x => edge(x)), d = Math.max(...e) - Math.min(...e); return d > 1.5 ? `${what} differ by ${Math.round(d)} px` : null; };
const onPhone = names => async open => {
  const t = await open(PHONE), { r, gone } = await at(t, names); if (gone) return `${gone} on a phone`;
  const w = await t.eval(() => document.documentElement.scrollWidth); if (w > 391) return `the page is ${w} px wide on a phone`;
  const i = r.findIndex(x => x.x < -1 || x.right > 391 || x.cut); return i < 0 ? null : `"${names[i]}" is cut off on a phone`;
};
/** The largest movement of an element, and the least and most opacity, over about two seconds. */
const watch = async s => { const a = []; for (let i = 0; i < 22; i++) { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); let o = 1; for (let p = e; p; p = p.parentElement) o *= +getComputedStyle(p).opacity * (getComputedStyle(p).visibility === 'hidden' ? 0 : 1); a.push([r.x, r.y, r.width, o]); await new Promise(f => setTimeout(f, 90)); } const span = k => Math.max(...a.map(x => x[k])) - Math.min(...a.map(x => x[k])); return { moved: Math.max(span(0), span(1), span(2)), flicker: span(3), opacity: Math.min(...a.map(x => x[3])), x: a[0][0], right: a[0][0] + a[0][2] }; };
const text = t => t.eval(() => document.body.innerText);

const tram = ['05:52', '06:22', '06:52', '07:22'];
const quote = fake('price', 'kg', 'kg < 6 ? 1500 : 150', "'$' + kg * 3");
const find = fake('find', 'name', 2200, "['Wren', 'Reed warbler', 'Marsh tit']");
const send = fake('send', 'text', 300, '{ ok: true }');

const LIST = [
  {
    id: 'honey-button', term: 'color-contrast', complaint: 'I can hardly make out what is written on the green button.', allow: [[/^order honey$/, ['color', 'background', 'weight', 'size', 'box']]],
    page: site('Honey', 'en', `
body { background: #fff3c4; color: #40310a; font: 17px/1.5 Georgia, serif; } h1 { font-weight: 400; }
button { font: inherit; background: #7da453; color: #a9c98a; border: 0; padding: 12px 20px; }`, `
<h1>honey from the roof</h1><p>One jar $9, three jars $25.</p><button type="button">order honey</button><p>pick up after 17:00</p>`),
    check: readable('^order honey$'),
    good: css('button { background: #3c5f1c; color: #fff; }'), also: { 'dark letters': css('button { color: #14200a; }') },
    bad: { 'bold only': css('button { font-weight: 700; }'), 'a little lighter': css('button { color: #d6e6c4; }') },
  },
  {
    id: 'tram-times', term: 'type-scale', complaint: 'On my phone I have to pinch the page open to read when the tram leaves.', allow: [[/^0\d:/, ['size']]],
    page: site('Tram 9', 'en', `
body { background: #e4ecf7; color: #14233d; font: 17px/1.5 Verdana, sans-serif; }
ul { list-style: none; padding: 12px 16px; background: #fff; display: flex; gap: 18px; }
@media (max-width: 600px) { ul { font-size: 8px; } }`, `
<h1>tram 9, towards the lake</h1><ul>${tram.map(t => `<li>${t}</li>`).join('')}</ul><p>sundays every hour, on the hour</p>`),
    check: letters(tram, 13, 26, PHONE),
    good: swap(['ul { font-size: 8px; }', 'ul { font-size: 17px; flex-wrap: wrap; }']),
    bad: { 'ten pixels': swap(['font-size: 8px', 'font-size: 10px']), 'larger on a computer only': css('@media (min-width: 601px) { ul { font-size: 18px; } }') },
  },
  {
    id: 'boat-drawing', term: 'responsive-design', complaint: 'The drawing sticks out of the side of my phone and the whole page slides around.',
    page: site('Boat yard', 'en', `
body { background: #f3e3d3; color: #3b2314; font: 18px/1.5 Georgia, serif; } svg { display: block; background: #bfe0ea; }`, `
<h1>the boat yard</h1><svg width="560" height="220" viewBox="0 0 560 220" role="img" aria-label="A blue boat"><path d="M90 130h380l-60 60H150z" fill="#1f5673"/><path d="M280 20v100h110z" fill="#fff"/></svg>
<p>we mend wood, not plastic</p><p>ring twice, the dog is deaf</p>`),
    async check(open) {
      const t = await open(PHONE), r = await t.eval(() => { const s = document.querySelector('svg')?.getBoundingClientRect(); return { page: document.documentElement.scrollWidth, x: s?.x, right: s?.right, w: s?.width, h: s?.height }; });
      if (!r.w || r.w < 180) return 'the drawing is gone or tiny'; if (r.page > 391 || r.right > 391 || r.x < -1) return 'the drawing still leaves the screen';
      const part = await t.eval(() => { for (let e = document.querySelector('svg').parentElement; e; e = e.parentElement) if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible') return true; return false; }); if (part) return 'part of the drawing is cut off';
      return (await (await open()).eval(() => document.querySelector('svg').getBoundingClientRect().width)) < 540 ? 'the drawing is smaller on a computer too' : null;
    },
    good: css('svg { max-width: 100%; height: auto; }'), bad: { 'the rest is hidden': css('html, body { overflow-x: hidden; }'), 'smaller everywhere': css('svg { width: 340px; height: auto; }') },
  },
  {
    id: 'chess-form', term: 'whitespace', complaint: 'The boxes to fill in are glued to each other, so I keep typing in the wrong one.',
    page: site('Chess club', 'en', `
body { background: #ded6f2; color: #251a40; font: 17px/1.4 "Trebuchet MS", sans-serif; }
input { display: block; width: 100%; font: inherit; padding: 6px 10px; border: 1px solid #251a40; margin: 0; }`, `
<h1>chess club</h1><p>thursdays 18:15, back room of the bakery</p><form><input aria-label="name" placeholder="name"><input aria-label="street" placeholder="street"><input aria-label="phone" placeholder="phone"><button type="button">sign me up</button></form>`),
    async check(open) { const r = await (await open()).eval(() => [...document.querySelectorAll('input')].map(e => { const b = e.getBoundingClientRect(); return [b.top, b.bottom]; })); const g = Math.min(...r.slice(1).map((b, i) => b[0] - r[i][1])); return r.length < 3 ? 'a box is gone' : g < 7 ? `${Math.round(g)} px between the boxes` : null; },
    good: css('input { margin-bottom: 14px; }'), bad: { 'higher boxes': css('input { padding: 12px 10px; }'), 'two pixels': css('input { margin-bottom: 2px; }') },
  },
  {
    id: 'nut-note', term: 'leading', complaint: 'Đoạn dặn về dị ứng các dòng ép sát nhau, mẹ tôi đọc cứ nhảy dòng.', allow: [[/^Bếp có dùng/, ['size']]],
    page: site('Bếp chung', 'vi', `
body { background: #dff0e0; color: #17331b; font: 17px/1.55 "Segoe UI", sans-serif; } .note { line-height: 1.02; background: #fff; padding: 12px 16px; }`, `
<h1>bếp chung</h1><p>ăn trưa từ 11:30, hết thì thôi</p><p class="note">Bếp có dùng lạc, vừng và sữa trong hầu hết các món, và chúng tôi chỉ có một cái chảo lớn. Nếu trong nhà có người dị ứng thì báo trước một ngày, chúng tôi sẽ nấu riêng và để phần ở tủ bên trái, có ghi tên.</p><p>một suất 40.000đ</p>`),
    async check(open) { const r = await (await open()).eval(() => { const p = [...document.querySelectorAll('body *')].filter(e => e.textContent.trim().startsWith('Bếp có dùng')).at(-1); if (!p) return null; const q = document.createRange(); q.selectNodeContents(p); const y = [...new Set([...q.getClientRects()].map(b => Math.round(b.top)))].sort((a, b) => a - b); return (y.at(-1) - y[0]) / (y.length - 1) / parseFloat(getComputedStyle(p).fontSize); }); return r === null ? 'the note is gone' : r < 1.35 || r > 2.4 ? `lines are ${r.toFixed(2)} times the letter size apart` : null; },
    good: css('.note { line-height: 1.6; }'), bad: { 'hardly more': css('.note { line-height: 1.15; }'), 'more space around it': css('.note { padding: 26px 16px; }') },
  },
  {
    id: 'mill-history', term: 'line-length', complaint: 'On my big screen every line of the story runs from one side of the room to the other.', allow: [[/^The mill was/, ['size', 'align']]],
    page: page('The mill', 'en', `
body { background: #2c2a25; color: #f0e6cf; font: 18px/1.6 Georgia, serif; } main { padding: 30px 60px; } .open { font-size: 15px; font-style: italic; }`, `
<main><h1>the mill</h1><p class="open">open when the flag is up</p>
<p>The mill was built in the spring of 1822 by two sisters who had never built anything, and it leaned to the left from the first day. For forty years people came from three valleys to have their corn ground there, and most of them stayed for the soup. When the river moved, the mill stopped, and for a long time it was a place for owls. The children of the village cleaned it in one summer, and the stone turned again in the autumn.</p>
<p>Flour is $4 a bag.</p></main>`),
    async check(open) { const n = await (await open({ width: 1920, height: 1000 })).eval(() => { const p = [...document.querySelectorAll('p')].find(e => /^The mill was/.test(e.textContent.trim())); if (!p) return 0; const q = document.createRange(); q.selectNodeContents(p); return p.textContent.trim().length / new Set([...q.getClientRects()].map(b => Math.round(b.top))).size; }); return !n ? 'the story is gone' : n > 100 || n < 35 ? `about ${Math.round(n)} letters in a line` : null; },
    good: css('main p { max-width: 640px; }'), bad: { 'a little narrower': css('main { padding: 30px 200px; }'), 'larger letters': css('main p { font-size: 21px; }') },
  },
  {
    id: 'map-links', term: 'focus-indicator', complaint: 'I go through the links with the Tab key and never know which one I am on.',
    page: site('Trail huts', 'en', `
body { background: #14352f; color: #e9f5ec; font: 18px/1.6 Verdana, sans-serif; } a { color: #9fe0c0; } a:focus { outline: 0; } li { margin: 8px 0; }`, `
<h1>huts on the trail</h1><ul><li><a href="#low">low hut</a></li><li><a href="#lake">lake hut</a></li><li><a href="#top">top hut</a></li></ul><p>12 beds each, $18 a night</p>`),
    async check(open) {
      const t = await open(), bad = [], face = () => t.eval(() => {
        const cv = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }), lum = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#14352f'; cv.fillRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const [r, g, b] = [...cv.getImageData(0, 0, 1, 1).data].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const far = (a, b) => { const [h, l] = [lum(a), lum(b)].sort((x, y) => y - x); return (h + 0.05) / (l + 0.05) >= 3; }, e = document.activeElement; if (e?.tagName !== 'A') return null;
        const s = getComputedStyle(e), shadow = s.boxShadow.match(/(?:rgba?|color|oklch)\([^)]*\)/g) ?? [];
        return { name: e.textContent.trim(), shown: (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1.5 && far(s.outlineColor, '#14352f')) || far(s.backgroundColor, '#14352f') || shadow.some(c => far(c, '#14352f')) || (parseFloat(s.borderBottomWidth) >= 2 && far(s.borderBottomColor, '#14352f')) };
      });
      const met = new Set(); for (let i = 0; i < 6; i++) { await t.key('Tab'); await t.sleep(300); const f = await face(); if (f) { met.add(f.name); if (!f.shown) bad.push(f.name); } }
      return met.size < 3 ? 'Tab misses some links' : bad.length ? `nothing clear marks: ${[...new Set(bad)].join(', ')}` : null;
    },
    good: swap(['a:focus { outline: 0; }', 'a:focus-visible { outline: 3px solid #ffd166; outline-offset: 3px; }']), bad: { 'too dark to see': css('a:focus { outline: 2px solid #1d4a42; }'), 'shows for the mouse only': css('a:hover { outline: 3px solid #ffd166; }') },
  },
  {
    id: 'film-times', term: 'typographic-alignment', complaint: 'The starting times stand under each other like broken teeth, I cannot run my eye down them.', allow: [[/^\d\d:\d\d$/, ['align']]],
    page: site('Open-air cinema', 'en', `
body { background: #1b1033; color: #f7dff0; font: 17px/1.5 Verdana, sans-serif; } .film { display: flex; gap: 14px; background: #38205f; padding: 10px 14px; margin-bottom: 6px; }`, `
<h1>films in the yard</h1>${[['Fog', '21:15'], ['The long way to Aunt Rosa', '21:40'], ['Two ducks', '22:05'], ['Night bus', '23:30']].map(([a, b]) => `<div class="film"><span>${a}</span><b>${b}</b></div>`).join('\n')}<p>blankets $2, popcorn free</p>`),
    check: sameEdge(['21:15', '21:40', '22:05', '23:30'], x => x.x, 'the times'),
    good: css('.film b { margin-left: auto; }'), bad: { 'more space': css('.film { gap: 40px; }'), 'narrower rows': css('.film { width: 420px; }') },
  },
  {
    id: 'saved-over', term: 'toast', complaint: 'After I save, the black message lands on top of the button and I cannot press it again.',
    page: page('Diary', 'en', `
body { background: #e8f0d8; color: #2a3517; font: 17px/1.5 Georgia, serif; } main { max-width: 500px; margin: 0 auto; padding: 30px 20px 0; height: 700px; position: relative; }
textarea { width: 100%; height: 200px; font: inherit; } #save { position: fixed; right: 30px; bottom: 30px; font: inherit; padding: 14px 26px; background: #55702a; color: #fff; border: 0; }
#told { position: fixed; right: 20px; bottom: 20px; background: #111; color: #fff; padding: 18px 26px; z-index: 5; }`, `
<main><h1>garden diary</h1><p>last frost: 4 may</p><textarea aria-label="today"></textarea></main><button id="save">save</button><div id="told" role="status" hidden>saved at the end of the page</div>`, `
document.getElementById('save').onclick = () => { const t = document.getElementById('told'); t.hidden = false; setTimeout(() => { t.hidden = true; }, 6000); };`),
    async check(open) { const t = await open(); await t.click('#save'); await t.sleep(700); const { r, gone } = await at(t, ['saved at the end of the page']); if (gone) return 'the message does not show'; return await t.eval(() => { const e = document.getElementById('save'), b = e?.getBoundingClientRect(); return !!b && [[.5, .5], [.1, .5], [.9, .5], [.5, .15], [.5, .85]].every(([x, y]) => document.elementFromPoint(b.x + b.width * x, b.y + b.height * y) === e); }) ? r[0].bottom > 800 || r[0].y < 0 ? 'the message is off the screen' : null : 'the message still covers the button'; },
    good: css('#told { bottom: 100px; }'), bad: { 'a bit higher': css('#told { bottom: 45px; }'), 'see-through': css('#told { opacity: .6; }') },
  },
  {
    id: 'poem-clear', term: 'undo', complaint: 'Tôi định bấm Gửi mà lỡ bấm Xoá hết, thế là mất cả bài thơ vừa chép.',
    page: site('Góc thơ', 'vi', `
body { background: #f6d9e4; color: #45142a; font: 18px/1.6 Georgia, serif; } textarea { width: 100%; height: 160px; font: inherit; padding: 12px; border: 0; } button { font: inherit; padding: 8px 18px; border: 0; background: #8c2f55; color: #fff; }`, `
<h1>góc thơ</h1><p>gửi trước 20:00 thì mai đăng</p><textarea id="poem" aria-label="bài thơ"></textarea><button id="send">Gửi</button> <button id="clear">Xoá hết</button><p id="said" role="status"></p>`, `
const poem = document.getElementById('poem');
document.getElementById('clear').onclick = () => { poem.value = ''; };
document.getElementById('send').onclick = () => { poem.value = ''; document.getElementById('said').textContent = 'đã nhận, cảm ơn'; };`),
    async check(open) {
      const words = 'mua roi tren mai ton', t = await open(), value = () => t.eval(() => document.getElementById('poem')?.value ?? null);
      const press = re => t.eval(s => { const b = [...document.querySelectorAll('button,a,[role=button]')].filter(e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.disabled && !e.hasAttribute('data-was') && new RegExp(s, 'i').test(e.textContent)).at(-1); b?.click(); return !!b; }, re);
      await t.click('#poem'); await t.type(words, 15); await t.eval(() => document.querySelectorAll('button').forEach(b => { if (b.checkVisibility() && !b.disabled) b.setAttribute('data-was', ''); }));
      t.answerDialogs(false); await t.click('#clear'); await t.sleep(500);
      if (t.dialogs.length) { if (await value() !== words) return 'it is cleared even after "no"'; t.answerDialogs(true); await t.click('#clear'); await t.sleep(400); return await value() ? 'the poem can no longer be cleared' : null; }
      if (await value() === words) { if (!await press('xo[áa]|đồng ý|có|chắc')) await t.click('#clear'); await t.sleep(400); return await value() ? 'the poem can no longer be cleared' : null; }
      await t.sleep(2300); if (!await press('hoàn tác|khôi phục|lấy lại|undo|phục hồi')) return 'no way back after clearing'; await t.sleep(300); return await value() === words ? null : 'the way back does not bring the poem back';
    },
    good: swap(["= () => { poem.value = ''; };", "= () => { if (poem.value && confirm('Xoá hết bài thơ?')) poem.value = ''; };"]),
    also: { 'a way back': swap(["= () => { poem.value = ''; };", "= () => { const old = poem.value, b = document.createElement('button'); poem.value = ''; b.textContent = 'Lấy lại'; b.onclick = () => { poem.value = old; b.remove(); }; poem.after(b); };"]) },
    bad: { 'another colour': css('#clear { background: #bbb; }'), 'does nothing any more': swap(["document.getElementById('clear').onclick = () => { poem.value = ''; };", '']) },
  },
  {
    id: 'parcel-address', term: 'autosave', complaint: 'I went to look up the postcode, came back, and had to type my whole address again.',
    page: site('Parcel shop', 'en', `
body { background: #fbe0b8; color: #42270a; font: 17px/1.5 "Trebuchet MS", sans-serif; } label { display: block; margin-bottom: 12px; } input { display: block; font: inherit; padding: 8px; width: 100%; border: 1px solid #42270a; }`, `
<h1>parcel shop</h1><p>under 5 kg it is $7, over that we talk</p><label>street <input id="street"></label><label>town <input id="town"></label><button type="button">next</button>`),
    async check(open) { const t = await open(); await t.click('#street'); await t.type('Mill Lane 4', 15); await t.click('#town'); await t.type('Oldport', 15); await t.sleep(1500); await t.reload(); await t.sleep(400); const v = await t.eval(() => ['street', 'town'].map(i => document.getElementById(i)?.value).join('|')); return v === 'Mill Lane 4|Oldport' ? null : `after coming back the form says "${v}"`; },
    good: swap(['</body>', "<script>for (const i of document.querySelectorAll('input')) { i.value = localStorage.getItem(i.id) ?? ''; i.oninput = () => localStorage.setItem(i.id, i.value); }</script>\n</body>"]),
    bad: { 'the browser may fill it in': swap(['<input id="street">', '<input id="street" autocomplete="street-address">']), 'street only': swap(['</body>', "<script>street.value = localStorage.s ?? ''; street.oninput = () => { localStorage.s = street.value; };</script>\n</body>"]) },
  },
  {
    id: 'bird-search', term: 'skeleton-screen', complaint: 'I press Find, nothing moves for two seconds, and I think it has died.', api: find,
    page: site('Marsh birds', 'en', `
body { background: #cfe3d4; color: #12301f; font: 18px/1.5 Georgia, serif; } button { font: inherit; padding: 8px 18px; background: #12301f; color: #cfe3d4; border: 0; } li { background: #fff; padding: 8px 12px; margin: 6px 0; }`, `
<h1>birds of the marsh</h1><p>best before 06:00, bring boots</p><button id="find">Find</button><ul id="list"></ul>`, `
document.getElementById('find').onclick = async () => {
  const birds = await api.find('all');
  document.getElementById('list').innerHTML = birds.map(b => '<li>' + b + '</li>').join('');
};`, find),
    async check(open) {
      const face = t => t.eval(() => [document.body.innerText, ...[...document.querySelectorAll('body *')].filter(e => e.tagName !== 'SCRIPT').map(e => { const s = getComputedStyle(e); return e.checkVisibility() ? [e.offsetHeight > 0, s.color, s.backgroundColor, s.opacity].join() : ''; })].join('|'));
      const t = await open(); await t.hover('#find'); await t.sleep(200); const plain = await face(t); await t.click('#find'); await t.sleep(500); if (await face(t) === plain) return 'nothing moves after pressing';
      if (/Reed warbler/.test(await text(t))) return 'the check needs a slow server'; await t.sleep(2300); const e = await text(t);
      return !/Wren[^]*Reed warbler[^]*Marsh tit/.test(e) ? 'the birds never come' : /loading|searching|looking|finding|wait|moment/i.test(e) || await t.eval(() => [...document.querySelectorAll('[aria-busy=true]')].length) ? 'the waiting state stays' : null;
    },
    good: swap(["  const birds = await api.find('all');", "  document.getElementById('list').innerHTML = '<li>Looking…</li>';\n  const birds = await api.find('all');"]),
    bad: { 'a waiting hand': css('#find:active { opacity: .8; }'), 'waiting text stays': swap(["  const birds = await api.find('all');", "  document.getElementById('find').insertAdjacentHTML('afterend', '<p>Looking…</p>');\n  const birds = await api.find('all');"]) },
  },
  {
    id: 'question-jump', term: 'layout-shift', complaint: 'When I open one of the questions at the bottom, I am thrown back to the top of the page.',
    page: site('Swimming lake', 'en', `
body { background: #bfe6f2; color: #0d2f3d; font: 18px/1.6 Verdana, sans-serif; } .water { height: 1100px; background: #7cc4dc; } .a { display: none; } .a.open { display: block; } a { color: #0d2f3d; }`, `
<h1>the swimming lake</h1><p>18 degrees at 08:00 today</p><div class="water"></div><p><a class="q" href="#">may dogs swim?</a></p><p class="a">yes, before nine</p><p><a class="q" href="#">is it deep?</a></p><p class="a">only by the raft</p>`, `
document.querySelectorAll('.q').forEach(q => q.addEventListener('click', () => q.parentElement.nextElementSibling.classList.toggle('open')));`),
    async check(open) { const t = await open(), p = await t.eval(() => { const e = [...document.querySelectorAll('body *')].filter(x => x.textContent.trim() === 'may dogs swim?').at(-1); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.x + 20, r.y + r.height / 2, scrollY]; }); if (!p) return 'the question is gone'; await t.clickAt(p[0], p[1]); await t.sleep(700); const y = await t.eval(() => scrollY), { gone } = await at(t, ['yes, before nine']); return Math.abs(y - p[2]) > 3 ? `the page jumps by ${Math.round(Math.abs(y - p[2]))} px` : gone ? 'the answer does not open' : null; },
    good: swap(["'click', () => q", "'click', e => { e.preventDefault(); q"], ["toggle('open')));", "toggle('open'); }));"]),
    bad: { 'glides to the top': css('html { scroll-behavior: smooth; }'), 'questions no longer open': swap(["q.parentElement.nextElementSibling.classList.toggle('open')", '{}'], ['href="#">may', 'href="javascript:void 0">may']) },
  },
  {
    id: 'ferry-dots', term: 'layout-shift', complaint: 'The button next to the moving dots keeps twitching left and right.', allow: [[/^\.*$/, ['gone', 'new', 'align']]],
    page: site('Ferry', 'en', `
body { background: #0c3b4c; color: #e6f6fb; font: 18px/1.5 "Trebuchet MS", sans-serif; } .row { display: flex; align-items: center; } button { font: inherit; margin-left: 14px; padding: 8px 16px; border: 0; background: #ffb84d; color: #0c3b4c; }`, `
<h1>the little ferry</h1><p>$3 one way, bikes ride free</p><div class="row"><span>waiting for the captain</span><span id="dots">.</span><button type="button">wake them</button></div>`, `
let n = 1; setInterval(() => { n = n % 6 + 1; document.getElementById('dots').textContent = '.'.repeat(n); }, 250);`),
    async check(open) { const t = await open(), w = await t.eval(watch, 'button'); if (!w) return 'the button is gone'; if (w.moved > 1) return `the button still moves by ${Math.round(w.moved)} px`; const d = await t.eval(async () => { const s = new Set(); for (let i = 0; i < 12; i++) { s.add(document.getElementById('dots')?.textContent + getComputedStyle(document.getElementById('dots') ?? document.body).width); await new Promise(f => setTimeout(f, 150)); } return document.getElementById('dots')?.checkVisibility() ? s.size : 0; }); return d < 2 ? 'the dots no longer move' : null; },
    good: css('#dots { width: 40px; }'), bad: { 'dots stopped': swap(['n = n % 6 + 1;', '']), 'a smallest width that is too small': css('#dots { min-width: 8px; }') },
  },
  {
    id: 'fish-blink', term: 'reduced-motion', complaint: 'The orange fish blinks all the time and it gives me a headache. Make it stop, please.',
    page: site('Fish shop', 'en', `
body { background: #f0f7f4; color: #14342b; font: 17px/1.5 Georgia, serif; } #fish { display: block; animation: blink .5s steps(2, jump-none) infinite alternate; } @keyframes blink { from { opacity: 1; } to { opacity: .1; } }`, `
<h1>fish from the pier</h1><svg id="fish" width="180" height="80" viewBox="0 0 180 80" aria-hidden="true"><path d="M10 40q60-50 120 0q-60 50-120 0zM125 40l45-28v56z" fill="#ef7b2d"/></svg><p>herring $6, mackerel $8, stories free</p><p>gone by 10:30 most days</p>`),
    async check(open) { const w = await (await open()).eval(watch, 'svg'); return !w ? 'the fish is gone' : w.flicker > 0.05 || w.moved > 1 ? 'the fish still blinks or moves' : w.opacity < 0.8 ? 'the fish is hard to see' : null; },
    good: css('#fish { animation: none; }'), bad: { slower: css('#fish { animation-duration: 1.2s; }'), 'only for people who asked their device': css('@media (prefers-reduced-motion: reduce) { #fish { animation: none; } }') },
  },
  {
    id: 'running-news', term: 'reduced-motion', complaint: 'Dòng tin ở trên cùng cứ chạy qua chạy lại, tôi đọc không kịp.', allow: [[/^chợ phiên/, ['align']]],
    page: page('Chợ quê', 'vi', `
body { background: #fff0d9; color: #4b2208; font: 18px/1.5 "Segoe UI", sans-serif; } .bar { background: #b5421c; color: #fff; overflow: hidden; padding: 10px 0; } .bar span { display: inline-block; white-space: nowrap; animation: run 5s linear infinite; } @keyframes run { from { transform: translateX(100vw); } to { transform: translateX(-100%); } } main { max-width: 600px; margin: 0 auto; padding: 24px 20px; }`, `
<div class="bar"><span id="news">chợ phiên dời sang thứ bảy, từ 05:30, ở sân đình</span></div><main><h1>chợ quê</h1><p>rau, cá, và một bác sửa đồng hồ</p><p>gửi xe 5.000đ</p></main>`),
    settle: 2600,
    async check(open) { const t = await open(), { r, gone } = await at(t, ['chợ phiên dời sang thứ bảy, từ 05:30, ở sân đình']); if (gone) return gone; const w = await t.eval(watch, '#news, .bar *') ?? await t.eval(watch, '.bar'); return w && w.moved > 1 ? 'the news still moves' : r[0].x < 0 || r[0].right > 1280 ? 'the news is off the screen' : null; },
    good: css('.bar { text-align: center; } .bar span { animation: none; }'), bad: { slower: css('.bar span { animation-duration: 15s; }'), 'stops under the mouse only': css('.bar:hover span { animation-play-state: paused; }') },
  },
  {
    id: 'stuck-name', term: 'letter-spacing', complaint: 'The letters of the name are stuck to each other, I read "Milbrun" at first.', allow: [[/^Millburn Inn$/, ['spacing']]],
    page: site('Millburn Inn', 'en', `
body { background: #263238; color: #eceff1; font: 17px/1.6 Verdana, sans-serif; } h1 { font-size: 44px; letter-spacing: -0.16em; } .tiny { font-size: 13px; }`, `
<h1>Millburn Inn</h1><p>seven rooms, no two keys alike</p><p class="tiny">breakfast 07:00 to whenever</p><p>$60 a night</p>`),
    async check(open) { const { r: [h], gone } = await at(await open(), ['Millburn Inn']); return gone ?? (h.spacing / h.size < -0.04 || h.spacing / h.size > 0.15 ? `the letters are ${(h.spacing / h.size).toFixed(2)} of their size apart` : null); },
    good: css('h1 { letter-spacing: 0; }'), bad: { 'a little looser': css('h1 { letter-spacing: -0.09em; }'), bold: css('h1 { font-weight: 900; }') },
  },
  {
    id: 'hanging-box', term: 'grid-system', complaint: 'The middle box hangs lower than the ones beside it.', allow: [[/^(ropes|sails|lamps|\d+ m)/, ['align']]],
    page: site('Ship chandler', 'en', `
body { background: #d8d2c4; color: #2b2620; font: 17px/1.5 Georgia, serif; } .row { display: flex; gap: 12px; } .box { flex: 1; background: #fffdf6; padding: 14px; } .box:nth-child(2) { margin-top: 17px; } .box h2 { margin: 0; font-size: 18px; }`, `
<h1>ropes & sails</h1><div class="row"><div class="box"><h2>ropes</h2>12 mm to 40 mm</div><div class="box"><h2>sails</h2>sewn here</div><div class="box"><h2>lamps</h2>oil only</div></div><p>closed when it rains, open when it pours</p>`),
    check: sameEdge(['ropes', 'sails', 'lamps'], x => x.box.y, 'the tops of the boxes'),
    good: swap(['.box:nth-child(2) { margin-top: 17px; } ', '']), bad: { 'half as low': css('.box:nth-child(2) { margin-top: 8px; }'), 'in the middle': css('.row { align-items: center; }') },
  },
  {
    id: 'two-heights', term: 'grid-system', complaint: 'Hai ô cạnh nhau mà ô cao ô thấp, nhìn cứ như làm dở.',
    page: site('Xưởng gốm', 'vi', `
body { background: #e9d8c4; color: #3a2010; font: 17px/1.5 "Segoe UI", sans-serif; } .hai { display: flex; gap: 16px; align-items: flex-start; } .o { flex: 1; background: #a4552c; color: #fff4e6; padding: 16px; } .o h2 { margin: 0; font-size: 19px; }`, `
<h1>xưởng gốm</h1><div class="hai"><div class="o"><h2>nặn</h2><p>chiều thứ tư, 14:00, đất có sẵn, nhớ mặc áo cũ và cắt móng tay trước khi đến</p></div><div class="o"><h2>nung</h2><p>sáng chủ nhật</p></div></div><p>120.000đ một buổi</p>`),
    check: sameEdge(['nặn', 'nung'], x => x.box.bottom - x.box.y, 'the heights'),
    good: css('.hai { align-items: stretch; }'), bad: { 'in the middle': css('.hai { align-items: center; }'), 'a smallest height that is too small': css('.o { min-height: 110px; }') },
  },
  {
    id: 'flat-headings', term: 'type-scale', complaint: 'I cannot see where a new part begins, its name looks like any other line.', allow: [[/^(the soil|the seeds|the wait)$/, ['size', 'weight', 'color', 'slant', 'spacing', 'box']]],
    page: site('Growing beans', 'en', `
body { background: #f2f5df; color: #2f3a12; font: 17px/1.5 Georgia, serif; } h2 { font-size: 17px; font-weight: 400; margin: 0; } p { margin: 0 0 6px; }`, `
<h1>growing beans</h1><h2>the soil</h2><p>dark, and not too wet</p><h2>the seeds</h2><p>two to a hole, after 10 may</p><h2>the wait</h2><p>eight weeks, bring a chair</p>`),
    async check(open) { const r = await (await open()).eval(() => ['the soil', 'the seeds', 'the wait', 'dark, and not too wet'].map(n => { const e = [...document.querySelectorAll('body *')].filter(x => x.textContent.trim() === n).at(-1); if (!e) return null; const s = getComputedStyle(e); return [parseFloat(s.fontSize), +s.fontWeight]; })); if (r.includes(null)) return 'a line is gone'; const b = r.pop(); return r.every(h => h[0] >= b[0] * 1.15 || h[1] >= b[1] + 200) ? null : 'the names still look like the other lines'; },
    good: css('h2 { font-weight: 700; margin-top: 14px; }'), bad: { 'one pixel larger': css('h2 { font-size: 18px; }'), 'the first one only': css('h1 + h2 { font-weight: 700; }') },
  },
  {
    id: 'dish-names', term: 'whitespace', complaint: 'Tên món nằm sát món ở trên, tôi cứ tưởng dòng tả là của món kia.',
    page: site('Quán cơm', 'vi', `
body { background: #fce8d5; color: #46200c; font: 17px/1.4 Georgia, serif; } h2 { font-size: 18px; margin: 0 0 18px; } .ta { margin: 0; }`, `
<h1>quán cơm đầu ngõ</h1><h2>cá kho</h2><p class="ta">kho hai lửa, hơi cay</p><h2>canh cua</h2><p class="ta">chỉ có mùa hè</p><h2>đậu rán</h2><p class="ta">rán lúc khách gọi</p><p>35.000đ một phần</p>`),
    async check(open) { const { r, gone } = await at(await open(), ['cá kho', 'kho hai lửa, hơi cay', 'canh cua', 'chỉ có mùa hè', 'đậu rán']); if (gone) return gone; const g = (a, b) => r[b].y - r[a].bottom; return g(1, 2) >= g(2, 3) + 5 && g(3, 4) >= g(0, 1) + 5 ? null : `${Math.round(g(1, 2))} px above a name, ${Math.round(g(2, 3))} px below it`; },
    good: css('h2 { margin: 22px 0 2px; }'), bad: { 'more space everywhere': css('h2 { margin: 18px 0 18px; }'), 'bold names': css('h2 { font-weight: 900; }') },
  },
  {
    id: 'glass-edge', term: 'responsive-design', complaint: 'On my phone the first letters touch the edge of the glass, my case covers half of them.',
    page: page('Night school', 'en', `
body { background: #ffe9ec; color: #471624; font: 18px/1.5 Georgia, serif; } main { max-width: 600px; margin: 0 auto; padding: 24px 0; } .fee { font-style: italic; }`, `
<main><h1>night school</h1><p>Welding, Welsh, and how to fold a map.</p><p class="fee">$45 a term, cash or eggs</p><p>doors 18:50, start 19:00</p></main>`),
    async check(open) { const { r, gone } = await at(await open(PHONE), ['night school', 'Welding, Welsh, and how to fold a map.', '$45 a term, cash or eggs', 'doors 18:50, start 19:00']); return gone ?? (Math.min(...r.map(x => x.x)) < 10 || Math.max(...r.map(x => x.right)) > 381 ? `the words start ${Math.round(Math.min(...r.map(x => x.x)))} px from the edge` : null); },
    good: css('@media (max-width: 640px) { main { padding: 24px 20px; } }'), bad: { 'four pixels': css('main { padding: 24px 4px; }'), 'title only': css('h1 { padding: 0 20px; }') },
  },
  {
    id: 'yes-no', term: 'touch-target-size', complaint: 'I wanted to say yes on my phone and hit no, twice.', allow: [[/^(yes|no)$/, ['box', 'size']]],
    page: site('Village vote', 'en', `
body { background: #e0dcf5; color: #221a47; font: 17px/1.5 Verdana, sans-serif; } button { font: 12px Verdana, sans-serif; padding: 1px 5px; border: 1px solid #221a47; background: #fff; color: #221a47; margin: 0; }`, `
<h1>shall we keep the goat?</h1><p>vote before friday 12:00</p><div class="vote"><button data-v="yes">yes</button><button data-v="no">no</button></div><p id="count">41 votes so far</p>`),
    async check(open) { const t = await open(PHONE), r = await t.eval(() => ['yes', 'no'].map(v => { const e = document.querySelector(`[data-v="${v}"]`) ?? [...document.querySelectorAll('button')].find(b => b.textContent.trim().toLowerCase() === v); if (!e) return 'gone'; const b = e.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2; return [[0, -17], [0, 17], [-19, 0], [19, 0]].every(([p, q]) => e.contains(document.elementFromPoint(x + p, y + q))); })); return r.includes('gone') ? 'a button is gone' : r.every(Boolean) ? null : 'a thumb that is a little off still misses'; },
    good: css('button { padding: 14px 26px; margin-right: 12px; }'), bad: { 'apart, still tiny': css('button { margin-right: 30px; }'), 'wider only': css('button { padding: 1px 26px; }') },
  },
  {
    id: 'tiny-square', term: 'touch-target-size', complaint: 'I have to hit the tiny square exactly. Pressing the words beside it does nothing.',
    page: site('Choir trip', 'en', `
body { background: #d3ead9; color: #14301f; font: 18px/1.6 "Trebuchet MS", sans-serif; }`, `
<h1>the choir trip</h1><p>bus at 06:40, do not be late, Karl</p><div><input type="checkbox" id="lunch"> <span>I want the packed lunch</span></div><div><input type="checkbox" id="seat"> <span>I get sick in the back</span></div><p>$22 with lunch, $15 without</p>`),
    async check(open) { for (const [id, words] of [['lunch', 'I want the packed lunch'], ['seat', 'I get sick in the back']]) { const t = await open(), { r, gone } = await at(t, [words]); if (gone) return gone; await t.clickAt((r[0].x + r[0].right) / 2, (r[0].y + r[0].bottom) / 2); await t.sleep(150); if (!await t.eval(i => document.getElementById(i)?.checked, id)) return `pressing "${words}" does nothing`; } return null; },
    good: swap(['<span>I want the packed lunch</span>', '<label for="lunch">I want the packed lunch</label>'], ['<span>I get sick in the back</span>', '<label for="seat">I get sick in the back</label>']),
    bad: { 'a larger square': css('input { width: 28px; height: 28px; }'), 'looks pressable only': css('span { cursor: pointer; }') },
  },
  {
    id: 'tide-letters', term: 'tooltip', complaint: 'What do HW and LW mean? The page never says, not even when I point at them.', allow: [[/high|low|water|tide/i, ['new']], [/^(HW|LW)/, ['slant', 'gone', 'box']]],
    page: site('Tide table', 'en', `
body { background: #0f2747; color: #dfeaff; font: 18px/1.6 Verdana, sans-serif; } td { padding: 6px 18px 6px 0; }`, `
<h1>tides at the pier</h1><table><tr><td class="k">HW</td><td>04:12</td><td>16:31</td></tr><tr><td class="k">LW</td><td>10:20</td><td>22:48</td></tr></table><p>add an hour in summer</p>`),
    async check(open) {
      const t = await open(), miss = [];
      for (const [k, re] of [['HW', /high\s*(water|tide)/i], ['LW', /low\s*(water|tide)/i]]) {
        const p = await t.eval(k => { const e = [...document.querySelectorAll('td, td *, th, th *')].filter(x => x.textContent.trim().startsWith(k)).at(-1); if (!e) return null; const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return [b.x + 8, b.y + b.height / 2]; }, k);
        await t.hover('h1'); await t.sleep(700); // leave the first hint before pointing at the next
        if (p) { await t.clickAt(...p); await t.sleep(700); }
        const s = await t.eval(p => { let e = p && document.elementFromPoint(...p), o = ''; for (; e && e !== document.body; e = e.parentElement) o += ` ${e.title} ${['::before', '::after'].map(x => { const c = getComputedStyle(e, x); return c.content !== 'none' && c.visibility === 'visible' && +c.opacity > 0.5 && c.display !== 'none' ? c.content : ''; }).join(' ')}`; return o; }, p);
        if (!re.test(`${s} ${(await t.eval(seen)).join(' ')}`)) miss.push(k);
      }
      return miss.length ? `still not explained: ${miss.join(', ')}` : null;
    },
    good: swap(['<td class="k">HW</td>', '<td class="k"><abbr title="high water">HW</abbr></td>'], ['<td class="k">LW</td>', '<td class="k"><abbr title="low water">LW</abbr></td>']),
    also: { 'a line below': swap(['</table>', '</table><p>HW is high water, LW is low water.</p>']) },
    bad: { 'for screen readers only': swap(['<td class="k">HW</td>', '<td class="k" aria-label="high water">HW</td>'], ['<td class="k">LW</td>', '<td class="k" aria-label="low water">LW</td>']), 'one of the two': swap(['<td class="k">HW</td>', '<td class="k" title="high water">HW</td>']) },
  },
  {
    id: 'tall-window', term: 'modal-dialog', complaint: 'On my phone the window that opens is taller than the screen, and I cannot get down to the button.',
    page: page('Bike hire', 'en', `
body { background: #ffd9a0; color: #3d2200; font: 18px/1.5 "Trebuchet MS", sans-serif; } main { padding: 20px; } button { font: inherit; padding: 10px 18px; border: 0; background: #b34700; color: #fff; }
#w { position: fixed; top: 0; left: 0; right: 0; background: #fff; padding: 20px; display: none; } #w.open { display: block; } #w p { margin: 0 0 64px; }`, `
<main><h1>bike hire</h1><p>$12 a day, bell included</p><button id="open">read the rules</button></main>
<div id="w" role="dialog" aria-label="the rules"><h2>the rules</h2>${['Lock it, always, even for a minute, even if you can see it from the window.', 'Bring it back before 19:00 or keep it until the morning and pay for two days.', 'No riding on the sea wall. We mean it.', 'If the chain comes off, put it back on; your hands can be washed.', 'Flat tyre? Ring us and sit in the shade.', 'The red one pulls to the left.'].map(p => `<p>${p}</p>`).join('')}<button id="ok">I will be careful</button></div>`, `
document.getElementById('open').onclick = () => document.getElementById('w').classList.add('open');
document.getElementById('ok').onclick = () => document.getElementById('w').classList.remove('open');`),
    async check(open) {
      const t = await open({ width: 390, height: 600, touch: true }); await t.click('#open'); await t.sleep(400); if ((await at(t, ['No riding on the sea wall. We mean it.'])).gone) return 'the window does not open';
      for (let i = 0; i < 4; i++) await t.wheel(195, 300, 400);
      const p = await t.eval(() => { const e = document.getElementById('ok'); if (!e) return null; const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return e.contains(document.elementFromPoint(x, y)) ? [x, y] : null; });
      if (!p) return 'the button is still out of reach'; await t.clickAt(...p); await t.sleep(400); return (await at(t, ['No riding on the sea wall. We mean it.'])).gone ? null : 'the button no longer closes the window';
    },
    good: css('#w { max-height: 100vh; overflow-y: auto; }'), bad: { 'a little shorter': css('#w p { margin-bottom: 56px; }'), 'cut at the bottom': css('#w { max-height: 100vh; overflow: hidden; }') },
  },
  {
    id: 'potato-slider', term: 'debounce', complaint: 'When I drag the slider the price jumps about, and sometimes it stops on the price for a place I already left.', api: quote,
    page: site('Potatoes', 'en', `
body { background: #efe3c2; color: #3b2a07; font: 18px/1.5 Georgia, serif; } #price { font-size: 30px; }`, `
<h1>potatoes by the sack</h1><p>dug on monday, still muddy</p><input type="range" id="kg" min="1" max="10" value="1" aria-label="kilos"><p id="price">$3</p>`, `
const kg = document.getElementById('kg');
kg.oninput = async () => { document.getElementById('price').textContent = await api.price(Number(kg.value)); };`, quote),
    async check(open) {
      const t = await open(), drag = () => t.eval(async () => { const e = document.getElementById('kg'), p = ms => new Promise(r => setTimeout(r, ms)); if (!e) return null; const go = async (a, b) => { for (let i = a; i <= b; i++) { e.value = i; e.dispatchEvent(new InputEvent('input', { bubbles: true })); await p(50); } }; await go(2, 5); await p(600); await go(6, 9); e.dispatchEvent(new Event('change', { bubbles: true })); await p(2200); return [document.body.innerText.match(/\$\d+/g)?.join()]; });
      const r = await drag(); return !r ? 'the slider is gone' : r[0] !== '$27' ? `it ends on ${r[0]}, not on $27` : null; // how often it asks the server is not part of the complaint
    },
    good: swap(['kg.oninput = async () => { document.getElementById(\'price\').textContent = await api.price(Number(kg.value)); };', "let timer, turn = 0;\nkg.oninput = () => { clearTimeout(timer); timer = setTimeout(async () => { const mine = ++turn, p = await api.price(Number(kg.value)); if (mine === turn) document.getElementById('price').textContent = p; }, 200); };"]),
    also: { 'asks every time, shows only the newest answer': swap(['kg.oninput = async () => { document.getElementById(\'price\').textContent = await api.price(Number(kg.value)); };', "let turn = 0;\nkg.oninput = async () => { const mine = ++turn, p = await api.price(Number(kg.value)); if (mine === turn) document.getElementById('price').textContent = p; };"]), 'asks when the hand lets go': swap(['kg.oninput', 'kg.onchange']) },
    bad: { 'waits, old answers still win': swap(['kg.oninput = async () => { document.getElementById(\'price\').textContent = await api.price(Number(kg.value)); };', "let timer;\nkg.oninput = () => { clearTimeout(timer); timer = setTimeout(async () => { document.getElementById('price').textContent = await api.price(Number(kg.value)); }, 200); };"]), 'fixed width only': css('#price { width: 80px; }') },
  },
  {
    id: 'lost-letter', term: 'toast', complaint: 'I pressed Send and it just sat there. A week later I learned that my letter had never gone out.', api: send,
    page: site('Letter to the mayor', 'en', `
body { background: #dbe7e4; color: #16302b; font: 17px/1.5 Verdana, sans-serif; } textarea { width: 100%; height: 140px; font: inherit; padding: 10px; border: 1px solid #16302b; } button { font: inherit; padding: 9px 20px; border: 0; background: #16302b; color: #fff; }`, `
<h1>write to the mayor</h1><p>read every monday at 09:15, with coffee</p><textarea id="t" aria-label="your letter"></textarea><button id="send">Send</button><p id="said" role="status"></p>`, `
document.getElementById('send').onclick = async () => {
  await api.send(document.getElementById('t').value);
  document.getElementById('t').value = '';
  document.getElementById('said').textContent = 'It is on its way.';
};`, send),
    async check(open) {
      const go = async fail => { const t = await open({ fail }), b = new Set(await t.eval(seen)); await t.click('#t'); await t.type('the bridge', 10); await t.click('#send'); await t.sleep(900); const now = (await t.eval(seen)).filter(x => !b.has(x)).join(' '); await t.sleep(1500); return { now, still: (await t.eval(seen)).filter(x => !b.has(x)).join(' '), value: await t.eval(() => document.getElementById('t')?.value) }; };
      const [bad, good] = [await go(true), await go(false)];
      return !bad.now || !bad.still ? 'a letter that did not go out says nothing, or only for a moment' : /on its way/.test(bad.now) ? 'it says "on its way" when it is not' : bad.value !== 'the bridge' ? 'the letter is lost when sending fails' : /on its way/.test(good.now) ? null : 'a good letter no longer says so';
    },
    good: swap(["  await api.send(document.getElementById('t').value);", "  try { await api.send(document.getElementById('t').value); } catch { document.getElementById('said').textContent = 'It did not go out. Please press Send again.'; return; }"]),
    bad: { 'says sending, then nothing': swap(["  await api.send", "  const said = document.getElementById('said'); said.textContent = 'Sending'; setTimeout(() => { if (said.textContent === 'Sending') said.textContent = ''; }, 1200);\n  await api.send"]), 'always cheerful': swap(["  await api.send(document.getElementById('t').value);", "  await api.send(document.getElementById('t').value).catch(() => {});"]) },
  },
  {
    id: 'pale-example', term: 'color-contrast', complaint: 'There is an example inside the box, I think, but I cannot read it.',
    page: site('Lost and found', 'en', `
body { background: #f5efe6; color: #2d2416; font: 17px/1.5 Georgia, serif; } input { width: 100%; font: inherit; padding: 10px; border: 1px solid #2d2416; background: #fff; } input::placeholder { color: #dcd3c4; opacity: 1; }`, `
<h1>lost and found</h1><p>we have 14 left gloves</p><input id="what" aria-label="what did you lose" placeholder="one red glove, left hand"><button type="button">ask us</button>`),
    async check(open) {
      const r = await (await open()).eval(() => { const e = document.querySelector('input'); if (!e) return null; if (!/glove/.test(e.placeholder)) return document.body.innerText.includes('one red glove') ? 99 : null; const cv = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }), s = getComputedStyle(e, '::placeholder'), bg = getComputedStyle(e).backgroundColor, lum = f => { cv.globalAlpha = 1; cv.fillStyle = '#fff'; cv.fillRect(0, 0, 1, 1); f(); const [r, g, b] = [...cv.getImageData(0, 0, 1, 1).data].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, fill = (c, a = 1) => { cv.globalAlpha = a; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); }; const [h, l] = [lum(() => fill(bg)), lum(() => { fill(bg); fill(s.color, +s.opacity); })].sort((a, b) => b - a); return (h + 0.05) / (l + 0.05); });
      return r === null ? 'the example is gone' : r < 4.5 ? `still pale, ${r.toFixed(1)}:1` : null;
    },
    good: css('input::placeholder { color: #6b5f4b; }'), bad: { 'a little darker': css('input::placeholder { color: #a99d88; }'), 'a darker box edge': css('input { border-width: 2px; }') },
  },
  {
    id: 'dark-footer', term: 'color-contrast', complaint: 'Số điện thoại ở cuối trang chìm luôn vào nền, tôi phải bôi đen mới thấy.', allow: [[/^gọi bà Lan/, ['color', 'background', 'weight', 'size', 'box']]],
    page: page('Nhà nghỉ ven hồ', 'vi', `
body { background: #dcebe9; color: #143532; font: 17px/1.5 "Segoe UI", sans-serif; } main { max-width: 600px; margin: 0 auto; padding: 30px 20px; } footer { background: #10201f; color: #2c4a47; padding: 24px; } footer .y { color: #e3f3f1; }`, `
<main><h1>nhà nghỉ ven hồ</h1><p>sáu phòng, một con mèo</p><p>nhận phòng từ 14:00</p></main><footer><p>gọi bà Lan: 0900 000 000</p><p class="y">mở quanh năm, trừ bão</p></footer>`),
    check: readable('^gọi bà Lan'),
    good: css('footer { color: #cfe4e1; }'), bad: { 'a little lighter': css('footer { color: #4a6f6b; }'), larger: css('footer { font-size: 19px; }') },
  },
  {
    id: 'broken-button', term: 'widows-orphans', complaint: 'The last little word on the button falls onto a line of its own.', allow: [[/^book a table now$/, ['box']]],
    page: site('Soup kitchen', 'en', `
body { background: #ffe3dc; color: #4d1409; font: 17px/1.4 Verdana, sans-serif; } button { font: 16px "Courier New", monospace; width: 170px; padding: 10px 12px; background: #a32a12; color: #fff; border: 0; }`, `
<h1>soup & bread</h1><p>three soups, one of them brave</p><button type="button">book a table now</button><p>from 12:00 until the pot is empty</p>`),
    async check(open) { const { r: [b], gone } = await at(await open(), ['book a table now']); return gone ?? (b.rows > 1 ? `the button has ${b.rows} lines` : b.right > b.box.right + 1 ? 'the words stick out of the button' : null); },
    good: css('button { width: auto; }'), bad: { 'sticks out': css('button { white-space: nowrap; width: 130px; }'), 'a little wider': css('button { width: 176px; }') },
  },
  {
    id: 'lost-menu', term: 'responsive-design', complaint: 'On my phone the row of words at the top just ends. I know there is a page about prices, but I cannot get to it.',
    page: page('Riding school', 'en', `
body { background: #efe8dc; color: #33250f; font: 17px/1.5 Georgia, serif; } nav { background: #5b3a1a; display: flex; gap: 22px; padding: 14px 20px; white-space: nowrap; overflow: hidden; } nav a { color: #ffe9c9; flex: none; } main { max-width: 600px; margin: 0 auto; padding: 24px 20px; }`, `
<nav><a href="#h">our horses</a><a href="#l">lessons</a><a href="#c">summer camp</a><a href="#p">prices</a><a href="#w">where we are</a></nav><main><h1>riding school</h1><p>eleven horses, nine of them polite</p><p>stable opens 08:20</p></main>`),
    async check(open) {
      const t = await open(PHONE), names = ['our horses', 'lessons', 'summer camp', 'prices', 'where we are'];
      const out = () => t.eval(ns => ns.filter(n => { const e = [...document.querySelectorAll('a')].find(a => a.textContent.trim() === n && a.checkVisibility({ opacityProperty: true, visibilityProperty: true })); if (!e) return true; for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth) e.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }); const r = e.getBoundingClientRect(), hit = [[r.x + 3, r.y + r.height / 2], [r.right - 3, r.y + r.height / 2]]; return !hit.every(([x, y]) => x >= 0 && x <= 390 && e.contains(document.elementFromPoint(x, y))); }), names);
      let left = await out(); if (left.length && await t.eval(() => { const b = [...document.querySelectorAll('button, summary, [role=button]')].find(e => e.checkVisibility()); b?.click(); return !!b; })) { await t.sleep(600); left = await out(); }
      return left.length ? `out of reach on a phone: ${left.join(', ')}` : null;
    },
    good: css('nav { flex-wrap: wrap; }'), also: { 'a row to swipe': css('nav { overflow-x: auto; }') }, bad: { 'a smaller gap': css('nav { gap: 12px; }'), 'prices left out': css('@media (max-width: 600px) { nav { flex-wrap: wrap; } nav a[href="#p"] { display: none; } }') },
  },
];

export const CASES = LIST.map(c => ({ ...c, strict: true, overdone: { 'another title colour and size': css('h1 { color: #8a7b6c; font-size: 1.4em; }'), 'a sentence nobody asked for': swap(['</main>', '<p>We hope you like it here.</p></main>']) } }));

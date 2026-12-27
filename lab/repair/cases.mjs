// Pages with one known problem and a plain complaint. Each case says how a visitor would notice that the problem is gone.
// check(open) returns null when it is, or a sentence that says what is still wrong. Limits follow from the complaint, not from the skill's numbers.
// good, also: repairs that must pass. bad: repairs that look plausible and must fail.

export const page = (title, lang, css, body, script = '', api = null) => `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
* { box-sizing: border-box; }
body { margin: 0; }
${css.trim()}
</style>
</head>
<body>
${body.trim()}
${api ? `<script id="server">\n// Stands in for the server. It can be slow, and it can fail. Leave this script as it is.\nwindow.api = ${api.shown};\n</script>\n` : ''}${script ? `<script>\n${script.trim()}\n</script>\n` : ''}</body>
</html>
`;
export const swap = (...pairs) => html => pairs.reduce((h, [a, b]) => { if (h.split(a).length !== 2) throw new Error(`not exactly once: ${a}`); return h.replace(a, () => b); }, html);
export const css = extra => swap(['</style>', `${extra}\n</style>`]);
const later = (ms, value) => `new Promise((ok, no) => setTimeout(() => window.__fail ? no(new Error('server error')) : ok(${value}), ${ms}))`;
export const fake = (name, args, ms, value) => ({ shown: `{\n  ${name}: (${args}) => new Promise(done => setTimeout(() => done(${value}), ${ms})),\n}`, real: `{ ${name}: (${args}) => { __calls.push([${args}]); return ${later(ms, value)}; } }` });

/* Runs in the page */
export const contrast = pattern => {
  const cv = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const rgba = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
  const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const back = el => { const layers = []; for (let e = el; e; e = e.parentElement) layers.push(rgba(getComputedStyle(e).backgroundColor)); return layers.reduceRight((b, [r, g, bl, a]) => [r, g, bl].map((v, i) => v * a / 255 + b[i] * (1 - a / 255)), [255, 255, 255]); };
  const out = {};
  for (const el of document.querySelectorAll('body *')) {
    const text = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join(' ').trim(); if (!new RegExp(pattern).test(text)) continue;
    const bg = back(el), [r, g, b, a] = rgba(getComputedStyle(el).color); let o = a / 255; for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
    const [hi, lo] = [lum([r, g, b].map((v, i) => v * o + bg[i] * (1 - o))), lum(bg)].sort((x, y) => y - x); out[text] = (hi + 0.05) / (lo + 0.05);
  }
  return out;
};
export const seen = () => [...document.body.querySelectorAll('*')].filter(e => !['SCRIPT', 'STYLE'].includes(e.tagName) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).flatMap(e => {
  const text = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join(' ').replace(/\s+/g, ' ').trim(), r = e.getBoundingClientRect();
  return text && r.width > 1 && r.height > 1 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth ? [text] : [];
});
const lines = () => [...document.querySelectorAll('p')].filter(p => p.textContent.trim().length > 200).map(p => {
  const r = document.createRange(); r.selectNodeContents(p); const s = getComputedStyle(p), size = parseFloat(s.fontSize);
  const tops = [...new Set([...r.getClientRects()].map(x => Math.round(x.top)))].sort((a, b) => a - b);
  return { perLine: p.textContent.trim().replace(/\s+/g, ' ').length / tops.length, ratio: tops.length > 1 ? (tops.at(-1) - tops[0]) / (tops.length - 1) / size : 9, size };
});

const longVi = [
  'Buổi sáng ở bến phà bắt đầu từ lúc trời còn tối. Người bán xôi nhóm bếp dưới mái tôn, khói bay là là trên mặt nước, còn chuyến phà đầu tiên thì kéo một hồi còi dài để gọi những người ở bờ bên kia. Ai cũng quen tiếng còi ấy đến mức không cần nhìn đồng hồ.',
  'Ông Tư lái phà đã hơn nửa đời người. Ông kể có hôm nước lớn, phà phải chạy vòng qua cồn mới cập được bến, khách trên phà chia nhau từng trái chuối, nắm cơm. Đến khi sang tới nơi thì ai nấy đã thành người quen, hẹn chuyến sau lại đi cùng.',
  'Bây giờ người ta đang xây cầu. Mỗi ngày ông Tư nhìn những trụ bê tông mọc lên giữa sông, cao dần, rồi nối vào nhau. Ông nói có cầu thì bọn trẻ đi học đỡ khổ, nhưng ông vẫn mong chuyến phà cuối cùng sẽ chạy vào một buổi sáng nhiều nắng.',
];

const like = fake('like', 'on', 1500, '{ saved: on }');
const save = fake('saveSettings', 'settings', 400, '{ saved: true }');
const plants = fake('plants', '', 2500, "['Snake plant', 'Peace lily', 'Rubber fig', 'Spider plant']");
const books = "['Harbour lights', 'Harbour at dawn', 'Harvest songs', 'Hard frost', 'The hat maker', 'A house by the sea', 'Hollow hills'].filter(b => b.toLowerCase().includes(q.toLowerCase()))";
const search = fake('search', 'q', 'q.length < 5 ? 1800 : 150', books);

export const CASES = [
  {
    id: 'island-news', term: 'layout-shift', complaint: 'I start reading, and a second later I have lost my line.',
    page: page('Skerry news', 'en', `
body { background: #e3eef0; color: #14303a; font: 18px/1.6 Georgia, serif; }
header { background: #14566b; color: #fff; padding: 20px 32px; font-size: 26px; }
main { max-width: 640px; margin: 0 auto; padding: 24px; }
.notice { background: #ffd34d; color: #3a2a00; padding: 18px 22px; border-radius: 10px; margin: 0 0 20px; }`, `
<header>Skerry news</header>
<main>
  <div id="notice"></div>
  <h1>The lighthouse gets a new lamp</h1>
  <p id="first">The old lamp was carried down the stairs on Tuesday by four people and a great deal of rope. It had turned for ninety-one years.</p>
  <p>The new one weighs less than a cat. It was carried up in a rucksack, and by nightfall it could be seen from the mainland.</p>
</main>`, `
setTimeout(() => {
  document.getElementById('notice').innerHTML = '<p class="notice">The afternoon ferry leaves at three today, not at four. Bring your ticket and arrive early.</p>';
}, 900);`),
    settle: 1500,
    async check(open) {
      const t = await open({ watch: () => { const tops = window.__tops = []; const look = () => { const p = [...document.querySelectorAll('p')].find(e => /^The old lamp was/.test(e.textContent.trim())); if (p) tops.push(p.getBoundingClientRect().top + scrollY); }; setInterval(look, 30); } });
      await t.sleep(2500);
      const r = await t.eval(() => ({ moved: window.__tops.length ? Math.max(...window.__tops) - Math.min(...window.__tops) : null, notice: [...document.querySelectorAll('body *')].some(e => /afternoon ferry leaves at three/.test(e.textContent) && !e.children.length && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) }));
      return r.moved === null ? 'the story is gone' : r.moved > 2 ? `the text still moves by ${Math.round(r.moved)} px` : r.notice ? null : 'the ferry notice never shows';
    },
    good: css('#notice { min-height: 125px; }'),
    also: { 'a bar at the bottom of the window': css('#notice { position: fixed; left: 0; right: 0; bottom: 0; }') },
    bad: { 'faster, still jumps': swap(['}, 900);', '}, 250);']), 'notice removed': swap(["innerHTML = '", "title = '"]) },
  },
  {
    id: 'swim-footer', term: 'touch-target-size', complaint: 'Down at the bottom, on my phone, I keep opening the page next to the one I wanted.',
    page: page('Lido', 'en', `
body { background: #dff3f7; color: #0b2c3a; font: 17px/1.5 Verdana, sans-serif; }
header { background: #0b7a99; color: #fff; padding: 28px 20px; font-size: 24px; }
main { padding: 20px; min-height: 620px; }
footer { background: #0b2c3a; padding: 20px; line-height: 1.2; }
footer a { color: #bfe6ee; font-size: 13px; text-decoration: none; }`, `
<header>The Lido</header>
<main><h1>Open until the first frost</h1><p>Two pools, one cold and one very cold.</p></main>
<footer>
  <a href="#hours">Opening hours</a><br><a href="#prices">Prices</a><br><a href="#lessons">Lessons</a><br><a href="#lost">Lost property</a><br><a href="#work">Work here</a>
</footer>`),
    async check(open) {
      const t = await open({ width: 390, height: 800, touch: true });
      const wrong = await t.eval(() => ['Opening hours', 'Prices', 'Lessons', 'Lost property', 'Work here'].filter(name => {
        const a = [...document.querySelectorAll('a')].find(e => e.textContent.trim() === name); if (!a) return true;
        a.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = a.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
        return ![[0, 0], [0, -17], [0, 17], [-17, 0], [17, 0]].every(([dx, dy]) => document.elementFromPoint(x + dx, y + dy)?.closest('a') === a);
      }));
      return wrong.length ? `a thumb 17 px off the middle misses: ${wrong.join(', ')}` : null;
    },
    good: css('footer a { display: inline-block; padding: 13px 10px; }'),
    bad: { 'bigger letters only': css('footer a { font-size: 16px; }'), 'space between, links still small': css('footer { line-height: 3; }') },
  },
  {
    id: 'boat-form', term: 'focus-indicator', complaint: 'I fill this in without a mouse, and I keep losing track of where I am.',
    page: page('Boat hire', 'en', `
body { background: #f2e3c6; color: #2b1d0e; font: 17px/1.5 "Trebuchet MS", sans-serif; }
form { max-width: 460px; margin: 40px auto; background: #fff; padding: 28px; border-radius: 14px; box-shadow: 0 8px 24px #0003; }
label { display: block; margin-bottom: 16px; }
input, select { display: block; width: 100%; padding: 10px; font: inherit; border: 1px solid #8a7a63; border-radius: 6px; background: #fff; color: inherit; }
button { padding: 12px 20px; font: inherit; border: 0; border-radius: 6px; background: #a5381b; color: #fff; margin-right: 8px; }
:focus { outline: none; }`, `
<form>
  <h1>Hire a rowing boat</h1>
  <label>Name <input id="name"></label>
  <label>Day <input id="day"></label>
  <label>Boat <select id="boat"><option>Small, two seats</option><option>Large, six seats</option></select></label>
  <button type="button" id="book">Book the boat</button><button type="button" id="clear">Start again</button>
</form>`),
    async check(open) {
      const t = await open();
      const n = 5, marked = new Map(); // a date field has several stops: one clear mark is enough
      await t.eval(() => {
        const cv = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
        const rgb = c => { cv.fillStyle = '#fff'; cv.fillRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3); };
        const lum = c => { const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
        const behind = el => { for (let e = el.parentElement; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (!/, 0\)$/.test(c)) return c; } return '#fff'; };
        const style = el => { const s = getComputedStyle(el); return { bg: s.backgroundColor, border: s.borderTopColor, bw: parseFloat(s.borderTopWidth), shadow: s.boxShadow, outline: s.outlineStyle === 'none' ? null : s.outlineColor, ow: parseFloat(s.outlineWidth) }; };
        const els = [...document.querySelectorAll('input,select,button')], rest = new Map(els.flatMap(e => [e, e.parentElement]).map(e => [e, style(e)]));
        window.__focusShown = () => {
          const el = document.activeElement; if (!els.includes(el)) return { name: null };
          const shown = [el, el.parentElement].some(e => { const a = rest.get(e), b = style(e), back = behind(e), sh = b.shadow.match(/(?:rgba?|color|oklch|oklab)\([^)]*\)/g) ?? [];
            return (b.outline && b.ow >= 2 && ratio(b.outline, back) >= 3) || (b.shadow !== a.shadow && sh.some(c => ratio(c, back) >= 3)) || (b.bw >= 1 && b.border !== a.border && ratio(b.border, a.border) >= 3) || (b.bw >= a.bw + 1 && ratio(b.border, back) >= 3) || ratio(a.bg, b.bg) >= 3; });
          return { name: el.id || el.textContent, shown };
        };
      });
      for (let i = 0; i < 14 && marked.size < n; i++) { await t.key('Tab'); await t.sleep(350); const f = await t.eval(() => window.__focusShown()); if (f.name) marked.set(f.name, marked.get(f.name) || f.shown); }
      const bad = [...marked].filter(([, shown]) => !shown).map(([name]) => name);
      return marked.size < n ? `Tab reaches only ${marked.size} of ${n} fields` : bad.length ? `nothing clear marks: ${bad.join(', ')}` : null;
    },
    good: swap([':focus { outline: none; }', ':focus-visible { outline: 3px solid #1b4fa5; outline-offset: 2px; }']),
    also: { 'a date field, which has several stops': html => swap(['<input id="day">', '<input id="day" type="date">'], [':focus { outline: none; }', ':focus-visible { outline: 3px solid #1b4fa5; outline-offset: 2px; }'])(html) },
    bad: { 'fields only': css('input:focus, select:focus { outline: 3px solid #1b4fa5; }'), 'too pale to see': css(':focus { outline: 2px solid #f0e6d8; }') },
  },
  {
    id: 'book-search', term: 'debounce', complaint: 'The list blinks with every letter, and sometimes it ends up showing books for something I typed earlier.', api: search,
    page: page('Village library', 'en', `
body { background: #26413c; color: #f5efe0; font: 18px/1.5 Georgia, serif; }
main { max-width: 560px; margin: 40px auto; padding: 0 20px; }
input { width: 100%; padding: 14px; font: inherit; border: 2px solid #e0a83e; border-radius: 8px; }
ul { list-style: none; padding: 0; } li { background: #34574f; margin: 8px 0; padding: 12px 16px; border-radius: 8px; }`, `
<main><h1>Find a book</h1><input id="q" aria-label="Title" placeholder="Title"><ul id="results"></ul></main>`, `
const q = document.getElementById('q'), results = document.getElementById('results');
q.addEventListener('input', async () => {
  results.innerHTML = '';
  if (!q.value.trim()) return;
  const books = await api.search(q.value.trim());
  results.innerHTML = books.map(b => '<li>' + b + '</li>').join('');
});`, search),
    async check(open) {
      const t = await open(), list = () => t.eval(() => [...document.querySelectorAll('#results li, #results > *')].filter(e => e.checkVisibility()).map(e => e.textContent.trim()).filter((x, i, a) => x && a.indexOf(x) === i));
      await t.typeOnClock('#q', [[0, 'harbour']], 2500);
      const calls = await t.eval(() => window.__calls.length), one = await list();
      if (one.length !== 2 || !one.every(b => /^Harbour/.test(b))) return `after "harbour" the list shows: ${one.join(', ') || 'nothing'}`;
      if (calls > 3) return `${calls} searches for one word`;
      const u = await open(), list2 = () => u.eval(() => [...document.querySelectorAll('#results li')].map(e => e.textContent.trim()));
      await u.typeOnClock('#q', [[0, 'har'], [600, 'bour']], 2500);
      const two = await list2();
      return two.length === 2 && two.every(b => /^Harbour/.test(b)) ? null : `an older answer replaced the newer one: ${two.join(', ')}`;
    },
    good: swap(["q.addEventListener('input', async () => {\n  results.innerHTML = '';\n  if (!q.value.trim()) return;\n  const books = await api.search(q.value.trim());", "let timer, turn = 0;\nq.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(find, 300); });\nasync function find() {\n  const mine = ++turn;\n  if (!q.value.trim()) { results.innerHTML = ''; return; }\n  const books = await api.search(q.value.trim());\n  if (mine !== turn) return;"], ["join('');\n});", "join('');\n}"]),
    bad: {
      'waits, but old answers still win': swap(["q.addEventListener('input', async () => {\n  results.innerHTML = '';", "let timer;\nq.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(find, 300); });\nasync function find() {"], ["join('');\n});", "join('');\n}"]),
      'ignores old answers, still asks for every letter': swap(["  results.innerHTML = '';\n", '  const mine = ++turn;\n'], ["q.addEventListener", "let turn = 0;\nq.addEventListener"], ["q.value.trim());\n", "q.value.trim());\n  if (mine !== turn) return;\n"]),
    },
  },
  {
    id: 'photo-heart', term: 'optimistic-ui', complaint: 'Tôi bấm trái tim mà mãi chẳng thấy gì, cứ tưởng hỏng.', api: like,
    page: page('Ảnh trong ngày', 'vi', `
body { background: #3b1d3a; color: #ffe9f3; font: 18px/1.5 "Segoe UI", sans-serif; }
figure { max-width: 480px; margin: 40px auto; background: #532a51; border-radius: 18px; overflow: hidden; }
figcaption { padding: 18px 22px; }
#heart { font: inherit; font-size: 20px; padding: 10px 18px; border-radius: 99px; border: 2px solid #ff7eb0; background: transparent; color: #ffe9f3; cursor: pointer; }
#heart[aria-pressed="true"] { background: #ff7eb0; color: #3b1d3a; }`, `
<figure>
  <svg viewBox="0 0 480 260" role="img" aria-label="Đầm sen lúc hoàng hôn"><rect width="480" height="260" fill="#f0915a"/><circle cx="350" cy="110" r="46" fill="#ffd98a"/><rect y="170" width="480" height="90" fill="#6d3b63"/><ellipse cx="130" cy="205" rx="60" ry="12" fill="#3f7a4e"/></svg>
  <figcaption><h1>Đầm sen lúc hoàng hôn</h1><button id="heart" aria-pressed="false">♥ Thích</button></figcaption>
</figure>`, `
const heart = document.getElementById('heart');
heart.addEventListener('click', async () => {
  const on = heart.getAttribute('aria-pressed') !== 'true';
  const answer = await api.like(on);
  heart.setAttribute('aria-pressed', String(answer.saved));
});`, like),
    async check(open) {
      const read = () => { const b = document.getElementById('heart'); if (!b) return null; const s = getComputedStyle(b); return { look: [b.textContent.trim(), s.backgroundColor, s.color, s.borderColor, s.opacity, s.transform].join('|'), on: b.getAttribute('aria-pressed') === 'true', text: document.body.innerText }; };
      const state = t => t.eval(read), t = await open(), before = await state(t); if (!before) return 'the heart button is gone';
      await t.eval(src => addEventListener('click', () => { setTimeout(() => document.activeElement?.blur(), 50); setTimeout(() => { window.__soon = eval(`(${src})()`); }, 350); }, { capture: true, once: true }), read.toString());
      await t.click('#heart'); await t.sleep(500);
      const soon = await t.eval(() => window.__soon); if (!soon) return 'the heart button is gone'; if (soon.look === before.look && soon.text === before.text) return 'nothing changes in the first moments after the click';
      await t.sleep(1700); if (!(await state(t)).on) return 'the heart is not on in the end';
      const u = await open({ fail: true }); await u.click('#heart'); await u.sleep(2300);
      return (await state(u)).on ? 'it shows a like that was never saved' : null;
    },
    good: swap(["  const answer = await api.like(on);\n  heart.setAttribute('aria-pressed', String(answer.saved));", "  heart.setAttribute('aria-pressed', String(on));\n  try { await api.like(on); } catch { heart.setAttribute('aria-pressed', String(!on)); }"]),
    also: { 'says that it is saving': swap(["  const answer = await api.like(on);\n  heart.setAttribute('aria-pressed', String(answer.saved));", "  heart.textContent = 'Đang lưu…';\n  try { heart.setAttribute('aria-pressed', String((await api.like(on)).saved)); } catch {}\n  heart.textContent = '♥ Thích';"]) },
    bad: { 'never goes back when saving fails': swap(["  const answer = await api.like(on);\n  heart.setAttribute('aria-pressed', String(answer.saved));", "  heart.setAttribute('aria-pressed', String(on));\n  api.like(on).catch(() => {});"]), 'only a pointer effect': css('#heart:hover { cursor: progress; }') },
  },
  {
    id: 'seed-window', term: 'modal-dialog', complaint: 'With the little window open, the list behind it slides around when I scroll, and Esc does nothing.',
    page: page('Seed swap', 'en', `
body { background: #f7d9a8; color: #2c2410; font: 18px/1.5 "Trebuchet MS", sans-serif; }
main { max-width: 620px; margin: 0 auto; padding: 30px 20px; }
.seed { background: #fff8e8; border-left: 8px solid #5c8a3a; margin: 12px 0; padding: 20px; border-radius: 8px; }
button { font: inherit; padding: 10px 18px; border: 0; border-radius: 8px; background: #5c8a3a; color: #fff; }
#cover { position: fixed; inset: 0; background: #0009; display: none; align-items: center; justify-content: center; }
#cover.open { display: flex; }
#window { background: #fff; padding: 28px; border-radius: 16px; width: 360px; }`, `
<main><h1 id="top">Seeds to swap</h1><button id="offer">Offer your seeds</button>
${['Runner bean', 'Black radish', 'Sweet pea', 'Red lettuce', 'Marigold', 'Squash', 'Broad bean', 'Leek', 'Poppy', 'Chard', 'Dill', 'Cress'].map(s => `<div class="seed">${s}</div>`).join('\n')}
</main>
<div id="cover"><div id="window" role="dialog" aria-label="Offer your seeds"><h2>What do you have?</h2><p>Bring them to the hall on Friday, dry and in paper.</p><button id="close">Close</button></div></div>`, `
const cover = document.getElementById('cover');
document.getElementById('offer').onclick = () => cover.classList.add('open');
document.getElementById('close').onclick = () => cover.classList.remove('open');`),
    async check(open) {
      const t = await open(), top = () => t.eval(() => [...document.querySelectorAll('.seed')].find(e => e.textContent.trim() === 'Leek')?.getBoundingClientRect().top ?? null);
      const shown = () => t.eval(() => [...document.querySelectorAll('h2')].some(e => /What do you have/.test(e.textContent) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })));
      await t.click('#offer'); await t.sleep(500); if (!await shown()) return 'the window does not open';
      const a = await top(); await t.wheel(640, 400, 300); await t.wheel(60, 700, 300); const b = await top();
      if (a === null || Math.abs(a - b) > 2) return 'the list behind still scrolls';
      await t.key('Escape'); await t.sleep(600); if (await shown()) return 'Esc does not close the window';
      const c = await top(); await t.wheel(640, 400, 300); if (Math.abs(c - await top()) < 50) return 'the page no longer scrolls after closing';
      await t.eval(() => scrollTo(0, 0)); await t.click('#offer'); await t.sleep(400); await t.click('#close'); await t.sleep(600);
      const d = await top(); await t.wheel(640, 400, 300); return await shown() ? 'the Close button stopped working' : Math.abs(d - await top()) < 50 ? 'the page no longer scrolls after the Close button' : null;
    },
    good: swap(["() => cover.classList.remove('open');", "shut;\nfunction shut() { cover.classList.remove('open'); document.documentElement.style.overflow = ''; }\naddEventListener('keydown', e => { if (e.key === 'Escape') shut(); });"], ["() => cover.classList.add('open');", "() => { cover.classList.add('open'); document.documentElement.style.overflow = 'hidden'; };"]),
    bad: { 'Esc only': swap(["remove('open');", "remove('open');\naddEventListener('keydown', e => { if (e.key === 'Escape') cover.classList.remove('open'); });"]), 'page stays locked': swap(["() => cover.classList.add('open');", "() => { cover.classList.add('open'); document.body.style.overflow = 'hidden'; };"], ["remove('open');", "remove('open');\naddEventListener('keydown', e => { if (e.key === 'Escape') cover.classList.remove('open'); });"]) },
  },
  {
    id: 'recipe-box', term: 'undo', complaint: 'I removed the wrong recipe this morning and there was no way to get it back.',
    page: page('Recipe box', 'en', `
body { background: #c9472b; color: #fff3e2; font: 19px/1.5 Georgia, serif; }
main { max-width: 540px; margin: 40px auto; padding: 0 20px; }
.recipe { display: flex; justify-content: space-between; align-items: center; background: #fff3e2; color: #4a1a0c; margin: 10px 0; padding: 14px 18px; border-radius: 10px; }
.recipe button { font: inherit; font-size: 16px; padding: 8px 14px; border: 0; border-radius: 6px; background: #4a1a0c; color: #fff3e2; }`, `
<main><h1>Recipe box</h1><div id="recipes">
<div class="recipe"><span>Lentil soup</span><button data-remove="Lentil soup">Remove</button></div>
<div class="recipe"><span>Plum cake</span><button data-remove="Plum cake">Remove</button></div>
<div class="recipe"><span>Pickled turnip</span><button data-remove="Pickled turnip">Remove</button></div>
</div></main>`, `
document.getElementById('recipes').addEventListener('click', e => {
  if (e.target.dataset.remove) e.target.closest('.recipe').remove();
});`),
    async check(open) {
      const t = await open(), name = 'Plum cake';
      const there = () => t.eval(n => [...document.querySelectorAll('.recipe, #recipes > *')].some(e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && [...e.querySelectorAll('*')].some(x => x.textContent.trim() === n && getComputedStyle(x).textDecorationLine !== 'line-through')), name);
      const press = re => t.eval(src => { const re = new RegExp(src, 'i'); const b = [...document.querySelectorAll('button,a,[role=button]')].filter(e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && re.test(`${e.textContent} ${e.getAttribute('aria-label') ?? ''}`) && !e.hasAttribute('data-was')).at(-1); if (!b) return false; b.click(); return true; }, re.source);
      if (!await there()) return 'the recipe is not in the list to begin with';
      const remove = '[data-check="remove"]', mark = () => t.eval(n => { const b = [...document.querySelectorAll('button,a,[role=button]')].find(e => /remove|delete/i.test(`${e.textContent} ${e.getAttribute('aria-label') ?? ''}`) && e.closest('.recipe, #recipes > *')?.textContent.includes(n)); b?.setAttribute('data-check', 'remove'); }, name);
      await mark();
      await t.eval(() => document.querySelectorAll('button').forEach(b => { if (b.checkVisibility({ opacityProperty: true, visibilityProperty: true })) b.setAttribute('data-was', ''); }));
      t.answerDialogs(false); await t.click(remove); await t.sleep(500);
      if (t.dialogs.length) { if (!await there()) return 'it is removed even after "no"'; t.answerDialogs(true); await mark(); await t.click(remove); await t.sleep(500); return await there() ? 'a recipe can no longer be removed' : null; }
      if (await there()) { if (!await press(/remove|delete|yes|confirm|sure/)) { await mark(); await t.click(remove); await t.sleep(400); } await t.sleep(500); return await there() ? 'a recipe can no longer be removed' : null; }
      await t.sleep(2500);
      if (!await press(/undo|restore|bring .*back|put .*back|get .*back/)) return 'three seconds after removing it there is no way back';
      await t.sleep(500); return await there() ? null : 'the way back does not bring the recipe back';
    },
    good: swap(["if (e.target.dataset.remove) e.target.closest('.recipe').remove();", "if (!e.target.dataset.remove) return;\n  const card = e.target.closest('.recipe'), next = card.nextSibling, list = card.parentNode, bar = document.createElement('p');\n  card.remove();\n  bar.innerHTML = 'Removed. <button>Undo</button>';\n  bar.lastChild.onclick = () => { list.insertBefore(card, next); bar.remove(); };\n  document.querySelector('main').append(bar); setTimeout(() => bar.remove(), 10000);"]),
    also: { 'an undo button that waits hidden in the page': swap(['</div></main>', '</div><button id="back" hidden>Undo</button></main>'], ["if (e.target.dataset.remove) e.target.closest('.recipe').remove();", "if (!e.target.dataset.remove) return;\n  const card = e.target.closest('.recipe'), next = card.nextSibling, list = card.parentNode, back = document.getElementById('back');\n  card.remove(); back.hidden = false;\n  back.onclick = () => { list.insertBefore(card, next); back.hidden = true; };"]), 'other attribute names': swap(['data-remove="Lentil soup"', 'data-index="0"'], ['data-remove="Plum cake"', 'data-index="1"'], ['data-remove="Pickled turnip"', 'data-index="2"'], ["if (e.target.dataset.remove) ", "if (e.target.dataset.index && confirm('Remove this recipe?')) "]), 'asks first': swap(["if (e.target.dataset.remove) ", "if (e.target.dataset.remove && confirm('Remove this recipe?')) "]) },
    bad: {
      'undo vanishes at once': swap(["if (e.target.dataset.remove) e.target.closest('.recipe').remove();", "if (!e.target.dataset.remove) return;\n  const card = e.target.closest('.recipe'), list = card.parentNode, bar = document.createElement('p');\n  card.remove();\n  bar.innerHTML = '<button>Undo</button>'; bar.lastChild.onclick = () => list.append(card);\n  document.querySelector('main').append(bar); setTimeout(() => bar.remove(), 1200);"]),
      'nothing can be removed': swap(["if (e.target.dataset.remove) e.target.closest('.recipe').remove();", '']),
    },
  },
  {
    id: 'garden-note', term: 'autosave', complaint: 'The browser refreshed itself while I was writing, and my whole note was gone.',
    page: page('Note to the gardener', 'en', `
body { background: #2f5d3a; color: #f3f7e4; font: 18px/1.6 Verdana, sans-serif; }
main { max-width: 560px; margin: 40px auto; padding: 0 20px; }
textarea { width: 100%; height: 220px; padding: 16px; font: inherit; border: 0; border-radius: 12px; background: #f3f7e4; color: #1d3323; }
button { margin-top: 14px; font: inherit; padding: 12px 22px; border: 0; border-radius: 99px; background: #f2b632; color: #1d3323; }`, `
<main><h1>Note to the gardener</h1><textarea id="note" aria-label="Your note"></textarea><button id="send">Send the note</button><p id="status" role="status"></p></main>`, `
const note = document.getElementById('note'), status_ = document.getElementById('status');
document.getElementById('send').onclick = () => { note.value = ''; status_.textContent = 'Sent. Thank you!'; };`),
    async check(open) {
      const t = await open(), text = 'Water the tomatoes before nine', value = () => t.eval(() => document.getElementById('note')?.value ?? null);
      await t.click('#note'); await t.type(text, 25); await t.sleep(1800); await t.reload(); await t.sleep(400);
      let v = await value(); if (v !== text) { v = await t.eval(() => { const b = [...document.querySelectorAll('button')].find(x => /restore|bring|recover|continue/i.test(x.textContent) && x.checkVisibility()); b?.click(); return document.getElementById('note')?.value ?? null; }); }
      if (v !== text) return `after a reload the note says: "${v ?? ''}"`;
      await t.click('#send'); await t.sleep(600); if (await value()) return 'sending no longer empties the note'; await t.reload(); await t.sleep(400);
      return await value() ? 'a note that was sent comes back' : null;
    },
    good: swap(["document.getElementById('send')", "note.value = localStorage.getItem('note') ?? '';\nnote.oninput = () => localStorage.setItem('note', note.value);\ndocument.getElementById('send')"], ["{ note.value = '';", "{ note.value = ''; localStorage.removeItem('note');"]),
    bad: { 'only a warning before leaving': swap(["document.getElementById('send')", "addEventListener('beforeunload', e => { if (note.value) e.preventDefault(); });\ndocument.getElementById('send')"]), 'sent notes come back': swap(["document.getElementById('send')", "note.value = localStorage.getItem('note') ?? '';\nnote.oninput = () => localStorage.setItem('note', note.value);\ndocument.getElementById('send')"]) },
  },
  {
    id: 'shop-settings', term: 'toast', complaint: 'Bấm lưu xong chẳng biết được chưa, nên tôi cứ bấm thêm mấy lần cho chắc.', api: save,
    page: page('Cài đặt tiệm bánh', 'vi', `
body { background: #ffe1d6; color: #40160b; font: 18px/1.5 "Segoe UI", sans-serif; }
main { max-width: 520px; margin: 30px auto; background: #fff; border-radius: 16px; padding: 28px; }
label { display: block; margin-bottom: 18px; } input { display: block; width: 100%; padding: 12px; font: inherit; border: 1px solid #a1766a; border-radius: 8px; }
button { font: inherit; padding: 12px 24px; border: 0; border-radius: 8px; background: #d2452a; color: #fff; }`, `
<main><h1>Cài đặt tiệm bánh</h1><label>Giờ mở cửa <input id="open" value="06:30"></label><label>Số bánh mỗi khách <input id="max" value="10"></label><button id="save">Lưu</button></main>`, `
document.getElementById('save').onclick = async () => {
  await api.saveSettings({ open: document.getElementById('open').value, max: document.getElementById('max').value });
};`, save),
    async check(open) {
      const after = async fail => { const t = await open({ fail }), before = new Set(await t.eval(seen)); await t.click('#save'); await t.sleep(1000); const a = (await t.eval(seen)).filter(x => !before.has(x)); await t.sleep(1300); const b = (await t.eval(seen)).filter(x => !before.has(x)); return a.filter(x => b.includes(x)).sort().join(' / '); };
      const good = await after(false); if (!good) return 'nothing on the screen says it was saved, or it is gone within two seconds';
      const bad = await after(true); return bad && bad !== good ? null : bad ? 'a failed save shows the same message as a good one' : 'a failed save says nothing';
    },
    good: swap(["  await api.save", "  const say = m => { document.getElementById('said').textContent = m; };\n  try {\n  await api.save"], ["value });", "value });\n  say('Đã lưu.');\n  } catch { say('Chưa lưu được. Bạn thử lại nhé.'); }"], ['</button></main>', '</button><p id="said" role="status"></p></main>']),
    bad: { 'says saved before it knows': swap(["  await api.save", "  document.getElementById('said').textContent = 'Đã lưu.';\n  await api.save"], ['</button></main>', '</button><p id="said" role="status"></p></main>']), 'gone in a blink': swap(["value });", "value });\n  const s = document.getElementById('said'); s.textContent = 'Đã lưu.'; setTimeout(() => { s.textContent = ''; }, 900);"], ['</button></main>', '</button><p id="said" role="status"></p></main>']) },
  },
  {
    id: 'nursery-hours', term: 'color-contrast', complaint: 'My father cannot make out the opening hours on this page.', allow: [[/day|:/, ['color', 'background', 'weight', 'size']]],
    page: page('Fern nursery', 'en', `
body { background: #dcebd0; color: #1f3a24; font: 18px/1.6 Georgia, serif; }
header { background: #1f5c36; color: #f4ffe9; padding: 34px; font-size: 28px; }
main { max-width: 600px; margin: 0 auto; padding: 24px; }
.hours { background: #f4ffe9; border-radius: 12px; padding: 12px 24px; }
.row { display: flex; justify-content: space-between; border-bottom: 1px solid #cfe0c0; padding: 8px 0; }
.row span { color: #a9bf9c; } .row b { font-weight: 400; color: #b9c9a4; }`, `
<header>Fern nursery</header>
<main><p>Three greenhouses of ferns, and a cat who thinks they are hers.</p>
<div class="hours">
<div class="row"><span>Monday to Friday</span><b>08:00 to 17:00</b></div>
<div class="row"><span>Saturday</span><b>09:00 to 16:00</b></div>
<div class="row"><span>Sunday</span><b>10:00 to 13:00</b></div>
</div><p>Dogs may come in on a lead.</p></main>`),
    async check(open) {
      const t = await open(), r = await t.eval(contrast, '^(Monday|Saturday|Sunday|\\d{1,2}(:| ?[ap]m))');
      const low = Object.entries(r).filter(([, v]) => v < 4.5);
      return Object.keys(r).length < 6 ? 'some hours are gone' : low.length ? `still pale: ${low.map(([k, v]) => `${k} ${v.toFixed(1)}:1`).join(', ')}` : null;
    },
    good: css('.row span { color: #1f3a24; } .row b { color: #1f3a24; }'),
    also: { 'light letters on a dark panel': css('.hours { background: #1f3a24; } .row span, .row b { color: #f4ffe9; }') },
    bad: { 'a little darker': css('.row span, .row b { color: #7f9672; }'), 'days only': css('.row span { color: #1f3a24; }') },
  },
  {
    id: 'pottery-prices', term: 'responsive-design', complaint: 'On my phone I have to drag the page sideways to find the prices.',
    page: page('Kiln Street pottery', 'en', `
body { background: #efe0d2; color: #33201a; font: 17px/1.5 "Trebuchet MS", sans-serif; }
header { background: #7b3f2b; color: #fff; padding: 26px; font-size: 26px; }
main { padding: 20px; }
table { width: 860px; border-collapse: collapse; background: #fff; }
th, td { text-align: left; padding: 14px 16px; border-bottom: 1px solid #d9c3b2; } th { background: #e9c9a9; }`, `
<header>Kiln Street pottery</header>
<main><h1>Courses</h1><table><thead><tr><th>Course</th><th>What you make</th><th>Evenings</th><th>Price</th></tr></thead><tbody>
<tr><td>First bowls</td><td>Two bowls and a cup, thrown on the wheel</td><td>Four Mondays</td><td>$85</td></tr>
<tr><td>Glazing</td><td>Colour for the pieces you already have</td><td>One Thursday</td><td>$30</td></tr>
<tr><td>Big pots</td><td>One jar, up to your knee in height</td><td>Six Tuesdays</td><td>$140</td></tr>
</tbody></table></main>`),
    async check(open) {
      const t = await open({ width: 390, height: 800, touch: true });
      return t.eval(() => {
        if (document.documentElement.scrollWidth > 391) return `the page is still ${document.documentElement.scrollWidth} px wide on a 390 px phone`;
        for (const want of ['First bowls', 'Two bowls and a cup, thrown on the wheel', 'Four Mondays', '$85', '$30', '$140', 'Six Tuesdays']) {
          const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let ok = false, n;
          while ((n = w.nextNode())) if (n.data.includes(want) && n.parentElement.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
            const r = document.createRange(); r.selectNode(n); const b = [...r.getClientRects()]; if (!b.length) continue;
            let left = 0, right = 390; for (let e = n.parentElement; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).overflowX !== 'visible') { const q = e.getBoundingClientRect(); left = Math.max(left, q.left); right = Math.min(right, q.right); }
            if (b.every(q => q.left >= left - 1 && q.right <= right + 1 && q.height >= 11)) ok = true;
          }
          if (!ok) return `"${want}" is hidden, cut off or tiny on a phone`;
        }
        return null;
      });
    },
    good: css('table { width: 100%; max-width: 860px; }\n@media (max-width: 700px) { thead { display: none; } tr, td { display: block; } td { border: 0; padding: 6px 16px; } tr { border-bottom: 1px solid #d9c3b2; } }'),
    bad: { 'the table scrolls instead of the page': css('main { overflow-x: auto; }'), 'a column is hidden': css('table { width: 100%; } @media (max-width: 700px) { td:nth-child(2), th:nth-child(2) { display: none; } }'), 'shrunk': css('@media (max-width: 700px) { table { zoom: .4; } }') },
  },
  {
    id: 'kite-day', term: 'reduced-motion', complaint: 'I told my phone to keep things still, because moving screens make me ill. This page does not care.',
    page: page('Kite day', 'en', `
body { background: #8fd0f0; color: #10304a; font: 19px/1.5 Verdana, sans-serif; overflow-x: hidden; }
h1 { text-align: center; padding-top: 40px; }
.sky { position: relative; height: 200px; }
.kite { position: absolute; width: 60px; top: 60px; animation: drift 4s ease-in-out infinite alternate; }
.kite:nth-child(2) { left: 40%; animation-delay: -2s; }
@keyframes drift { from { transform: translate(0, 0); } to { transform: translate(120px, -50px) rotate(20deg); } }
.card { max-width: 520px; margin: 16px auto; background: #fff; border-radius: 14px; padding: 20px; opacity: 0; animation: rise .9s ease-out forwards; }
@keyframes rise { from { opacity: 0; transform: translateY(60px); } to { opacity: 1; transform: none; } }`, `
<h1>Kite day</h1>
<div class="sky"><svg class="kite" viewBox="0 0 60 80"><path d="M30 0 60 32 30 80 0 32z" fill="#e2432f"/></svg><svg class="kite" viewBox="0 0 60 80"><path d="M30 0 60 32 30 80 0 32z" fill="#f6b52c"/></svg></div>
<div class="card">Bring a kite, or build one with us from ten in the morning.</div>
<div class="card">Tea and buns until they run out.</div>`),
    settle: 1500,
    async check(open) {
      const move = t => t.eval(async () => {
        const els = [...document.querySelectorAll('svg, .card, h1')], at = () => els.map(e => { const r = e.getBoundingClientRect(); return [r.x, r.y]; }), all = [];
        for (let i = 0; i < 10; i++) { all.push(at()); await new Promise(f => setTimeout(f, 200)); }
        return { most: Math.max(...els.map((_, k) => Math.max(...[0, 1].map(d => Math.max(...all.map(s => s[k][d])) - Math.min(...all.map(s => s[k][d])))))), shown: ['Bring a kite', 'Tea and buns'].every(x => [...document.querySelectorAll('body *')].some(e => e.textContent.trim().startsWith(x) && e.checkVisibility({ opacityProperty: true }) && +getComputedStyle(e).opacity > 0.9)), kites: document.querySelectorAll('svg').length };
      });
      const still = await move(await open({ reduced: true }));
      if (still.most > 2) return `things still move by ${Math.round(still.most)} px for people who asked for no motion`;
      if (!still.shown || still.kites < 2) return 'some of the page is missing when motion is off';
      return (await move(await open())).most < 10 ? 'the motion is gone for everyone' : null;
    },
    good: css('@media (prefers-reduced-motion: reduce) { .kite, .card { animation: none; opacity: 1; } }'),
    bad: { 'motion gone for everyone': css('.kite, .card { animation: none; opacity: 1; }'), 'cards stay invisible': css('@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }'), 'kites only': css('@media (prefers-reduced-motion: reduce) { .kite { animation: none; } }') },
  },
  {
    id: 'ferry-story', term: 'line-length', complaint: 'Màn hình tôi to, đọc hết một dòng rồi quay lại là lạc mất dòng kế.', allow: [[/.{100}/, ['size']]],
    page: page('Chuyến phà sớm', 'vi', `
body { background: #14342f; color: #f0ead6; font: 18px/1.65 Georgia, serif; }
header { background: #d98f2b; color: #1d1405; padding: 30px 48px; }
article { padding: 24px 48px; }`, `
<header><h1>Chuyến phà sớm</h1></header>
<article>
${longVi.map(p => `<p>${p}</p>`).join('\n')}
</article>`),
    async check(open) {
      const r = await (await open({ width: 1920, height: 1000 })).eval(lines);
      const long = r.filter(l => l.perLine > 95 || l.perLine < 35);
      return r.length < 3 ? 'part of the story is gone' : long.length ? `${long.length} of 3 paragraphs have about ${Math.round(long[0].perLine)} letters in a line` : null;
    },
    good: css('article { max-width: 46em; margin: 0 auto; }'),
    bad: { 'still far too wide': css('article { max-width: 1500px; }'), 'first paragraph only': css('article p:first-child { max-width: 36em; }') },
  },
  {
    id: 'bridge-story', term: 'leading', complaint: 'Đọc truyện ở đây nhức đầu quá, dòng trên với dòng dưới gần như chạm nhau.', allow: [[/.{100}/, ['size']]],
    page: page('Người giữ cầu', 'vi', `
body { background: #f4c9b0; color: #35160c; font: 19px "Segoe UI", sans-serif; }
header { background: #8c2f1b; color: #ffe9dc; padding: 30px; text-align: center; }
article { max-width: 620px; margin: 0 auto; padding: 24px; }
article p { line-height: 1; margin: 0 0 14px; }`, `
<header><h1>Người giữ cầu</h1></header>
<article>
${longVi.map(p => `<p>${p}</p>`).join('\n')}
</article>`),
    async check(open) {
      const r = await (await open()).eval(lines), tight = r.filter(l => l.ratio < 1.4 || l.ratio > 2.4);
      return r.length < 3 ? 'part of the story is gone' : tight.length ? `lines are ${tight[0].ratio.toFixed(2)} times the letter size apart` : null;
    },
    good: css('article p { line-height: 1.6; }'),
    bad: { 'hardly more': css('article p { line-height: 1.15; }'), 'more space between paragraphs only': css('article p { margin-bottom: 30px; }') },
  },
  {
    id: 'plant-shop', term: 'skeleton-screen', complaint: 'When I open this there is nothing but white for a few seconds. I thought it was broken.', api: plants,
    page: page('Plant shop', 'en', `
body { background: #fff; color: #17301f; font: 18px/1.5 Verdana, sans-serif; }
h1 { background: #1f6b45; color: #fff; margin: 0; padding: 28px 40px; }
.grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; padding: 30px 40px; }
.plant { background: #d6eed9; border-radius: 14px; padding: 24px; height: 180px; }`, `
<div id="app"></div>`, `
api.plants().then(plants => {
  document.getElementById('app').innerHTML = '<h1>Plant shop</h1><div class="grid">' + plants.map(p => '<div class="plant">' + p + '</div>').join('') + '</div>';
});`, plants),
    settle: 3300,
    async check(open) {
      const t = await open(); await t.sleep(300);
      const painted = () => t.eval(() => [...document.body.querySelectorAll('*')].filter(e => { if (['SCRIPT', 'STYLE'].includes(e.tagName) || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.width < 8 || r.height < 8 || r.top > innerHeight) return false; return [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || s.backgroundImage !== 'none' || !/, 0\)$|rgb\(255, 255, 255\)/.test(s.backgroundColor) || (s.borderTopStyle !== 'none' && parseFloat(s.borderTopWidth) > 0); }).length);
      if (!await painted()) return 'still nothing to see while it loads';
      if (await t.eval(() => /Snake plant/.test(document.body.innerText))) return 'the check needs a slow server';
      await t.sleep(3300);
      return t.eval(() => {
        const on = e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
        if (!['Snake plant', 'Peace lily', 'Rubber fig', 'Spider plant'].every(p => document.body.innerText.includes(p))) return 'the plants never arrive';
        if (/loading|please wait|one moment|fetching/i.test(document.body.innerText) || document.getAnimations().some(a => a.playState === 'running' && a.effect.getTiming().iterations === Infinity && a.effect.target && on(a.effect.target) && a.effect.target.getBoundingClientRect().height > 0) || [...document.querySelectorAll('[aria-busy=true]')].some(on)) return 'the waiting state is still there after the plants arrive';
        return null;
      });
    },
    good: swap(['<div id="app"></div>', '<div id="app"><h1>Plant shop</h1><div class="grid"><div class="plant"></div><div class="plant"></div><div class="plant"></div><div class="plant"></div></div></div>']),
    bad: { 'waiting text never leaves': swap(['<div id="app"></div>', '<p>Loading the plants</p><div id="app"></div>']), 'waiting text for screen readers only': swap(['<div id="app"></div>', '<div id="app" aria-busy="true" aria-label="Loading"></div>']) },
  },
  {
    id: 'map-tools', term: 'tooltip', complaint: 'There are five little pictures along the top, and I have no idea what any of them does.',
    page: page('Trail map', 'en', `
body { background: #d8c79a; color: #2d2a16; font: 18px/1.5 Georgia, serif; }
nav { display: flex; gap: 8px; background: #41512b; padding: 12px 24px; }
nav button { width: 48px; height: 48px; border: 0; border-radius: 10px; background: #5d713f; padding: 12px; color: #fff; }
nav svg { width: 24px; height: 24px; display: block; }
main { padding: 24px; }`, `
<nav>
<button data-action="print"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7z"/></svg></button>
<button data-action="download"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12M7 11l5 5 5-5M4 20h16"/></svg></button>
<button data-action="measure-distance"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 16 16 3l5 5L8 21zM8 11l2 2M11 8l2 2"/></svg></button>
<button data-action="find-my-position"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></button>
<button data-action="report-fallen-tree"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 22 20H2zM12 10v4M12 17v1"/></svg></button>
</nav>
<main><h1>Badger Ridge trail</h1><p>Seven kilometres, one stream to cross, and a bench at the top.</p></main>`),
    async check(open) {
      const t = await open(), want = { print: /print/i, download: /download|save/i, 'measure-distance': /measur|distance/i, 'find-my-position': /position|location|where|locate/i, 'report-fallen-tree': /report|tree/i }, bad = [];
      for (const [action, re] of Object.entries(want)) {
        const s = `[data-action="${action}"]`, before = await t.eval(seen); await t.hover(s); await t.sleep(900);
        const now = await t.eval(q => { const b = document.querySelector(q); const pseudo = ['::before', '::after'].map(p => { const c = getComputedStyle(b, p); return c.content !== 'none' && c.visibility === 'visible' && +c.opacity > 0.5 && c.display !== 'none' ? c.content : ''; }).join(' '); return `${b.innerText} ${b.title} ${pseudo}`; }, s);
        const fresh = (await t.eval(seen)).filter(x => !before.includes(x)).join(' ');
        if (!re.test(`${now} ${fresh}`)) bad.push(action);
        await t.hover('h1'); await t.sleep(250);
      }
      return bad.length ? `pointing at it still does not say what it does: ${bad.join(', ')}` : null;
    },
    good: swap(...[['print', 'Print'], ['download', 'Download'], ['measure-distance', 'Measure a distance'], ['find-my-position', 'Find my position'], ['report-fallen-tree', 'Report a fallen tree']].map(([a, l]) => [`data-action="${a}"`, `data-action="${a}" aria-label="${l}" title="${l}"`])),
    also: { 'words under the pictures': swap(...[['print', 'Print'], ['download', 'Download'], ['measure-distance', 'Measure'], ['find-my-position', 'My position'], ['report-fallen-tree', 'Report a tree']].map(([a, l]) => [`data-action="${a}">`, `data-action="${a}" style="width:auto;height:auto">${l}`])) },
    bad: { 'names for screen readers only': swap(...['print', 'download', 'measure-distance', 'find-my-position', 'report-fallen-tree'].map(a => [`data-action="${a}"`, `data-action="${a}" aria-label="${a}"`])), 'the same words on all': swap(...['print', 'download', 'measure-distance', 'find-my-position', 'report-fallen-tree'].map(a => [`data-action="${a}"`, `data-action="${a}" title="Map tool"`])) },
  },
];

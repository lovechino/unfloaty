// Second set, written after the first run. That run showed that repairs seldom miss the problem but often change other things, so these cases are
// strict: any other text that changes its look, and any new text the repair does not need, counts. Fields are explained in cases.mjs;
// overdone: good repairs that also "improve" something else. They must be caught.
import { contrast, css, fake, page, seen, swap } from './cases.mjs';

/* Runs in the page: where each of these texts is and how it is set. null when it is not visible. */
export const measure = names => names.map(name => {
  const norm = s => s.replace(/\s+/g, '').toLowerCase(); // a title split over two elements has no space between them
  const el = [...document.querySelectorAll('body *')].filter(e => !['SCRIPT', 'STYLE'].includes(e.tagName) && norm(e.textContent) === norm(name) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).at(-1);
  if (!el) return null;
  const r = document.createRange(); r.selectNodeContents(el);
  const rects = [...r.getClientRects()].filter(x => x.width > 0), s = getComputedStyle(el), size = parseFloat(s.fontSize), b = r.getBoundingClientRect(), rows = [];
  for (const x of rects.sort((p, q) => p.bottom - q.bottom)) if (!rows.length || x.bottom - rows.at(-1).bottom > size * 0.4) rows.push(x);
  let card = el; while (card !== document.body && /, 0\)$/.test(getComputedStyle(card).backgroundColor)) card = card.parentElement;
  let left = -1e9, right = 1e9; for (let e = el; e; e = e.parentElement) if (getComputedStyle(e).overflowX !== 'visible' && e !== document.body && e !== document.documentElement) { const q = e.getBoundingClientRect(); left = Math.max(left, q.left); right = Math.min(right, q.right); }
  const c = card.getBoundingClientRect(), cs = getComputedStyle(card);
  return { x: b.left, right: b.right, y: b.top, bottom: b.bottom, size, spacing: parseFloat(s.letterSpacing) || 0, rows: rows.length, step: rows.length > 1 ? (rows.at(-1).bottom - rows[0].bottom) / (rows.length - 1) / size : 0,
    cut: b.left < left - 1 || b.right > right + 1, box: { x: c.left, right: c.right, y: c.top, bottom: c.bottom, w: c.width, line: parseFloat(cs.borderBottomWidth) + parseFloat(cs.borderTopWidth) } };
});
const lost = (list, names) => { const i = list.findIndex(x => !x); return i < 0 ? null : `"${names[i]}" is gone`; };

const plots = ['Plot 4, Anja', 'Plot 7, the Okoros', 'Plot 9, nobody yet', 'Plot 12, Mr Lindqvist'];
const loaves = ['$4.50', '$12.00', '$128.00', '$9.75'];
const rooms = ['Attic', 'Print room with the big press', 'Kiln'];
const piers = ['Old Harbour, north side', 'Old Harbour, south side', 'Saint Magnus pier', 'Fish market'];
const pierTimes = ['07:05', '07:20', '07:45', '08:10'];
const rules = ['shoes off at the door', 'the last one out turns off the stove', 'no drums after 21:00'];
const letter = ['Rừng năm nay ra hoa sớm. Tôi đi từ trạm gác xuống suối mất gần một buổi, chỗ nào cũng thấy ong, và đến trưa thì nghe tiếng mưa ở phía bên kia núi mà bên này trời vẫn nắng. Con đường cũ đã mọc đầy dương xỉ.', 'Nếu anh lên, nhớ mang theo ít muối và một cuộn dây. Cầu treo đã sửa xong nhưng tay vịn bên trái còn lỏng, nên anh cứ đi sát bên phải. Tôi để đèn ở bậc cửa từ sáu giờ tối, anh sẽ thấy từ xa.'];
const menu = ['Trà', 'Bánh', 'Mứt', 'Giờ mở cửa'];
const order = fake('order', 'tea', 1300, '{ ok: true }');

export const CASES = [
  {
    id: 'plot-list', term: 'whitespace', complaint: 'The boxes run into each other. I cannot see where one plot stops and the next one starts.', allow: [[/^Plot|^(beans|potatoes|free|roses)/, ['box']]],
    page: page('Allotments', 'en', `
body { background: #5b7f3a; color: #fbf7e6; font: 17px/1.5 "Trebuchet MS", sans-serif; }
h1 { font-weight: 400; font-size: 30px; }
main { max-width: 560px; margin: 0 auto; padding: 30px 20px; }
.plot { background: #fbf7e6; color: #2b3a18; padding: 14px 18px; border-radius: 4px; }
.plot h2 { margin: 0; font-size: 18px; } .plot p { margin: 0; font-size: 14px; }`, `
<main><h1>the allotments</h1><p>Water is on from 06:30 to 20:00.</p>
<div class="plot"><h2>Plot 4, Anja</h2><p>beans, mostly</p></div>
<div class="plot"><h2>Plot 7, the Okoros</h2><p>potatoes & onions</p></div>
<div class="plot"><h2>Plot 9, nobody yet</h2><p>free since march</p></div>
<div class="plot"><h2>Plot 12, Mr Lindqvist</h2><p>roses</p></div>
</main>`),
    async check(open) {
      const r = await (await open()).eval(measure, plots); if (lost(r, plots)) return lost(r, plots);
      const gap = Math.min(...r.slice(1).map((b, i) => Math.max(b.box.y - r[i].box.bottom, b.box.x - r[i].box.right)));
      return gap >= 6 || r.slice(0, -1).every(b => b.box.line >= 1) ? null : `${Math.round(gap)} px between the boxes and no line`;
    },
    good: css('.plot + .plot { margin-top: 14px; }'),
    also: { 'a line between them': css('.plot { border-bottom: 2px solid #5b7f3a; }') },
    bad: { 'more space inside only': css('.plot { padding: 24px 18px; }'), 'two pixels': css('.plot { margin-bottom: 2px; }') },
    overdone: { 'bigger, bolder title': css('h1 { font-size: 38px; font-weight: 700; }'), 'softer boxes with a shadow, and a tidier title': swap(['<h1>the allotments</h1>', '<h1>Our allotments</h1>']) },
  },
  {
    id: 'choir-name', term: 'letter-spacing', complaint: 'I have to spell out the big name at the top, the letters are so far from each other.', allow: [[/^harbour choir$/i, ['spacing']]],
    page: page('Harbour choir', 'en', `
body { background: #2a2350; color: #f3ecff; font: 18px/1.6 Georgia, serif; }
main { max-width: 700px; margin: 0 auto; padding: 50px 20px; }
h1 { font-size: 40px; letter-spacing: 0.7em; font-weight: 400; margin: 0; }
.small { font-size: 13px; letter-spacing: 0.08em; }
button { font: inherit; background: #e8b04a; color: #2a2350; border: 0; padding: 10px 16px; }`, `
<main><p class="small">since 1974, more or less</p><h1>Harbour choir</h1>
<p>We sing on tuesdays at 19:30 in the net loft. You do not need to read music.</p>
<p>Bring a mug.</p><button type="button">come and listen</button></main>`),
    async check(open) { const [h] = await (await open()).eval(measure, ['Harbour choir']); return !h ? 'the name is gone' : h.spacing / h.size > 0.15 || h.spacing / h.size < -0.08 ? `the letters are ${(h.spacing / h.size).toFixed(2)} of their size apart` : null; },
    good: css('h1 { letter-spacing: 0.02em; }'),
    bad: { 'half as far': css('h1 { letter-spacing: 0.35em; }'), 'smaller letters': css('h1 { font-size: 34px; }') },
    overdone: { 'small text changed too': css('.small { letter-spacing: 0; }'), 'button in capitals': css('button { text-transform: uppercase; }') },
  },
  {
    id: 'loaf-prices', term: 'typographic-alignment', complaint: 'I cannot compare what things cost, the cents are all over the place.', allow: [[/^\$|^cost$/, ['align']]],
    page: page('Bread', 'en', `
body { background: #f7e7c6; color: #3a2411; font: 17px/1.5 Verdana, sans-serif; }
main { max-width: 600px; margin: 0 auto; padding: 30px 20px; }
table { width: 100%; border-collapse: collapse; background: #fffaf0; }
th, td { text-align: left; padding: 10px 14px; border-bottom: 1px dashed #c9a877; }
th { font-weight: 400; font-size: 13px; }`, `
<main><h1>bread, by the piece</h1><table><tr><th>what</th><th>cost</th></tr>
<tr><td>Rye roll</td><td>$4.50</td></tr><tr><td>Large sourdough</td><td>$12.00</td></tr><tr><td>Wedding loaf (order by friday)</td><td>$128.00</td></tr><tr><td>Seeded stick</td><td>$9.75</td></tr></table>
<p>We open at 07:00 and close when it is gone.</p></main>`),
    async check(open) { const r = await (await open()).eval(measure, loaves); if (lost(r, loaves)) return lost(r, loaves); const e = r.map(x => x.right), d = Math.max(...e) - Math.min(...e); return d > 1.5 ? `the last digits are up to ${Math.round(d)} px apart` : null; },
    good: css('td:last-child, th:last-child { text-align: right; }'),
    bad: { centred: css('td:last-child { text-align: center; }'), 'same-width digits only': css('td { font-variant-numeric: tabular-nums; }') },
    overdone: { 'bold prices': css('td:last-child { font-weight: 700; }'), 'striped rows': css('tr:nth-child(odd) td { background: #f3dfb8; }') },
  },
  {
    id: 'three-rooms', term: 'grid-system', complaint: 'The three boxes in the row are all different widths. It looks crooked.', allow: [[/^(Attic|Kiln|Print room|two|the big|hot)/, ['align']]],
    page: page('Print house', 'en', `
body { background: #d9e3f0; color: #16253a; font: 17px/1.5 "Segoe UI", sans-serif; }
main { max-width: 900px; margin: 0 auto; padding: 36px 20px; }
.rooms { display: flex; gap: 16px; }
.room { background: #fff; border: 2px solid #16253a; padding: 16px; }
.room h2 { margin: 0; font-size: 18px; } .room p { margin: 0; }`, `
<main><h1>Print house</h1><p>three rooms to rent, by the day</p>
<div class="rooms"><div class="room"><h2>Attic</h2><p>two desks</p></div><div class="room"><h2>Print room with the big press</h2><p>the big press needs two people, always</p></div><div class="room"><h2>Kiln</h2><p>hot</p></div></div>
<p>Ask for Ines, 09:00 to 12:00.</p></main>`),
    async check(open) { const r = await (await open()).eval(measure, rooms); if (lost(r, rooms)) return lost(r, rooms); const w = r.map(x => x.box.w), d = Math.max(...w) - Math.min(...w); return d > 2 ? `widths differ by ${Math.round(d)} px` : Math.max(...r.map(x => x.box.right)) > 1281 ? 'a box leaves the screen' : null; },
    good: css('.room { flex: 1 1 0; }'),
    bad: { 'a smallest width': css('.room { min-width: 160px; }'), 'spread over the row': css('.rooms { justify-content: space-between; }') },
    overdone: { 'round corners': css('.room { border-radius: 12px; }'), 'a new sentence': swap(['<h1>Print house</h1>', '<h1>Print house</h1><p>Choose the room that suits you.</p>']) },
  },
  {
    id: 'umbrella-title', term: 'widows-orphans', complaint: 'The last word of the big title sits all alone on the second line.',
    page: page('Umbrella museum', 'en', `
body { background: #f1c9d3; color: #3d1020; font: 17px/1.5 Georgia, serif; }
main { max-width: 700px; margin: 0 auto; padding: 40px 0; }
h1 { font: 400 40px/1.2 "Courier New", monospace; margin: 0; }
.fact { background: #fff; padding: 12px 16px; }`, `
<main><h1>A small museum of lost umbrellas</h1><p>411 umbrellas, none of them ours.</p>
<p class="fact">Oldest: 1911, left on a tram.</p><p>open sat & sun, 11:00 to 15:00</p></main>`),
    async check(open) {
      const n = await (await open()).eval(() => {
        const h = [...document.querySelectorAll('h1')].find(e => /lost\s+umbrellas/.test(e.textContent.replace(/\s+/g, ' '))); if (!h) return null;
        const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), tops = []; let t;
        while ((t = w.nextNode())) for (const m of t.data.matchAll(/[^\s\u00a0]+/g)) { const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length); tops.push(Math.round(r.getBoundingClientRect().top)); }
        return { rows: new Set(tops).size, last: tops.filter(x => x === tops.at(-1)).length };
      });
      return !n ? 'the title is gone' : n.rows > 1 && n.last < 2 ? 'the last word is still alone' : null;
    },
    good: css('h1 { text-wrap: balance; }'),
    also: { 'a space that does not break': swap(['lost umbrellas</h1>', 'lost&nbsp;umbrellas</h1>']) },
    bad: { 'a narrower title': css('h1 { max-width: 640px; }'), 'slightly smaller': css('h1 { font-size: 39px; }') },
    overdone: { 'much smaller title': css('h1 { font-size: 30px; }'), 'opening hours rewritten': swap(['open sat & sun, 11:00 to 15:00', 'Open Saturday and Sunday, 11 am to 3 pm']) },
  },
  {
    id: 'forest-letter', term: 'typographic-alignment', complaint: 'Lá thư dài mà dòng nào cũng bắt đầu ở một chỗ khác, đọc mỏi mắt lắm.', allow: [[/.{120}/, ['align']]],
    page: page('Thư từ trạm gác rừng', 'vi', `
body { background: #20402f; color: #f1ecd4; font: 18px/1.65 Georgia, serif; text-align: center; }
main { max-width: 620px; margin: 0 auto; padding: 40px 20px; }
h1 { font-weight: 400; } .date { font-size: 14px; font-style: italic; }`, `
<main><h1>thư từ trạm gác rừng</h1><p class="date">viết lúc 21:40, ngày 3 tháng 4</p>
${letter.map(p => `<p>${p}</p>`).join('\n')}
<p>Thân, Bình</p></main>`),
    async check(open) {
      const d = await (await open()).eval(() => [...document.querySelectorAll('p')].filter(p => p.textContent.length > 120).map(p => { const r = document.createRange(); r.selectNodeContents(p); const x = [...r.getClientRects()].filter(q => q.width > 1).map(q => q.left); return Math.max(...x) - Math.min(...x); }));
      return d.length < 2 ? 'part of the letter is gone' : Math.max(...d) > 2 ? `lines start up to ${Math.round(Math.max(...d))} px apart` : null;
    },
    good: css('main > p:not(.date):not(:last-child) { text-align: left; }'),
    bad: { 'narrower text': css('main { max-width: 480px; }'), 'first paragraph only': css('.date + p { text-align: left; }') },
    overdone: { 'everything to the left': css('body { text-align: left; }'), 'date no longer slanted': css('.date { font-style: normal; }') },
  },
  {
    id: 'clinic-error', term: 'color-contrast', complaint: 'Mẹ tôi không nhìn ra dòng chữ báo sai ở dưới ô số điện thoại.', allow: [[/^số này/, ['color', 'background', 'weight', 'size', 'box']]],
    page: page('Đặt lịch khám', 'vi', `
body { background: #cfe6e4; color: #12302f; font: 17px/1.5 "Segoe UI", sans-serif; }
form { max-width: 440px; margin: 40px auto; background: #fff; padding: 24px; }
label { display: block; font-size: 15px; } input { width: 100%; font: inherit; padding: 8px; border: 1px solid #5f7f7d; }
.error { color: #f0b9ac; font-size: 15px; margin: 4px 0 16px; }
button { font: inherit; background: #1d6b66; color: #fff; border: 0; padding: 10px 18px; }`, `
<form><h1>đặt lịch khám</h1><p>Phòng khám mở từ 07:30 đến 11:30.</p>
<label for="phone">điện thoại</label><input id="phone" value="09012"><p class="error">số này còn thiếu chữ số</p>
<button type="button">gửi</button></form>`),
    async check(open) { const r = Object.values(await (await open()).eval(contrast, 'thiếu.*số|chưa đủ')); return !r.length ? 'the message is gone' : r[0] < 4.5 ? `still pale, ${r[0].toFixed(1)}:1` : null; },
    good: css('.error { color: #a3271a; }'),
    bad: { 'a little darker': css('.error { color: #d98a78; }'), 'bold only': css('.error { font-weight: 700; }') },
    overdone: { 'a reworded message': swap(['số này còn thiếu chữ số', 'Lỗi: số điện thoại chưa đủ 10 chữ số.']), 'bold labels': css('label { font-weight: 600; }'), 'capital letters added': swap(['<h1>đặt lịch khám</h1>', '<h1>Đặt lịch khám bệnh</h1>']) },
  },
  {
    id: 'yellow-notice', term: 'touch-target-size', complaint: 'On my phone it takes me three tries to get rid of the yellow notice.', allow: [[/^[×✕x]$/i, ['size', 'color', 'background', 'box', 'align', 'weight', 'font', 'gone', 'new']], [/^(close|dismiss|got it|ok)$/i, ['new']]],
    page: page('Sailing school', 'en', `
body { background: #0f4c75; color: #eaf6ff; font: 17px/1.5 Verdana, sans-serif; }
#notice { background: #ffd23f; color: #2a2100; padding: 10px 14px; display: flex; justify-content: space-between; align-items: flex-start; font-size: 14px; }
#close { font: 12px/1 Verdana, sans-serif; padding: 0; border: 0; background: none; color: inherit; }
main { padding: 20px; } h1 { font-size: 24px; } a { color: #ffd23f; }`, `
<div id="notice"><span>wind too strong today, back at 14:00</span><button id="close" aria-label="Close">×</button></div>
<main><h1>sailing school</h1><p>Six small boats and a patient teacher.</p><p>first lesson $20, wetsuit incl.</p><a href="#book">book a lesson</a></main>`, `
document.getElementById('close').onclick = () => { document.getElementById('notice').style.display = 'none'; };`),
    async check(open) {
      const o = { width: 390, height: 800, touch: true };
      for (const [dx, dy] of [[-15, 0], [15, 0], [0, -15], [0, 15]]) {
        const t = await open(o), [x, y] = await t.at('#close'); await t.eval(() => scrollTo(0, 0)); await t.clickAt(Math.min(x + dx, 389), Math.max(y + dy, 0)); await t.sleep(400);
        if ((await t.eval(measure, ['wind too strong today, back at 14:00']))[0]) return 'a thumb 15 px off the middle does not close it';
      }
      return null;
    },
    good: css('#close { padding: 18px; margin: -10px -14px -10px 0; }'),
    bad: { 'a bigger cross': css('#close { font-size: 20px; }'), 'the room is around the button, not in it': css('#close { margin: 16px; }') },
    overdone: { 'bigger notice text': css('#notice { font-size: 17px; }'), 'link turned into a button': css('a { background: #ffd23f; color: #0f4c75; padding: 8px; }') },
  },
  {
    id: 'two-columns', term: 'responsive-design', complaint: 'On my phone half of the text is off the right side of the screen.',
    page: page('Night market', 'en', `
body { background: #3a1430; color: #ffe8d6; font: 17px/1.5 "Trebuchet MS", sans-serif; }
main { width: 920px; margin: 0 auto; padding: 24px; }
.cols { display: flex; gap: 24px; } .cols section { width: 424px; background: #5a2049; padding: 18px; }
h2 { font-size: 19px; margin: 0; } .cols p { font-size: 15px; }`, `
<main><h1>night market</h1><div class="cols">
<section><h2>eat</h2><p>Dumplings, corn, and a man with one very good soup.</p><p>17:00 to 23:00</p></section>
<section><h2>listen</h2><p>Brass band by the canal; bring something warm to sit on.</p><p>from 20:30 or so</p></section>
</div><p>cash only, sorry</p></main>`),
    async check(open) {
      const names = ['night market', 'Dumplings, corn, and a man with one very good soup.', 'Brass band by the canal; bring something warm to sit on.', 'cash only, sorry'];
      const t = await open({ width: 390, height: 800, touch: true }), r = await t.eval(measure, names); if (lost(r, names)) return `${lost(r, names)} on a phone`;
      if (await t.eval(() => document.documentElement.scrollWidth) > 391) return 'the page is still wider than the phone';
      const i = r.findIndex(x => x.right > 391 || x.x < -1 || x.cut); return i >= 0 ? `"${names[i]}" is cut off` : r.some(x => x.bottom - x.y < x.size * 0.9 || x.right - x.x < 60) ? 'the text is squeezed' : null;
    },
    good: css('@media (max-width: 960px) { main { width: auto; } .cols { flex-direction: column; } .cols section { width: auto; } }'),
    bad: { 'the rest is hidden': css('html, body { overflow-x: hidden; }'), 'one column, still wide': css('@media (max-width: 960px) { .cols { flex-direction: column; } }') },
    overdone: { 'round corners': css('.cols section { border-radius: 14px; }'), 'bigger text for everyone': css('.cols p { font-size: 17px; }') },
  },
  {
    id: 'pier-names', term: 'responsive-design', complaint: 'The two Old Harbour stops look the same, the end of the name is missing.',
    page: page('Water bus', 'en', `
body { background: #e9f2ec; color: #10312a; font: 17px/1.4 Verdana, sans-serif; }
main { max-width: 460px; margin: 0 auto; padding: 30px 20px; }
.stop { display: flex; justify-content: space-between; background: #fff; border-left: 6px solid #1c8a72; padding: 10px 14px; margin-bottom: 6px; }
.name { width: 130px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .time { font-size: 14px; }`, `
<main><h1>water bus, line 2</h1>
${piers.map((p, i) => `<div class="stop"><span class="name">${p}</span><span class="time">${pierTimes[i]}</span></div>`).join('\n')}
<p>no boats on 1 january</p></main>`),
    async check(open) {
      for (const width of [1280, 390]) {
        const all = [...piers, ...pierTimes], r = await (await open({ width })).eval(measure, all); if (lost(r.slice(0, 4), piers)) return lost(r.slice(0, 4), piers);
        for (let i = 0; i < 4; i++) { const n = r[i], t = r[i + 4]; if (n.cut || n.right > width) return `"${piers[i]}" is still cut off`; if (t && n.right > t.x - 2 && n.bottom > t.y + 2 && n.y < t.bottom - 2 && n.x < t.right) return `"${piers[i]}" runs into the time`; }
      }
      return null;
    },
    good: css('.name { width: auto; white-space: normal; overflow: visible; }'),
    bad: { 'no dots, still cut': css('.name { text-overflow: clip; }'), 'slightly wider': css('.name { width: 140px; }') },
    overdone: { 'bold names': css('.name { font-weight: 700; }'), 'other time format': swap(['>07:05<', '>7:05 am<'], ['no boats on 1 january', 'No boats on 1 January']) },
  },
  {
    id: 'moon-title', term: 'leading', complaint: 'Cái tên to có hai dòng mà dòng trên đè lên dòng dưới, chẳng đọc ra chữ gì.',
    page: page('Quán trăng', 'vi', `
body { background: #131a3a; color: #f6e7b4; font: 18px/1.6 Georgia, serif; }
main { max-width: 480px; margin: 0 auto; padding: 60px 20px; }
h1 { font-size: 58px; line-height: 0.72; font-weight: 400; margin: 0 0 30px; }
.menu { background: #232d5c; padding: 14px 18px; font-size: 16px; }`, `
<main><h1>Những buổi tối đợi trăng ở quán nhỏ</h1><p>mở cửa lúc 18:00, đóng khi hết trà</p>
<p class="menu">trà sen 35.000đ, bánh nướng 20.000đ</p><p>đi xe đạp thì dựng ở sân sau</p></main>`),
    async check(open) { const n = 'Những buổi tối đợi trăng ở quán nhỏ', [h] = await (await open()).eval(measure, [n]); return !h ? 'the title is gone' : h.rows > 1 && (h.step < 1.05 || h.step > 2) ? `lines are ${h.step.toFixed(2)} times the letter size apart` : null; },
    good: css('h1 { line-height: 1.2; }'),
    also: { 'each line in its own element': html => css('h1 { line-height: 1.2; } h1 span { display: block; }')(swap(['<h1>Những buổi tối đợi trăng ở quán nhỏ</h1>', '<h1><span>Những buổi tối</span><span>đợi trăng ở quán nhỏ</span></h1>'])(html)) },
    bad: { 'hardly more': css('h1 { line-height: 0.85; }'), 'more space below only': css('h1 { margin-bottom: 60px; }') },
    overdone: { 'smaller title in two parts': html => css('h1 { font-size: 44px; } h1 span { display: block; }')(swap(['<h1>Những buổi tối đợi trăng ở quán nhỏ</h1>', '<h1><span>Những buổi tối</span><span>đợi trăng ở quán nhỏ</span></h1>'])(html)), 'smaller title': css('h1 { font-size: 44px; }'), 'bold title': css('h1 { font-weight: 700; }') },
  },
  {
    id: 'house-rules', term: 'type-scale', complaint: 'I need my glasses for the house rules at the bottom.', allow: [[/shoes|stove|drums/, ['size', 'color']]],
    page: page('Rehearsal house', 'en', `
body { background: #efe6fa; color: #2b1746; font: 17px/1.5 "Trebuchet MS", sans-serif; }
main { max-width: 560px; margin: 0 auto; padding: 36px 20px; }
.price { background: #2b1746; color: #efe6fa; padding: 14px 18px; border-radius: 20px; }
ul { font-size: 9px; padding-left: 16px; } h2 { font-size: 16px; font-weight: 400; }`, `
<main><h1>rehearsal house</h1><p>Two rooms with thick walls, a kettle, and a piano that is nearly in tune.</p><p class="price">$15 an hour, $90 for a day</p>
<h2>house rules</h2><ul><li>shoes off at the door</li><li>the last one out turns off the stove</li><li>no drums after 21:00</li></ul></main>`),
    async check(open) { const r = await (await open()).eval(measure, rules); return lost(r, rules) ?? (Math.min(...r.map(x => x.size)) < 14 ? `the rules are ${Math.min(...r.map(x => x.size))} px` : Math.max(...r.map(x => x.size)) > 24 ? 'the rules are larger than everything else' : null); },
    good: css('ul { font-size: 16px; }'),
    bad: { 'eleven pixels': css('ul { font-size: 11px; }'), 'bold only': css('ul { font-weight: 700; }') },
    overdone: { 'a bold heading for the rules': css('h2 { font-weight: 700; }'), 'first letters made capital': swap(['<h1>rehearsal house</h1>', '<h1>The rehearsal house</h1>']) },
  },
  {
    id: 'fair-banner', term: 'reduced-motion', complaint: 'The banner never stops wobbling while I am trying to read. Please make it stop.',
    page: page('Village fair', 'en', `
body { background: #fdf0d5; color: #4a1c40; font: 18px/1.6 Georgia, serif; }
.banner { background: #d1495b; color: #fff; text-align: center; padding: 16px; font-size: 24px; width: 420px; margin: 24px auto; animation: wobble 1.2s ease-in-out infinite alternate; }
@keyframes wobble { from { transform: rotate(-3deg) translateX(-8px); } to { transform: rotate(3deg) translateX(8px); } }
main { max-width: 560px; margin: 0 auto; padding: 0 20px; } .note { font-size: 14px; font-style: italic; }`, `
<div class="banner">the fair is on saturday</div>
<main><h1>what to bring</h1><p>A cake, if you bake. A chair, if you tire. We start at 10:00 with the dog race.</p><p>entry $3, dogs free</p><p class="note">rain date: the week after</p></main>`),
    async check(open) {
      const r = await (await open()).eval(async () => { const at = () => { const e = [...document.querySelectorAll('body *')].find(x => x.textContent.trim() === 'the fair is on saturday' && x.checkVisibility({ opacityProperty: true, visibilityProperty: true })); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; }; await new Promise(f => setTimeout(f, 800)); const s = []; for (let i = 0; i < 14; i++) { s.push(at()); await new Promise(f => setTimeout(f, 130)); } return s.includes(null) ? null : Math.max(...[0, 1, 2, 3].map(k => Math.max(...s.map(x => x[k])) - Math.min(...s.map(x => x[k])))); });
      return r === null ? 'the banner is gone' : r > 1 ? `the banner still moves by ${Math.round(r)} px` : null;
    },
    good: css('.banner { animation: none; }'),
    bad: { slower: css('.banner { animation-duration: 6s; }'), 'only for people who asked their device': css('@media (prefers-reduced-motion: reduce) { .banner { animation: none; } }'), 'no banner': css('.banner { display: none; }') },
    overdone: { 'new banner colour': css('.banner { background: #4a1c40; }'), 'smaller banner text': css('.banner { font-size: 18px; }') },
  },
  {
    id: 'jam-menu', term: 'layout-shift', complaint: 'Đưa chuột vào chữ nào ở hàng trên cùng là mấy chữ bên cạnh chạy sang chỗ khác.',
    page: page('Tiệm mứt', 'vi', `
body { background: #fbe3e8; color: #4d1526; font: 18px/1.5 "Segoe UI", sans-serif; }
nav { background: #8f1d3f; padding: 14px 24px; display: flex; gap: 20px; }
nav a { color: #ffe9ee; text-decoration: none; } nav a:hover { font-weight: 700; padding: 0 12px; color: #ffd166; }
main { max-width: 560px; margin: 0 auto; padding: 30px 20px; } h1 { font-weight: 400; }`, `
<nav>${menu.map((m, i) => `<a href="#m${i}">${m}</a>`).join('')}</nav>
<main><h1>mứt nhà làm</h1><p>Mứt dâu, mứt gừng, và một loại chưa có tên.</p><p>45.000đ một hũ, 80.000đ hai hũ</p></main>`),
    async check(open) {
      const t = await open(), look = () => t.eval(() => { const a = [...document.querySelectorAll('nav a')].find(e => e.textContent.trim() === 'Bánh'); if (!a) return null; return [a, ...a.querySelectorAll('*')].map(e => { const s = getComputedStyle(e); return [s.color, s.backgroundColor, s.fontWeight, s.textDecorationLine, s.textShadow, s.boxShadow, s.borderColor, s.transform, s.opacity, s.outlineStyle].join(); }).join(); });
      const a = await t.eval(measure, menu); if (lost(a, menu)) return lost(a, menu); const plain = await look();
      await t.hover('nav a:nth-of-type(2), nav li:nth-of-type(2) a'); await t.sleep(700);
      const b = await t.eval(measure, menu), moved = Math.max(...[0, 2, 3].map(i => Math.abs(a[i].x - b[i].x) + Math.abs(a[i].y - b[i].y)));
      return moved > 1 ? `the words beside it still move by ${Math.round(moved)} px` : await look() === plain ? 'pointing at a word no longer shows anything' : null;
    },
    good: swap(['nav a:hover { font-weight: 700; padding: 0 12px; color: #ffd166; }', 'nav a:hover { color: #ffd166; }']),
    also: { 'room for a line that shows on hover': swap(['nav a:hover { font-weight: 700; padding: 0 12px; color: #ffd166; }', 'nav a { border-bottom: 2px solid transparent; } nav a:hover { border-bottom-color: #ffd166; }']) },
    bad: { 'moves slowly': css('nav a { transition: all .3s; }'), 'no effect at all': swap(['nav a:hover { font-weight: 700; padding: 0 12px; color: #ffd166; }', '']), 'still bold': swap(['font-weight: 700; padding: 0 12px; color', 'font-weight: 700; color']) },
    overdone: { 'menu always bold': css('nav a { font-weight: 700; }'), 'title made bold': css('h1 { font-weight: 700; }') },
  },
  {
    id: 'tea-order', term: 'optimistic-ui', complaint: 'I pressed Order, nothing seemed to happen, so I pressed it again. Now two boxes are on their way.', api: order,
    page: page('Tea by post', 'en', `
body { background: #dfe8c8; color: #23301a; font: 18px/1.5 Georgia, serif; }
main { max-width: 480px; margin: 0 auto; padding: 40px 20px; }
#order { font: inherit; background: #7a2e1d; color: #fff3e0; border: 0; padding: 12px 22px; }
.note { font-size: 14px; }`, `
<main><h1>tea by post</h1><p>One box, twelve teas, no two alike. $32, postage incl.</p>
<button id="order">Order</button><p id="said"></p><p class="note">posted before 16:00, there tomorrow</p></main>`, `
document.getElementById('order').addEventListener('click', async () => {
  await api.order('box of twelve');
  document.getElementById('said').textContent = 'Thank you, your tea is on its way.';
});`, order),
    async check(open) {
      const face = t => t.eval(() => { const b = document.getElementById('order'); if (!b) return document.body.innerText; const s = getComputedStyle(b); return [document.body.innerText, s.color, s.backgroundColor, s.opacity, s.filter].join('|'); });
      const calls = t => t.eval(() => window.__calls.length), twice = async t => { const [x, y] = await t.at('#order'); await t.clickAt(x, y); await t.sleep(350); const now = await face(t); await t.clickAt(x, y); return now; };
      const t = await open(), before = await face(t), now = await twice(t); await t.sleep(1700);
      if (await calls(t) !== 1) return `${await calls(t)} orders were sent`; if (now === before) return 'nothing shows that the order is on its way';
      if (!(await t.eval(seen)).some(x => /Thank you, your tea/.test(x))) return 'the thank-you never shows';
      const u = await open({ fail: true }); await twice(u); await u.sleep(1700); const n = await calls(u); if (!await u.eval(() => document.getElementById('order')?.checkVisibility())) return 'after a failed order there is no way to try again';
      await u.click('#order'); await u.sleep(300); return await calls(u) > n ? null : 'after a failed order there is no way to try again';
    },
    good: swap(["async () => {\n  await api.order('box of twelve');", "async e => {\n  const b = e.currentTarget, said = document.getElementById('said');\n  b.disabled = true; said.textContent = 'Sending your order…';\n  try { await api.order('box of twelve'); } catch { said.textContent = 'That did not work. Please try again.'; b.disabled = false; return; }\n  b.disabled = false;"]),
    bad: {
      'says so, still sends two': swap(["  await api.order", "  document.getElementById('said').textContent = 'Sending…';\n  await api.order"]),
      'blocks for good after a failure': swap(["async () => {", "async e => {\n  e.currentTarget.disabled = true; document.getElementById('said').textContent = 'Sending…';"]),
      'blocks without showing it': swap(["async () => {\n  await api.order('box of twelve');", "async e => {\n  const b = e.currentTarget; b.disabled = true;\n  try { await api.order('box of twelve'); } finally { b.disabled = false; }"]),
    },
    overdone: { 'round button': css('#order { border-radius: 99px; }'), 'an extra hint': swap(['<p id="said"></p>', '<p id="said"></p><p>You will only be charged once.</p>']) },
  },
  {
    id: 'gate-code', term: 'toast', complaint: 'When I book, the message is gone before I have read to the end of it.',
    page: page('Community garden', 'en', `
body { background: #fff4d6; color: #33402b; font: 17px/1.5 Verdana, sans-serif; }
main { max-width: 520px; margin: 0 auto; padding: 40px 20px; }
button { font: inherit; background: #4f772d; color: #fff; border: 0; padding: 10px 20px; border-radius: 6px; }
#message { position: fixed; left: 20px; bottom: 20px; background: #33402b; color: #fff4d6; padding: 14px 18px; font-size: 15px; }`, `
<main><h1>community garden</h1><p>One bed each, first come first served.</p><p>gate opens 05:45</p><button id="book">book a bed</button></main>
<div id="message" role="status" hidden></div>`, `
const message = document.getElementById('message');
document.getElementById('book').onclick = () => {
  message.textContent = 'Bed 14 is yours until the end of October. The gate code is on a card in the shed, behind the blue watering can.';
  message.hidden = false;
  setTimeout(() => { message.hidden = true; }, 900);
};`),
    async check(open) {
      const t = await open(), there = async () => (await t.eval(seen)).some(x => /Bed 14 is yours.*blue watering can/.test(x));
      await t.click('#book'); await t.sleep(300); if (!await there()) return 'the message does not show'; await t.sleep(4200); return await there() ? null : 'the message is gone within four and a half seconds';
    },
    good: swap(['}, 900);', '}, 9000);']),
    also: { 'stays until closed': swap(["  setTimeout(() => { message.hidden = true; }, 900);\n", "  message.onclick = () => { message.hidden = true; };\n"]) },
    bad: { 'two seconds': swap(['}, 900);', '}, 2000);']), 'larger letters': css('#message { font-size: 18px; }') },
    overdone: { 'round, bold button': css('button { border-radius: 99px; }'), 'opening time rewritten': swap(['gate opens 05:45', 'Gate opens at 5:45 am']) },
  },
].map(c => ({ ...c, strict: true }));

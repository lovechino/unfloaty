// Final motion test: 32 new pages on the five topics that the pilot chose. Written by someone who has not read the skill uxmotion, before any run.
// LOCKED once the paid run has started: no page, complaint, check or limit changes, except for a proven mistake, which is reported with the score before and after.
// Fields are explained in cases.mjs and cases-2.mjs, the checks and their limits in motion-final-checks.mjs.
import { css, page, swap } from './cases.mjs';
import { OVERDONE, all, calm, site } from './motion-checks.mjs';
import { arrowsAreMine, canHold, neverEmpty, soon, travels, wheelIsMine } from './motion-final-checks.mjs';

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), any = list => new RegExp(`^(${list.map(esc).join('|')})$`);
/** What a control for a slideshow may say. Longer sentences, and counters such as "1 / 3", are not needed for the repair. */
const CONTROL = [/^(?=.{1,40}$).*(pause|stop|play|hold|resume|start|next|prev|back|continue|keep|wait|freeze|lock|[‹›«»←→⏸⏵▶❚⏯⏹◀■❮❯]|dừng|tạm|ngưng|ngừng|giữ|phát|chạy|tiếp|trước|sau|lùi|đứng yên|đợi|khoá|khóa)/iu, ['new']];

/* Repairs that several pages share. `rows` is code that lists the things that move, `change` the code that moves them. */
const glide = (rows, change, ms = 350) => `const rows = [...${rows}], was = rows.map(r => r.getBoundingClientRect());
  ${change};
  rows.forEach((r, i) => { if (!r.isConnected || !r.offsetParent) return; const now = r.getBoundingClientRect(); r.animate([{ transform: 'translate(' + (was[i].left - now.left) + 'px, ' + (was[i].top - now.top) + 'px)' }, { transform: 'none' }], { duration: ${ms}, easing: 'ease-out' }); });`;
const named = (rows, change) => `[...${rows}].forEach((r, i) => { r.style.viewTransitionName ||= 'thing-' + i; });
  document.startViewTransition(() => { ${change}; });`;
const fromNear = (rows, change) => `${change}; [...${rows}].forEach(r => r.animate({ transform: ['translateY(12px)', 'none'], opacity: [0.4, 1] }, 300));`;
const again = (box, change) => `${change}; ${box}.animate({ opacity: [0, 1] }, 400);`;
const wait = change => `setTimeout(() => { ${change}; }, 350);`;
/** The usual good and wrong repairs of a page where things change places. */
const moves = (rows, change, box) => ({
  good: swap([`${change};`, glide(rows, change)]), also: { 'a view transition with a name for each': swap([`${change};`, named(rows, change)]) },
  bad: { 'all of it fades in again': swap([`${change};`, again(box, change)]), 'the same jump, later': swap([`${change};`, wait(change)]), 'each one hops a little at its new place': swap([`${change};`, fromNear(rows, change)]) },
});

/* layout-animation */
const stones = [['moss agate', 212], ['smoky quartz', 87], ['red jasper', 340], ['fluorite', 151], ['pyrite', 498]];
const stamps = [['blue whale', 'dk'], ['post horn', 'no'], ['windmill', 'dk'], ['reindeer', 'no'], ['mermaid', 'dk'], ['fjord', 'no'], ['oak leaf', 'dk'], ['stave church', 'no']];
const radios = ['đài bán dẫn', 'đài đèn điện tử', 'máy hát đĩa', 'loa thùng gỗ', 'máy cát xét'];
const patches = ['indigo', 'ochre', 'madder', 'walnut', 'weld', 'woad'];
const guests = ['bác Thảo', 'anh Vinh', 'cháu Bi', 'chú Hoà'];
const songs = ['Mưa chiều', 'Bến cũ', 'Gió đồng', 'Trăng khuyết'];
const beetles = ['bọ dừa', 'bọ hung', 'xén tóc', 'bọ rùa', 'bổ củi', 'cánh cam', 'bọ ngựa'];
const sortStones = "body.append(...[...body.rows].sort((a, b) => b.dataset.g - a.dataset.g))", onlyDanish = "tiles.forEach(t => { t.hidden = t.dataset.from !== 'dk'; })", dropRadio = 'b.parentElement.remove()', turnQuilt = 'quilt.append(...[...quilt.children].reverse())';
const addGuest = 'line.prepend(guest)', upSong = 'row.previousElementSibling?.before(row)', pinBeetle = 'box.prepend(b)';

/* pause-control */
const saltNotes = ['"My cough stayed down there." Ines', '"Bring a second jumper." Tom', '"I licked the wall." Greta, 6'];
const wool = ['lot 11: grey Gotland, $14', 'lot 12: black Hebridean, $9', 'lot 13: Shetland moorit, $22', 'lot 14: Wensleydale, $31', 'lot 15: Jacob, mixed, $7', 'lot 16: Manx Loaghtan, $18'];
const prints = ['Đám cưới chuột', 'Vinh hoa phú quý', 'Hứng dừa'];
const coffee = ['Rang nhạt: chua thanh, thơm hoa', 'Rang vừa: ngọt, mùi hạt dẻ', 'Rang đậm: đắng, mùi khói'];
const steps = ['left foot back, weight on the heel', 'half turn under the arm', 'close, and wait for the fiddle'];
const masks = ['Mặt đỏ: người trung', 'Mặt trắng: kẻ nịnh', 'Mặt rằn: tướng dữ', 'Mặt xanh: yêu tinh'];
const HOLD = "let held = false; document.getElementById('hold').onclick = e => { held = !held; e.target.textContent = held ? 'play' : 'pause'; };\n", HOLD_VI = HOLD.replace("'play' : 'pause'", "'chạy tiếp' : 'dừng lại'");

/* stagger */
const thimbles = ['silver', 'pewter', 'bone', 'brass', 'porcelain', 'leather', 'horn', 'glass', 'steel', 'cedar', 'copper', 'enamel'];
const sweets = ['chè đậu đen', 'chè bưởi', 'chè hạt sen', 'chè trôi nước', 'chè khoai môn', 'chè chuối', 'chè thập cẩm', 'chè cốm', 'chè ngô'];
const moths = ['garden tiger', 'old lady', 'ghost', 'setaceous Hebrew character', 'puss', 'lappet', 'drinker', 'vapourer', 'magpie'];
const pupils = ['Ngọc Ánh', 'Quốc Bảo', 'Thuỳ Chi', 'Minh Đức', 'Khánh Hà', 'Gia Huy', 'Tú Linh', 'Hoài Nam', 'Bảo Quyên', 'Anh Thư'];
const keys = ['cellar', 'bell tower', 'linen room', 'coal shed', 'chapel', 'archive', 'boiler', 'east gate'];
const herbs = ['tía tô', 'kinh giới', 'ngải cứu', 'lá lốt', 'diếp cá', 'cam thảo đất', 'mã đề', 'nhọ nồi', 'sài đất', 'rau má', 'đinh lăng'];

/* view-transition */
const ice = ['Day 3: the ice sings at night.', 'Day 4: we lost a mitten.', 'Day 5: a fox took the cheese.'];
const drums = [['Trống cái', '#a5281b'], ['Trống cơm', '#d08a1c'], ['Trống bồng', '#3f6b4f']];
const knots = ['Which knot never slips?', 'Which knot joins two ropes?', 'Which knot shortens a rope?'];

const LIST = [
  {
    id: 'stone-weights', term: 'layout-animation', complaint: 'When I press "heaviest first" the stones trade places so fast that I have to hunt for mine all over again.',
    page: site('Stone cabinet', 'en', `
body { background: #ece8f1; color: #2b2338; font: 17px/1.5 Georgia, serif; } table { width: 100%; border-collapse: collapse; margin-top: 16px; } td { padding: 12px; border-bottom: 1px solid #b9aecb; } button { font: inherit; padding: 8px 16px; border: 0; background: #2b2338; color: #fff; }`, `
<h1>the stone cabinet</h1><button type="button" id="b">heaviest first</button><table><tbody id="stones">${stones.map(([n, g]) => `<tr data-g="${g}"><td>${n}</td><td>${g} g</td></tr>`).join('')}</tbody></table><p>please do not lick the fluorite</p>`, `
const body = document.getElementById('stones');
document.getElementById('b').onclick = () => { ${sortStones}; };`),
    check: travels('heaviest first', [...stones].sort((a, b) => b[1] - a[1]).map(s => s[0])), ...moves('body.rows', sortStones, 'body'),
    also: { 'a view transition with a name for each': swap([`${sortStones};`, named('body.rows', sortStones)]), 'names that the browser gives': all(css('#stones tr { view-transition-name: match-element; }'), swap([`${sortStones};`, `document.startViewTransition(() => { ${sortStones}; });`])) },
    bad: { 'a view transition without names': swap([`${sortStones};`, `document.startViewTransition(() => { ${sortStones}; });`]), 'the same jump, later': swap([`${sortStones};`, wait(sortStones)]), 'each one hops a little at its new place': swap([`${sortStones};`, fromNear('body.rows', sortStones)]) },
  },
  {
    id: 'stamp-album', term: 'layout-animation', complaint: 'I ask for the Danish stamps only, and in the same instant the ones that are left are sitting somewhere else.',
    page: site('Stamp album', 'en', `
body { background: #f7efe2; color: #4b2e1a; font: 16px/1.4 "Trebuchet MS", sans-serif; } #album { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 16px 0; } #album div { padding: 34px 8px; text-align: center; background: #4b2e1a; color: #f7efe2; } #album div[hidden] { display: none; } button { font: inherit; padding: 8px 16px; }`, `
<h1>stamp album</h1><button type="button" id="b">Danish only</button><div id="album">${stamps.map(([n, c]) => `<div data-from="${c}">${n}</div>`).join('')}</div><p>swaps welcome, no hinges</p>`, `
const tiles = document.querySelectorAll('#album div');
document.getElementById('b').onclick = () => { ${onlyDanish}; };`),
    check: travels('Danish only', stamps.filter(s => s[1] === 'dk').map(s => s[0]), { gone: stamps.filter(s => s[1] !== 'dk').map(s => s[0]) }), ...moves('tiles', onlyDanish, "document.getElementById('album')"),
  },
  {
    id: 'radio-shelf', term: 'layout-animation', complaint: 'Gỡ một món khỏi kệ là mấy món bên dưới giật phắt lên, tôi chẳng biết cái nào vừa đi đâu.',
    page: site('Sửa radio', 'vi', `
body { background: #e6ebe4; color: #24301f; font: 18px/1.5 "Segoe UI", sans-serif; } .item { display: flex; justify-content: space-between; padding: 14px; margin-bottom: 10px; background: #fff; } button { font: inherit; border: 1px solid #24301f; background: none; color: #24301f; }`, `
<h1>kệ đồ chờ sửa</h1><div id="shelf">${radios.map(r => `<div class="item"><span>${r}</span><button type="button">gỡ ${r}</button></div>`).join('')}</div><p>xong thì gọi ông Quý</p>`, `
const shelf = document.getElementById('shelf');
for (const b of shelf.querySelectorAll('button')) b.onclick = () => { ${dropRadio}; };`),
    check: travels(`gỡ ${radios[1]}`, radios.filter((r, i) => i !== 1), { gone: [radios[1]] }), ...moves('shelf.children', dropRadio, 'shelf'),
    also: { 'it folds away': swap([`${dropRadio};`, "const r = b.parentElement; r.style.overflow = 'hidden'; r.animate({ height: [r.offsetHeight + 'px', '0px'], paddingTop: ['14px', '0px'], paddingBottom: ['14px', '0px'], marginBottom: ['10px', '0px'], opacity: [1, 0] }, { duration: 300, easing: 'ease' }).onfinish = () => r.remove();"]) },
    bad: { 'only the one that goes fades': swap([`${dropRadio};`, 'b.parentElement.animate({ opacity: [1, 0] }, 300).onfinish = () => b.parentElement.remove();']), 'a transition with nothing to move': css('.item { transition: all .4s ease; }') },
  },
  {
    id: 'quilt-patches', term: 'layout-animation', complaint: 'I turn the quilt around and all the patches are suddenly somewhere else. I cannot see which one went where.',
    page: site('Quilt planner', 'en', `
body { background: #dfe6ee; color: #1d2b44; font: 17px/1.5 Verdana, sans-serif; } #quilt { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: 16px 0; } #quilt span { padding: 40px 10px; background: #1d2b44; color: #dfe6ee; } button { font: inherit; padding: 8px 16px; }`, `
<h1>quilt planner</h1><p>six patches, one evening</p><div id="quilt">${patches.map(p => `<span>${p}</span>`).join('')}</div><button type="button" id="b">turn it around</button>`, `
const quilt = document.getElementById('quilt');
document.getElementById('b').onclick = () => { ${turnQuilt}; };`),
    check: travels('turn it around', [...patches].reverse()), ...moves('quilt.children', turnQuilt, 'quilt'),
  },
  {
    id: 'barber-line', term: 'layout-animation', complaint: 'Thêm khách ưu tiên lên đầu là cả hàng bị đẩy xuống cái rụp, nhìn không kịp ai đứng sau ai.', allow: [[/^cụ Tâm$/, ['new']]],
    page: site('Tiệm hớt tóc', 'vi', `
body { background: #f4e4e1; color: #541c1c; font: 18px/1.5 Georgia, serif; } ol { padding: 0; list-style: none; } li { padding: 13px 16px; margin-bottom: 8px; background: #541c1c; color: #f4e4e1; } button { font: inherit; padding: 8px 16px; }`, `
<h1>ghế chờ hớt tóc</h1><button type="button" id="b">mời cụ Tâm lên trước</button><ol id="line">${guests.map(g => `<li>${g}</li>`).join('')}</ol><p>mỗi người chừng hai mươi phút</p>`, `
const line = document.getElementById('line');
document.getElementById('b').onclick = () => { const guest = document.createElement('li'); guest.textContent = 'cụ Tâm'; ${addGuest}; };`),
    check: travels('mời cụ Tâm lên trước', ['cụ Tâm', ...guests], { fresh: ['cụ Tâm'] }), ...moves('line.children', addGuest, 'line'),
    also: { 'room opens for the new one': swap([`${addGuest};`, `${addGuest}; guest.style.overflow = 'hidden'; guest.animate({ height: ['0px', guest.offsetHeight + 'px'], paddingTop: ['0px', '13px'], paddingBottom: ['0px', '13px'], marginBottom: ['0px', '8px'] }, { duration: 300, easing: 'ease' });`]) },
  },
  {
    id: 'song-order', term: 'layout-animation', complaint: 'Bấm đưa một bài lên là hai bài đổi chỗ cho nhau trong chớp mắt, tôi cứ tưởng chưa bấm trúng.',
    page: site('Đêm nhạc', 'vi', `
body { background: #14213d; color: #f2e9d0; font: 18px/1.5 "Trebuchet MS", sans-serif; } #songs p { display: flex; justify-content: space-between; margin: 0 0 8px; padding: 14px; background: #f2e9d0; color: #14213d; } button { font: inherit; padding: 2px 12px; }`, `
<h1>đêm nhạc sân đình</h1><div id="songs">${songs.map(s => `<p><span>${s}</span><button type="button">đưa ${s} lên</button></p>`).join('')}</div><footer>mở màn lúc 19:30</footer>`, `
const songs = document.getElementById('songs');
for (const row of songs.children) row.querySelector('button').onclick = () => { ${upSong}; };`),
    check: travels(`đưa ${songs[2]} lên`, [songs[0], songs[2], songs[1], songs[3]]), ...moves('songs.children', upSong, 'songs'),
    bad: { 'only the pressed one slides': swap([`${upSong};`, `const y = row.offsetTop; ${upSong}; row.animate({ translate: ['0 ' + (y - row.offsetTop) + 'px', '0 0'] }, 300);`]), 'the pressed one lights up': swap([`${upSong};`, `${upSong}; row.animate({ background: ['#ffd45e', '#f2e9d0'] }, 600);`]) },
  },
  {
    id: 'beetle-box', term: 'layout-animation', complaint: 'Chọn con nào là nó vọt lên đầu, mấy con kia xô đi hết, nháy mắt đã thấy khác rồi.',
    page: site('Hộp côn trùng', 'vi', `
body { background: #eef0d5; color: #37400f; font: 17px/1.5 "Segoe UI", sans-serif; } #box { display: flex; flex-wrap: wrap; gap: 10px; max-width: 440px; } #box button { padding: 16px 22px; font: inherit; border: 0; background: #37400f; color: #eef0d5; }`, `
<h1>hộp côn trùng của Bin</h1><p>bấm con nào thích nhất để xếp lên đầu</p><div id="box">${beetles.map(b => `<button type="button">${b}</button>`).join('')}</div><p>bắt xong nhớ thả</p>`, `
const box = document.getElementById('box');
for (const b of box.children) b.onclick = () => { ${pinBeetle}; };`),
    check: travels(beetles[5], [beetles[5], ...beetles.filter((b, i) => i !== 5)]), ...moves('box.children', pinBeetle, 'box'),
  },
  {
    id: 'salt-book', term: 'pause-control', complaint: 'The notes in the guest book switch while I am halfway through one. I use a tablet and there is nothing I can press to keep one there.', allow: [CONTROL, [any(saltNotes), ['gone', 'new']]],
    page: site('Salt cave', 'en', `
body { background: #e9f1f3; color: #1b3942; font: 18px/1.5 Georgia, serif; } #note { padding: 50px 24px; background: #1b3942; color: #e9f1f3; } button { font: inherit; padding: 8px 16px; }`, `
<h1>the salt cave</h1><div id="note">${saltNotes[0]}</div><p>eleven degrees, all year</p>`, `
const notes = ${JSON.stringify(saltNotes)}; let i = 0;
setInterval(() => { i = (i + 1) % notes.length; document.getElementById('note').textContent = notes[i]; }, 3000);`),
    check: canHold(saltNotes),
    good: all(swap(['</div><p>eleven', '</div><button type="button" id="hold">pause</button><p>eleven'], ['setInterval(() => { i =', `${HOLD}setInterval(() => { if (held) return; i =`])),
    also: { 'nothing moves by itself, one button': all(swap(['</div><p>eleven', '</div><button type="button" id="next">next</button><p>eleven'], ['setInterval(() => {', "document.getElementById('next').onclick = () => {"], ['; }, 3000);', '; };'])), 'all three under each other': html => html.replace(/<div id="note">.*?<\/div>/, saltNotes.map(n => `<div id="note">${n}</div>`).join('')).replace(/const notes[\s\S]*?3000\);/, '') },
    bad: { slower: swap(['}, 3000)', '}, 9000)']), 'one note for ever': html => html.replace(/setInterval.*/, ''), 'only while the mouse is on it': swap(['setInterval(() => { i =', "let over = false; const note = document.getElementById('note'); note.onmouseenter = () => { over = true; }; note.onmouseleave = () => { over = false; };\nsetInterval(() => { if (over) return; i ="]) },
  },
  {
    id: 'wool-auction', term: 'pause-control', complaint: 'The line with the lots runs on and on. By the time I have found a price it has left the screen, and I cannot make it wait.', allow: [CONTROL],
    page: site('Wool auction', 'en', `
body { background: #f1ede4; color: #3d3527; font: 17px/1.5 Verdana, sans-serif; } .win { overflow: hidden; white-space: nowrap; padding: 14px 0; background: #3d3527; color: #f1ede4; } .run { display: inline-block; animation: run 22s linear infinite; } .run span { margin-right: 40px; } @keyframes run { to { transform: translateX(-100%); } } button { font: inherit; padding: 8px 16px; }`, `
<h1>wool auction</h1><div class="win"><div class="run">${wool.map(w => `<span>${w}</span>`).join('')}</div></div><p>fleeces can be felt from noon</p>`),
    check: canHold(wool),
    good: all(css('.held { animation-play-state: paused; }'), swap(['<p>fleeces', '<p><button type="button" id="hold">pause</button></p><p>fleeces'], ['</body>', "<script>document.getElementById('hold').onclick = e => { e.target.textContent = document.querySelector('.run').classList.toggle('held') ? 'play' : 'pause'; };</script>\n</body>"])),
    also: { 'it stands still, line under line': css('.run { animation: none; white-space: normal; }'), 'it stands still, a finger moves it': css('.win { overflow-x: auto; } .run { animation: none; }') },
    bad: { slower: css('.run { animation-duration: 60s; }'), 'only while the mouse is on it': css('.win:hover .run { animation-play-state: paused; }'), 'it stands still, and most lots are cut off': css('.run { animation: none; }') },
  },
  {
    id: 'print-show', term: 'pause-control', complaint: 'Đang chỉ cho con xem tranh thì nó tự đổi sang tranh khác. Tôi xem bằng máy tính bảng, muốn giữ một tranh lại mà không có chỗ nào để bấm.', allow: [CONTROL, [any(prints), ['gone', 'new']]],
    page: site('Tranh dân gian', 'vi', `
body { background: #fbf3dc; color: #5b2410; font: 18px/1.5 "Segoe UI", sans-serif; } #show { position: relative; height: 170px; background: #5b2410; } #show div { position: absolute; inset: 0; padding: 60px 24px; color: #fbf3dc; opacity: 0; animation: show 12s infinite both; } #show div:nth-child(1) { animation-delay: -.6s; } #show div:nth-child(2) { animation-delay: 3.4s; } #show div:nth-child(3) { animation-delay: 7.4s; }
@keyframes show { 0% { opacity: 0; } 4% { opacity: 1; } 33% { opacity: 1; } 37% { opacity: 0; } 100% { opacity: 0; } } button { font: inherit; padding: 8px 16px; }`, `
<h1>tranh in ván gỗ</h1><div id="show">${prints.map(p => `<div>${p}</div>`).join('')}</div><p>giấy dó, màu lá và vỏ sò</p>`),
    check: canHold(prints),
    good: all(css('#show.held div { animation-play-state: paused; }'), swap(['<p>giấy dó', '<p><button type="button" id="hold">dừng lại</button></p><p>giấy dó'], ['</body>', "<script>document.getElementById('hold').onclick = e => { e.target.textContent = document.getElementById('show').classList.toggle('held') ? 'chạy tiếp' : 'dừng lại'; };</script>\n</body>"])),
    also: { 'all three under each other': css('#show { height: auto; } #show div { position: static; opacity: 1; animation: none; }') },
    bad: { slower: css('#show div { animation-duration: 40s; }'), 'only while the mouse is on it': css('#show:hover div { animation-play-state: paused; }'), 'one print for ever': css('#show div { animation: none; } #show div:nth-child(1) { opacity: 1; }') },
  },
  {
    id: 'coffee-roast', term: 'pause-control', complaint: 'Mấy dòng tả cà phê thay nhau nhanh quá. Trên máy tính để chuột lên thì nó đứng yên, còn trên máy tính bảng thì tôi chịu, không có gì để bấm.', allow: [CONTROL, [any(coffee), ['gone', 'new']]],
    page: site('Rang cà phê', 'vi', `
body { background: #efe3d6; color: #38200f; font: 18px/1.5 Georgia, serif; } #cup { padding: 44px 24px; background: #fff; color: #38200f; } button { font: inherit; padding: 8px 16px; }`, `
<h1>lò rang nhà Mận</h1><div id="cup">${coffee[0]}</div><p>rang mỗi sáng thứ tư</p>`, `
const cups = ${JSON.stringify(coffee)}, cup = document.getElementById('cup'); let i = 0, over = false;
cup.addEventListener('mouseenter', () => { over = true; });
cup.addEventListener('mouseleave', () => { over = false; });
setInterval(() => { if (over) return; i = (i + 1) % cups.length; cup.textContent = cups[i]; }, 2800);`),
    check: canHold(coffee),
    good: swap(['</div><p>rang mỗi', '</div><button type="button" id="hold">dừng lại</button><p>rang mỗi'], ['setInterval(() => { if (over) return;', `${HOLD_VI}setInterval(() => { if (over || held) return;`]),
    also: { 'a tap on the text holds it': swap(['setInterval(() => { if (over) return;', "let held = false; cup.onclick = () => { held = !held; };\nsetInterval(() => { if (over || held) return;"]), 'nothing moves by itself, one button': swap(['</div><p>rang mỗi', '</div><button type="button" id="next">tiếp</button><p>rang mỗi'], ['setInterval(() => { if (over) return;', "document.getElementById('next').onclick = () => {"], ['; }, 2800);', '; };']) },
    bad: { 'only while a finger is down': swap(["cup.addEventListener('mouseenter'", "cup.addEventListener('pointerdown', () => { over = true; });\ncup.addEventListener('pointerup', () => { over = false; });\ncup.addEventListener('mouseenter'"]), slower: swap(['}, 2800)', '}, 8000)']) },
  },
  {
    id: 'dance-steps', term: 'pause-control', complaint: 'I press stop to try the step, and a moment later it starts off again on its own.', allow: [CONTROL, [/^stop$/, ['gone']], [any(steps), ['gone', 'new']]],
    page: site('Barn dance', 'en', `
body { background: #fde9c9; color: #5a1f2e; font: 18px/1.5 "Trebuchet MS", sans-serif; } #step { padding: 46px 20px; background: #5a1f2e; color: #fde9c9; } button { font: inherit; padding: 8px 16px; margin-top: 12px; border: 0; background: #5a1f2e; color: #fff; }`, `
<h1>learn the barn dance</h1><div id="step">${steps[0]}</div><button type="button" id="stop">stop</button><p>clogs are at the door</p>`, `
const steps = ${JSON.stringify(steps)}; let i = 0, held = false;
document.getElementById('stop').onclick = () => { held = true; setTimeout(() => { held = false; }, 3000); };
setInterval(() => { if (held) return; i = (i + 1) % steps.length; document.getElementById('step').textContent = steps[i]; }, 2500);`),
    check: canHold(steps),
    good: swap(['() => { held = true; setTimeout(() => { held = false; }, 3000); }', "e => { held = !held; e.target.textContent = held ? 'go on' : 'stop'; }"]), also: { 'it stays stopped': swap([' setTimeout(() => { held = false; }, 3000);', '']) },
    bad: { 'a longer stop': swap(['}, 3000)', '}, 8000)']), 'slower steps': swap(['}, 2500)', '}, 6000)']) },
  },
  {
    id: 'opera-masks', term: 'pause-control', complaint: 'Vừa bấm lùi lại để xem kỹ cái mặt nạ trước thì nó đã tự nhảy sang cái khác, cứ như giành với tôi.', allow: [CONTROL, [any(masks), ['gone', 'new']]],
    page: site('Mặt nạ tuồng', 'vi', `
body { background: #e3e7f0; color: #20264a; font: 18px/1.5 "Segoe UI", sans-serif; } #mask { padding: 54px 24px; background: #20264a; color: #e3e7f0; } button { font: inherit; padding: 8px 16px; margin: 12px 8px 0 0; }`, `
<h1>mặt nạ tuồng</h1><div id="mask">${masks[0]}</div><button type="button" id="back">lùi</button><button type="button" id="next">tới</button><p>vẽ tay trên giấy bồi</p>`, `
const masks = ${JSON.stringify(masks)}; let i = 0;
const show = by => { i = (i + by + masks.length) % masks.length; document.getElementById('mask').textContent = masks[i]; };
document.getElementById('back').onclick = () => show(-1);
document.getElementById('next').onclick = () => show(1);
setInterval(() => show(1), 2600);`),
    check: canHold(masks),
    good: swap(['onclick = () => show(-1)', 'onclick = () => { clearInterval(run); show(-1); }'], ['onclick = () => show(1)', 'onclick = () => { clearInterval(run); show(1); }'], ['setInterval(() => show(1), 2600)', 'const run = setInterval(() => show(1), 2600)']),
    also: { 'nothing moves by itself': swap(['setInterval(() => show(1), 2600);', '']), 'a button to hold it': swap(['</button><p>vẽ tay', '</button><button type="button" id="hold">dừng lại</button><p>vẽ tay'], ['setInterval(() => show(1), 2600)', `${HOLD_VI}setInterval(() => { if (!held) show(1); }, 2600)`]) },
    bad: { 'the wait starts again after a press': swap(['onclick = () => show(-1)', 'onclick = () => { again(); show(-1); }'], ['onclick = () => show(1)', 'onclick = () => { again(); show(1); }'], ['setInterval(() => show(1), 2600)', 'let run; const again = () => { clearInterval(run); run = setInterval(() => show(1), 2600); }; again()']), slower: swap([', 2600)', ', 7000)']) },
  },
  {
    id: 'thimble-case', term: 'stagger', complaint: 'The thimbles drip onto the page one at a time. I am here for the cedar one and it is nearly last.',
    page: site('Thimble case', 'en', `
body { background: #e7eef5; color: #26364a; font: 17px/1.5 Georgia, serif; } .case { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; } .case div { padding: 22px 8px; text-align: center; background: #26364a; color: #e7eef5; animation: drop .4s ease-out both; } @keyframes drop { from { opacity: 0; transform: translateY(-14px); } }
${thimbles.map((t, i) => `.case div:nth-child(${i + 1}) { animation-delay: ${i * 260}ms; }`).join('\n')}`, `
<h1>the thimble case</h1><div class="case">${thimbles.map(t => `<div>${t}</div>`).join('')}</div><p>on loan from a tailor in Leith</p>`),
    settle: 4000, check: soon(thimbles),
    good: css('.case div:nth-child(n) { animation-delay: 0s; }'), also: { 'a short run': css(thimbles.map((t, i) => `.case div:nth-child(${i + 1}) { animation-delay: ${i * 30}ms; }`).join(' ')), 'no effect': css('.case div { animation: none; }') },
    bad: { 'each one quicker': css('.case div { animation-duration: .1s; }'), 'half the wait': css(thimbles.map((t, i) => `.case div:nth-child(${i + 1}) { animation-delay: ${i * 130}ms; }`).join(' ')) },
  },
  {
    id: 'sweet-soup', term: 'stagger', complaint: 'Bấm xem các loại chè thì từng món nhỏ giọt hiện ra, khách đói bụng ngồi đợi mãi mới tới món cuối.', allow: [[any(sweets), ['new']]],
    page: site('Quán chè', 'vi', `
body { background: #f9e7ee; color: #5c1836; font: 18px/1.5 "Segoe UI", sans-serif; } ul { padding: 0; list-style: none; } li { padding: 6px 0; opacity: 0; transition: opacity .25s; } li.on { opacity: 1; } button { font: inherit; padding: 8px 16px; border: 0; background: #5c1836; color: #fff; }`, `
<h1>quán chè cô Út</h1><button type="button" id="b">hôm nay có gì</button><ul id="menu" hidden>${sweets.map(s => `<li>${s}</li>`).join('')}</ul><p>đá bào tự lấy</p>`, `
const menu = document.getElementById('menu');
document.getElementById('b').onclick = () => {
  menu.hidden = false;
  [...menu.children].forEach((li, i) => setTimeout(() => li.classList.add('on'), 350 * (i + 1)));
};`),
    check: soon(sweets, 'hôm nay có gì'),
    good: swap(['350 * (i + 1)', '35 * i']), also: { 'all at once': css('li { opacity: 1; transition: none; }') }, bad: { 'half the wait': swap(['350 *', '175 *']), 'a quicker fade': css('li { transition-duration: .05s; }') },
  },
  {
    id: 'moth-names', term: 'stagger', complaint: 'I open the page to look up one moth and have to sit through all the others arriving first.',
    page: site('Moth names', 'en', `
body { background: #2c2a3a; color: #ece7d8; font: 17px/1.5 Verdana, sans-serif; } #moths { display: flex; flex-wrap: wrap; gap: 10px; } #moths span { padding: 12px 16px; background: #ece7d8; color: #2c2a3a; }`, `
<h1>moths with odd names</h1><div id="moths">${moths.map(m => `<span>${m}</span>`).join('')}</div><p>leave the porch light off, please</p>`, `
document.querySelectorAll('#moths span').forEach((m, i) => m.animate([{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }], { duration: 500, delay: i * 320, easing: 'ease-out', fill: 'backwards' }));`),
    settle: 4000, check: soon(moths),
    good: swap(['delay: i * 320', 'delay: i * 40']), also: { 'all together': swap(['delay: i * 320, ', '']), 'no effect': html => html.replace(/document\.querySelectorAll.*/, '') },
    bad: { 'half the wait': swap(['i * 320', 'i * 160']), 'each one quicker': swap(['duration: 500', 'duration: 120']), 'last one first': swap(['i * 320', '(8 - i) * 320']) },
  },
  {
    id: 'zither-class', term: 'stagger', complaint: 'Mở trang ra tìm tên con mà danh sách cứ thêm từng đứa một, sốt cả ruột.',
    page: site('Lớp đàn tranh', 'vi', `
body { background: #e2f0ec; color: #0f3a33; font: 18px/1.5 Georgia, serif; } #class div { padding: 8px 14px; border-bottom: 1px solid #0f3a33; }`, `
<h1>lớp đàn tranh khoá hè</h1><div id="class"></div><p>học ở nhà văn hoá, tầng hai</p>`, `
const names = ${JSON.stringify(pupils)}, room = document.getElementById('class');
const run = setInterval(() => {
  room.append(Object.assign(document.createElement('div'), { textContent: names.shift() }));
  if (!names.length) clearInterval(run);
}, 300);`),
    settle: 4200, check: soon(pupils),
    good: html => html.replace(/const run[\s\S]*?300\);/, "for (const n of names) room.append(Object.assign(document.createElement('div'), { textContent: n }));"), also: { 'a much quicker beat': swap(['}, 300)', '}, 40)']) },
    bad: { 'half the wait': swap(['}, 300)', '}, 150)']), 'two at a time, slower': swap(['if (!names.length)', "if (names.length) room.append(Object.assign(document.createElement('div'), { textContent: names.shift() }));\n  if (!names.length)"], ['}, 300)', '}, 450)']) },
  },
  {
    id: 'key-cabinet', term: 'stagger', complaint: 'I open the cabinet in a hurry and the keys come out in single file. The east gate is always the last to turn up.', allow: [[any(keys), ['new']]],
    page: site('Key cabinet', 'en', `
body { background: #e9e4dc; color: #2f2a22; font: 17px/1.5 "Trebuchet MS", sans-serif; } #keys { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 16px; } #keys p { margin: 0; padding: 14px; background: #2f2a22; color: #e9e4dc; opacity: 0; visibility: hidden; transform: translateX(-16px); transition: opacity .3s ease, transform .3s ease; } #keys.open p { opacity: 1; visibility: visible; transform: none; } button { font: inherit; padding: 8px 16px; }`, `
<h1>the porter's keys</h1><button type="button" id="b">open the cabinet</button><div id="keys">${keys.map((k, i) => `<p style="transition-delay: ${i * 380}ms">${k}</p>`).join('')}</div>`, `
document.getElementById('b').onclick = () => document.getElementById('keys').classList.toggle('open');`),
    check: soon(keys, 'open the cabinet'),
    good: css('#keys p { transition-delay: 0s !important; }'), also: { 'a short run': html => html.replace(/transition-delay: (\d+)ms/g, (m, n) => `transition-delay: ${n / 10}ms`), 'no effect': css('#keys p { transition: none; }') },
    bad: { 'half the wait': html => html.replace(/transition-delay: (\d+)ms/g, (m, n) => `transition-delay: ${n / 2}ms`), 'each one quicker': css('#keys p { transition-duration: .08s; }') },
  },
  {
    id: 'herb-garden', term: 'stagger', complaint: 'Trang cây thuốc cứ rề rà, cây này xong mới tới cây kia, mãi chưa thấy đinh lăng đâu.',
    page: site('Vườn thuốc nam', 'vi', `
body { background: #f0f4e0; color: #2b3b12; font: 18px/1.5 "Segoe UI", sans-serif; } .bed { columns: 2; } .bed p { margin: 0 0 8px; padding: 10px 14px; background: #2b3b12; color: #f0f4e0; opacity: 0; animation: grow .6s ease calc(var(--i) * 240ms) forwards; } @keyframes grow { to { opacity: 1; } }`, `
<h1>vườn thuốc nam</h1><div class="bed">${herbs.map((h, i) => `<p style="--i: ${i}">${h}</p>`).join('')}</div><p>hái buổi sáng, phơi trong bóng râm</p>`),
    settle: 4000, check: soon(herbs),
    good: css('.bed p { animation-delay: calc(var(--i) * 25ms); }'), also: { 'just there': css('.bed p { opacity: 1; animation: none; }'), 'all together': css('.bed p { animation-delay: 0s; }') },
    bad: { 'half the wait': css('.bed p { animation-delay: calc(var(--i) * 120ms); }'), 'each one quicker': css('.bed p { animation-duration: .1s; }') },
  },
  {
    id: 'accordion-tabs', term: 'view-transition', complaint: 'Whenever I go from the bellows to the reeds there is a hole in the page first, and only then the words.', allow: [[/^(Reeds are tuned|Buttons are made)/, ['new']]],
    page: site('Accordion repair', 'en', `
body { background: #f5e6e0; color: #44201a; font: 17px/1.5 Georgia, serif; } section { min-height: 90px; padding: 20px; margin-top: 12px; background: #fff; } section p { display: none; margin: 0; } section p.on { display: block; animation: come .3s ease .5s both; } @keyframes come { from { opacity: 0; } } button { font: inherit; padding: 8px 16px; }`, `
<h1>accordion repair</h1><button type="button" data-k="0">bellows</button> <button type="button" data-k="1">reeds</button> <button type="button" data-k="2">buttons</button><section><p>Bellows are patched with goat leather.</p><p>Reeds are tuned with a small file.</p><p>Buttons are made from old piano keys.</p></section><footer>closed when it snows</footer>`, `
document.querySelector('section p').style.display = 'block';
for (const b of document.querySelectorAll('button')) b.onclick = () => document.querySelectorAll('section p').forEach((p, i) => { p.style.display = ''; p.classList.toggle('on', i === +b.dataset.k); });`),
    check: neverEmpty([['reeds', 'Bellows are patched with goat leather.', 'Reeds are tuned with a small file.'], ['buttons', 'Reeds are tuned with a small file.', 'Buttons are made from old piano keys.']]),
    good: css('section p.on { animation: none; }'), also: { 'a short fade without the wait': css('section p.on { animation: come .25s ease; }'), 'a view transition': all(css('section p.on { animation: none; }'), swap(["b.onclick = () => document.querySelectorAll('section p').forEach((p, i) => { p.style.display = ''; p.classList.toggle('on', i === +b.dataset.k); });", "b.onclick = () => document.startViewTransition(() => document.querySelectorAll('section p').forEach((p, i) => { p.style.display = ''; p.classList.toggle('on', i === +b.dataset.k); }));"])) },
    bad: { 'a shorter wait': css('section p.on { animation-delay: .25s; }'), 'no wait, a very long fade': css('section p.on { animation: come 1.4s ease-in; }') },
  },
  {
    id: 'craft-villages', term: 'view-transition', complaint: 'Từ danh sách vào xem một làng, hay từ làng trở ra, giữa chừng màn hình cứ trống không một nhịp.', allow: [[/^(Làng ở ven sông|về danh sách)/, ['new']]],
    page: site('Làng nghề', 'vi', `
body { background: #e8eadf; color: #2e3322; font: 18px/1.5 Georgia, serif; } .view { min-height: 150px; transition: opacity .3s; } button { font: inherit; padding: 8px 16px; border: 0; background: #2e3322; color: #fff; }`, `
<h1>làng nghề quanh đây</h1><div class="view" id="list"><p>chọn một làng để xem</p><button type="button" id="in">làng dệt chiếu</button></div><div class="view" id="one" hidden><p>Làng ở ven sông, cói phơi trắng cả đường đê.</p><button type="button" id="out">về danh sách</button></div>`, `
const list = document.getElementById('list'), one = document.getElementById('one');
const go = (from, to) => {
  from.style.opacity = 0;
  setTimeout(() => { from.hidden = true; to.hidden = false; to.style.opacity = 0; setTimeout(() => { to.style.opacity = 1; }, 150); }, 400);
};
document.getElementById('in').onclick = () => go(list, one);
document.getElementById('out').onclick = () => go(one, list);`),
    check: neverEmpty([['làng dệt chiếu', 'chọn một làng để xem', 'Làng ở ven sông, cói phơi trắng cả đường đê.'], ['về danh sách', 'Làng ở ven sông, cói phơi trắng cả đường đê.', 'chọn một làng để xem']]),
    good: html => html.replace(/ {2}from\.style\.opacity = 0;\n.*400\);/, '  from.hidden = true; to.hidden = false;'), also: { 'a view transition': html => html.replace(/ {2}from\.style\.opacity = 0;\n.*400\);/, '  document.startViewTransition(() => { from.hidden = true; to.hidden = false; });'), 'the new one fades in from half': html => html.replace(/ {2}from\.style\.opacity = 0;\n.*400\);/, '  from.hidden = true; to.hidden = false; to.animate({ opacity: [0.5, 1] }, 250);') },
    bad: { 'one of the two waits is gone': swap(['setTimeout(() => { to.style.opacity = 1; }, 150);', 'to.offsetWidth; to.style.opacity = 1;']), 'only the way in is repaired': swap(["document.getElementById('in').onclick = () => go(list, one);", "document.getElementById('in').onclick = () => { list.hidden = true; one.hidden = false; };"]) },
  },
  {
    id: 'glacier-diary', term: 'view-transition', complaint: 'Turning to the next day wipes the page clean, and for a moment I am looking at nothing.', allow: [[any(ice.slice(1)), ['new']]],
    page: site('Glacier diary', 'en', `
body { background: #dff1f7; color: #0d3142; font: 18px/1.6 "Trebuchet MS", sans-serif; } #day { min-height: 120px; padding: 24px; background: #fff; } #day p { margin: 0; } button { font: inherit; padding: 8px 16px; margin-top: 12px; }`, `
<h1>glacier diary</h1><div id="day"><p>${ice[0]}</p></div><button type="button" id="b">next day</button><p>kept in pencil, ink freezes</p>`, `
const days = ${JSON.stringify(ice)}, day = document.getElementById('day'); let i = 0;
document.getElementById('b').onclick = () => {
  day.innerHTML = '';
  setTimeout(() => { i = (i + 1) % days.length; day.innerHTML = '<p>' + days[i] + '</p>'; }, 450);
};`),
    check: neverEmpty([['next day', ice[0], ice[1]], ['next day', ice[1], ice[2]]]),
    good: html => html.replace(/ {2}day\.innerHTML = '';\n {2}setTimeout\(\(\) => \{(.*)\}, 450\);/, ' $1'), also: { 'a view transition': html => html.replace(/ {2}day\.innerHTML = '';\n {2}setTimeout\(\(\) => \{(.*)\}, 450\);/, '  document.startViewTransition(() => {$1});'), 'the old day stays until the new one is ready': swap(["  day.innerHTML = '';\n", '']) },
    bad: { 'half the wait': swap(['}, 450)', '}, 220)']), 'another colour behind': css('#day { background: #dff1f7; }'), 'the new day fades in as well': css('#day p { animation: in .3s; } @keyframes in { from { opacity: 0; } }') },
  },
  {
    id: 'drum-shop', term: 'view-transition', complaint: 'Mỗi lần xem mẫu trống kế tiếp, cái cũ tắt ngấm rồi một lúc sau cái mới mới chịu hiện.', allow: [[any(drums.slice(1).map(d => d[0])), ['new']]],
    page: site('Xưởng trống', 'vi', `
body { background: #f3ead2; color: #3c2a0c; font: 18px/1.5 "Segoe UI", sans-serif; } #frame { position: relative; background: #fff; } #drum { padding: 20px; background: #fff; transition: opacity .25s; } #drum.off { opacity: 0; } #drum p { margin: 8px 0 0; } button { font: inherit; padding: 8px 16px; margin-top: 12px; }`, `
<h1>xưởng trống Đọi Tam</h1><div id="frame"><div id="drum"><svg width="120" height="90" viewBox="0 0 120 90" aria-hidden="true"><path id="skin" d="M20 10h80q16 35 0 70H20Q4 45 20 10z" fill="${drums[0][1]}"/></svg><p id="name">${drums[0][0]}</p></div></div><button type="button" id="b">mẫu kế tiếp</button>`, `
const drums = ${JSON.stringify(drums)}, drum = document.getElementById('drum'); let i = 0;
const change = () => { i = (i + 1) % drums.length; document.getElementById('name').textContent = drums[i][0]; document.getElementById('skin').setAttribute('fill', drums[i][1]); };
document.getElementById('b').onclick = () => {
  drum.classList.add('off');
  setTimeout(() => { change(); drum.classList.remove('off'); }, 600);
};`),
    check: neverEmpty([['mẫu kế tiếp', drums[0][0], drums[1][0]], ['mẫu kế tiếp', drums[1][0], drums[2][0]]]),
    good: html => html.replace(/ {2}drum\.classList\.add\('off'\);\n.*600\);/, "  const old = drum.cloneNode(true); old.style.cssText = 'position: absolute; inset: 0; transition: none';\n  drum.parentElement.append(old); change();\n  old.animate({ opacity: [1, 0] }, 300).onfinish = () => old.remove();"),
    also: { 'a plain change': html => html.replace(/ {2}drum\.classList\.add\('off'\);\n.*600\);/, '  change();'), 'a view transition': html => html.replace(/ {2}drum\.classList\.add\('off'\);\n.*600\);/, '  document.startViewTransition(change);') },
    bad: { 'a shorter wait': swap(['}, 600)', '}, 380)']), 'a quicker fade': css('#drum { transition-duration: .1s; }') },
  },
  {
    id: 'climbing-week', term: 'view-transition', complaint: 'Going between today and the whole week leaves the board bare for a while. I keep thinking it has crashed.', allow: [[/^Tue: ropes/, ['new']]],
    page: site('Climbing hall', 'en', `
body { background: #ebe3f5; color: #33204f; font: 17px/1.5 Verdana, sans-serif; } #board { min-height: 110px; padding: 20px; margin-top: 12px; background: #33204f; color: #fff; } #board p { margin: 0; } .out { animation: out .3s ease-in forwards; } .in { animation: in .3s ease-out .35s both; } @keyframes out { to { opacity: 0; } } @keyframes in { from { opacity: 0; } } button { font: inherit; padding: 8px 16px; }`, `
<h1>climbing hall</h1><button type="button" id="day">today</button> <button type="button" id="week">whole week</button><div id="board"><p id="a">Bouldering until 22:00.</p><p id="z" hidden>Tue: ropes. Thu: kids. Sat: route setting.</p></div>`, `
const a = document.getElementById('a'), z = document.getElementById('z');
const show = (next, old) => {
  if (!next.hidden) return;
  old.className = 'out';
  old.addEventListener('animationend', () => { old.hidden = true; old.className = ''; next.hidden = false; next.className = 'in'; }, { once: true });
};
document.getElementById('day').onclick = () => show(a, z);
document.getElementById('week').onclick = () => show(z, a);`),
    check: neverEmpty([['whole week', 'Bouldering until 22:00.', 'Tue: ropes. Thu: kids. Sat: route setting.'], ['today', 'Tue: ropes. Thu: kids. Sat: route setting.', 'Bouldering until 22:00.']]),
    good: html => html.replace(/ {2}old\.className = 'out';\n.*once: true \}\);/, '  old.hidden = true; next.hidden = false;'),
    also: { 'both fade at the same time': all(css('#board { display: grid; } #board p { grid-area: 1 / 1; } .in { animation-delay: 0s; }'), html => html.replace(/ {2}old\.addEventListener.*once: true \}\);/, "  next.hidden = false; next.className = 'in';\n  old.addEventListener('animationend', () => { old.hidden = true; old.className = ''; }, { once: true });")), 'a view transition': html => html.replace(/ {2}old\.className = 'out';\n.*once: true \}\);/, '  document.startViewTransition(() => { old.hidden = true; next.hidden = false; });') },
    bad: { 'a shorter wait': css('.in { animation-delay: .18s; }'), 'the old one goes at once, the same wait': css('.out { animation-duration: .01s; }') },
  },
  {
    id: 'parking-prices', term: 'view-transition', complaint: 'Chuyển từ giá ngày sang giá tháng thì bảng trắng bóc một lúc, tôi tưởng mất mạng.', allow: [[/^(Xe máy 120|Xe máy 5)/, ['gone', 'new']]],
    page: site('Bãi gửi xe', 'vi', `
body { background: #e1ebf5; color: #14304f; font: 18px/1.5 Georgia, serif; } #prices { position: relative; height: 110px; margin-top: 12px; background: #fff; } #prices p { position: absolute; inset: 0; margin: 0; padding: 24px; opacity: 0; visibility: hidden; } #prices p.on { opacity: 1; visibility: visible; transition: opacity .3s ease .55s; } button { font: inherit; padding: 8px 16px; }`, `
<h1>bãi gửi xe chợ Mới</h1><button type="button" id="d">giá ngày</button> <button type="button" id="m">giá tháng</button><div id="prices"><p class="on">Xe máy 5.000đ một lượt.</p><p>Xe máy 120.000đ một tháng.</p></div><footer>mất vé thì báo bảo vệ</footer>`, `
const [day, month] = document.querySelectorAll('#prices p');
const show = k => { day.classList.toggle('on', k === 0); month.classList.toggle('on', k === 1); };
document.getElementById('d').onclick = () => show(0);
document.getElementById('m').onclick = () => show(1);`),
    check: neverEmpty([['giá tháng', 'Xe máy 5.000đ một lượt.', 'Xe máy 120.000đ một tháng.'], ['giá ngày', 'Xe máy 120.000đ một tháng.', 'Xe máy 5.000đ một lượt.']]),
    good: css('#prices p, #prices p.on { transition: opacity .3s ease, visibility .3s; }'), also: { 'only the wait is gone': css('#prices p.on { transition-delay: 0s; }'), 'a plain change': css('#prices p.on { transition: none; }') },
    bad: { 'a shorter wait': css('#prices p.on { transition-delay: .2s; }'), 'a quicker fade': css('#prices p.on { transition-duration: .05s; }') },
  },
  {
    id: 'knot-quiz', term: 'view-transition', complaint: 'After each question the card slides off and I stare at an empty box until the next one shows up.', allow: [[any(knots.slice(1)), ['gone', 'new']]],
    page: site('Knot quiz', 'en', `
body { background: #e0efe6; color: #123524; font: 18px/1.5 "Trebuchet MS", sans-serif; } #box { position: relative; height: 130px; overflow: hidden; background: #fff; } .card { position: absolute; inset: 0; padding: 48px 24px; transform: translateX(100%); } .card.on { transform: none; transition: transform .35s ease-out; } .card.past { transform: translateX(-100%); transition: transform .35s linear; } button { font: inherit; padding: 8px 16px; margin-top: 12px; }`, `
<h1>the knot quiz</h1><div id="box">${knots.map((k, i) => `<div class="card${i ? '' : ' on'}">${k}</div>`).join('')}</div><button type="button" id="b">next question</button><p>answers on the back of the rope</p>`, `
const cards = document.querySelectorAll('.card'); let i = 0;
document.getElementById('b').onclick = () => {
  if (i === cards.length - 1) return;
  cards[i].className = 'card past'; i++;
  setTimeout(() => { cards[i].className = 'card on'; }, 800);
};`),
    check: neverEmpty([['next question', knots[0], knots[1]], ['next question', knots[1], knots[2]]]),
    good: swap(["setTimeout(() => { cards[i].className = 'card on'; }, 800);", "cards[i].className = 'card on';"]), also: { 'a plain change': all(css('.card.on, .card.past { transition: none; }'), swap(["setTimeout(() => { cards[i].className = 'card on'; }, 800);", "cards[i].className = 'card on';"])) },
    bad: { 'a shorter wait': swap(['}, 800)', '}, 500)']), 'a quicker slide': css('.card.on, .card.past { transition-duration: .15s; }') },
  },
  {
    id: 'desert-log', term: 'scroll-hijacking', complaint: 'One nudge of the wheel and I am thrown a whole stage further. I would like to stop between two of them.',
    page: page('Desert log', 'en', `
body { background: #f6e3c5; color: #55300f; font: 18px/1.6 Georgia, serif; } #log { height: 100vh; overflow-y: auto; } section { height: 90vh; padding: 60px 40px; } section:nth-of-type(even) { background: #55300f; color: #f6e3c5; }`, `
<main id="log"><section><h1>eleven days of sand</h1><p>stage one: the well was locked</p></section><section><p>stage two: a borrowed camel</p></section><section><p>stage three: the camel left</p></section><section><p>stage four: walking by starlight</p></section></main>`, `
const log = document.getElementById('log'); let stage = 0, flying = false;
log.addEventListener('wheel', e => {
  e.preventDefault();
  if (flying) return;
  flying = true;
  stage = Math.max(0, Math.min(3, stage + Math.sign(e.deltaY)));
  log.scrollTo({ top: log.children[stage].offsetTop, behavior: 'smooth' });
  setTimeout(() => { flying = false; }, 800);
}, { passive: false });`),
    check: wheelIsMine('stage two: a borrowed camel'),
    good: html => html.replace(/ let stage[\s\S]*?passive: false \}\);/, ''), also: { 'the wheel is left alone': swap(['  e.preventDefault();\n  if (flying)', '  return;\n  if (flying)']), 'the page itself scrolls': all(css('#log { height: auto; overflow: visible; }'), html => html.replace(/ let stage[\s\S]*?passive: false \}\);/, '')) },
    bad: { 'a longer pause between flights': swap(['}, 800)', '}, 1600)']), 'half a stage': swap(['log.children[stage].offsetTop', 'log.children[stage].offsetTop / 2']), 'no smooth flight': swap([", behavior: 'smooth'", '']) },
  },
  {
    id: 'rice-terraces', term: 'scroll-hijacking', complaint: 'Khẽ lăn chuột một nấc mà trang chạy vèo mất mấy đoạn, cứ phải lăn ngược lại tìm.',
    page: page('Ruộng bậc thang', 'vi', `
body { background: #eaf3d9; color: #2a3d10; font: 18px/1.7 "Segoe UI", sans-serif; } main { max-width: 600px; margin: 0 auto; padding: 30px 20px; } p { margin: 0 0 240px; }`, `
<main><h1>mùa nước đổ</h1><p>Tháng năm, nước về đầy ruộng.</p><p>Nhà ông Páo cấy trước cả bản.</p><p>Trâu nghỉ trưa dưới gốc sa mộc.</p><p>Tháng chín, lúa vàng từ trên xuống.</p><p>Gặt xong thì mổ lợn.</p><p>Rơm để dành cho mùa rét.</p><p>Tết đến, ruộng nằm không.</p></main>`, `
addEventListener('wheel', e => {
  e.preventDefault();
  scrollBy(0, e.deltaY * 6);
}, { passive: false });`),
    check: wheelIsMine('Nhà ông Páo cấy trước cả bản.'),
    good: html => html.replace(/addEventListener\('wheel'[\s\S]*?passive: false \}\);/, ''), also: { 'one to one': swap(['e.deltaY * 6', 'e.deltaY']) }, bad: { 'half as far': swap(['* 6', '* 3']), 'as far, but smooth': swap(['scrollBy(0, e.deltaY * 6)', "scrollBy({ top: e.deltaY * 6, behavior: 'smooth' })"]) },
  },
  {
    id: 'salt-road', term: 'scroll-hijacking', complaint: 'I turn and turn the wheel and the page hardly budges. Everywhere else my mouse works fine.',
    page: page('Salt road', 'en', `
body { background: #e8e6e1; color: #2d2b33; font: 18px/1.7 Verdana, sans-serif; } main { max-width: 600px; margin: 0 auto; padding: 30px 20px; } p { margin: 0 0 240px; }`, `
<main><h1>the old salt road</h1><p>Mules carried two sacks each.</p><p>The toll was paid in cheese rind.</p><p>At the pass you rang for soup.</p><p>Thieves preferred the return trip.</p><p>The last mule was called Duchess.</p><p>Now it is a cycle path.</p><p>The bell still hangs there.</p></main>`, `
addEventListener('wheel', e => {
  e.preventDefault();
  document.documentElement.scrollTop += e.deltaY * 0.12;
}, { passive: false });`),
    check: wheelIsMine('The toll was paid in cheese rind.'),
    good: html => html.replace(/addEventListener\('wheel'[\s\S]*?passive: false \}\);/, ''), also: { 'one to one': swap(['e.deltaY * 0.12', 'e.deltaY']) }, bad: { 'twice as far': swap(['0.12', '0.24']), 'only css, the wheel is still caught': css('html { scroll-behavior: smooth; }') },
  },
  {
    id: 'silk-strip', term: 'scroll-hijacking', complaint: 'Đang kéo trang xuống mà con chuột đi ngang dãy lụa là trang đứng khựng, dãy lụa chạy ngang, muốn xuống nữa cũng không được.',
    page: page('Lụa tơ tằm', 'vi', `
body { background: #f8ecf4; color: #4a1741; font: 18px/1.6 Georgia, serif; } main { max-width: 600px; margin: 0 auto; padding: 30px 20px 1400px; } #strip { display: flex; gap: 12px; overflow-x: auto; margin: 260px 0 30px; } #strip div { flex: 0 0 260px; padding: 90px 20px; background: #4a1741; color: #f8ecf4; }`, `
<main><h1>lụa tơ tằm</h1><p>dệt trên khung gỗ, nhuộm bằng củ nâu</p><div id="strip"><div>lụa trơn</div><div>lụa vân mây</div><div>lụa hoa chanh</div><div>lụa sa</div><div>lụa đũi</div><div>gấm</div><div>lãnh</div></div><p>mỗi mét từ 180.000đ</p></main>`, `
const strip = document.getElementById('strip');
strip.addEventListener('wheel', e => {
  e.preventDefault();
  strip.scrollLeft += e.deltaY;
}, { passive: false });`),
    check: async open => {
      const wrong = await wheelIsMine('dệt trên khung gỗ, nhuộm bằng củ nâu', { over: 'lụa trơn' })(open); if (wrong) return wrong;
      return (await open()).eval(() => { const last = [...document.querySelectorAll('body *')].filter(e => e.textContent.trim() === 'lãnh').at(-1); if (!last) return 'the last silk is gone'; const r = last.getBoundingClientRect(); if (r.left >= 0 && r.right <= innerWidth && getComputedStyle(last.parentElement).overflowX === 'visible') return null; for (let p = last.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 2) return null; return 'the last silk cannot be reached any more'; });
    },
    good: html => html.replace(/const strip[\s\S]*?passive: false \}\);/, ''), also: { 'only with the shift key': swap(['  e.preventDefault();', '  if (!e.shiftKey) return;\n  e.preventDefault();']), 'the silks wrap onto more lines': all(css('#strip { flex-wrap: wrap; overflow: visible; }'), html => html.replace(/const strip[\s\S]*?passive: false \}\);/, '')) },
    bad: { 'let go only at the end of the row': swap(['  e.preventDefault();', '  if (strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1) return;\n  e.preventDefault();']), 'the row cannot be moved at all': all(css('#strip { overflow-x: hidden; }'), html => html.replace(/const strip[\s\S]*?passive: false \}\);/, '')) },
  },
  {
    id: 'comet-notes', term: 'scroll-hijacking', complaint: 'I stop where I want to read, and a second later the page slides off to somewhere it likes better.',
    page: page('Comet notes', 'en', `
body { background: #121a2b; color: #dfe6f5; font: 18px/1.6 "Trebuchet MS", sans-serif; } section { height: 95vh; padding: 60px 40px; } section:nth-of-type(even) { background: #dfe6f5; color: #121a2b; }`, `
<main><section><h1>notes on a comet</h1><p>first seen from a car park</p></section><section><p>the tail points away from the sun</p></section><section><p>it smells of eggs, they say</p></section><section><p>back in 2,300 years</p></section></main>`, `
let timer;
addEventListener('scroll', () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    const near = [...document.querySelectorAll('section')].sort((a, b) => Math.abs(a.getBoundingClientRect().top) - Math.abs(b.getBoundingClientRect().top))[0];
    near.scrollIntoView({ behavior: 'smooth' });
  }, 600);
});`),
    check: wheelIsMine('the tail points away from the sun', { rest: 1800 }),
    good: html => html.replace(/let timer;[\s\S]*600\);\n\}\);/, ''), also: { 'it only slides when almost there': swap(["    near.scrollIntoView", '    if (Math.abs(near.getBoundingClientRect().top) < 8) near.scrollIntoView']) },
    bad: { 'a longer wait': swap(['}, 600)', '}, 1000)']), 'the browser does the pulling': all(css('html { scroll-snap-type: y mandatory; } section { scroll-snap-align: start; }'), html => html.replace(/let timer;[\s\S]*600\);\n\}\);/, '')), 'a jump instead of a slide': swap(["{ behavior: 'smooth' }", '']) },
  },
  {
    id: 'stork-tale', term: 'scroll-hijacking', complaint: 'Tôi đọc bằng bàn phím, bấm mũi tên xuống một cái là văng sang hẳn hồi sau, chưa đọc hết hồi này.',
    page: page('Truyện con cò', 'vi', `
body { background: #f2f0e6; color: #353019; font: 18px/1.7 "Segoe UI", sans-serif; } section { min-height: 85vh; padding: 50px 40px; } section p { max-width: 560px; }`, `
<main><section><h1>con cò đi học</h1><p>Hồi một: cò quên mang bút, phải mượn của vạc.</p></section><section><p>Hồi hai: thầy bồ nông hỏi bài, cả lớp nhìn ra cửa sổ.</p></section><section><p>Hồi ba: tan trường gặp mưa, cò che cho cả tổ.</p></section><section><p>Hồi bốn: hôm sau ai cũng mang hai cái bút.</p></section></main>`, `
const parts = [...document.querySelectorAll('section')]; let at = 0;
addEventListener('keydown', e => {
  const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (!by) return;
  e.preventDefault();
  at = Math.max(0, Math.min(parts.length - 1, at + by));
  parts[at].scrollIntoView({ behavior: 'smooth' });
});`),
    check: arrowsAreMine('Hồi hai: thầy bồ nông hỏi bài, cả lớp nhìn ra cửa sổ.'),
    good: html => html.replace(/const parts[\s\S]*\n\}\);/, ''), also: { 'a small step': html => html.replace(/ {2}at = [\s\S]*?'smooth' \}\);/, '  scrollBy(0, by * 60);') },
    bad: { 'no smooth flight': swap(["{ behavior: 'smooth' }", '']), 'half a screen': html => html.replace(/ {2}at = [\s\S]*?'smooth' \}\);/, '  scrollBy(0, by * innerHeight / 2);') },
  },
];

const extra = { 'another colour behind everything': css('body { background: #fafafa; }') };
export const CASES = LIST.map(c => ({ ...c, check: calm(c.check), strict: true, shade: 3, overdone: { ...OVERDONE, ...extra } }));

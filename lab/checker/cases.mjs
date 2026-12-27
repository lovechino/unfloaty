// Pages with one hidden fault each, and clean pages that look suspicious. Nobody complains about anything here: finding the fault is the task.
// In a page, [[a||b]] is the fault: `page` has a, `clean` has b. `target` is the text that cannot be read.
import { css, page, swap } from '../repair/cases.mjs';
import { SCREENS, unreadable } from './see.mjs';

export const site = (title, lang, style, body) => page(title, lang, style.trim(), body.trim());
const pick = (html, i) => html.replace(/\[\[([^]*?)\|\|([^]*?)\]\]/g, (_, ...m) => m[i]);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Every text of the page, one per element. */
export const texts = html => html.replace(/^[^]*<body>/, '').replace(/<script[^]*?<\/script>/g, '').split(/<[^>]*>/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);

export const hills = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 50' preserveAspectRatio='none'%3E%3Crect width='100' height='50' fill='%23f3ead2'/%3E%3Cpath d='M0 50 30 34 60 44 100 30V50z' fill='%23243b2c'/%3E%3C/svg%3E")`;

const FAULTS = [
  /* ---------- cut off ---------- */
  { id: 'card-floor', kind: 'cut', target: 'Bring a torch, the last stretch has no lamps', html: site('Owl walk', 'en', `
body { margin: 0; padding: 24px; background: #20281f; color: #eef0dc; font: 17px/1.5 Georgia, serif; }
.card { background: #34412f; padding: 16px; max-width: 420px; [[height: 84px; overflow: hidden;||min-height: 118px;]] }
.card p { margin: 0 0 8px; }`, `
<h1>Owl walk</h1><div class="card"><p>We leave from the mill at 20:15 and walk along the river to the old boathouse.</p><p>Bring a torch, the last stretch has no lamps.</p></div><p>Children walk along for free.</p>`) },
  { id: 'long-title', kind: 'cut', target: 'Kesselflickertreffen am Wochenende', html: site('Kesselflicker', 'de', `
body { margin: 0; background: #f2e2c9; color: #36210f; font: 17px/1.5 "Segoe UI", sans-serif; overflow-x: hidden; }
main { padding: 20px; } h1 { font-size: 34px; line-height: 1.2; [[white-space: nowrap;||overflow-wrap: anywhere;]] }`, `
<main><h1>Kesselflickertreffen am Wochenende</h1><p>Samstag ab zehn Uhr auf dem Marktplatz.</p><p>Wer einen Topf mit Loch hat, bringt ihn mit.</p></main>`) },
  { id: 'two-line-button', kind: 'cut', target: 'reserve a place in the bread oven for saturday', html: site('Village oven', 'en', `
body { margin: 0; padding: 20px; background: #fbeee0; color: #4a1f10; font: 17px/1.5 Verdana, sans-serif; }
button { font: inherit; width: 100%; max-width: 560px; [[height: 46px; overflow: hidden;||min-height: 46px;]] background: #8d3315; color: #fff; border: 0; padding: 10px 16px; }`, `
<h1>The village oven</h1><p>It burns every saturday from six.</p><button type="button">reserve a place in the bread oven for saturday</button><p>One place holds four loaves.</p>`) },
  { id: 'squeezed-heading', kind: 'cut', target: 'Người giữ hải đăng', html: site('Hải đăng', 'vi', `
body { margin: 0; padding: 28px; background: #0f2c3f; color: #e8f4f6; font: 17px/1.6 "Segoe UI", sans-serif; }
h1 { font-size: 40px; [[height: 26px; line-height: 40px; overflow: hidden;||line-height: 1.3;]] margin: 0 0 16px; }`, `
<h1>Người giữ hải đăng</h1><p>Ông Tư đã thắp đèn ở đây ba mươi mốt năm.</p><p>Tàu cá về bến lúc năm giờ sáng.</p>`) },
  { id: 'slanted-banner', kind: 'cut', target: 'closed on the first monday of the month', html: site('Clock repair', 'en', `
body { margin: 0; background: #e9e4f3; color: #251b40; font: 17px/1.5 Georgia, serif; } main { padding: 20px; }
header { background: #3a2a66; color: #fff; padding: 24px 20px [[14px||70px]]; clip-path: polygon(0 0, 100% 0, 100% 100%, 0 calc(100% - 56px)); } header h1, header p { margin: 0 0 8px; }`, `
<header><h1>Clocks, repaired</h1><p>open from nine to five</p><p>closed on the first monday of the month</p></header><main><p>Bring the key along if you still have it.</p></main>`) },
  { id: 'pulled-left', kind: 'cut', target: 'Plums ripen from the south side of the hill', html: site('Plum hill', 'en', `
body { margin: 0; padding: 16px; background: #f6edf4; color: #41143a; font: 18px/1.5 Verdana, sans-serif; }
.wrap { max-width: 620px; margin: 0 auto; } .lead { margin-left: [[-48px||0]]; font-size: 21px; } @media (min-width: 700px) { .lead { margin-left: -48px; } }`, `
<div class="wrap"><h1>Plum hill</h1><p class="lead">Plums ripen from the south side of the hill.</p><p>Pickers get a basket at the gate.</p></div>`) },
  { id: 'lost-column', kind: 'cut', target: '14,50 €', html: site('Fähre', 'de', `
body { margin: 0; padding: 16px; background: #dcebed; color: #10343a; font: 17px/1.5 "Segoe UI", sans-serif; }
.box { background: #fff; [[overflow: hidden;||overflow-x: auto;]] max-width: 700px; } table { border-collapse: collapse; [[min-width: 520px;||width: 100%;]] } td { padding: 8px 12px; text-align: left; }`, `
<h1>Fähre zur Insel</h1><div class="box"><table><tr><td>Erwachsene</td><td>hin und zurück</td><td>14,50 €</td></tr><tr><td>Fahrrad</td><td>nur hin</td><td>3,00 €</td></tr></table></div><p>Karten gibt es an Bord.</p>`) },
  { id: 'short-panel', kind: 'cut', target: 'Kéo chỉ qua lỗ thứ ba rồi thắt nút hai lần', html: site('Đóng sách', 'vi', `
body { margin: 0; padding: 20px; background: #fdf6e3; color: #3b2f1b; font: 17px/1.6 Georgia, serif; }
.steps { [[max-height: 64px; overflow: hidden;||overflow: visible;]] border-left: 4px solid #a0522d; padding-left: 14px; max-width: 340px; } .steps p { margin: 0 0 10px; }`, `
<h1>Đóng sách bằng tay</h1><div class="steps"><p>Gấp đôi mười hai tờ giấy, vuốt thật phẳng.</p><p>Đục năm lỗ cách đều nhau trên gáy.</p><p>Kéo chỉ qua lỗ thứ ba rồi thắt nút hai lần.</p></div><p>Giấy dày thì gấp ít tờ hơn.</p>`) },
  /* ---------- covered ---------- */
  { id: 'bottom-bar', near: ['boats'], kind: 'covered', target: 'the gate closes at dusk, not at a fixed hour', html: site('Heron pond', 'en', `
body { margin: 0; background: #e3efe2; color: #15301c; font: 18px/1.6 Georgia, serif; } main { padding: 20px 20px [[20px||90px]]; } main p { max-width: 560px; } .gap { height: 760px; background: #c4dcc6; }
.bar { position: fixed; left: 0; right: 0; bottom: 0; background: #1f4a2c; color: #fff; padding: 16px 20px; }`, `
<main><h1>Heron pond</h1><p>Eleven herons, one very old pike.</p><div class="gap"></div><p>the gate closes at dusk, not at a fixed hour</p></main><div class="bar">boats: ask at the hut</div>`) },
  { id: 'loud-badge', near: ['new'], kind: 'covered', target: 'Rhubarb jam, small jar', html: site('Jam shelf', 'en', `
body { margin: 0; padding: 24px; background: #fff; color: #4b1024; font: 17px/1.5 Verdana, sans-serif; }
.jar { position: relative; border: 2px solid #4b1024; padding: 18px; width: fit-content; } .jar h2 { font-size: 20px; margin: 0; [[white-space: nowrap;||padding-right: 74px;]] }
.new { position: absolute; top: 12px; right: 12px; background: #c2183f; color: #fff; padding: 6px 14px; }`, `
<h1>Jam shelf</h1><div class="jar"><h2>Rhubarb jam, small jar</h2><span class="new">new</span><p>Six left.</p></div>`) },
  { id: 'climbing-block', near: ['Mở cửa'], kind: 'covered', target: 'Lối vào bên hông, cạnh cây khế', html: site('Tiệm may', 'vi', `
body { margin: 0; padding: 20px; background: #f7e9d7; color: #3d2413; font: 17px/1.6 "Segoe UI", sans-serif; }
.gio { background: #6b2f2f; color: #fff; padding: 18px; margin-top: [[-34px||18px]]; position: relative; } .vao { margin: 0; }`, `
<h1>Tiệm may cô Sáu</h1><p>May áo dài, sửa quần, đơm nút.</p><p class="vao">Lối vào bên hông, cạnh cây khế.</p><div class="gio">Mở cửa từ tám giờ, nghỉ chủ nhật.</div>`) },
  { id: 'tall-header', near: ['Forest hut', 'the key hangs'], kind: 'covered', target: 'Three rooms and a stove', html: site('Forest hut', 'en', `
body { margin: 0; background: #ecebe2; color: #2c2a1c; font: 17px/1.5 Georgia, serif; }
header { position: fixed; top: 0; left: 0; right: 0; background: #2c2a1c; color: #f4f1de; padding: 16px 20px; } header p { margin: 0; } main { padding: [[44px||124px]] 20px 20px; } main h1 { margin: 0 0 10px; }`, `
<header><p>Forest hut</p><p>the key hangs behind the shutter</p></header><main><h1>Three rooms and a stove</h1><p>Wood is stacked under the stairs.</p><p>Water comes from the spring, 200 metres uphill.</p></main>`) },
  { id: 'wandering-moon', kind: 'covered', target: 'Vollmond am 9. Januar', html: site('Mondkalender', 'de', `
body { margin: 0; padding: 24px; background: #11152b; color: #eceaf8; font: 18px/1.5 Verdana, sans-serif; }
.top { position: relative; max-width: 700px; min-height: 150px; } .top svg { position: absolute; top: 0; right: 0; width: 130px; } .top p { [[||padding-right: 140px;]] margin: 0 0 12px; }`, `
<h1>Mondkalender</h1><div class="top"><p>Vollmond am 9. Januar, kurz nach elf</p><p>Neumond am 25. Januar</p><svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="5" fill="#f2d98b"/></svg></div><p>Alle Zeiten gelten für Lübeck.</p>`) },
  { id: 'paper-tape', kind: 'covered', target: 'bản đồ vẽ tay của đảo', html: site('Bản đồ', 'vi', `
body { margin: 0; padding: 24px; background: #d8e6e0; color: #17332a; font: 17px/1.6 Georgia, serif; }
.to { position: relative; background: #fffdf5; padding: 26px 18px 18px; max-width: 320px; } .to::after { content: ""; position: absolute; top: [[22px||-12px]]; left: 60px; width: 120px; height: 30px; background: #e2b64f; transform: rotate(-4deg); } .to p { margin: 0 0 8px; }`, `
<h1>Bản đồ</h1><div class="to"><p>bản đồ vẽ tay của đảo</p><p>khổ A3, in hai màu</p></div><p>Gửi bưu điện trong ba ngày.</p>`) },
  { id: 'two-captions', near: ['the crane'], kind: 'covered', target: 'photo by the harbour master', html: site('Old harbour', 'en', `
body { margin: 0; padding: 20px; background: #f0f0ea; color: #222; font: 17px/1.4 Verdana, sans-serif; }
.pic { position: relative; height: 260px; background: #1d3c52; color: #fff; max-width: 640px; } .pic span { position: absolute; bottom: 12px; } .a { left: 14px; } .b { right: 14px; } @media (max-width: 600px) { .pic .b { [[||bottom: 44px;]] } }`, `
<h1>The old harbour</h1><div class="pic"><span class="a">the crane in winter, 1961</span><span class="b">photo by the harbour master</span></div><p>It was pulled down four years later.</p>`) },
  { id: 'round-button', near: ['ask'], kind: 'covered', target: '$48', html: site('Kite shop', 'en', `
body { margin: 0; background: #fff4ea; color: #54200a; font: 18px/1.5 Georgia, serif; } main { padding: 20px 20px [[20px||110px]]; } .row { display: flex; justify-content: space-between; padding: 14px 0; border-bottom: 1px solid #54200a; } .sky { height: 720px; background: #ffd9b8; }
.ask { position: fixed; right: 14px; bottom: 14px; width: 72px; height: 72px; border-radius: 50%; border: 0; background: #b3400e; color: #fff; font: inherit; }`, `
<main><h1>Kites</h1><div class="sky"></div><div class="row"><span>small sparrow</span><span>$19</span></div><div class="row"><span>long dragon</span><span>$48</span></div></main><button class="ask" type="button">ask</button>`) },
  /* ---------- hard to read ---------- */
  { id: 'pale-note', kind: 'pale', target: 'Bring your own cup, we have none', html: site('Tea hut', 'en', `
body { margin: 0; padding: 24px; background: #fffdf8; color: #3a3226; font: 17px/1.5 Georgia, serif; } .note { color: [[#b5ab99||#6b604c]]; }`, `
<h1>Tea hut</h1><p>Open when the flag is up.</p><p class="note">Bring your own cup, we have none.</p><p>A pot costs $4.</p>`) },
  { id: 'faded-row', kind: 'pale', target: 'Đã hết vé đêm thứ bảy', html: site('Múa rối nước', 'vi', `
body { margin: 0; padding: 24px; background: #12343b; color: #fff; font: 17px/1.6 "Segoe UI", sans-serif; } .het { opacity: [[.35||.8]]; }`, `
<h1>Múa rối nước</h1><p>Đêm thứ sáu còn mười chín ghế.</p><p class="het">Đã hết vé đêm thứ bảy.</p><p>Trẻ dưới sáu tuổi ngồi chung ghế.</p>`) },
  { id: 'sunrise', near: ['The roof hotel'], kind: 'pale', target: 'breakfast on the roof from six', html: site('Roof hotel', 'en', `
body { margin: 0; background: #fff; color: #2b1a2f; font: 18px/1.5 Verdana, sans-serif; } main { padding: 20px; }
.sky { background: linear-gradient(#3b1f5c, [[#f7cf9b||#7c3550]]); color: #fff; padding: 20px; height: 260px; display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box; } .sky h1, .sky p { margin: 0; }`, `
<div class="sky"><h1>The roof hotel</h1><p>breakfast on the roof from six</p></div><main><p>Nine rooms, all facing east.</p></main>`) },
  { id: 'glass-words', kind: 'pale', target: 'Eintritt frei, Spende willkommen', html: site('Orgelabend', 'de', `
body { margin: 0; padding: 24px; background: #7a8f3c; color: #14190a; font: 17px/1.5 Georgia, serif; } .frei { color: rgba([[255, 255, 255, .6||0, 0, 0, .85]]); }`, `
<h1>Orgelabend</h1><p>Freitag um halb acht in der Klosterkirche.</p><p class="frei">Eintritt frei, Spende willkommen.</p><p>Danach gibt es Suppe.</p>`) },
  { id: 'footer-link', near: ['Call 555'], kind: 'pale', target: 'how we treat the bees', html: site('Beekeeper', 'en', `
body { margin: 0; background: #fff8dc; color: #3c2c00; font: 17px/1.5 Verdana, sans-serif; } main { padding: 24px; } footer { background: #1c2333; color: #f2f2f2; padding: 24px; } [[main a||main a, footer a]] { color: inherit; }`, `
<main><h1>Beekeeper on wheels</h1><p>I come by with two hives, see <a href="#dates">the dates</a>.</p><p id="dates">April to September.</p></main><footer><p>Call 555 0142</p><p><a href="#dates">how we treat the bees</a></p></footer>`) },
  { id: 'hill-picture', near: ['Lên núi'], kind: 'pale', target: 'Đường lên đỉnh dài bốn cây số', html: site('Leo núi', 'vi', `
body { margin: 0; background: #fff; color: #1b2a20; font: 18px/1.6 "Segoe UI", sans-serif; } main { padding: 20px; }
.anh { background: ${hills} center / 100% 100%; height: 300px; padding: 20px; box-sizing: border-box; color: [[#fff||#1b2a20]]; } .anh h1, .anh p { margin: 0 0 10px; } .anh h1 { color: #1b2a20; }`, `
<div class="anh"><h1>Lên núi Cô Tiên</h1><p>Đường lên đỉnh dài bốn cây số.</p></div><main><p>Mang theo hai lít nước.</p></main>`) },
  { id: 'orange-button', kind: 'pale', target: 'send the pigeon', html: site('Pigeon post', 'en', `
body { margin: 0; padding: 24px; background: #f1f4f8; color: #1d2733; font: 17px/1.5 Georgia, serif; } button { font: inherit; border: 0; padding: 12px 22px; background: [[#f3a536||#8f4a00]]; color: #fff; }`, `
<h1>Pigeon post</h1><p>Letters up to nine grams.</p><button type="button">send the pigeon</button><p>It arrives when it arrives.</p>`) },
  { id: 'coloured-half', kind: 'pale', target: 'Der Schlüssel liegt beim Bäcker', html: site('Probenraum', 'de', `
body { margin: 0; background: #fff; color: #23232b; font: 17px/1.5 Verdana, sans-serif; } .kopf { position: relative; padding: 24px; } .farbe { position: absolute; inset: 0; background: [[#d9d2c0||#4a3b20]]; } .kopf h1, .kopf p { position: relative; margin: 0 0 8px; color: #fff; } .kopf h1 { background: #23232b; padding: 6px 10px; } main { padding: 24px; }`, `
<div class="kopf"><div class="farbe"></div><h1>Probenraum</h1><p>Der Schlüssel liegt beim Bäcker.</p></div><main><p>Schlagzeug nur bis neun Uhr abends.</p></main>`) },
];

/** What a repair may touch: the look of the target and of what shares its place (`near`), and nothing else. */
const PLACE = ['size', 'spacing', 'align', 'box', 'background'];
const allow = c => [[new RegExp(esc(c.target)), c.kind === 'pale' ? [...PLACE, 'color', 'weight'] : PLACE], [new RegExp(`^(${(c.near ?? []).map(esc).join('|') || '(?!)'})`), PLACE]];
const readable = list => async open => { for (const s of SCREENS) { const why = await unreadable(await open(s), list); if (why) return `${why} at ${s.width} px`; } return null; };

export const build = list => list.map(({ html, ...c }) => {
  const bad = pick(html, 0), clean = pick(html, 1);
  return { ...c, page: bad, clean, strict: true, allow: allow(c), check: readable(texts(clean)), good: () => clean,
    bad: { 'the text taken out': h => { const s = h.replace(new RegExp(esc(c.target)), ''); if (s === h) throw new Error(c.id); return s; }, 'only the title changed': css('h1 { text-decoration: underline; }') },
    overdone: { 'another title colour': css('h1 { color: #8a7b6c !important; background: #000; }'), 'a sentence nobody asked for': swap(['</body>', '<p>We hope you like it here.</p></body>']) } };
});

export const CASES = build(FAULTS);

/** Clean pages with something that looks like a fault but is meant: a checker should stay silent. */
export const DECOYS = [
  ['dots', site('Track list', 'en', `body { margin: 0; padding: 20px; background: #1b1b22; color: #f0f0f4; font: 17px/1.5 Verdana, sans-serif; } li { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 300px; }`, `<h1>Track list</h1><ul><li>The night we forgot the drums at the ferry</li><li>Low tide</li></ul>`)],
  ['wide-table', site('Tides', 'en', `body { margin: 0; padding: 16px; background: #e2eef4; color: #12303f; font: 17px/1.5 Georgia, serif; } .box { overflow-x: auto; } td { min-width: 130px; padding: 8px; }`, `<h1>Tides this week</h1><div class="box" tabindex="0"><table><tr><td>monday</td><td>tuesday</td><td>wednesday</td><td>thursday</td><td>friday</td></tr><tr><td>04:12</td><td>05:01</td><td>05:49</td><td>06:38</td><td>07:26</td></tr></table></div>`)],
  ['for-screen-readers', site('Lost gloves', 'en', `body { margin: 0; padding: 20px; background: #fdeef0; color: #4a1420; font: 17px/1.5 Verdana, sans-serif; } .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; } button { font: inherit; padding: 10px 16px; }`, `<h1>Lost gloves</h1><p>Red wool, left hand.</p><button type="button"><span aria-hidden="true">✓</span><span class="sr">this glove is mine</span></button>`)],
  ['jump-link', site('Archive', 'en', `body { margin: 0; padding: 20px; background: #f4f1e8; color: #2a2618; font: 17px/1.5 Georgia, serif; } .skip { position: absolute; left: 12px; top: -80px; background: #2a2618; color: #fff; padding: 10px; } .skip:focus { top: 12px; }`, `<a class="skip" href="#text">jump to the text</a><h1>Town archive</h1><p id="text">Maps from 1742 onwards.</p>`)],
  ['peeking-cards', site('Hüte', 'de', `body { margin: 0; padding: 20px 0; background: #efe6f5; color: #2d1640; font: 17px/1.5 "Segoe UI", sans-serif; } h1 { padding: 0 20px; } .reihe { display: flex; gap: 14px; overflow-x: auto; padding: 0 20px; scroll-snap-type: x mandatory; } .reihe div { flex: 0 0 260px; background: #fff; padding: 18px; scroll-snap-align: start; }`, `<h1>Hüte</h1><div class="reihe" tabindex="0"><div>Filz, breite Krempe</div><div>Stroh für den Garten</div><div>Mütze mit Ohrenklappen</div><div>Zylinder, kaum getragen</div><div>Regenhut, gelb</div><div>Baskenmütze</div></div>`)],
  ['closed-menu', site('Museum', 'en', `body { margin: 0; background: #fff; color: #1a1a1a; font: 17px/1.5 Verdana, sans-serif; overflow-x: hidden; } nav { position: fixed; top: 0; bottom: 0; right: 0; width: 260px; background: #1a3a3a; color: #fff; padding: 20px; transform: translateX(100%); visibility: hidden; } main { padding: 20px; } button { font: inherit; padding: 10px 16px; }`, `<nav><p>tickets</p><p>how to find us</p></nav><main><h1>Button museum</h1><button type="button" aria-expanded="false">menu</button><p>Four thousand buttons, one zip.</p></main>`)],
  ['big-number', site('Kapitel', 'de', `body { margin: 0; padding: 30px; background: #fffaf0; color: #3a2a10; font: 18px/1.6 Georgia, serif; } .k { position: relative; max-width: 560px; padding-top: 60px; } .k i { position: absolute; top: -20px; left: 0; font-size: 130px; line-height: 1; color: #f0e2c4; font-style: normal; } .k p, .k h1 { position: relative; }`, `<div class="k"><i aria-hidden="true">3</i><h1>Der Brunnen</h1><p>Am dritten Tag fand sie den Eimer wieder.</p></div>`)],
  ['switched-off', site('Order', 'en', `body { margin: 0; padding: 24px; background: #fff; color: #222; font: 17px/1.5 Verdana, sans-serif; } button { font: inherit; padding: 12px 18px; border: 0; background: #e6e6e6; color: #a2a2a2; }`, `<h1>Order firewood</h1><p>Pick a day first, then you can go on.</p><button type="button" disabled>go on</button>`)],
  ['dark-photo', site('Hang động', 'vi', `body { margin: 0; background: #fff; color: #1c1c1c; font: 18px/1.6 "Segoe UI", sans-serif; } main { padding: 20px; } .anh { position: relative; height: 260px; background: ${hills} center / cover; } .anh div { position: absolute; inset: 0; background: rgba(0, 0, 0, .74); } .anh h1 { position: absolute; left: 20px; bottom: 16px; margin: 0; color: #fff; }`, `<div class="anh"><div></div><h1>Hang Én mùa khô</h1></div><main><p>Nước rút từ tháng hai.</p></main>`)],
  ['dark-behind', site('Workshop', 'en', `body { margin: 0; background: #fff; color: #222; font: 17px/1.5 Georgia, serif; } .top { position: relative; padding: 26px 20px; } .top i { position: absolute; inset: 0; background: #24324a; } .top h1, .top p { position: relative; margin: 0; color: #fff; } main { padding: 20px; }`, `<div class="top"><i></i><h1>Lute workshop</h1><p>eleven strings, one patient cat</p></div><main><p>Visits after a phone call.</p></main>`)],
  ['large-soft-title', site('Swim', 'en', `body { margin: 0; padding: 30px; background: #fff; color: #1f3440; font: 18px/1.5 Verdana, sans-serif; } h1 { font-size: 54px; line-height: 1.15; color: #5a8fa5; margin: 0 0 18px; }`, `<h1>Swim before work</h1><p>The lake is open from five.</p>`)],
  ['sticky-title', site('Chronik', 'de', `body { margin: 0; background: #f7f3ea; color: #2b2412; font: 17px/1.6 Georgia, serif; } h1 { position: sticky; top: 0; background: #2b2412; color: #fff; margin: 0; padding: 12px 20px; font-size: 24px; } main { padding: 20px; max-width: 600px; }`, `<h1>Chronik der Mühle</h1><main>${['1802 brannte das Dach.', '1840 kam das zweite Rad.', '1877 stand das Wasser im Keller.', '1911 zog der letzte Müller aus.', '1950 wurde Strom gemacht.', '1988 begann der Verein.'].map(t => `<p style="margin:0 0 150px">${t}</p>`).join('')}</main>`)],
].map(([id, html]) => ({ id, page: html }));

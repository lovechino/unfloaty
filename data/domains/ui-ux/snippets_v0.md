# UI/UX snippets v0

Ví dụ trước/sau cho từng thuật ngữ của skill uxvocab. `npm run build:pack` đọc file này. Quy ước: mỗi mục `## <id>` có đúng hai khối mã
cùng ngôn ngữ (`before` rồi `after`), tổng tối đa 15 dòng, HTML/CSS thuần (JavaScript chỉ khi thuật ngữ là hành vi), không phải mẫu cả trang.
Không dòng mã nào bắt đầu bằng `#` (bản một file hạ cấp tiêu đề theo ký tự này).

## debounce
```js before
input.addEventListener('input', () => search(input.value));
```
```js after
let timer, request;
function run() {
  clearTimeout(timer);
  request?.abort(); // an older answer must not replace a newer one
  request = new AbortController();
  search(input.value, request.signal);
}
input.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(run, 300);
});
input.form?.addEventListener('submit', e => { e.preventDefault(); run(); });
```

## optimistic-ui
```js before
likeButton.onclick = async () => {
  await api.setLiked(!liked); // nothing changes until the server answers
  render(liked = !liked);
};
```
```js after
let saved = liked; // last value the server confirmed
likeButton.onclick = async () => {
  const next = !liked;
  render(liked = next);
  try { await api.setLiked(next); saved = next; }
  catch {
    if (liked !== next) return; // a newer click decides
    render(liked = saved);
    showError('Could not save your like. Try again.');
  }
};
```

## skeleton-screen
```html before
<section class="order">Loading...</section>
```
```html after
<section class="order" aria-busy="true" aria-label="Your order">
  <div class="skeleton" aria-hidden="true"></div>
</section>
<style>
  .skeleton { height: 88px; border-radius: 8px; background: #e3e5e8; } /* same height as the loaded order */
  @media (prefers-reduced-motion: no-preference) {
    .skeleton { animation: pulse 1.2s ease-in-out infinite alternate; }
  }
  @keyframes pulse { to { opacity: 0.5; } }
</style>
```

## toast
```js before
alert('Changes saved');
```
```js after
const region = document.querySelector('[role="status"]'); // empty element, already in the page
function toast(text, ms = 5000) {
  const el = document.createElement('div');
  const close = Object.assign(document.createElement('button'), { textContent: 'Close' });
  el.append(text, ' ', close);
  let timer;
  const pause = () => clearTimeout(timer);
  const start = () => { pause(); timer = setTimeout(() => el.remove(), ms); };
  for (const type of ['mouseenter', 'focusin']) el.addEventListener(type, pause);
  for (const type of ['mouseleave', 'focusout']) el.addEventListener(type, start);
  close.onclick = () => { pause(); el.remove(); };
  region.append(el);
  start();
}
```

## tooltip
```html before
<button title="Moves it out of the inbox"><svg><!-- icon --></svg></button>
```
```html after
<span class="tip">
  <button aria-label="Archive" aria-describedby="archive-tip"><svg><!-- icon --></svg></button>
  <span role="tooltip" id="archive-tip">Moves it out of the inbox</span>
</span>
<style>
  .tip { position: relative; }
  .tip [role="tooltip"] { position: absolute; top: 100%; left: 0; width: max-content; visibility: hidden; }
  .tip:hover [role="tooltip"], .tip:focus-within [role="tooltip"] { visibility: visible; transition: visibility 0s 0.4s; }
  /* Still needed in script: Escape hides it, and it flips when it would leave the viewport. */
</style>
```

## modal-dialog
```html before
<div class="overlay"><div class="box">Delete this file?</div></div>
```
```html after
<button id="delete-file">Delete file</button>
<dialog id="confirm" aria-labelledby="confirm-title">
  <h2 id="confirm-title">Delete this file?</h2>
  <form method="dialog">
    <button value="cancel">Cancel</button>
    <button value="delete">Delete</button>
  </form>
</dialog>
<script>
  const dialog = document.querySelector('#confirm');
  document.querySelector('#delete-file').onclick = () => { dialog.returnValue = ''; dialog.showModal(); };
  dialog.onclose = () => { if (dialog.returnValue === 'delete') deleteFile(); };
</script>
```

## focus-indicator
```css before
button:focus { outline: none; }
```
```css after
:focus-visible {
  outline: 3px solid #1d4ed8; /* at least 3:1 against the colours around it */
  outline-offset: 2px;
}
```

## undo
```js before
if (confirm('Delete this task?')) { tasks.splice(index, 1); render(); }
```
```js after
const [task] = tasks.splice(index, 1);
render();
showToast('Task deleted', {
  action: 'Undo',
  onAction() {
    tasks.splice(index, 0, task); // back in the same place
    render();
  },
});
```

## autosave
```js before
saveButton.onclick = () => save(editor.value);
```
```js after
let timer, edits = 0, savedEdits = 0;
async function saveNow() {
  clearTimeout(timer); if (edits === savedEdits) return; // nothing new to save
  const current = edits;
  statusText.textContent = 'Saving...';
  try {
    await save(editor.value);
    savedEdits = current;
    if (current === edits) { statusText.textContent = 'Saved'; retryButton.hidden = true; }
  } catch { statusText.textContent = 'Not saved'; retryButton.hidden = false; }
}
retryButton.onclick = saveNow;
editor.addEventListener('input', () => { edits++; clearTimeout(timer); timer = setTimeout(saveNow, 2000); });
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
```

## layout-shift
```html before
<img src="market.jpg" alt="Stalls at the night market">
<div class="notice"></div>
```
```html after
<img src="market.jpg" alt="Stalls at the night market" width="1200" height="800">
<div class="notice"></div>
<style>
  img { max-width: 100%; height: auto; } /* width and height reserve the right shape */
  .notice { min-height: 48px; } /* space kept for the message that loads later */
</style>
```

## reduced-motion
```css before
.card { animation: slide-up 600ms ease-out; }
@keyframes slide-up { from { opacity: 0; transform: translateY(40px); } }
```
```css after
.card { animation: fade-in 200ms ease-out; }
@media (prefers-reduced-motion: no-preference) {
  .card { animation: slide-up 600ms ease-out; }
}
@keyframes fade-in { from { opacity: 0; } }
@keyframes slide-up { from { opacity: 0; transform: translateY(40px); } }
```

## touch-target-size
```css before
.icon-button { width: 20px; height: 20px; padding: 0; margin: 12px; }
```
```css after
.icon-button { padding: 12px; margin: 0; border: 0; } /* 20 + 12 + 12 = 44px to tap */
.icon-button svg { display: block; width: 20px; height: 20px; } /* the icon looks the same */
```

## whitespace
```css before
.form * { margin-bottom: 16px; } /* the same gap everywhere */
```
```css after
.field { display: grid; gap: 4px; } /* label and its input */
.group { display: grid; gap: 16px; } /* fields that belong together */
.form { display: grid; gap: 40px; } /* separate groups */
```

## leading
```css before
body { line-height: 24px; }
```
```css after
body { line-height: 1.5; }
h1, h2 { line-height: 1.2; } /* leaves room for stacked accents, as in "Ổ", "Ẫ" */
```

## color-contrast
```css before
.meta { color: #a3a3a3; background: #ffffff; } /* 2.5:1 */
```
```css after
.meta { color: #595959; background: #ffffff; } /* 7:1, AA needs 4.5:1 */
```

## responsive-design
```css before
.products { display: grid; grid-template-columns: 380px 380px 380px; }
```
```css after
.products {
  display: grid;
  gap: 24px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
}
.products > * { min-width: 0; overflow-wrap: anywhere; } /* long words cannot widen the page */
```

## type-scale
```css before
h1 { font-size: 26px; }
h2 { font-size: 23px; }
p { font-size: 17px; }
.caption { font-size: 15px; }
```
```css after
:root { /* 16px base, ratio 1.25 */
  --text-sm: 0.8rem;
  --text-base: 1rem;
  --text-lg: 1.5625rem;
  --text-xl: clamp(1.953rem, 1.4rem + 2.5vw, 3.052rem);
}
h1 { font-size: var(--text-xl); }
h2 { font-size: var(--text-lg); }
p { font-size: var(--text-base); }
.caption { font-size: var(--text-sm); }
```

## line-length
```css before
.article { width: 100%; }
```
```css after
.article { width: 100%; }
.article :is(p, ul, ol) { max-width: 65ch; } /* images and tables can stay wide */
```

## letter-spacing
```css before
.label { font-size: 12px; text-transform: uppercase; }
.display { font-size: 64px; }
```
```css after
.label { font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; }
.display { font-size: 64px; letter-spacing: -0.02em; }
```

## typographic-alignment
```css before
section { text-align: center; }
```
```css after
section { text-align: start; }
.short-title { text-align: center; } /* two or three lines at most */
td.amount { text-align: end; font-variant-numeric: tabular-nums; }
```

## grid-system
```css before
.intro { width: 1100px; margin: 0 auto; }
.features { width: 1180px; margin: 0 auto; }
```
```css after
.container {
  width: min(100% - 2 * 24px, 1120px); /* every section uses this */
  margin-inline: auto;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 24px;
}
.container > * { grid-column: span 12; }
@media (min-width: 800px) {
  .main { grid-column: span 8; }
  .aside { grid-column: span 4; }
}
```

## color-scheme
```css before
.hero { background: linear-gradient(135deg, #6366f1, #a855f7); color: #ffffff; }
```
```css after
:root { /* a swimming club: pool water, lane ropes. Take yours from the real subject */
  --background: #bfe6ee;
  --surface: #ffffff;
  --text: #0b2c3a;
  --text-muted: #35525e;
  --border: #7fbccb;
  --accent: #b83a12;
}
.hero { background: var(--background); color: var(--text); }
.hero .buy { background: var(--accent); color: #ffffff; }
```

## tint-shade
```css before
.button { background: #b4532a; }
.button:hover { opacity: 0.8; }
.badge { background: #f2b38f; }
```
```css after
:root {
  --clay-100: oklch(95% 0.03 40);
  --clay-300: oklch(82% 0.07 40);
  --clay-600: oklch(52% 0.13 40);
  --clay-700: oklch(44% 0.12 40);
}
.button { background: var(--clay-600); color: #ffffff; }
.button:hover { background: var(--clay-700); }
.badge { background: var(--clay-100); border: 1px solid var(--clay-300); color: var(--clay-700); }
```

## design-system
```css before
.buy-now { background: #1f5fa8; padding: 11px 19px; border-radius: 9px; }
.checkout-btn { background: #1e5ea9; padding: 12px 22px; border-radius: 24px; }
```
```css after
.button { padding: 12px 20px; border: 0; border-radius: 6px; background: var(--accent); color: #ffffff; }
.button:hover { background: var(--accent-strong); }
.button:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.button:disabled { background: var(--border); color: var(--text-muted); }
.button[aria-busy="true"] { cursor: progress; }
```

## design-token
```css before
.card { padding: 17px; color: #1f2328; background: #ffffff; }
.panel { padding: 15px; color: #20242a; background: #fefefe; }
```
```css after
:root {
  --space-md: 16px;
  --text: #1f2328;
  --surface: #ffffff;
}
[data-theme="dark"] {
  --text: #e6e8eb;
  --surface: #16181b;
}
.card, .panel { padding: var(--space-md); color: var(--text); background: var(--surface); }
```

## swiss-style
```css before
.poster { text-align: center; border-radius: 24px; box-shadow: 0 20px 40px #00000033; }
.poster h1 { font-size: 32px; }
```
```css after
.poster {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 24px;
  font-family: Helvetica, Arial, sans-serif;
  text-align: left;
}
.poster h1 { grid-column: 1 / -1; font-size: clamp(3rem, 12vw, 9rem); line-height: 1.05; }
.poster p { grid-column: 3 / -1; } /* offset, still on the grid */
.poster .key { color: #d6001c; } /* the only accent */
```

## flat-design
```css before
.button { background: linear-gradient(#5b8fd6, #1f5fa8); box-shadow: 0 4px 8px #00000055; }
.link-button { background: none; border: 0; }
```
```css after
.button { background: var(--accent); color: #ffffff; border: 0; }
.button:hover { background: var(--accent-strong); }
.link-button { background: none; border: 0; color: var(--accent); text-decoration: underline; } /* still looks clickable */
.card { border: 1px solid var(--border); } /* a border instead of a shadow */
```

## neumorphism
```css before
.toggle { background: #e6e9ee; box-shadow: 6px 6px 12px #c3c6ca, -6px -6px 12px #ffffff; }
.toggle[aria-pressed="true"] { box-shadow: 5px 5px 11px #c3c6ca, -5px -5px 11px #ffffff; }
```
```css after
.toggle {
  background: #e6e9ee;
  color: #2b3038;
  border: 1px solid #7d8590; /* the edge is visible without the shadow */
  box-shadow: 6px 6px 12px #c3c6ca, -6px -6px 12px #ffffff;
}
.toggle[aria-pressed="true"] {
  color: #1d4ed8;
  border-color: #1d4ed8;
  box-shadow: inset 4px 4px 8px #c3c6ca, inset -4px -4px 8px #ffffff;
}
```

## glassmorphism
```css before
.card { background: #ffffff1a; backdrop-filter: blur(4px); } /* every card, text hard to read */
```
```css after
.player-bar { background: #ffffff; color: #1c1c1c; border: 1px solid #ffffff99; } /* one floating layer */
@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .player-bar {
    background: #ffffffc7;
    -webkit-backdrop-filter: blur(16px);
    backdrop-filter: blur(16px);
  }
}
```

## filler-text
```html before
<h1>Elevate your experience</h1>
<p>Trusted by 10,000+ happy customers.</p>
```
```html after
<h1>Bread out of the oven at five</h1>
<p>Order before <span data-sample>18:00</span>, collect the next morning.</p>
<!-- Sample to check: opening and order times. Left out: address, phone -->
```

## stock-photography
```html before
<img src="https://images.example.com/smiling-team.jpg" alt="Team">
```
```html after
<svg viewBox="0 0 300 200" role="img" aria-label="The shop front: a striped awning over a door">
  <rect x="40" y="60" width="220" height="140" fill="#f4c95d"/>
  <path d="M30 60h240l-16 34H46z" fill="#b5342b"/>
  <rect x="180" y="110" width="50" height="90" fill="#3b2a20"/>
  <rect x="66" y="112" width="88" height="54" fill="#cfe8ef"/>
</svg>
```

## widows-orphans
```html before
<h2>Fresh coffee, roasted<br>every morning</h2>
```
```html after
<h2>Fresh coffee, roasted every morning</h2>
<style>
  h1, h2, h3 { text-wrap: balance; }
  p { text-wrap: pretty; }
</style>
```

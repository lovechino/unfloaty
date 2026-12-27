# UI/UX design vocabulary (single-file version)

For agents and chat models without skill support: save this file in your project (for example docs/uxvocab/glossary.md) and reference it from AGENTS.md / CLAUDE.md, or attach it to the chat. Generated from the unfloaty glossary v0; licence CC BY-SA 4.0, sources listed per term.

Users describe interfaces by feel ("make it look modern", "nhìn rối mắt"). Left alone, a model fills the gaps with the average template: violet gradient, default font, three identical cards, invented testimonials. This skill turns the wording into precise design decisions. Scope: Web front-end (HTML/CSS/JS), framework-agnostic.

## Creating a new page, screen or component

1. Work out the subject, the audience and the one main action. If the project already has tokens or components, reuse them and skip steps 3 and 4.
2. If a missing answer would change the whole design (no idea what the product is, or only "make it modern"), ask one short question from "When to ask instead of guessing" below. Otherwise choose, and say what you chose.
3. Name the default before you design. Say in one line what most pages for this kind of subject look like: first screen, layout, colour, type. Then build something else, starting from a fact about this subject: what people come to do, the material, the place, the hour it is used. Give the reason in one sentence; if the page would suit another business after changing the name, choose again. The opposite of the default (dark instead of light, empty instead of busy) is a default too. This is about the look and the structure of the page: keep forms, links, labels and controls where people expect them. If the user described the look, follow that instead.
4. Write the design decisions before the code, as CSS variables, each with a reason tied to the subject:
   - colour: the background is a choice too. Take it from the subject, and do not fall back on cream, off-white or near-black because they feel safe. Then neutrals and one accent (`color-scheme`, `tint-shade`), readable on that background (`color-contrast`)
   - type: 5 to 7 sizes (`type-scale`), line height (`leading`), text width (`line-length`)
   - space and layout: one spacing scale (`design-token`, `whitespace`), one container and grid (`grid-system`)
5. Give people something to look at. Removing the usual signs is not enough: a page with nothing wrong and nothing to see is worse than a lively one. Make at least one large visual for this subject and put it on the first screen: a drawing, a map, a diagram, live data, something to try. Give the other sections their own visuals where they help, and give controls hover, focus and pressed states. For an app screen, the visual is the state of the work: what is waiting, what is done, what is late.
6. Write it as if it goes live today, in the language of the user's request (or the one they ask for), whatever languages this skill quotes. No brackets, "placeholder" labels, empty image slots or notes to the owner on the page. For ordinary details you were not given (a name, a menu, prices, hours), write believable sample ones and keep them together in the code so they are easy to change. Never make up what could mislead: reviews, awards, years in business, customer numbers, qualifications, or a phone number or address. Leave those out (`filler-text`). Do not put a small subtitle under each heading: make the heading say it, and put instructions next to the control they explain. Make it work on a phone (`responsive-design`) and with a keyboard (`focus-indicator`, `touch-target-size`).
7. Before finishing, go through "Signs of a generic, AI-made interface" below and fix every sign the user did not ask for.
8. Tell the user the main choices in two or three lines, using plain words, including the default you moved away from and why. Then list every sample detail you wrote and everything you left out, so they can replace or supply it before the page goes live.

## Fixing or changing an existing interface

1. Look up the user's phrase in the term list below.
2. Read the matching term below.
3. Restate your reading in one line, keeping their words: "I read '<their words>' as <term>: <what you will change, with the default value>."
4. If the request is too broad or two terms fit, ask: see "When to ask instead of guessing" below.
5. Change only what the request covers, follow "How to implement" and avoid the listed pitfalls.

If the user already used the correct term, skip the restating and implement it.

## When to ask instead of guessing

Ask a short clarifying question when the request is too broad to map to one term, or when two terms fit equally well. Offer the candidate terms as options in plain words, and keep the user's own wording.

### "modern" (umbrella term)

'Modern' points at several opposite styles; a wrong guess gives exactly the template look the user wants to avoid.

'Hiện đại' trỏ tới nhiều phong cách trái ngược nhau; đoán sai sẽ ra đúng giao diện mẫu mà người dùng muốn tránh.

Ask:

- Which kind of modern: clear type and grid with little decoration, flat with simple colour areas, or some frosted-glass layers? Is there a site you like?
- Hiện đại theo kiểu nào: chữ và lưới rõ ràng ít trang trí, phẳng với mảng màu đơn giản, hay có lớp kính mờ? Có trang nào bạn thấy đúng ý không?

If the user has no preference, start with: `type-scale`, `grid-system`.

Typical phrasing:

- "làm cho hiện đại hơn"
- "trông cũ quá"
- "hien dai len"
- "nhìn cho trendy"
- "make it look modern"
- "it looks dated"
- "make it sleek"

### "clean" (umbrella term)

Clutter can come from too many text sizes, too many colours, too little space or misalignment, and each has a different fix.

Rối có thể do quá nhiều cỡ chữ, quá nhiều màu, thiếu khoảng trống hoặc lệch hàng; mỗi nguyên nhân sửa khác nhau.

Ask:

- What feels most cluttered: text in many sizes, many colours, blocks too close together, or things not lining up?
- Chỗ nào làm bạn thấy rối nhất: chữ nhiều cỡ, nhiều màu, các khối sát nhau hay lệch hàng?

If the user has no preference, start with: `type-scale`, `grid-system`.

Typical phrasing:

- "làm cho gọn gàng sạch sẽ"
- "rối quá"
- "thoáng hơn"
- "nhin roi mat"
- "nhìn rối mắt"
- "make it cleaner"
- "it's cluttered"
- "less busy"

### "premium" (umbrella term)

A premium look depends mostly on real images, restraint and typography, not on dark backgrounds and gold.

'Sang' phụ thuộc thương hiệu và người xem; thường là do kiềm chế (ít màu, chữ tinh chỉnh, ảnh thật) hơn là thêm hiệu ứng.

Ask:

- Do you have real photos of the product or place? Does the brand already have colours and a font?
- Bạn có ảnh thật của sản phẩm hoặc nơi chốn không? Thương hiệu đã có màu và font riêng chưa?

If the user has no preference, start with: `letter-spacing`, `line-length`, `widows-orphans`.

Typical phrasing:

- "làm cho sang hơn"
- "trông rẻ tiền quá"
- "xịn xò lên"
- "cao cap hon"
- "make it look premium"
- "it looks cheap"
- "more high-end"

### "professional" (umbrella term)

It usually means consistent and trustworthy, which depends on real content as much as on style.

Thường do thiếu nhất quán hoặc nội dung giả; ít khi do phong cách.

Ask:

- Do you have real content (figures, reviews, photos) to replace the placeholders?
- Có nội dung thật (số liệu, đánh giá, ảnh) để thay phần đang giữ chỗ không?

If the user has no preference, start with: `design-system`, `filler-text`.

Typical phrasing:

- "làm cho chuyên nghiệp hơn"
- "nhìn nghiệp dư quá"
- "trông không đáng tin"
- "chuyen nghiep hon"
- "make it look professional"
- "it looks amateur"
- "make it trustworthy"

### "less ai looking" (umbrella term)

The generic look has several separate causes, listed in slop-signs.md.

Không nói điều gì cụ thể sai; cần chỉ ra dấu hiệu nào người dùng thấy (xem slop_signs_v0.json).

Ask:

- What looks most AI-made to you: the colours, the type, the row of identical cards, or the text and images?
- Điều gì làm bạn thấy nó giống AI nhất: màu, chữ, bố cục ba thẻ giống nhau, hay nội dung và hình ảnh?

If the user has no preference, start with: `filler-text`.

Typical phrasing:

- "nhìn là biết AI làm"
- "bớt giống AI đi"
- "trông như mẫu có sẵn"
- "dep hon di"
- "it looks AI-generated"
- "make it look less generic"
- "make it prettier"

### Visual hierarchy (umbrella term)

The order in which size, colour, contrast and position lead the eye. Saying a page is confusing may mean hierarchy, spacing or grouping.

Cách sắp xếp kích thước, màu, độ tương phản và vị trí để mắt người xem đi theo đúng thứ tự quan trọng: thứ chính nổi nhất, thứ phụ lùi lại.

Ask:

- What should people notice first on this screen, and what second?

Typical phrasing:

- "giao diện rối mắt, không biết nhìn vào đâu"
- "cái gì cũng to như nhau"
- "nút chính không nổi bật"
- "nhin vao roi mat"
- "the page is cluttered and confusing"
- "nothing stands out"

### Dark pattern (umbrella term)

A design that tricks people or makes a choice hard on purpose (hidden cost, difficult cancellation). Recognise it and warn the user; do not build it.

Thiết kế giao diện cố ý đánh lừa hoặc gây khó để người dùng làm điều họ không định làm (đăng ký gói trả phí, khó huỷ, chia sẻ thêm dữ liệu).

Ask:

- This may mislead your visitors. Shall I build a clear version that makes the choice just as easy both ways?

Typical phrasing:

- "làm nút huỷ đăng ký khó thấy thôi"
- "tự tích sẵn ô đồng ý nhận quảng cáo"
- "hiện đếm ngược 'sắp hết hàng' cho người ta mua nhanh"
- "giau nut huy di"
- "make the cancel button harder to find"
- "pre-check the marketing consent box"

### Options to offer, by area

- **accessibility**: Focus indicator (`focus-indicator`), Reduced motion (`reduced-motion`), Touch target size (`touch-target-size`), Contrast ratio (`color-contrast`)
- **color**: Color scheme (`color-scheme`), Tint and shade (`tint-shade`)
- **content**: Filler text (`filler-text`), Stock photography (`stock-photography`)
- **feedback**: Optimistic UI (`optimistic-ui`), Skeleton screen (`skeleton-screen`), Toast notification (`toast`)
- **interaction**: Debounce (`debounce`), Tooltip (`tooltip`), Modal dialog (`modal-dialog`), Undo (`undo`), Autosave (`autosave`)
- **layout**: White space (`whitespace`), Responsive design (`responsive-design`), Grid system (`grid-system`)
- **performance**: Layout shift (`layout-shift`)
- **system**: Design system (`design-system`), Design token (`design-token`)
- **typography**: Line height (`leading`), Type scale (`type-scale`), Line length (`line-length`), Letter spacing (`letter-spacing`), Typographic alignment (`typographic-alignment`), Widows and orphans (`widows-orphans`)
- **visual-style**: International Typographic Style (`swiss-style`), Flat design (`flat-design`), Neumorphism (`neumorphism`), Glassmorphism (`glassmorphism`)

## Signs of a generic, AI-made interface

Check the finished page against this list. None of these is wrong in itself: keep one when the user asked for it or the subject calls for it, and be able to say why.

| Sign | Do this instead | Terms |
|---|---|---|
| Violet or indigo gradient in the hero, buttons or headings | Choose an accent from the brand or subject; use flat colour. | `color-scheme` |
| Headline text filled with a gradient | Use one solid text colour; get emphasis from size and weight. | `color-scheme` |
| One default font (Inter, system-ui) for everything | Choose a typeface that suits the subject, or keep the default on purpose and say so. | `type-scale`, `swiss-style` |
| Many unrelated text sizes | Define 5 to 7 sizes and use only those. | `type-scale` |
| Paragraphs as wide as the screen | Limit reading text to about 60 to 70 characters per line. | `line-length` |
| Pale grey text on white | Reach at least 4.5:1 for normal text and 3:1 for large text. | `color-contrast` |
| Almost every text block centred | Align multi-line text to the start edge. | `typographic-alignment`, `grid-system` |
| A row of three identical cards (icon, title, one sentence) | Vary layout by importance, or use a list, a table or one strong example. | `grid-system`, `visual-hierarchy` |
| The same large corner radius and soft shadow on everything | Set radius and shadow by role; most blocks need neither. | `design-system`, `flat-design` |
| Odd gaps that follow no scale | Take every gap from one scale, in multiples of 4 px. | `design-token`, `grid-system` |
| Frosted glass on many blocks | Keep it for at most two floating layers. | `glassmorphism` |
| Every section fades in while scrolling | Show content at once; animate one meaningful moment and respect reduced motion. | `reduced-motion` |
| Emoji used as interface icons | Use one icon set, or no icons. | `design-system` |
| Lorem ipsum, gaps in brackets, invented figures or testimonials | Write the page as if it were live. List sample details and missing facts in your reply, not on the page. | `filler-text` |
| Stock photos or abstract 3D shapes instead of the real product | Use real images, or draw the subject. No empty image slots. | `stock-photography` |
| Small uppercase labels without letter spacing | Add a little letter spacing, or use sentence case. | `letter-spacing` |
| A heading whose last line is a single word | Use text-wrap: balance and check several widths. | `widows-orphans` |
| Default hero: small label, big headline, two buttons | Open with what is specific here: the product, a price, a photo or the main task. | `visual-hierarchy` |
| A small subtitle under every heading | Delete it. Make the heading say it, and put instructions next to the control they explain. | `filler-text` |

### Broken in any style

Always fix these.

| Fault | Do this instead | Terms |
|---|---|---|
| Text cut off by its box or by the edge of the screen | Let the box grow or the text wrap. Set a minimum size instead of a fixed height or width. | `responsive-design` |
| Text partly hidden behind something else | Give the text its own space, or move or layer the thing in front of it. | `whitespace` |

## Terms

### Debounce

id: `debounce` · category: interaction · aliases: debouncing

#### Definition

Collapses a burst of events (typing, resizing, repeated clicks) into one action that runs only after the burst has paused for a short time.

#### Definition (vi)

Gom một loạt sự kiện xảy ra dồn dập (gõ phím, đổi kích thước cửa sổ, bấm liên tục) thành một lần xử lý duy nhất: chỉ chạy khi chuỗi sự kiện đã ngừng được một khoảng ngắn.

#### What users say

Tiếng Việt:

- "gõ tìm kiếm mỗi chữ lại tải lại một lần"
- "ô tìm kiếm giật, gõ không kịp"
- "gõ nhanh là app lag"
- "go 1 chu la load 1 lan"

English:

- "search reloads on every keystroke"
- "typing in the search box is laggy"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `delay_ms`: 200–500

#### How to implement

General guidance, not a reference implementation.

1. On each event, cancel the pending timer and start a new one; run the work when the timer fires.
2. For search, also cancel or ignore the previous request so an older response cannot overwrite a newer one.
3. Run immediately on explicit submit (Enter), without waiting for the timer.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```js
input.addEventListener('input', () => search(input.value));
```

After:

```js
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

#### Common pitfalls

- Recreating the debounced function on every render resets the timer, so nothing is debounced.
- Debouncing the input's own value makes typing feel laggy; debounce the request, not the text.

#### When to ask the user

- The user wants regular updates during scrolling or dragging: that is throttling, not debouncing.

#### Related terms

- `optimistic-ui`

#### Sources

- debounce: https://en.wiktionary.org/w/index.php?title=debounce&oldid=93688438 (CC BY-SA 4.0)
- Debounce (MDN Glossary): https://developer.mozilla.org/en-US/docs/Glossary/Debounce (not CC: URL used as evidence only, no content included)

### Optimistic UI

id: `optimistic-ui` · category: feedback · aliases: optimistic update, optimistic response

#### Definition

Updates the interface right after the user acts, assuming the server will accept the change, and rolls back with a message if it fails.

#### Definition (vi)

Cập nhật giao diện ngay khi người dùng thao tác, giả định yêu cầu gửi lên máy chủ sẽ thành công; nếu máy chủ báo lỗi thì hoàn lại trạng thái cũ và thông báo.

#### What users say

Tiếng Việt:

- "bấm thích phải chờ một lúc mới đổi màu"
- "app phản hồi chậm dù mạng nhanh"
- "gửi tin nhắn mà nó cứ quay quay"
- "bam like cho lau moi hien"

English:

- "the like button takes a second to respond"
- "the app feels slow even on fast internet"

#### How to implement

General guidance, not a reference implementation.

1. Save the previous state, apply the change on screen, then send the request.
2. On failure, restore the previous state and say what went wrong, with a way to retry.
3. On success, reconcile with the server's value.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```js
likeButton.onclick = async () => {
  await api.setLiked(!liked); // nothing changes until the server answers
  render(liked = !liked);
};
```

After:

```js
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

#### Common pitfalls

- No rollback: the screen says it worked when it did not.
- Rapid toggling can apply responses out of order; keep only the latest intent.

#### When to ask the user

- The action is hard to reverse or involves money: confirm before showing success early.

#### Related terms

- `undo`
- `toast`

#### Sources

- Optimistic mutation results: https://www.apollographql.com/docs/react/performance/optimistic-ui (not CC: URL used as evidence only, no content included)
- useOptimistic: https://react.dev/reference/react/useOptimistic (not CC: URL used as evidence only, no content included)

### Skeleton screen

id: `skeleton-screen` · category: feedback · aliases: skeleton loader, content placeholder

#### Definition

Pale placeholder shapes that match the layout of content still loading, so the page structure is visible at once.

#### Definition (vi)

Khung giữ chỗ màu nhạt có hình dạng gần giống nội dung sắp hiện (khối ảnh, dòng chữ), hiện trong lúc tải để người dùng thấy bố cục ngay thay vì một trang trống.

#### What users say

Tiếng Việt:

- "lúc tải trang trắng xoá"
- "nội dung hiện ra cái bụp, giật mắt"
- "mở app phải nhìn màn hình trống"
- "trang load trang tron"

English:

- "the page is blank while loading"
- "content pops in all at once"

#### How to implement

General guidance, not a reference implementation.

1. Give the placeholder the same dimensions as the real content, so nothing moves when it arrives.
2. Mark the loading region with aria-busy and hide the placeholder shapes from screen readers.
3. Replace the placeholder with an error or empty state when loading fails or returns nothing.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```html
<section class="order">Loading...</section>
```

After:

```html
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

#### Common pitfalls

- A skeleton that does not match the final layout causes a layout shift.
- Showing it for very fast loads adds a flash; wait briefly before showing it.
- Shimmer that ignores the reduced-motion setting.

#### Related terms

- `layout-shift`
- `reduced-motion`

#### Sources

- Skeleton Screens 101: https://www.nngroup.com/articles/skeleton-screens/ (not CC: URL used as evidence only, no content included)

### Toast notification

id: `toast` · category: feedback · aliases: toast, snackbar

#### Definition

A small temporary message at the edge of the screen that reports a result without blocking the user, then disappears by itself.

#### Definition (vi)

Thông báo nhỏ hiện tạm ở rìa màn hình để báo kết quả một thao tác (đã lưu, đã gửi), không chặn người dùng và tự biến mất sau vài giây.

#### What users say

Tiếng Việt:

- "lưu xong không thấy báo gì"
- "thông báo hiện lên rồi tắt nhanh quá chưa kịp đọc"
- "muốn hiện chữ 'đã lưu' góc màn hình"
- "luu xong ko biet da luu chua"

English:

- "no confirmation after saving"
- "the message disappears before I can read it"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `duration_ms`: 4000–10000

#### How to implement

General guidance, not a reference implementation.

1. Render messages in a live region (role="status") so screen readers announce them.
2. Pause the timer while the toast is hovered or focused, and offer a close button.
3. Stack or queue several messages instead of overlapping them.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```js
alert('Changes saved');
```

After:

```js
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

#### Common pitfalls

- Using a toast for errors the user must act on: it vanishes before they read it.
- Covering the main button or bottom navigation on small screens.

#### Related terms

- `undo`
- `modal-dialog`

#### Sources

- toast: https://en.wiktionary.org/w/index.php?title=toast&oldid=96372072 (CC BY-SA 4.0)
- Pop-up notification: https://en.wikipedia.org/wiki/Pop-up_notification (CC BY-SA 4.0)

### Tooltip

id: `tooltip` · category: interaction · aliases: hover hint, hover delay

#### Definition

A small text label that explains an element, shown on hover or keyboard focus and hidden when the pointer or focus leaves.

#### Definition (vi)

Ô chữ nhỏ giải thích một phần tử giao diện, hiện ra khi rê chuột (hoặc giữ, hoặc focus bằng bàn phím) lên phần tử đó và ẩn đi khi rời ra.

#### What users say

Tiếng Việt:

- "di chuột vào icon không biết nút làm gì"
- "chú thích bật lên ngay làm rối mắt"
- "rê chuột qua mà chú thích nháy liên tục"
- "icon khong co chu thich"

English:

- "I don't know what this icon does"
- "the hint pops up instantly and gets in the way"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `show_delay_ms`: 300–700

#### How to implement

General guidance, not a reference implementation.

1. Show it on focus as well as hover, and connect it with aria-describedby.
2. Let Escape close it, and keep it open while the pointer is over the tooltip itself.
3. Flip or shift it to stay inside the viewport.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```html
<button title="Moves it out of the inbox"><svg><!-- icon --></svg></button>
```

After:

```html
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

#### Common pitfalls

- Putting essential information or buttons in a tooltip: touch users may never see it.
- Using a tooltip as the only name of an icon button; give the button an accessible name.

#### Related terms

- `touch-target-size`
- `focus-indicator`

#### Sources

- Tooltip: https://en.wikipedia.org/wiki/Tooltip (CC BY-SA 4.0)

### Modal dialog

id: `modal-dialog` · category: interaction · aliases: modal window, modal

#### Definition

A window above the page that blocks everything behind it until the user finishes or closes it; keyboard focus stays inside and returns where it was on close.

#### Definition (vi)

Cửa sổ nằm trên nội dung chính và chặn mọi thao tác với phần phía sau cho tới khi người dùng xử lý xong hoặc đóng nó; focus bàn phím phải ở trong hộp thoại và trả lại chỗ cũ khi đóng.

#### What users say

Tiếng Việt:

- "mở popup mà trang phía sau vẫn cuộn được"
- "popup không tắt được bằng phím Esc"
- "bấm Tab thì nhảy ra ngoài popup"
- "dong popup xong khong biet dang o dau"

English:

- "the page behind the popup still scrolls"
- "Escape doesn't close the popup"

#### How to implement

General guidance, not a reference implementation.

1. Prefer the native dialog element with showModal(), which handles the backdrop, Escape and making the page behind inert.
2. Give it a visible title and connect it with aria-labelledby.
3. Return focus to the control that opened it, and scroll long content inside the dialog.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```html
<div class="overlay"><div class="box">Delete this file?</div></div>
```

After:

```html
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

#### Common pitfalls

- Tab reaching controls behind the dialog.
- Opening one modal from another.
- Discarding typed input when the user clicks the backdrop.

#### When to ask the user

- The content is only a result message: a toast or inline text may be enough.

#### Related terms

- `focus-indicator`
- `toast`

#### Sources

- Modal window: https://en.wikipedia.org/wiki/Modal_window (CC BY-SA 4.0)

### Focus indicator

id: `focus-indicator` · category: accessibility · aliases: focus ring, focus outline, focus-visible

#### Definition

A visible mark (outline, background change) showing which element will receive key presses.

#### Definition (vi)

Dấu hiệu nhìn thấy được (viền, đổi nền) cho biết phần tử nào đang nhận phím bấm, để người dùng bàn phím biết mình đang ở đâu khi nhấn Tab.

#### What users say

Tiếng Việt:

- "bấm Tab không biết đang ở nút nào"
- "bỏ cái viền xanh khi bấm nút đi"
- "dùng bàn phím không thấy mình đang chọn gì"
- "bam tab bi lac"

English:

- "I can't see where I am when tabbing"
- "remove the ugly blue outline on buttons"

#### How to implement

General guidance, not a reference implementation.

1. Style :focus-visible with a clear outline and a small offset, so it appears for keyboard use but not on every mouse click.
2. Give the outline at least 3:1 contrast against the colours around it.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
button:focus { outline: none; }
```

After:

```css
:focus-visible {
  outline: 3px solid #1d4ed8; /* at least 3:1 against the colours around it */
  outline-offset: 2px;
}
```

#### Common pitfalls

- outline: none with no replacement leaves keyboard users lost.
- overflow: hidden on a parent clipping the outline.
- Signalling focus only with a slight colour change.

#### Related terms

- `color-contrast`
- `modal-dialog`

#### Sources

- :focus-visible: https://developer.mozilla.org/docs/Web/CSS/:focus-visible (not CC: URL used as evidence only, no content included)

### Undo

id: `undo` · category: interaction · aliases: hoàn tác

#### Definition

Reverses the last change and restores the previous state, usually offered right after an action that is easy to do by mistake.

#### Definition (vi)

Thao tác đảo ngược thay đổi vừa làm, đưa dữ liệu về trạng thái trước đó; thường đi kèm một nút 'Hoàn tác' ngay sau thao tác dễ nhầm như xoá.

#### What users say

Tiếng Việt:

- "lỡ tay xoá là mất luôn"
- "xoá nhầm không lấy lại được"
- "muốn có nút quay lại bước trước"
- "xoa nham mat luon"

English:

- "I deleted it by accident and can't get it back"
- "there's no way to go back a step"

#### How to implement

General guidance, not a reference implementation.

1. Apply the action, then show an Undo button for several seconds.
2. Keep the data needed to restore the item, including its position, until the undo period ends.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```js
if (confirm('Delete this task?')) { tasks.splice(index, 1); render(); }
```

After:

```js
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

#### Common pitfalls

- Undo that restores the item but in a different place.
- Asking for confirmation on every small action when undo would be enough.

#### When to ask the user

- The action cannot be reversed (sending, paying): use a confirmation instead.

#### Related terms

- `toast`
- `optimistic-ui`

#### Sources

- undo: https://en.wiktionary.org/w/index.php?title=undo&oldid=95937589 (CC BY-SA 4.0)

### Autosave

id: `autosave` · category: interaction · aliases: auto-save, draft saving

#### Definition

Saves work in progress regularly or after each change, so nothing is lost if the browser closes or the network drops.

#### Definition (vi)

Tự lưu phần việc đang làm định kỳ hoặc sau mỗi thay đổi, để không mất dữ liệu khi trình duyệt tắt, mất mạng hay lỡ tải lại trang.

#### What users say

Tiếng Việt:

- "đang gõ lỡ tải lại trang mất hết"
- "mất mạng là mất bài đang viết"
- "quên bấm lưu là toi"
- "dang viet thi out ra mat het"

English:

- "I lost everything when the page reloaded"
- "I forgot to hit save and lost my work"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `interval_ms`: 2000–30000

#### How to implement

General guidance, not a reference implementation.

1. Save shortly after the user stops typing, and also when the page is hidden.
2. Show a quiet status: Saving, Saved, or Not saved with a retry.
3. Keep a local copy when offline and send it once the connection returns.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```js
saveButton.onclick = () => save(editor.value);
```

After:

```js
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

#### Common pitfalls

- Saying Saved before the save has succeeded.
- Overwriting newer edits made in another tab.

#### Related terms

- `debounce`
- `undo`

#### Sources

- Autosave: https://en.wikipedia.org/wiki/Autosave (CC BY-SA 4.0)

### Layout shift

id: `layout-shift` · category: performance · aliases: cumulative layout shift, CLS

#### Definition

Content already on screen jumps to another position because something (image, ad, font) loaded late.

#### Definition (vi)

Hiện tượng các phần tử trên trang bị đẩy sang chỗ khác sau khi đã hiện (do ảnh, quảng cáo, font tải muộn); thường xử lý bằng cách giữ sẵn kích thước cho phần sắp tải.

#### What users say

Tiếng Việt:

- "đang đọc thì chữ bị đẩy xuống"
- "định bấm nút thì nó nhảy chỗ khác"
- "trang nhảy lung tung khi đang tải"
- "bam nham vi nut nhay"

English:

- "the text jumps while I'm reading"
- "the button moved right as I clicked it"

#### How to implement

General guidance, not a reference implementation.

1. Set width and height, or aspect-ratio, on images, video and embeds.
2. Reserve space for banners and late content, or insert it below what the user is reading.
3. Use a fallback font with similar metrics while the web font loads.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```html
<img src="market.jpg" alt="Stalls at the night market">
<div class="notice"></div>
```

After:

```html
<img src="market.jpg" alt="Stalls at the night market" width="1200" height="800">
<div class="notice"></div>
<style>
  img { max-width: 100%; height: auto; } /* width and height reserve the right shape */
  .notice { min-height: 48px; } /* space kept for the message that loads later */
</style>
```

#### Common pitfalls

- Animating top, height or margin instead of transform.
- Inserting a notice above the text the user is reading.

#### Related terms

- `skeleton-screen`

#### Sources

- Cumulative Layout Shift (CLS): https://web.dev/articles/cls (not CC: URL used as evidence only, no content included)

### Reduced motion

id: `reduced-motion` · category: accessibility · aliases: prefers-reduced-motion

#### Definition

Respects the operating system's reduce-motion setting by removing or softening sliding, zooming, shaking and parallax effects.

#### Definition (vi)

Tôn trọng cài đặt 'giảm chuyển động' của hệ điều hành: khi người dùng bật, giao diện tắt hoặc làm dịu các hiệu ứng trượt, phóng to, rung, cuộn thị sai.

#### What users say

Tiếng Việt:

- "hiệu ứng chuyển trang làm chóng mặt"
- "muốn tắt bớt animation cho người dễ say"
- "trang cứ trượt qua trượt lại nhức mắt"
- "hieu ung lam chong mat"

English:

- "the animations make me dizzy"
- "too much motion on this page"

#### How to implement

General guidance, not a reference implementation.

1. Put large movement inside @media (prefers-reduced-motion: no-preference), or switch it off in the reduce query.
2. Replace movement with a short fade or an instant change, keeping the information it carried.
3. Check the same setting for animations driven by JavaScript.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.card { animation: slide-up 600ms ease-out; }
@keyframes slide-up { from { opacity: 0; transform: translateY(40px); } }
```

After:

```css
.card { animation: fade-in 200ms ease-out; }
@media (prefers-reduced-motion: no-preference) {
  .card { animation: slide-up 600ms ease-out; }
}
@keyframes fade-in { from { opacity: 0; } }
@keyframes slide-up { from { opacity: 0; transform: translateY(40px); } }
```

#### Common pitfalls

- Content that stays invisible because its reveal animation never runs.
- Removing feedback altogether instead of the movement.

#### Related terms

- `skeleton-screen`

#### Sources

- prefers-reduced-motion: https://developer.mozilla.org/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion (not CC: URL used as evidence only, no content included)

### Touch target size

id: `touch-target-size` · category: accessibility · aliases: target size, tap target, hit area

#### Definition

The size of the area that responds to a tap or click, which can be larger than the visible icon, plus enough distance from its neighbours.

#### Definition (vi)

Kích thước vùng bấm được của một nút hay liên kết (có thể lớn hơn phần nhìn thấy), đủ rộng và đủ cách nhau để bấm trúng bằng ngón tay hay chuột.

#### What users say

Tiếng Việt:

- "nút nhỏ quá bấm trên điện thoại hay trượt"
- "hay bấm nhầm sang nút bên cạnh"
- "phải phóng to mới bấm được"
- "nut be qua bam ko trung"

English:

- "the buttons are too small to tap"
- "I keep hitting the wrong button"

#### How to implement

General guidance, not a reference implementation.

1. Aim for about 44 by 44 CSS px for touch controls; WCAG 2.2 AA sets a minimum of 24 by 24, with a spacing exception.
2. Enlarge the area with padding on the button itself, keeping the icon the same size.
3. Make the whole label or row clickable for checkboxes and list items.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.icon-button { width: 20px; height: 20px; padding: 0; margin: 12px; }
```

After:

```css
.icon-button { padding: 12px; margin: 0; border: 0; } /* 20 + 12 + 12 = 44px to tap */
.icon-button svg { display: block; width: 20px; height: 20px; } /* the icon looks the same */
```

#### Common pitfalls

- Adding margin instead of padding: it moves neighbours away but does not enlarge the target.
- Enlarged areas that overlap, so taps trigger the wrong control.

#### Related terms

- `responsive-design`

#### Sources

- Fitts's law: https://en.wikipedia.org/wiki/Fitts's_law (CC BY-SA 4.0)
- Web Content Accessibility Guidelines: https://en.wikipedia.org/wiki/Web_Content_Accessibility_Guidelines (CC BY-SA 4.0)

### White space

id: `whitespace` · category: layout · aliases: negative space, spacing

#### Definition

Deliberate empty space around and between elements that separates groups and gives important content room; it need not be white.

#### Definition (vi)

Khoảng trống có chủ đích giữa và quanh các phần tử (lề, khoảng cách giữa khối, giữa dòng), giúp nội dung dễ đọc và nhóm rõ ràng; không nhất thiết là màu trắng.

#### What users say

Tiếng Việt:

- "giao diện chật chội, các thứ dính vào nhau"
- "nhìn bị ngợp, thiếu chỗ thở"
- "chữ sát mép màn hình"
- "giao dien chat qua"

English:

- "everything is crammed together"
- "the layout feels cramped"

#### How to implement

General guidance, not a reference implementation.

1. Use less space inside a group than between groups, so the grouping is visible without boxes.
2. Take every gap from one spacing scale.
3. Give the most important element the most room.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.form * { margin-bottom: 16px; } /* the same gap everywhere */
```

After:

```css
.field { display: grid; gap: 4px; } /* label and its input */
.group { display: grid; gap: 16px; } /* fields that belong together */
.form { display: grid; gap: 40px; } /* separate groups */
```

#### Common pitfalls

- The same gap everywhere, so nothing looks grouped.
- Adding cards, borders and dividers where space alone would do.
- So much space that related items look unrelated or key content drops off the first screen.

#### When to ask the user

- The user says cluttered: ask whether it is spacing, too many colours, too many text sizes or misalignment.

#### Related terms

- `grid-system`
- `design-token`

#### Sources

- White space (visual arts): https://en.wikipedia.org/wiki/White_space_(visual_arts) (CC BY-SA 4.0)

### Line height

id: `leading` · category: typography · aliases: leading, line spacing

#### Definition

The vertical distance between lines of text; too tight and the eye slips to the wrong line, too loose and the paragraph falls apart.

#### Definition (vi)

Khoảng cách theo chiều dọc giữa các dòng chữ trong một đoạn; quá sát thì mắt dễ đọc nhầm dòng, quá thưa thì đoạn văn rời rạc.

#### What users say

Tiếng Việt:

- "đọc mệt, các dòng dính sát nhau"
- "đoạn văn dài khó đọc"
- "chữ lộn dòng khi đọc"
- "chu dinh nhau kho doc"

English:

- "the text is hard to read"
- "lines are too close together"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `line_height_body`: 1.4–1.6
- `line_height_heading`: 1.05–1.25

#### How to implement

General guidance, not a reference implementation.

1. Set line-height without a unit: about 1.5 for body text and 1.05 to 1.25 for large headings.
2. Increase it slightly for longer lines.
3. Vietnamese stacks accents above and below letters, so check headings with accented capitals before tightening.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
body { line-height: 24px; }
```

After:

```css
body { line-height: 1.5; }
h1, h2 { line-height: 1.2; } /* leaves room for stacked accents, as in "Ổ", "Ẫ" */
```

#### Common pitfalls

- One line-height for everything: headings look loose or body text looks cramped.
- Fixed px line-height that breaks when the font size changes.

#### Related terms

- `line-length`
- `type-scale`

#### Sources

- leading: https://en.wiktionary.org/w/index.php?title=leading&oldid=92985294 (CC BY-SA 4.0)
- Leading: https://en.wikipedia.org/wiki/Leading (CC BY-SA 4.0)

### Contrast ratio

id: `color-contrast` · category: accessibility · aliases: color contrast, text contrast

#### Definition

The luminance ratio between text or icons and the background behind them; a low ratio makes text hard to read.

#### Definition (vi)

Tỉ lệ độ sáng giữa chữ (hoặc biểu tượng) và nền phía sau; tỉ lệ thấp làm chữ khó đọc, nhất là với người thị lực kém hay khi nhìn ngoài nắng.

#### What users say

Tiếng Việt:

- "chữ xám nhạt trên nền trắng khó đọc"
- "ra ngoài nắng không đọc được"
- "chữ trắng trên nền vàng nhìn không rõ"
- "chu mo qua kho doc"

English:

- "the grey text is hard to read"
- "I can't read it in sunlight"

#### How to implement

General guidance, not a reference implementation.

1. Meet WCAG AA: at least 4.5:1 for normal text, 3:1 for large text and for the parts that identify a control.
2. Compute the ratio for each text and background pair, including hover, disabled-looking and placeholder text.
3. Fix it by changing lightness within the same hue, so the palette stays consistent.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.meta { color: #a3a3a3; background: #ffffff; } /* 2.5:1 */
```

After:

```css
.meta { color: #595959; background: #ffffff; } /* 7:1, AA needs 4.5:1 */
```

#### Common pitfalls

- Light grey secondary text on white.
- Text over photos or gradients: check the lightest and darkest area behind the text.
- Checking only the light theme.

#### Related terms

- `color-scheme`
- `tint-shade`

#### Sources

- Web Content Accessibility Guidelines: https://en.wikipedia.org/wiki/Web_Content_Accessibility_Guidelines (CC BY-SA 4.0)

### Responsive design

id: `responsive-design` · category: layout · aliases: responsive web design, mobile-friendly layout

#### Definition

A layout that resizes and rearranges itself for the available width, using flexible grids and media or container queries.

#### Definition (vi)

Thiết kế bố cục tự co giãn và sắp xếp lại theo bề rộng màn hình (điện thoại, máy tính bảng, máy tính) bằng lưới linh hoạt và media query, thay vì một bản cố định.

#### What users say

Tiếng Việt:

- "mở trên điện thoại bị vỡ giao diện"
- "phải phóng to mới đọc được trên điện thoại"
- "trang bị tràn ngang phải kéo qua lại"
- "giao dien vo tren dt"

English:

- "the site breaks on my phone"
- "I have to zoom in to read on mobile"

#### How to implement

General guidance, not a reference implementation.

1. Start with the narrow layout and add columns when the content has room, not at specific device sizes.
2. Use minmax(), clamp() and max-width instead of fixed widths.
3. Check at about 360, 768 and 1280 px: no horizontal scrolling and nothing cut off.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.products { display: grid; grid-template-columns: 380px 380px 380px; }
```

After:

```css
.products {
  display: grid;
  gap: 24px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
}
.products > * { min-width: 0; overflow-wrap: anywhere; } /* long words cannot widen the page */
```

#### Common pitfalls

- Shrinking the desktop layout instead of rearranging it.
- Hiding important content on phones.
- Long words, tables or code forcing the page wider than the screen.

#### Related terms

- `grid-system`
- `touch-target-size`

#### Sources

- Responsive web design: https://en.wikipedia.org/wiki/Responsive_web_design (CC BY-SA 4.0)

### Type scale

id: `type-scale` · category: typography · aliases: typographic scale, modular scale

#### Definition

A fixed set of text sizes for the whole interface, each step related to the next by a similar ratio; every heading, paragraph and caption uses one of them.

#### Definition (vi)

Một bộ cỡ chữ cố định cho cả trang, các cỡ cách nhau theo cùng một tỉ lệ (ví dụ mỗi bậc lớn hơn bậc dưới 1,25 lần). Mọi tiêu đề, đoạn văn, chú thích chỉ được dùng cỡ trong bộ này.

#### What users say

Tiếng Việt:

- "chữ chỗ to chỗ nhỏ lung tung"
- "tiêu đề với chữ thường nhìn không ăn nhập"
- "co chu lon nho lon xon"
- "nhìn rối mắt vì chữ nhiều cỡ quá"

English:

- "font sizes are all over the place"
- "the headings don't feel related to the text"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `ratio`: 1.2–1.333
- `steps`: 5–7 sizes

#### How to implement

General guidance, not a reference implementation.

1. Pick a base size (usually 16 px) and a ratio, then define 5 to 7 sizes as variables.
2. Assign each size a role (caption, body, subheading, heading, display) and use only those.
3. Use weight and colour to separate levels before adding another size.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
h1 { font-size: 26px; }
h2 { font-size: 23px; }
p { font-size: 17px; }
.caption { font-size: 15px; }
```

After:

```css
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

#### Common pitfalls

- One-off sizes such as 15 px or 17 px next to 16 px.
- Neighbouring levels so close that the difference looks accidental.
- A display size that overflows on phones; reduce it with clamp().

#### Related terms

- `leading`
- `design-token`

#### Sources

- Type Scale (Spec): https://spec.fm/specifics/type-scale (not CC: URL used as evidence only, no content included)

### Line length

id: `line-length` · category: typography · aliases: measure, characters per line

#### Definition

The number of characters per line in a block of text; very long lines make the next line hard to find, very short ones break the rhythm.

#### Definition (vi)

Số ký tự trên một dòng của khối văn bản. Dòng quá dài khiến mắt khó tìm đầu dòng kế tiếp, dòng quá ngắn làm nhịp đọc bị ngắt liên tục; văn bản đọc liền thường giữ khoảng vài chục ký tự mỗi dòng.

#### What users say

Tiếng Việt:

- "đọc bài dài mỏi mắt quá"
- "chữ chạy tràn hết màn hình"
- "dong chu dai qua doc bi lac dong"
- "màn to là chữ kéo dài một mạch"

English:

- "reading long text is tiring"
- "the text stretches across the whole screen"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `chars_per_line`: 45–75 for paragraphs, about 90 at most

#### How to implement

General guidance, not a reference implementation.

1. Limit reading text with max-width of about 60 to 70ch.
2. Limit the text block, not the whole section, so images and tables can stay wide.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.article { width: 100%; }
```

After:

```css
.article { width: 100%; }
.article :is(p, ul, ol) { max-width: 65ch; } /* images and tables can stay wide */
```

#### Common pitfalls

- Paragraphs stretching across a wide desktop screen.
- Setting the limit in px, so it stops working when the font size changes.

#### Related terms

- `leading`
- `typographic-alignment`

#### Sources

- Line length: https://en.wikipedia.org/wiki/Line_length (CC BY-SA 4.0)
- Characters per line: https://en.wikipedia.org/wiki/Characters_per_line (CC BY-SA 4.0)

### Letter spacing

id: `letter-spacing` · category: typography · aliases: tracking, letterspacing

#### Definition

Uniform space between the characters of a piece of text, as opposed to kerning, which adjusts individual pairs.

#### Definition (vi)

Khoảng cách đều giữa các ký tự trong cả một đoạn chữ (khác kerning là chỉnh từng cặp). Chữ in hoa và chữ rất nhỏ thường cần nới thêm; chữ tiêu đề rất lớn thường cần siết lại.

#### What users say

Tiếng Việt:

- "chữ in hoa ở menu dính vào nhau"
- "tiêu đề to mà chữ thưa thớt"
- "chu in hoa nhin chat choi"
- "nhãn nhỏ đọc không ra"

English:

- "the all-caps labels look cramped"
- "the big headline looks loose"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `small_uppercase`: +0.05em to +0.12em
- `large_display`: -0.01em to -0.03em

#### How to implement

General guidance, not a reference implementation.

1. Leave body text at the font's default.
2. Open up small uppercase labels a little; tighten very large headings slightly.
3. Use em units so the spacing follows the font size.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.label { font-size: 12px; text-transform: uppercase; }
.display { font-size: 64px; }
```

After:

```css
.label { font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; }
.display { font-size: 64px; letter-spacing: -0.02em; }
```

#### Common pitfalls

- Small uppercase text with no extra spacing.
- Tightening so much that Vietnamese accents or letters touch.
- Wide spacing on lowercase paragraphs.

#### Related terms

- `type-scale`

#### Sources

- Letter spacing: https://en.wikipedia.org/wiki/Letter_spacing (CC BY-SA 4.0)

### Typographic alignment

id: `typographic-alignment` · category: typography · aliases: text alignment, flush left, ragged right

#### Definition

Which edge the lines of text line up on: left, centre, right or both. Multi-line text is easiest to read aligned to the start of the line.

#### Definition (vi)

Cách xếp mép các dòng chữ: căn trái (mép phải lởm chởm), căn giữa, căn phải hoặc căn đều hai bên. Văn bản nhiều dòng đọc dễ nhất khi căn theo đầu dòng; căn giữa hợp với đoạn rất ngắn.

#### What users say

Tiếng Việt:

- "chỗ nào cũng căn giữa nhìn lơ lửng"
- "đọc đoạn văn căn giữa khó theo dõi"
- "trang nhìn không có trục"
- "can giua het nhin loan"

English:

- "everything is centered and floating"
- "centered paragraphs are hard to read"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `centered_max_lines`: 2–3 lines

#### How to implement

General guidance, not a reference implementation.

1. Align paragraphs, lists and form labels to the start edge.
2. Keep centring for very short text, two or three lines at most.
3. Align numbers in tables to the end edge with tabular figures.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
section { text-align: center; }
```

After:

```css
section { text-align: start; }
.short-title { text-align: center; } /* two or three lines at most */
td.amount { text-align: end; font-variant-numeric: tabular-nums; }
```

#### Common pitfalls

- Centring every section, which leaves no shared edge for the eye to follow.
- Justified text with large gaps between words on narrow screens.

#### Related terms

- `grid-system`
- `line-length`

#### Sources

- Typographic alignment: https://en.wikipedia.org/wiki/Typographic_alignment (CC BY-SA 4.0)

### Grid system

id: `grid-system` · category: layout · aliases: layout grid, typographic grid, column grid

#### Definition

A set of columns and gaps that every block lines up with, so edges align and spacing repeats predictably.

#### Definition (vi)

Khung cột và khoảng cách cố định mà mọi khối nội dung bám vào. Nhờ lưới, mép các khối thẳng hàng với nhau và khoảng trống lặp lại có quy luật thay vì đặt theo cảm tính.

#### What users say

Tiếng Việt:

- "các khối lệch nhau một chút nhìn khó chịu"
- "bố cục lộn xộn không thẳng hàng"
- "moi khoi mot kieu le"
- "nhìn không có trật tự"

English:

- "things don't line up"
- "the layout feels random"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `columns`: 12 (desktop), 4–6 (mobile)
- `gutter`: 16–32 px

#### How to implement

General guidance, not a reference implementation.

1. Define one container width and side margin, and reuse them in every section.
2. Use CSS grid with a consistent gap; let blocks span different numbers of columns to match their importance.
3. Check that the left edges of headings, text and images line up.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.intro { width: 1100px; margin: 0 auto; }
.features { width: 1180px; margin: 0 auto; }
```

After:

```css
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

#### Common pitfalls

- Three identical cards in a row as the default answer to every section.
- Sections with slightly different container widths.
- Nested padding that pushes content off the grid.

#### Related terms

- `whitespace`
- `responsive-design`
- `swiss-style`

#### Sources

- Grid (graphic design): https://en.wikipedia.org/wiki/Grid_(graphic_design) (CC BY-SA 4.0)
- International Typographic Style: https://en.wikipedia.org/wiki/International_Typographic_Style (CC BY-SA 4.0)

### Color scheme

id: `color-scheme` · category: color · aliases: colour scheme, color palette, palette

#### Definition

A deliberately chosen set of colours for the whole interface: neutrals for background and text, usually one accent, and variations of these.

#### Definition (vi)

Bộ màu được chọn có chủ đích cho cả giao diện: thường một màu nền trung tính, một màu chữ, một màu nhấn và vài sắc độ của chúng. Mọi màu xuất hiện trên trang đều thuộc bộ này.

#### What users say

Tiếng Việt:

- "màu mè quá"
- "nhìn như cầu vồng"
- "mau sac lung tung"
- "trông như mẫu AI, tím tím xanh xanh"

English:

- "too many colors"
- "it looks like every AI template, purple everywhere"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `accent_hues`: 1 (2 at most)
- `neutrals`: 3–6 steps

#### How to implement

General guidance, not a reference implementation.

1. Start from the brand or the subject (product photos, place, material) and choose the accent from it.
2. Assign roles: background, surface, text, muted text, border, accent, and success, warning and error.
3. Keep the accent for the main action and key highlights, so it still stands out.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.hero { background: linear-gradient(135deg, #6366f1, #a855f7); color: #ffffff; }
```

After:

```css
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

#### Common pitfalls

- Falling back to a violet or indigo gradient because no colour was specified.
- Several accents competing on one screen.
- Using colour alone to show state.

#### When to ask the user

- No brand colour is given: propose one or two palettes with a reason, or ask.

#### Related terms

- `tint-shade`
- `color-contrast`

#### Sources

- Color scheme: https://en.wikipedia.org/wiki/Color_scheme (CC BY-SA 4.0)

### Tint and shade

id: `tint-shade` · category: color · aliases: tint, shade, tone, tonal scale

#### Definition

Variations of one colour mixed with white (tint), black (shade) or grey (tone), used for backgrounds, borders and states instead of new colours.

#### Definition (vi)

Biến thể của một màu: pha với trắng (tint), với đen (shade) hoặc với xám (tone). Dùng các biến thể của chính màu nhấn cho nền, viền, trạng thái hover thay vì thêm màu mới.

#### What users say

Tiếng Việt:

- "muốn có nền nhạt hơn mà thêm màu khác vào nhìn lạc tông"
- "hover đổi sang màu khác hẳn"
- "mau nen voi mau nut khong ton nhau"

English:

- "the hover color doesn't match"
- "the light background clashes with the button"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `steps`: 9–11 from light to dark

#### How to implement

General guidance, not a reference implementation.

1. Build a light-to-dark ramp for the accent and for the neutrals; oklch() keeps the lightness steps even.
2. Use pale steps for backgrounds, middle ones for borders, dark ones for text.
3. Move one or two steps for hover and pressed states.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.button { background: #b4532a; }
.button:hover { opacity: 0.8; }
.badge { background: #f2b38f; }
```

After:

```css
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

#### Common pitfalls

- Middle steps used for text without checking contrast.
- Changing only opacity, so the colour depends on whatever is behind it.

#### Related terms

- `color-scheme`
- `design-token`

#### Sources

- Tint, shade and tone: https://en.wikipedia.org/wiki/Tint%2C_shade_and_tone (CC BY-SA 4.0)

### Design system

id: `design-system` · category: system · aliases: design language, component library, UI kit

#### Definition

Shared rules and components (colour, type, spacing, corners, buttons, fields) that keep every screen consistent.

#### Definition (vi)

Bộ quy tắc và thành phần dùng chung (màu, chữ, khoảng cách, bo góc, nút, ô nhập...) để mọi màn hình nhìn và hoạt động nhất quán. Thành phần mới được ghép từ bộ có sẵn thay vì tự chế từng chỗ.

#### What users say

Tiếng Việt:

- "nút chỗ này bo tròn chỗ kia vuông"
- "mỗi trang một kiểu"
- "nhìn chắp vá"
- "moi cho mot style"

English:

- "every page looks different"
- "the buttons don't match"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.



#### How to implement

General guidance, not a reference implementation.

1. Look for existing tokens and components in the project first and reuse them.
2. Define each component's states: default, hover, focus, disabled, loading and error.
3. Vary corner radius and shadow by role instead of applying one value to everything.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.buy-now { background: #1f5fa8; padding: 11px 19px; border-radius: 9px; }
.checkout-btn { background: #1e5ea9; padding: 12px 22px; border-radius: 24px; }
```

After:

```css
.button { padding: 12px 20px; border: 0; border-radius: 6px; background: var(--accent); color: #ffffff; }
.button:hover { background: var(--accent-strong); }
.button:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.button:disabled { background: var(--border); color: var(--text-muted); }
.button[aria-busy="true"] { cursor: progress; }
```

#### Common pitfalls

- Adding a second button style next to the existing one.
- Emoji used as interface icons; use one consistent icon set.
- Large corner radius and soft shadow on every element.

#### Related terms

- `design-token`

#### Sources

- Design system: https://en.wikipedia.org/wiki/Design_system (CC BY-SA 4.0)

### Design token

id: `design-token` · category: system · aliases: design tokens, CSS custom properties for design

#### Definition

A name for a design value (accent colour, heading size, medium gap) that code uses instead of the raw number, so one edit changes it everywhere.

#### Definition (vi)

Tên đặt cho một giá trị thiết kế (màu nhấn, cỡ chữ bậc 3, khoảng cách 16 px, bo góc nhỏ) để code dùng tên thay vì gõ số. Đổi một token là đổi đồng loạt mọi chỗ dùng nó.

#### What users say

Tiếng Việt:

- "muốn đổi màu chủ đạo mà phải sửa cả trăm chỗ"
- "khoảng cách mỗi chỗ một số lẻ"
- "so le 13px 17px khap noi"

English:

- "changing the brand color means editing everything"
- "spacing values are all different"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `spacing_scale`: multiples of 4 or 8 px

#### How to implement

General guidance, not a reference implementation.

1. Declare tokens as CSS custom properties on :root, named by purpose.
2. Base spacing on multiples of 4 or 8 px.
3. Switch themes by changing token values, not component rules.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.card { padding: 17px; color: #1f2328; background: #ffffff; }
.panel { padding: 15px; color: #20242a; background: #fefefe; }
```

After:

```css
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

#### Common pitfalls

- Raw hex colours and odd px values scattered through components.
- Naming tokens after their look (blue-button), which becomes wrong when the colour changes.

#### Related terms

- `design-system`
- `type-scale`

#### Sources

- Design Tokens Format Module 2025.10: https://w3c.github.io/cg-reports/design-tokens/CG-FINAL-format-20251028/ (not CC: URL used as evidence only, no content included)

### International Typographic Style

id: `swiss-style` · category: visual-style · aliases: Swiss style, Swiss design

#### Definition

A graphic style built on a strict grid, sans-serif type, left-aligned text and generous space, with little decoration.

#### Definition (vi)

Phong cách thiết kế đồ hoạ lấy lưới chặt chẽ, chữ không chân, căn trái mép phải lởm chởm và khoảng trống làm nền tảng; trang trí rất ít, chữ và bố cục tự tạo nhịp.

#### What users say

Tiếng Việt:

- "muốn kiểu hiện đại mà nghiêm túc, nhiều chữ"
- "kiểu tối giản như poster châu Âu"
- "hien dai nhung khong phai kieu kinh mo"

English:

- "modern but serious, typography-led"
- "a clean European poster look"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.



#### How to implement

General guidance, not a reference implementation.

1. Set a clear grid and align everything to it, including large type.
2. Create contrast with size and position rather than boxes, shadows or gradients.
3. Use black, white and one strong accent.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.poster { text-align: center; border-radius: 24px; box-shadow: 0 20px 40px #00000033; }
.poster h1 { font-size: 32px; }
```

After:

```css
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

#### Common pitfalls

- Removing decoration without adding structure, which only looks empty.
- Weak size contrast between heading and body.

#### Related terms

- `grid-system`
- `type-scale`
- `typographic-alignment`

#### Sources

- International Typographic Style: https://en.wikipedia.org/wiki/International_Typographic_Style (CC BY-SA 4.0)

### Flat design

id: `flat-design` · category: visual-style

#### Definition

An interface style without shadows, gradients or fake depth, using flat colour areas, simple shapes and clear type.

#### Definition (vi)

Phong cách giao diện bỏ bóng đổ, chuyển sắc và hiệu ứng nổi khối; dùng mảng màu phẳng, hình đơn giản và chữ rõ. Cần dấu hiệu khác (màu, viền) để người dùng vẫn nhận ra cái gì bấm được.

#### What users say

Tiếng Việt:

- "bỏ hết bóng đổ cho phẳng"
- "nhìn sạch kiểu app điện thoại mới"
- "phang phang thoi, dung noi khoi"

English:

- "make it flat"
- "no shadows, simple shapes"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.



#### How to implement

General guidance, not a reference implementation.

1. Separate surfaces with colour or a thin border.
2. Keep clickable things recognisable through fill, underline or border, plus clear hover and focus states.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.button { background: linear-gradient(#5b8fd6, #1f5fa8); box-shadow: 0 4px 8px #00000055; }
.link-button { background: none; border: 0; }
```

After:

```css
.button { background: var(--accent); color: #ffffff; border: 0; }
.button:hover { background: var(--accent-strong); }
.link-button { background: none; border: 0; color: var(--accent); text-decoration: underline; } /* still looks clickable */
.card { border: 1px solid var(--border); } /* a border instead of a shadow */
```

#### Common pitfalls

- Buttons that look like plain labels.
- Mixing flat elements with a few leftover shadows.

#### Related terms

- `color-scheme`
- `neumorphism`

#### Sources

- Flat design: https://en.wikipedia.org/wiki/Flat_design (CC BY-SA 4.0)

### Neumorphism

id: `neumorphism` · category: visual-style · aliases: soft UI, neomorphism

#### Definition

A style where controls look raised from or pressed into a background of the same colour, using a pair of soft light and dark shadows.

#### Definition (vi)

Phong cách nút và thẻ trông như nổi lên hoặc lõm vào cùng mặt nền, nhờ cặp bóng sáng và tối nhẹ, gần như không có viền hay màu tương phản. Dễ có độ tương phản thấp.

#### What users say

Tiếng Việt:

- "kiểu nút nổi mềm mềm cùng màu nền"
- "nhìn như nặn từ đất sét"
- "noi mem cung mau nen"

English:

- "soft extruded buttons"
- "everything the same color but raised"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.



#### How to implement

General guidance, not a reference implementation.

1. Use it on a few large controls, not on text or dense forms.
2. Add a border, icon or colour change so the pressed and focused states are clear.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.toggle { background: #e6e9ee; box-shadow: 6px 6px 12px #c3c6ca, -6px -6px 12px #ffffff; }
.toggle[aria-pressed="true"] { box-shadow: 5px 5px 11px #c3c6ca, -5px -5px 11px #ffffff; }
```

After:

```css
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

#### Common pitfalls

- Contrast between control and background is often too low.
- On and off states that look almost the same.

#### When to ask the user

- Accessibility matters or the screen has many controls: warn the user and suggest a flatter style.

#### Related terms

- `color-contrast`
- `flat-design`

#### Sources

- Neumorphism: https://en.wikipedia.org/wiki/Neumorphism (CC BY-SA 4.0)

### Glassmorphism

id: `glassmorphism` · category: visual-style · aliases: frosted glass UI

#### Definition

A frosted-glass style: a translucent panel that blurs what is behind it, with a thin light border.

#### Definition (vi)

Phong cách lớp kính mờ: khung bán trong suốt, làm nhoè phần phía sau, viền sáng mảnh. Đẹp khi có nền nhiều màu phía sau và dùng ít; dùng khắp nơi thì chữ trên nền nhoè khó đọc.

#### What users say

Tiếng Việt:

- "chỗ nào cũng mờ mờ trong suốt đọc không ra"
- "kiểu kính mờ của Apple"
- "nen mo mo doc khong duoc chu"

English:

- "everything is blurry and translucent"
- "frosted glass everywhere"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `blur`: 8–24 px
- `use_for`: floating layers such as menus and dialogs, not the whole page

#### How to implement

General guidance, not a reference implementation.

1. Reserve it for one or two floating layers, such as a menu or player bar.
2. Combine backdrop-filter: blur() with a fairly opaque background colour, so text stays readable.
3. Provide a solid background where backdrop-filter is not supported.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.card { background: #ffffff1a; backdrop-filter: blur(4px); } /* every card, text hard to read */
```

After:

```css
.player-bar { background: #ffffff; color: #1c1c1c; border: 1px solid #ffffff99; } /* one floating layer */
@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .player-bar {
    background: #ffffffc7;
    -webkit-backdrop-filter: blur(16px);
    backdrop-filter: blur(16px);
  }
}
```

#### Common pitfalls

- Glass on every card: text becomes hard to read and scrolling can slow down.
- Glass over a plain background, where the effect is invisible.

#### Related terms

- `color-contrast`

#### Sources

- Glassmorphism: https://en.wikipedia.org/wiki/Glassmorphism (CC BY-SA 4.0)

### Filler text

id: `filler-text` · category: content · aliases: placeholder text, lorem ipsum, dummy content

#### Definition

Temporary content used before the real content exists: lorem ipsum, made-up names, numbers and testimonials.

#### Definition (vi)

Nội dung tạm để giữ chỗ khi chưa có nội dung thật: lorem ipsum, tên giả, số liệu và lời khen bịa. Để lại trên trang thật làm trang trông giả và có thể gây hiểu lầm.

#### What users say

Tiếng Việt:

- "trang nhìn giả quá, như trang mẫu"
- "còn mấy chữ tiếng La-tinh"
- "so lieu voi danh gia nhin bia"
- "toàn John Doe với example.com"

English:

- "it looks like a template"
- "there's still placeholder text"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.



#### How to implement

General guidance, not a reference implementation.

1. Write copy about the user's actual subject from what they told you.
2. For ordinary details you were not given (a name, a menu, prices, hours), write believable sample ones, keep them together in the code, and list them in your reply.
3. Leave out what you cannot know and what could mislead: reviews, awards, customer numbers, phone number, address. Say in your reply that it is missing, not on the page.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```html
<h1>Elevate your experience</h1>
<p>Trusted by 10,000+ happy customers.</p>
```

After:

```html
<h1>Bread out of the oven at five</h1>
<p>Order before <span data-sample>18:00</span>, collect the next morning.</p>
<!-- Sample to check: opening and order times. Left out: address, phone -->
```

#### Common pitfalls

- Inventing statistics, customer quotes or logos: it can mislead visitors.
- Gaps in brackets such as [price] on the page: visitors see an unfinished page.
- Generic slogans that would fit any product.

#### When to ask the user

- Real figures, reviews or contact details are needed: ask for them, do not invent them.

#### Related terms

- `stock-photography`

#### Sources

- Lorem ipsum: https://en.wikipedia.org/wiki/Lorem_ipsum (CC BY-SA 4.0)
- Filler text: https://en.wikipedia.org/wiki/Filler_text (CC BY-SA 4.0)

### Stock photography

id: `stock-photography` · category: content · aliases: stock photo, stock image

#### Definition

Generic library images used instead of pictures of the actual product, people or place.

#### Definition (vi)

Ảnh mua sẵn hoặc lấy từ kho chung, không phải ảnh của chính sản phẩm, con người hay địa điểm. Dùng thay cho ảnh thật làm trang trông chung chung và có thể khiến người xem hiểu sai.

#### What users say

Tiếng Việt:

- "ảnh nhìn chung chung như ảnh mạng"
- "người trong ảnh không phải nhân viên mình"
- "anh minh hoa nhin gia tran"

English:

- "the photos look generic"
- "those people don't work here"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.



#### How to implement

General guidance, not a reference implementation.

1. Use the user's own images when they exist.
2. Without images, draw the subject (SVG, CSS or canvas), or let type, colour or a real interface screenshot carry the page. Ask for photos in your reply, not on the page.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```html
<img src="https://images.example.com/smiling-team.jpg" alt="Team">
```

After:

```html
<svg viewBox="0 0 300 200" role="img" aria-label="The shop front: a striped awning over a door">
  <rect x="40" y="60" width="220" height="140" fill="#f4c95d"/>
  <path d="M30 60h240l-16 34H46z" fill="#b5342b"/>
  <rect x="180" y="110" width="50" height="90" fill="#3b2a20"/>
  <rect x="66" y="112" width="88" height="54" fill="#cfe8ef"/>
</svg>
```

#### Common pitfalls

- Abstract 3D shapes or blobs standing in for a real product.
- An empty box that says a photo goes here.
- Images of people or places that suggest something untrue.

#### When to ask the user

- The page sells a physical product or place: ask for real photos.

#### Related terms

- `filler-text`

#### Sources

- Stock photography: https://en.wikipedia.org/wiki/Stock_photography (CC BY-SA 4.0)

### Widows and orphans

id: `widows-orphans` · category: typography · aliases: widow, orphan, runt

#### Definition

A last line holding a single stray word, or a single line separated from its paragraph at a column or page break.

#### Definition (vi)

Dòng cuối của đoạn hoặc tiêu đề chỉ còn trơ một từ, hoặc một dòng lẻ bị tách sang cột/trang khác. Với tiêu đề trên web, thường xử lý bằng chia dòng cân bằng hoặc gắn hai từ cuối với nhau.

#### What users say

Tiếng Việt:

- "tiêu đề xuống dòng còn trơ một chữ"
- "dòng cuối lẻ loi một từ"
- "tieu de bi rot 1 chu"

English:

- "the headline wraps with one word alone"
- "a single word on the last line"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `min_words_last_line`: 2

#### How to implement

General guidance, not a reference implementation.

1. Use text-wrap: balance on headings and text-wrap: pretty on paragraphs.
2. Check headings at phone and desktop widths.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```html
<h2>Fresh coffee, roasted<br>every morning</h2>
```

After:

```html
<h2>Fresh coffee, roasted every morning</h2>
<style>
  h1, h2, h3 { text-wrap: balance; }
  p { text-wrap: pretty; }
</style>
```

#### Common pitfalls

- Manual line breaks that look right at one width and wrong at another.

#### Related terms

- `typographic-alignment`

#### Sources

- Widows and orphans: https://en.wikipedia.org/wiki/Widows_and_orphans (CC BY-SA 4.0)


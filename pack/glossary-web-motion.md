# Web motion vocabulary (single-file version)

For agents and chat models without skill support: save this file in your project (for example docs/uxmotion/glossary.md) and reference it from AGENTS.md / CLAUDE.md, or attach it to the chat. Generated from the unfloaty glossary v0; licence CC BY-SA 4.0, sources listed per term.

Users describe movement by feel ("I lose track of the row when the list is sorted", "đổi tab là chớp trắng"). This skill turns the wording into a precise change to a page that already exists. Scope: Web front-end (HTML/CSS/JS), without a framework or animation library.

It covers 5 topics: `layout-animation`, `pause-control`, `stagger`, `view-transition`, `scroll-hijacking`. In a small test these were the ones that one small model often repaired wrongly. For other motion requests, such as speed or easing, use your own judgement and keep the first rule below.

**Change only what was asked.** Almost half of the failed repairs in that test had solved the problem and then changed something else: bigger names, a photo counter, extra buttons. This rule comes before every value and tip in this skill.

## Workflow

1. Look up the user's phrase in the term list below.
2. Read the matching term below.
3. Restate your reading in one line, keeping their words: "I read '<their words>' as <term>: <what you will change, with the default value>."
4. If the request is too broad or two terms fit, ask: see "When to ask instead of guessing" below.
5. Say to yourself what the control did before: which item goes where, what is shown at the end. The repair must end in the same state. Only the way there changes.
6. Make the smallest change that solves it. Edit the few lines involved; do not rewrite or tidy the page.
7. Compare with the original, line by line. For each difference ask: does the complaint need this? If not, put the original back. That includes wording, sizes, colours, borders, spacing, and any label, counter, hint or button you added.
8. Try it as a visitor would: press twice quickly, press again halfway, use a phone width, and turn on reduced motion. With reduced motion the page must still end in the right state.

If you noticed something else worth improving, leave it as it is and mention it in your reply.

## When to ask instead of guessing

Ask a short clarifying question when the request is too broad to map to one term, or when two terms fit equally well. Offer the candidate terms as options in plain words, and keep the user's own wording.

### "more alive" (umbrella term)

"Alive" can mean movement when things change, a reaction when something is pressed, or simply a stronger look. Movement everywhere tires people.

'Sinh động' có thể là chuyển động khi nội dung đổi, phản hồi khi bấm, hoặc chỉ là hình thức mạnh hơn. Thêm chuyển động khắp nơi thì mệt mắt.

Ask:

- Where does the page feel dead: when you press something, when content changes, or when it first opens?
- Bạn thấy trang đơ ở lúc nào: khi bấm vào thứ gì đó, khi nội dung thay đổi, hay lúc mới mở trang?

Typical phrasing:

- "làm cho sinh động hơn"
- "trang nhìn đơ quá"
- "thêm chút chuyển động đi"
- "lam cho song dong"
- "make it feel alive"
- "the page feels static"
- "add some motion"
- "make it more dynamic"

### Options to offer, by area

- **scrolling**: Scroll hijacking (`scroll-hijacking`)
- **state-change**: Layout animation (`layout-animation`), View transition (`view-transition`)
- **timing**: Stagger (`stagger`)
- **user-control**: Pause control (`pause-control`)

## Terms

### Layout animation

id: `layout-animation` · category: state-change · aliases: FLIP, FLIP animation, reorder animation

#### Definition

When items in a list or grid change places, each one slides from its old place to its new one instead of jumping, so the eye can follow what went where. FLIP is one way to do it: measure the old places, change the order, measure the new places, then animate the difference.

#### Definition (vi)

Khi các mục trong danh sách hoặc lưới đổi chỗ, mỗi mục trượt từ chỗ cũ sang chỗ mới thay vì nhảy ngay, để mắt theo được món nào đi đâu. FLIP là một cách làm: đo chỗ cũ, đổi thứ tự, đo chỗ mới, rồi cho chạy phần chênh lệch.

#### What users say

Tiếng Việt:

- "lọc xong các thẻ nhảy loạn lên"
- "sắp xếp lại là không biết món nào đi đâu"
- "xoá một dòng là mấy dòng dưới giật lên"
- "danh sách đổi chỗ đột ngột quá"
- "sap xep lai la roi mat"

English:

- "the cards jump around when I filter"
- "I lose track of the row when the list is sorted"
- "items teleport when the order changes"
- "the rest of the list snaps up when I delete one"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `duration`: 200-400 ms

#### How to implement

General guidance, not a reference implementation.

1. Keep what the click does. The final order, and which item moves where, must be the same as before; only the way there changes.
2. Measure every item, not only the one that was clicked: the others move too.
3. Change the order in the page at once, then measure again and animate each moved item from its old place to its new one with transform.
4. Start from where an item is on screen at that moment, so a second click during the movement does not make it jump.
5. With reduced motion, skip the animation and keep the new order.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```js
sortButton.onclick = () => list.append(...sorted(list.children));
```

After:

```js
sortButton.onclick = () => {
  const rows = [...list.children], old = rows.map(r => r.getBoundingClientRect().top);
  list.append(...sorted(rows));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  rows.forEach((r, i) => {
    r.slide?.cancel(); // a second click may come halfway
    const y = old[i] - r.getBoundingClientRect().top;
    if (y) r.slide = r.animate({ translate: [`0 ${y}px`, '0 0'] }, { duration: 300, easing: 'ease' });
  });
};
```

#### Common pitfalls

- Replacing the reordering with something else, such as crossing an item out where it stands, because the jump was the complaint.
- A CSS transition alone does nothing here: a new place in the page is not a property that can be animated.
- Fading the whole list out and in, which hides the movement the user wanted to follow.
- Marking, tinting or rounding the rows as well. The complaint is about movement.

#### When to ask the user

- The user may not want the items to move at all: "stop reordering my list" is a different request.

#### Related terms

- `view-transition`

#### Sources

- FLIP Your Animations: https://aerotwist.com/blog/flip-your-animations/ (not CC: URL used as evidence only, no content included)
- Using the Web Animations API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API/Using_the_Web_Animations_API (not CC: URL used as evidence only, no content included)

### Pause control

id: `pause-control` · category: user-control · aliases: pause, stop, hide, stop autoplay

#### Definition

A way for the viewer to stop things that move or change by themselves, such as a slideshow or a ticker. It works with mouse, keyboard and touch, and what is stopped stays still until it is started again.

#### Definition (vi)

Cách để người xem tự dừng những thứ tự chuyển động hoặc tự thay nội dung, như băng ảnh tự chạy hay dòng tin chạy ngang. Phải dùng được bằng chuột, bàn phím và ngón tay, và khi đã dừng thì đứng yên cho tới khi được cho chạy lại.

#### What users say

Tiếng Việt:

- "băng ảnh tự chạy chưa kịp đọc đã qua"
- "dòng chữ cứ chạy hoài không dừng được"
- "làm sao giữ tấm này lại để đọc"
- "ảnh tự nhảy hoài khó chịu"
- "chua doc xong da chuyen"

English:

- "the banner moves on before I finish reading"
- "I cannot stop the slideshow"
- "the ticker never stands still"
- "let me hold this slide"

#### How to implement

General guidance, not a reference implementation.

1. Add one real button next to the moving part, in the language and style of the page. Its label says what a press will do: pause, then play.
2. Stop the timer or the animation itself, not only its look, and keep the current item on screen.
3. Keep it stopped until the user starts it again: not until the pointer leaves, and not until the next item.
4. When nothing needs to move by itself, not starting at all is also a good answer, as long as every item can still be reached.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```js
setInterval(() => show(++i), 4000);
```

After:

```js
const next = () => show(++i);
let timer = setInterval(next, 4000);
pauseButton.onclick = () => { // a real button next to the slides
  if (timer) { clearInterval(timer); timer = null; }
  else timer = setInterval(next, 4000);
  pauseButton.textContent = timer ? 'Pause' : 'Play';
};
```

#### Common pitfalls

- Pausing only while the pointer is over it: there is no hover on a touch screen, and none for a keyboard.
- Only making it slower. The text still leaves before some people have read it.
- Adding arrows, dots, a counter or a status line, or restyling the slide. One button solves the complaint.

#### When to ask the user

- The user only says that it is too fast: they may want more time per item, a way to stop it, or both.

#### Sources

- Understanding SC 2.2.2: Pause, Stop, Hide: https://w3c.github.io/wcag/understanding/pause-stop-hide.html (not CC: URL used as evidence only, no content included)

### Stagger

id: `stagger` · category: timing · aliases: staggered animation, staggered entrance

#### Definition

Letting several items appear slightly after one another instead of all at once. The whole takes the step times the number of items, plus the time of one item, so a long list means a long wait unless there is a ceiling.

#### Definition (vi)

Cho nhiều mục hiện ra lệch nhau một chút thay vì cùng lúc. Tổng thời gian bằng độ lệch nhân với số mục, cộng thời gian của một mục, nên danh sách càng dài càng phải chờ lâu nếu không đặt mức trần.

#### What users say

Tiếng Việt:

- "từng món hiện ra lề mề"
- "đợi mãi danh sách mới hiện đủ"
- "mấy ô cứ lần lượt ló ra chậm quá"
- "hien tung cai mot lau qua"

English:

- "the items trickle in one at a time"
- "it takes forever until the whole list is there"
- "the cards show up too slowly one after another"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `step`: 20-50 ms
- `time_until_last_item_is_done`: at most about 500 ms

#### How to implement

General guidance, not a reference implementation.

1. Work out when the last item is done: step x (number of items - 1) + the time of one item. That is the number people complain about.
2. Shorten the step until the last item is done within about half a second, or cap it, for example min(index * 30ms, 200ms).
3. If the user simply wants everything there, remove the delay and show all items at once.
4. Change only the timing. The effect of a single item stays as it is.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```css
li { animation: rise .35s ease both; animation-delay: calc(var(--i) * .25s); }
```

After:

```css
li { animation: rise .35s ease both; animation-delay: min(var(--i) * 30ms, 150ms); }
```

#### Common pitfalls

- Making each item quicker while the step stays the same: the last one arrives as late as before.
- A step that is fine for five items and far too long for thirty.
- Making the items bigger, bolder or boxed. The complaint is about waiting.

#### Related terms

- `view-transition`

#### Sources

- Different Approaches for Creating a Staggered Animation: https://css-tricks.com/different-approaches-for-creating-a-staggered-animation/ (not CC: URL used as evidence only, no content included)
- animation-delay: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/animation-delay (not CC: URL used as evidence only, no content included)

### View transition

id: `view-transition` · category: state-change · aliases: View Transition API, cross-fade between views

#### Definition

Changing from one screen or piece of content to another without an empty moment: the old one stays visible until the new one has appeared.

#### Definition (vi)

Chuyển từ màn hình hay nội dung này sang nội dung khác mà không có lúc nào trống: cái cũ còn thấy cho tới khi cái mới đã hiện lên.

#### What users say

Tiếng Việt:

- "đổi tab là chớp trắng một cái"
- "chuyển trang bị nháy"
- "nội dung cũ mất rồi một lúc sau mới có cái mới"
- "chuyen trang bi trang xoa"

English:

- "it flashes blank when I switch tabs"
- "the page blinks between views"
- "the old content disappears before the new one is there"

#### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `duration`: 150-300 ms

#### How to implement

General guidance, not a reference implementation.

1. Find the gap: the old content is hidden first, and the new content starts invisible, waits, or is still loading.
2. Change the content at once if that is enough. No animation is better than a blank one.
3. For a soft change let both overlap: document.startViewTransition(change), or a cross-fade of two layers in the same place.
4. Where startViewTransition is missing, call the change directly, so the page works the same without the effect.
5. If the new content has to be fetched, keep the old content until it has arrived.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```js
tab.onclick = () => {
  panel.style.opacity = 0;
  setTimeout(() => { panel.textContent = nextText(); panel.style.opacity = 1; }, 300);
};
```

After:

```js
tab.onclick = () => {
  const change = () => { panel.textContent = nextText(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !document.startViewTransition) change();
  else document.startViewTransition(change);
};
```

#### Common pitfalls

- Removing the delay but still fading in from nothing after the old content is gone: the blink is shorter, not solved.
- Changing the background behind the gap instead of closing the gap.
- A fast second click that ends on the wrong view. The last click decides.
- With startViewTransition the whole page ignores clicks during the cross-fade. To keep the page usable, all three rules are needed: `:root { view-transition-name: none; }`, a view-transition-name on the part that changes, and `::view-transition { pointer-events: none; }`.
- Two layers that both take up space, so the page jumps during the cross-fade.

#### When to ask the user

- The blank moment comes from loading a whole new page: the change is then in how pages are loaded, not in one script.

#### Related terms

- `layout-animation`

#### Sources

- View Transition API: https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API (not CC: URL used as evidence only, no content included)
- Same-document view transitions for single-page applications: https://developer.chrome.com/docs/web-platform/view-transitions/same-document (not CC: URL used as evidence only, no content included)

### Scroll hijacking

id: `scroll-hijacking` · category: scrolling · aliases: scrolljacking, scroll-jacking

#### Definition

The page intercepts scrolling and decides itself how far and how fast to go, so the wheel or finger no longer controls it. Usually it should be removed, not made smoother.

#### Definition (vi)

Trang chặn thao tác cuộn của người dùng rồi tự quyết định cuộn bao xa, bao nhanh, nên bánh xe chuột hay ngón tay không còn điều khiển được trang. Thường nên bỏ, chứ không phải chỉnh cho êm hơn.

#### What users say

Tiếng Việt:

- "cuộn chuột mà trang không nghe lời"
- "kéo một chút mà nhảy cả màn hình"
- "cuộn cứ bị trôi quá đà"
- "cuon trang bi giut"

English:

- "the page fights my scroll wheel"
- "scrolling skips a whole screen"
- "the page keeps gliding after I stop scrolling"
- "I cannot scroll at my own speed"

#### How to implement

General guidance, not a reference implementation.

1. Find what intercepts it: a wheel or touchmove listener that calls preventDefault, a loop that calls scrollTo, or a smooth-scroll library.
2. Remove that code and let the browser scroll. One turn of the wheel should move the page as far as on any other page.
3. Keep what else that code did, such as highlighting the current section, and drive it from the scroll position without changing it.

#### Example

Shows the change only. Adapt names and values to the project.

Before:

```js
addEventListener('wheel', e => {
  e.preventDefault();
  current = Math.max(0, Math.min(3, current + Math.sign(e.deltaY)));
  sections[current].scrollIntoView({ behavior: 'smooth' });
  highlight(current);
}, { passive: false });
```

After:

```js
addEventListener('scroll', () => { // the browser scrolls, this only watches
  current = Math.round(scrollY / innerHeight);
  highlight(current);
}, { passive: true });
```

#### Common pitfalls

- Removing the glide but keeping a multiplied distance: one turn still jumps too far.
- Making the jump slower or softer. The user still does not control it.
- Adding CSS scroll snapping instead, proximity included: the browser then pulls the page back after a turn of the wheel, which is the same complaint again.
- Adding section buttons, dots or hints as a replacement. Nobody asked for them.

#### When to ask the user

- The jump from section to section may be the idea of the page, for example a presentation: ask whether it should go completely.

#### Sources

- Scrolljacking 101: https://www.nngroup.com/articles/scrolljacking-101/ (not CC: URL used as evidence only, no content included)
- Element: wheel event: https://developer.mozilla.org/en-US/docs/Web/API/Element/wheel_event (not CC: URL used as evidence only, no content included)


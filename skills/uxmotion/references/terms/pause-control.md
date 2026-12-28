# Pause control

id: `pause-control` · category: user-control · aliases: pause, stop, hide, stop autoplay

## Definition

A way for the viewer to stop things that move or change by themselves, such as a slideshow or a ticker. It works with mouse, keyboard and touch, and what is stopped stays still until it is started again.

## Definition (vi)

Cách để người xem tự dừng những thứ tự chuyển động hoặc tự thay nội dung, như băng ảnh tự chạy hay dòng tin chạy ngang. Phải dùng được bằng chuột, bàn phím và ngón tay, và khi đã dừng thì đứng yên cho tới khi được cho chạy lại.

## What users say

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

## How to implement

General guidance, not a reference implementation.

1. Add one real button next to the moving part, in the language and style of the page. Its label says what a press will do: pause, then play.
2. Stop the timer or the animation itself, not only its look, and keep the current item on screen.
3. Keep it stopped until the user starts it again: not until the pointer leaves, and not until the next item.
4. When nothing needs to move by itself, not starting at all is also a good answer, as long as every item can still be reached.

## Example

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

## Common pitfalls

- Pausing only while the pointer is over it: there is no hover on a touch screen, and none for a keyboard.
- Only making it slower. The text still leaves before some people have read it.
- Adding arrows, dots, a counter or a status line, or restyling the slide. One button solves the complaint.

## When to ask the user

- The user only says that it is too fast: they may want more time per item, a way to stop it, or both.

## Sources

- Understanding SC 2.2.2: Pause, Stop, Hide: https://w3c.github.io/wcag/understanding/pause-stop-hide.html (not CC: URL used as evidence only, no content included)

# Toast notification

id: `toast` · category: feedback · aliases: toast, snackbar

## Definition

A small temporary message at the edge of the screen that reports a result without blocking the user, then disappears by itself.

## Definition (vi)

Thông báo nhỏ hiện tạm ở rìa màn hình để báo kết quả một thao tác (đã lưu, đã gửi), không chặn người dùng và tự biến mất sau vài giây.

## What users say

Tiếng Việt:

- "lưu xong không thấy báo gì"
- "thông báo hiện lên rồi tắt nhanh quá chưa kịp đọc"
- "muốn hiện chữ 'đã lưu' góc màn hình"
- "luu xong ko biet da luu chua"

English:

- "no confirmation after saving"
- "the message disappears before I can read it"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `duration_ms`: 4000–10000

## How to implement

General guidance, not a reference implementation.

1. Render messages in a live region (role="status") so screen readers announce them.
2. Pause the timer while the toast is hovered or focused, and offer a close button.
3. Stack or queue several messages instead of overlapping them.

## Example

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

## Common pitfalls

- Using a toast for errors the user must act on: it vanishes before they read it.
- Covering the main button or bottom navigation on small screens.

## Related terms

- `undo` (https://lovechino.github.io/unfloaty/terms/undo.md)
- `modal-dialog` (https://lovechino.github.io/unfloaty/terms/modal-dialog.md)

## Sources

- toast: https://en.wiktionary.org/w/index.php?title=toast&oldid=96372072 (CC BY-SA 4.0)
- Pop-up notification: https://en.wikipedia.org/wiki/Pop-up_notification (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt

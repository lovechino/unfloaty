# Modal dialog

id: `modal-dialog` · category: interaction · aliases: modal window, modal

## Definition

A window above the page that blocks everything behind it until the user finishes or closes it; keyboard focus stays inside and returns where it was on close.

## Definition (vi)

Cửa sổ nằm trên nội dung chính và chặn mọi thao tác với phần phía sau cho tới khi người dùng xử lý xong hoặc đóng nó; focus bàn phím phải ở trong hộp thoại và trả lại chỗ cũ khi đóng.

## What users say

Tiếng Việt:

- "mở popup mà trang phía sau vẫn cuộn được"
- "popup không tắt được bằng phím Esc"
- "bấm Tab thì nhảy ra ngoài popup"
- "dong popup xong khong biet dang o dau"

English:

- "the page behind the popup still scrolls"
- "Escape doesn't close the popup"

## How to implement

General guidance, not a reference implementation.

1. Prefer the native dialog element with showModal(), which handles the backdrop, Escape and making the page behind inert.
2. Give it a visible title and connect it with aria-labelledby.
3. Return focus to the control that opened it, and scroll long content inside the dialog.

## Example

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

## Common pitfalls

- Tab reaching controls behind the dialog.
- Opening one modal from another.
- Discarding typed input when the user clicks the backdrop.

## When to ask the user

- The content is only a result message: a toast or inline text may be enough.

## Related terms

- `focus-indicator` (https://lovechino.github.io/unfloaty/terms/focus-indicator.md)
- `toast` (https://lovechino.github.io/unfloaty/terms/toast.md)

## Sources

- Modal window: https://en.wikipedia.org/wiki/Modal_window (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt

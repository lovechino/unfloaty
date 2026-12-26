# Autosave

id: `autosave` · category: interaction · aliases: auto-save, draft saving

## Definition

Saves work in progress regularly or after each change, so nothing is lost if the browser closes or the network drops.

## Definition (vi)

Tự lưu phần việc đang làm định kỳ hoặc sau mỗi thay đổi, để không mất dữ liệu khi trình duyệt tắt, mất mạng hay lỡ tải lại trang.

## What users say

Tiếng Việt:

- "đang gõ lỡ tải lại trang mất hết"
- "mất mạng là mất bài đang viết"
- "quên bấm lưu là toi"
- "dang viet thi out ra mat het"

English:

- "I lost everything when the page reloaded"
- "I forgot to hit save and lost my work"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `interval_ms`: 2000–30000

## How to implement

General guidance, not a reference implementation.

1. Save shortly after the user stops typing, and also when the page is hidden.
2. Show a quiet status: Saving, Saved, or Not saved with a retry.
3. Keep a local copy when offline and send it once the connection returns.

## Example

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

## Common pitfalls

- Saying Saved before the save has succeeded.
- Overwriting newer edits made in another tab.

## Related terms

- `debounce` (https://lovechino.github.io/unfloaty/terms/debounce.md)
- `undo` (https://lovechino.github.io/unfloaty/terms/undo.md)

## Sources

- Autosave: https://en.wikipedia.org/wiki/Autosave (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt

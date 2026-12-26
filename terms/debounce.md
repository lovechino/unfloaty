# Debounce

id: `debounce` · category: interaction · aliases: debouncing

## Definition

Collapses a burst of events (typing, resizing, repeated clicks) into one action that runs only after the burst has paused for a short time.

## Definition (vi)

Gom một loạt sự kiện xảy ra dồn dập (gõ phím, đổi kích thước cửa sổ, bấm liên tục) thành một lần xử lý duy nhất: chỉ chạy khi chuỗi sự kiện đã ngừng được một khoảng ngắn.

## What users say

Tiếng Việt:

- "gõ tìm kiếm mỗi chữ lại tải lại một lần"
- "ô tìm kiếm giật, gõ không kịp"
- "gõ nhanh là app lag"
- "go 1 chu la load 1 lan"

English:

- "search reloads on every keystroke"
- "typing in the search box is laggy"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `delay_ms`: 200–500

## How to implement

General guidance, not a reference implementation.

1. On each event, cancel the pending timer and start a new one; run the work when the timer fires.
2. For search, also cancel or ignore the previous request so an older response cannot overwrite a newer one.
3. Run immediately on explicit submit (Enter), without waiting for the timer.

## Example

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

## Common pitfalls

- Recreating the debounced function on every render resets the timer, so nothing is debounced.
- Debouncing the input's own value makes typing feel laggy; debounce the request, not the text.

## When to ask the user

- The user wants regular updates during scrolling or dragging: that is throttling, not debouncing.

## Related terms

- `optimistic-ui` (https://lovechino.github.io/unfloaty/terms/optimistic-ui.md)

## Sources

- debounce: https://en.wiktionary.org/w/index.php?title=debounce&oldid=93688438 (CC BY-SA 4.0)
- Debounce (MDN Glossary): https://developer.mozilla.org/en-US/docs/Glossary/Debounce (not CC: URL used as evidence only, no content included)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt

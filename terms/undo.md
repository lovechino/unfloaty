# Undo

id: `undo` · category: interaction · aliases: hoàn tác

## Definition

Reverses the last change and restores the previous state, usually offered right after an action that is easy to do by mistake.

## Definition (vi)

Thao tác đảo ngược thay đổi vừa làm, đưa dữ liệu về trạng thái trước đó; thường đi kèm một nút 'Hoàn tác' ngay sau thao tác dễ nhầm như xoá.

## What users say

Tiếng Việt:

- "lỡ tay xoá là mất luôn"
- "xoá nhầm không lấy lại được"
- "muốn có nút quay lại bước trước"
- "xoa nham mat luon"

English:

- "I deleted it by accident and can't get it back"
- "there's no way to go back a step"

## How to implement

General guidance, not a reference implementation.

1. Apply the action, then show an Undo button for several seconds.
2. Keep the data needed to restore the item, including its position, until the undo period ends.

## Example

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

## Common pitfalls

- Undo that restores the item but in a different place.
- Asking for confirmation on every small action when undo would be enough.

## When to ask the user

- The action cannot be reversed (sending, paying): use a confirmation instead.

## Related terms

- `toast` (https://lovechino.github.io/unfloaty/terms/toast.md)
- `optimistic-ui` (https://lovechino.github.io/unfloaty/terms/optimistic-ui.md)

## Sources

- undo: https://en.wiktionary.org/w/index.php?title=undo&oldid=95937589 (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt

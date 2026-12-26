# Optimistic UI

id: `optimistic-ui` · category: feedback · aliases: optimistic update, optimistic response

## Definition

Updates the interface right after the user acts, assuming the server will accept the change, and rolls back with a message if it fails.

## Definition (vi)

Cập nhật giao diện ngay khi người dùng thao tác, giả định yêu cầu gửi lên máy chủ sẽ thành công; nếu máy chủ báo lỗi thì hoàn lại trạng thái cũ và thông báo.

## What users say

Tiếng Việt:

- "bấm thích phải chờ một lúc mới đổi màu"
- "app phản hồi chậm dù mạng nhanh"
- "gửi tin nhắn mà nó cứ quay quay"
- "bam like cho lau moi hien"

English:

- "the like button takes a second to respond"
- "the app feels slow even on fast internet"

## How to implement

General guidance, not a reference implementation.

1. Save the previous state, apply the change on screen, then send the request.
2. On failure, restore the previous state and say what went wrong, with a way to retry.
3. On success, reconcile with the server's value.

## Example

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

## Common pitfalls

- No rollback: the screen says it worked when it did not.
- Rapid toggling can apply responses out of order; keep only the latest intent.

## When to ask the user

- The action is hard to reverse or involves money: confirm before showing success early.

## Related terms

- `undo` (https://lovechino.github.io/unfloaty/terms/undo.md)
- `toast` (https://lovechino.github.io/unfloaty/terms/toast.md)

## Sources

- Optimistic mutation results: https://www.apollographql.com/docs/react/performance/optimistic-ui (not CC: URL used as evidence only, no content included)
- useOptimistic: https://react.dev/reference/react/useOptimistic (not CC: URL used as evidence only, no content included)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt

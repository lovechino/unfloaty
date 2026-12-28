# Code for web motion

Two small pieces that are easy to get subtly wrong. Copy what you need into the project and adapt names and values. No dependency.

| File | For |
|---|---|
| `reorder.js` | `layout-animation`: items slide to their new place, also when the user clicks again halfway |
| `change-view.js` | `view-transition`: no blank moment, the last click wins, and it works where the browser has no view transitions |

- Both skip the movement when the user has asked for reduced motion. The result is the same.
- Tested in headless Chrome and Edge only. Firefox and Safari are not tested.
- They are ES modules. For a page without modules, paste them into one script and remove the word `export`.
- Use them only when the complaint is about that movement. For a small page, the few lines in the term's example may be enough.
- Times are starting points, not sourced values.

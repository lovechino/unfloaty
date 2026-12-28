// Changes from one view to another without an empty moment. Term: view-transition.
// changeView(() => { panel.textContent = text; });
// changeView(html => { panel.innerHTML = html; }, () => fetchTab(id)); // the old view stays until the answer is here
//
// Clicks during the cross-fade are lost unless the CSS has all three of these (with your own selector for the part that changes):
//   :root { view-transition-name: none; }
//   #panel { view-transition-name: view; }
//   ::view-transition { pointer-events: none; }

let latest = 0;

/** `show` puts the new view in the page. If `load` is given, its result goes to `show`. The last call wins, however slow the earlier ones are. */
export async function changeView(show, load) {
  const mine = ++latest;
  let data;
  if (load) {
    try { data = await load(); } catch (e) { if (mine === latest) throw e; }
    if (mine !== latest) return;
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !document.startViewTransition) return show(data);
  const t = document.startViewTransition(() => show(data));
  t.ready.catch(() => {}); // rejects when a newer change cuts the cross-fade short; the view is changed all the same
  await t.updateCallbackDone;
}

// The words that filter the posts (the filtering itself is core/features/collection.mjs): the line under the chosen word
// moves to the next one, and the titles that stay slide to their new places.
import { FLY, listeners, still } from "./motion.mjs";

export function mountTabs(doc, win) {
  const tabs = doc.querySelector("[data-pl-tabs]");
  const mark = tabs?.querySelector("[data-pl-tab-mark]");
  const list = doc.querySelector("[data-site-entries]");
  if (!tabs || !mark) return () => {};
  const { on, off } = listeners();
  const place = () => {
    const label = tabs.querySelector('[aria-pressed="true"] .pl-tab');
    if (!label || mark.parentElement === label) return;
    const from = mark.getBoundingClientRect();
    for (const animation of mark.getAnimations()) animation.cancel();
    label.append(mark);
    const to = mark.getBoundingClientRect();
    if (!from.width || !to.width || still(doc, win)) return;
    mark.animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scaleX(${from.width / to.width})` }, { transform: "none" }], { duration: 300, easing: "cubic-bezier(.77, 0, .175, 1)" });
  };
  const observer = new win.MutationObserver(place);
  observer.observe(tabs, { subtree: true, attributeFilter: ["aria-pressed"] });
  place();
  // Where the titles are before the filter runs (capture), and where they went afterwards.
  let before = null;
  const rows = () => list ? [...list.children].filter((row) => !row.hidden) : [];
  on(tabs, "click", (event) => {
    if (!event.target.closest("[data-site-category]") || still(doc, win)) return;
    before = new Map(rows().map((row) => [row, row.getBoundingClientRect().top]));
    win.queueMicrotask(() => {
      const old = before;
      before = null;
      if (!old) return;
      for (const row of rows()) {
        const was = old.get(row);
        const distance = was === undefined ? 0 : was - row.getBoundingClientRect().top;
        if (was !== undefined && !distance) continue;
        row.animate(was === undefined ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: `translateY(${distance}px)` }, { transform: "none" }], { duration: was === undefined ? 240 : 320, easing: FLY });
      }
    });
  }, true);
  return () => { off(); observer.disconnect(); };
}

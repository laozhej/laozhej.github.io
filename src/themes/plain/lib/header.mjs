// The header leaves while the reader scrolls down and comes back on the way up. It stays while it holds the focus or an
// open menu.
import { listeners } from "./motion.mjs";

/** Whether the header should be away after a scroll from `before` to `after`; undefined means no change. */
export function headerAway(before, after) {
  if (Math.abs(after - before) <= 6) return undefined;
  return after > before && after > 160;
}

export function mountHeader(doc, win) {
  const header = doc.querySelector("[data-pl-header]");
  if (!header) return () => {};
  const { on, off } = listeners();
  let last = win.scrollY;
  on(win, "scroll", () => {
    const away = headerAway(last, win.scrollY);
    if (away === undefined) return;
    last = win.scrollY;
    const busy = header.matches(":focus-within") || header.querySelector("details[open]");
    if (away && !busy) header.dataset.away = "";
    else delete header.dataset.away;
  }, { passive: true });
  on(header, "focusin", () => { delete header.dataset.away; });
  return () => { off(); delete header.dataset.away; };
}

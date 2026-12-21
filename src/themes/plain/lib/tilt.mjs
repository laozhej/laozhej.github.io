// A cover on a shelf leans towards the pointer, with a light that follows it.
import { listeners, still, withMouse } from "./motion.mjs";

export function leaning(x, y) {
  return { "--pl-ry": `${((x - .5) * 16).toFixed(2)}deg`, "--pl-rx": `${((.5 - y) * 12).toFixed(2)}deg`, "--pl-gx": `${(x * 100).toFixed(1)}%`, "--pl-gy": `${(y * 100).toFixed(1)}%` };
}

export function mountTilt(doc, win) {
  if (!withMouse(win)) return () => {};
  const { on, off } = listeners();
  for (const card of doc.querySelectorAll("[data-pl-tilt]")) {
    // Measured on the link around it, which does not turn.
    const link = card.parentElement;
    on(link, "pointermove", (event) => {
      if (still(doc, win)) return;
      const box = link.getBoundingClientRect();
      const y = (event.clientY - box.top) / Math.max(1, card.offsetHeight);
      if (y > 1) return;
      card.dataset.live = "";
      for (const [name, value] of Object.entries(leaning((event.clientX - box.left) / Math.max(1, box.width), y))) card.style.setProperty(name, value);
    });
    on(link, "pointerleave", () => { delete card.dataset.live; card.removeAttribute("style"); });
  }
  return off;
}

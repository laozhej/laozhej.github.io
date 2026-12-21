// Shared by the theme's modules: whether things may move, and the curve for things that fly.
export const FLY = "cubic-bezier(.32, .72, 0, 1)";
export const OUT = "cubic-bezier(.23, 1, .32, 1)";
export const still = (doc, win) => doc.documentElement.dataset.motionPaused === "true" || Boolean(win.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
export const withMouse = (win) => Boolean(win.matchMedia?.("(hover: hover) and (pointer: fine)").matches);
/** Adds listeners and returns a function that removes them all. */
export function listeners() {
  const removers = [];
  const on = (node, type, handler, options) => {
    if (!node) return;
    node.addEventListener(type, handler, options);
    removers.push(() => node.removeEventListener(type, handler, options));
  };
  return { on, off: () => { for (const remove of removers.splice(0)) remove(); } };
}

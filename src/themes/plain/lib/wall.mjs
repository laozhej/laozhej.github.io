// The wall of characters: the heading above it says the name and the work of the one under the pointer, the finger or
// the keyboard focus, and goes back to its own words afterwards.
import { OUT, listeners, still } from "./motion.mjs";

export function mountWall(doc, win) {
  const root = doc.querySelector("[data-pl-wall]");
  const grid = root?.querySelector("[data-pl-wall-grid]");
  const name = root?.querySelector("[data-pl-wall-name]");
  const work = root?.querySelector("[data-pl-wall-work]");
  if (!grid || !name || !work) return () => {};
  const { on, off } = listeners();
  const own = [name.textContent, work.textContent];
  const say = (title, note) => {
    if (name.textContent === title) return;
    name.textContent = title;
    work.textContent = note;
    if (!still(doc, win)) name.animate([{ opacity: .2, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 180, easing: OUT });
  };
  const show = (event) => {
    const button = event.target.closest("button");
    if (button) say(button.dataset.name, button.dataset.work ?? "");
  };
  for (const type of ["pointerover", "click", "focusin"]) on(grid, type, show);
  on(grid, "pointerleave", (event) => { if (event.pointerType === "mouse") say(...own); });
  on(grid, "focusout", (event) => { if (!grid.contains(event.relatedTarget)) say(...own); });
  return () => { off(); name.textContent = own[0]; work.textContent = own[1]; };
}

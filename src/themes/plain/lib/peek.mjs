// A picture from a post beside the list while the mouse is over its title. It follows the pointer up and down with a
// little weight, and stays out of the text. Only on windows with room beside the column.
import { listeners, still, withMouse } from "./motion.mjs";

const ROOM = 1300;
export function mountPeek(doc, win) {
  const lists = [...doc.querySelectorAll("[data-pl-peek]")].filter((list) => list.querySelector("[data-pl-cover]"));
  if (!lists.length || !withMouse(win)) return () => {};
  const { on, off } = listeners();
  const box = doc.createElement("div");
  box.className = "pl-peek";
  box.setAttribute("aria-hidden", "true");
  const images = [doc.createElement("img"), doc.createElement("img")];
  for (const image of images) { image.alt = ""; image.decoding = "async"; }
  box.append(...images);
  doc.body.append(box);
  let [x, y, toX, toY, frame, side] = [0, 0, 0, 0, 0, 0];
  let shown = "";
  const move = () => {
    x += (toX - x) * .16;
    y += (toY - y) * .16;
    box.style.transform = `translate(${x}px, ${y}px)`;
    frame = Math.abs(toX - x) + Math.abs(toY - y) > .2 ? win.requestAnimationFrame(move) : 0;
  };
  const hide = () => { delete box.dataset.on; };
  for (const list of lists) {
    on(list, "pointermove", (event) => {
      const link = event.target.closest("[data-pl-cover]");
      if (!link || win.innerWidth < ROOM || still(doc, win)) { hide(); return; }
      const height = box.offsetWidth * .75;
      toX = list.getBoundingClientRect().right + 36;
      toY = Math.max(90, Math.min(win.innerHeight - height - 16, event.clientY - height / 2));
      if (!("on" in box.dataset)) { x = toX; y = toY + 14; }
      if (!frame) frame = win.requestAnimationFrame(move);
      const src = link.dataset.plCover;
      if (src !== shown) {
        shown = src;
        side ^= 1;
        images[side].src = src;
        images[side].dataset.on = "";
        delete images[side ^ 1].dataset.on;
      }
      box.dataset.on = "";
    });
    on(list, "pointerleave", hide);
  }
  on(win, "scroll", () => { if (!lists.some((list) => list.matches(":hover"))) hide(); }, { passive: true });
  return () => { off(); win.cancelAnimationFrame(frame); box.remove(); };
}

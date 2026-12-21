// The strip of covers can be dragged with a mouse and coasts a little when let go. Touch and trackpads scroll natively.
import { listeners, still, withMouse } from "./motion.mjs";

export function mountStrip(doc, win) {
  const strip = doc.querySelector("[data-pl-strip]");
  if (!strip || !withMouse(win)) return () => {};
  const { on, off } = listeners();
  let [pointer, startX, startLeft, speed, frame] = [0, 0, 0, 0, 0];
  const stop = () => { delete strip.dataset.drag; };
  on(strip, "pointerdown", (event) => {
    if (event.button || event.pointerType !== "mouse") return;
    win.cancelAnimationFrame(frame);
    [pointer, startX, startLeft, speed] = [event.pointerId, event.clientX, strip.scrollLeft, 0];
  });
  on(strip, "pointermove", (event) => {
    if (!pointer) return;
    const distance = event.clientX - startX;
    if (Math.abs(distance) > 4 && !("drag" in strip.dataset)) { strip.dataset.drag = ""; strip.setPointerCapture(pointer); }
    if (!("drag" in strip.dataset)) return;
    const left = startLeft - distance;
    speed = Math.max(-22, Math.min(22, left - strip.scrollLeft));
    strip.scrollLeft = left;
  });
  const release = () => {
    if (!pointer) return;
    pointer = 0;
    if (!("drag" in strip.dataset) || still(doc, win)) { stop(); return; }
    const coast = () => {
      speed *= .92;
      strip.scrollLeft += speed;
      if (Math.abs(speed) > .4) frame = win.requestAnimationFrame(coast);
      else stop();
    };
    coast();
  };
  on(strip, "pointerup", release);
  on(strip, "pointercancel", release);
  return () => { off(); win.cancelAnimationFrame(frame); stop(); };
}

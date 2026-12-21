// Looking through a work's pictures: the pointer's place across the frame picks one, a swipe moves between them on a
// touch screen, and the arrow keys do it while the link around the frame has the focus.
import { listeners, withMouse } from "./motion.mjs";

export const pictureAt = (x, width, count) => Math.max(0, Math.min(count - 1, Math.floor(x / Math.max(1, width) * count)));

export function mountScrub(doc, win) {
  const { on, off } = listeners();
  const mouse = withMouse(win);
  for (const frame of doc.querySelectorAll("[data-pl-scrub]")) {
    const track = frame.querySelector(".pl-scrub-track");
    const images = [...track.querySelectorAll("img")];
    const marks = [...frame.querySelectorAll(".pl-scrub-marks i")];
    if (images.length < 2) continue;
    let current = 0;
    let wanted = 0;
    const show = (index) => {
      images[current].classList.remove("is-on");
      marks[current].classList.remove("is-on");
      current = index;
      images[current].classList.add("is-on");
      marks[current].classList.add("is-on");
    };
    const pick = (index) => {
      wanted = index;
      if (index === current) return;
      // Wait for a picture that is still loading instead of showing an empty frame.
      const image = images[index];
      if (!mouse || (image.complete && image.naturalWidth)) show(index);
      else image.decode().then(() => { if (wanted === index) show(index); }).catch(() => {});
    };
    const warm = () => { frame.dataset.warm = ""; for (const image of images) image.loading = "eager"; };
    if (mouse) {
      on(frame, "pointerenter", warm);
      on(frame, "pointermove", (event) => {
        const box = frame.getBoundingClientRect();
        pick(pictureAt(event.clientX - box.left, box.width, images.length));
      });
      on(frame, "pointerleave", () => pick(0));
    } else on(track, "scroll", () => pick(Math.round(track.scrollLeft / Math.max(1, track.clientWidth))), { passive: true });
    const link = frame.closest("a");
    on(link, "keydown", (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      warm();
      pick((wanted + step + images.length) % images.length);
    });
  }
  return off;
}

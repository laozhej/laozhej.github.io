// The folds in the opening paragraph. Pressing a word opens a panel under its line; the small picture leaves the
// sentence and grows into the panel's, and returns when the panel closes. A second press in the middle turns it round
// from wherever it is. One fold is open at a time.
import { FLY, listeners, still } from "./motion.mjs";

/** The transform that puts a picture where its thumbnail is. Pure, for the tests. */
export function thumbTransform(picture, thumb, { corner, turn = 0 }) {
  if (corner) return `translate(${thumb.left - picture.left}px, ${thumb.top - picture.top}px) scale(${thumb.width / picture.width})`;
  const scale = Math.max(thumb.width, thumb.height) / Math.max(picture.width, picture.height);
  const x = thumb.left + thumb.width / 2 - picture.left - picture.width / 2;
  const y = thumb.top + thumb.height / 2 - picture.top - picture.height / 2;
  return `translate(${x}px, ${y}px) scale(${scale}) rotate(${turn}deg)`;
}
const TURNS = [9, -7, 1];

export function mountFolds(doc, win) {
  const { on, off } = listeners();
  const folds = [...doc.querySelectorAll("[data-pl-fold]")].map((root) => ({
    root, running: [],
    word: root.querySelector("[data-pl-fold-toggle]"),
    panel: root.querySelector("[data-pl-fold-panel]"),
  })).filter(({ word, panel }) => word && panel);
  if (!folds.length) return () => {};

  // What follows the word moves to another line at once; it fades in there instead of jumping.
  const settle = (fold, from) => {
    if (still(doc, win)) return;
    for (let node = fold.root.nextElementSibling; node; node = node.nextElementSibling) node.animate([{ opacity: from }, { opacity: 1 }], { duration: 260, easing: "ease" });
  };
  const toggle = (fold, open) => {
    const { root, word, panel } = fold;
    const thumbs = [...root.querySelectorAll(".pl-thumb img")];
    const pictures = [...panel.querySelectorAll(".pl-big, .pl-trio img")];
    const caption = panel.querySelector(".pl-caption");
    const closed = panel.hidden;
    const height = closed ? 0 : panel.getBoundingClientRect().height;
    const now = pictures.map((picture) => closed ? null : win.getComputedStyle(picture).transform);
    const shown = closed ? 0 : Number(win.getComputedStyle(caption).opacity);
    for (const animation of fold.running) animation.cancel();
    fold.running = [];
    word.setAttribute("aria-expanded", String(open));
    panel.hidden = false;
    root.dataset.out = "";
    if (still(doc, win)) {
      panel.hidden = !open;
      if (!open || !thumbs.length) delete root.dataset.out;
      return;
    }
    if (closed) settle(fold, 0);
    const full = panel.getBoundingClientRect().height;
    const places = pictures.map((picture, index) => thumbTransform(picture.getBoundingClientRect(), thumbs[index].getBoundingClientRect(), { corner: picture.matches(".pl-big"), turn: TURNS[index] }));
    const run = (element, frames, options) => {
      const animation = element.animate(frames, { duration: open ? 480 : 360, easing: FLY, fill: "both", ...options });
      fold.running.push(animation);
      return animation;
    };
    pictures.forEach((picture, index) => {
      const from = now[index] && now[index] !== "none" ? now[index] : open ? places[index] : "none";
      run(picture, [{ transform: from, ...(open && closed && { borderRadius: picture.matches(".pl-big") ? "60px" : "30px" }) }, { transform: open ? "none" : places[index] }], { delay: open ? index * 35 : 0 });
    });
    run(caption, [{ opacity: shown }, { opacity: open ? 1 : 0 }], { duration: open ? 260 : 120, delay: open ? 180 : 0, easing: "ease" });
    const grow = run(panel, [{ height: `${height}px` }, { height: `${open ? full : 0}px` }]);
    if (!pictures.length) panel.style.overflow = "clip";
    grow.finished.then(() => {
      for (const animation of fold.running) animation.cancel();
      fold.running = [];
      panel.style.overflow = "";
      if (!open) {
        panel.hidden = true;
        delete root.dataset.out;
        settle(fold, .15);
      } else if (!thumbs.length) delete root.dataset.out;
    }).catch(() => {});
  };
  const press = (fold) => {
    const open = fold.word.getAttribute("aria-expanded") !== "true";
    for (const other of folds) if (other !== fold && other.word.getAttribute("aria-expanded") === "true") toggle(other, false);
    toggle(fold, open);
  };
  for (const fold of folds) {
    // It is a link until here; with scripts it is a button that opens in place.
    fold.word.setAttribute("role", "button");
    fold.word.setAttribute("aria-expanded", "false");
    on(fold.word, "click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      event.stopPropagation();
      press(fold);
    });
    on(fold.word, "keydown", (event) => { if (event.key === " ") { event.preventDefault(); press(fold); } });
  }
  return () => {
    off();
    for (const fold of folds) {
      for (const animation of fold.running) animation.cancel();
      fold.word.removeAttribute("role");
      fold.word.removeAttribute("aria-expanded");
      fold.panel.hidden = true;
      delete fold.root.dataset.out;
    }
  };
}

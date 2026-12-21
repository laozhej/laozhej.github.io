// A picture in an article opens from its own place to the size of the window and goes back there. The arrow keys move to
// the next one; its alternative text is the caption. The shared lightbox (core/features/prose.mjs) leaves these pictures
// alone because they are already inside a button.
import { FLY, listeners, still } from "./motion.mjs";

/** Where a picture sits when it is open: as large as fits, never larger than the file. */
export function fitPicture(picture, width, height) {
  const ratio = picture.width / picture.height;
  const margin = width < 700 ? 12 : 56;
  const w = Math.min(width - 2 * margin, (height - 2 * 76) * ratio, picture.width);
  const h = w / ratio;
  return { left: (width - w) / 2, top: (height - h) / 2, width: w, height: h };
}

export function mountZoom(doc, win) {
  const triggers = [...doc.querySelectorAll("[data-pl-zoom]")];
  if (!triggers.length || typeof win.HTMLDialogElement !== "function") return () => {};
  const { on, off } = listeners();
  const labels = doc.querySelector("[data-lightbox-label]")?.dataset ?? {};
  const dialog = doc.createElement("dialog");
  dialog.className = "pl-zoomed";
  // The window itself takes the focus: a ring around the close button would be the first thing seen.
  dialog.tabIndex = -1;
  dialog.autofocus = true;
  dialog.setAttribute("aria-label", labels.lightboxLabel ?? "");
  const image = doc.createElement("img");
  const caption = doc.createElement("p");
  const close = doc.createElement("button");
  close.type = "button";
  close.setAttribute("aria-label", labels.lightboxClose ?? "");
  close.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  dialog.append(image, caption, close);
  doc.body.append(dialog);
  let source = null;

  const sizeOf = (picture) => ({ width: Number(picture.getAttribute("width")) || picture.naturalWidth, height: Number(picture.getAttribute("height")) || picture.naturalHeight });
  const lay = (picture) => {
    const box = fitPicture(sizeOf(picture), win.innerWidth, win.innerHeight);
    image.src = picture.currentSrc || picture.src;
    image.alt = picture.alt;
    caption.textContent = picture.alt;
    image.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`;
    return box;
  };
  const back = (picture, box) => {
    const place = picture.getBoundingClientRect();
    return `translate(${place.left - box.left}px, ${place.top - box.top}px) scale(${place.width / box.width})`;
  };
  const open = (trigger) => {
    if (dialog.open) return;
    source = trigger.querySelector("img");
    const box = lay(source);
    const from = back(source, box);
    dialog.showModal();
    win.requestAnimationFrame(() => { dialog.dataset.on = ""; });
    source.style.visibility = "hidden";
    if (!still(doc, win)) image.animate([{ transform: from }, { transform: "none" }], { duration: 380, easing: FLY });
  };
  const shut = () => {
    if (!source || !dialog.open) return;
    const picture = source;
    source = null;
    delete dialog.dataset.on;
    const end = () => {
      picture.style.visibility = "";
      if (dialog.open) dialog.close();
      picture.closest("button")?.focus({ preventScroll: true });
    };
    if (still(doc, win)) { end(); return; }
    const box = fitPicture(sizeOf(picture), win.innerWidth, win.innerHeight);
    const animation = image.animate([{ transform: "none" }, { transform: back(picture, box) }], { duration: 280, easing: FLY, fill: "forwards" });
    animation.finished.then(() => { end(); animation.cancel(); }).catch(end);
  };
  for (const trigger of triggers) on(trigger, "click", () => open(trigger));
  on(dialog, "cancel", (event) => { event.preventDefault(); shut(); });
  on(dialog, "click", shut);
  on(dialog, "keydown", (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step || !source) return;
    event.preventDefault();
    const pictures = triggers.map((trigger) => trigger.querySelector("img"));
    const next = pictures[(pictures.indexOf(source) + step + pictures.length) % pictures.length];
    source.style.visibility = "";
    source = next;
    next.loading = "eager";
    next.closest("figure").scrollIntoView({ block: "center", behavior: "instant" });
    lay(next);
    next.style.visibility = "hidden";
  });
  return () => {
    off();
    if (source) source.style.visibility = "";
    if (dialog.open) dialog.close();
    dialog.remove();
  };
}

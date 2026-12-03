// Marks cover images once decoded/loaded so CSS shimmer placeholders stop animating once pixels paint.
const MEDIA_SELECTOR = [
  "img.blank-work-cover",
  "img.blank-project-thumb",
  ".ak-project-shot img",
  ".ak-panel-art img",
  ".ak-viewfinder-frame img",
  ".ak-contact-frame img",
  ".ak-file-art img",
  ".ak-reel-art img",
  ".ak-roster-face img",
  ".ef-project-shot img",
  ".ef-device-figure img",
  ".ef-revision-frame img",
  ".ef-window-art img",
  ".ef-reel-poster",
  ".ef-roster-face img",
  ".game-screen img",
  ".ema-work-cover img",
  ".k-plate-art",
].join(",");

export function mountMediaSkeletons(doc) {
  const images = [...(doc.querySelectorAll?.(MEDIA_SELECTOR) ?? [])];
  if (!images.length) return () => {};
  const listeners = [];
  const markLoaded = (img) => {
    if (img?.dataset) img.dataset.imgLoaded = "true";
  };
  for (const img of images) {
    if (img.complete && img.naturalWidth > 0) {
      markLoaded(img);
      continue;
    }
    const done = () => markLoaded(img);
    img.addEventListener?.("load", done, { once: true });
    img.addEventListener?.("error", done, { once: true });
    listeners.push(() => {
      img.removeEventListener?.("load", done);
      img.removeEventListener?.("error", done);
    });
  }
  return () => {
    for (const remove of listeners) remove();
  };
}

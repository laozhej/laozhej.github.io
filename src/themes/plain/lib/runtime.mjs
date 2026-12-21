import { mountColorModeReveal } from "../../../core/preferences/color-mode-reveal.mjs";
import { mountFolds } from "./fold.mjs";
import { mountHeader } from "./header.mjs";
import { mountPeek } from "./peek.mjs";
import { mountScrub } from "./scrub.mjs";
import { mountStrip } from "./strip.mjs";
import { mountTabs } from "./tabs.mjs";
import { mountTilt } from "./tilt.mjs";
import { mountWall } from "./wall.mjs";
import { mountZoom } from "./zoom.mjs";
export { installCarry } from "./carry.mjs";

// Filters, search, comments, copy buttons and the reading bar are the shared features (core/features). This adds what is
// particular to the plain theme; each part does nothing on pages that do not have it.
function mountContents(doc) {
  const details = doc.querySelector("[data-pl-contents]");
  const close = (event) => { if (event.target.closest("a")) details.open = false; };
  details?.addEventListener("click", close);
  return () => details?.removeEventListener("click", close);
}

export function mountPlain(doc, win) {
  const cleanups = [
    mountColorModeReveal(doc, win, { duration: 560, easing: "cubic-bezier(.77, 0, .175, 1)" }),
    ...[mountHeader, mountFolds, mountPeek, mountScrub, mountStrip, mountTabs, mountTilt, mountWall, mountZoom, mountContents].map((mount) => mount(doc, win)),
  ];
  return () => cleanups.reverse().forEach((cleanup) => cleanup?.());
}

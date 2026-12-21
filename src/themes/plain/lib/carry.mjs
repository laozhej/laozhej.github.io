// The title that was pressed becomes the heading of the article, and a work's picture its place on the Works page; going
// back, the heading returns to the list. Links say what they carry with data-pl-carry="title" or "picture". The names
// exist only during that one transition, so every other navigation and the colour-mode circle are unchanged.
// Installed once per session: the listeners have to live through the page swap.
import { still } from "./motion.mjs";

const NAMES = { title: "pl-title", picture: "pl-picture" };

/** What a link carries: the element to name on this page, or nothing. */
export function carriedBy(link) {
  const kind = link?.dataset?.plCarry;
  if (!kind || !NAMES[kind]) return null;
  const from = link.dataset.plCarryFrom ? link.ownerDocument.querySelector(link.dataset.plCarryFrom) : link;
  const element = from?.querySelector(kind === "title" ? ".pl-t" : ".pl-scrub");
  return element ? { kind, element, work: link.dataset.plWork } : null;
}

/** Its counterpart on the page that is about to show. */
export function arrivalOf(doc, carried) {
  if (carried.kind === "title") return doc.querySelector("[data-pl-carry-title]");
  return [...doc.querySelectorAll("section[data-pl-work]")].find((section) => section.dataset.plWork === carried.work)?.querySelector(".pl-scrub") ?? null;
}

export function installCarry(doc, win) {
  if (doc.documentElement.dataset.plCarryReady) return;
  let carried = null;
  let returning = "";
  const name = (element, kind) => { if (element) element.style.viewTransitionName = NAMES[kind]; };
  const clear = () => { delete doc.documentElement.dataset.plCarried; for (const element of doc.querySelectorAll('[style*="view-transition-name"]')) element.style.viewTransitionName = ""; };
  doc.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.("a[href]");
    if (link) carried = carriedBy(link);
  }, true);
  doc.addEventListener("astro:before-preparation", (event) => {
    clear();
    returning = "";
    if (still(doc, win)) { carried = null; return; }
    if (event.navigationType === "traverse") {
      carried = null;
      const heading = doc.querySelector("[data-pl-carry-title]");
      if (heading) { returning = event.from.pathname; name(heading, "title"); }
    } else if (carried) name(carried.element, carried.kind);
  });
  doc.addEventListener("astro:before-swap", (event) => {
    const next = event.newDocument;
    if (next.documentElement.dataset.theme !== "plain") return;
    // The new page waits a moment (motion.css), so what is carried does not fly over text.
    if (carried || returning) next.documentElement.dataset.plCarried = "";
    if (carried) name(arrivalOf(next, carried), carried.kind);
    else if (returning) {
      const link = [...next.querySelectorAll('a[data-pl-carry="title"]:not([tabindex="-1"])')].find((item) => item.getAttribute("href") === returning);
      name(link?.querySelector(".pl-t"), "title");
    }
    carried = null;
    event.viewTransition?.finished?.catch(() => {}).finally(clear);
  });
  doc.documentElement.dataset.plCarryReady = "";
}

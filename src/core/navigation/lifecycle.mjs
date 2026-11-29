import { motionIsPaused } from "../preferences/motion.mjs";
import { versionNavigationRequest } from "./request-version.mjs";
import { mountPrefetch } from "./prefetch.mjs";

// Astro owns navigation, history, focus restoration, loading and cancellation.
// This small adapter owns the lifetime of our imperative page enhancements.
export function installNavigationLifecycle(doc, win, mountPage) {
  let cleanup = () => {};
  let mountedBody;
  let keyboardNavigation = false;
  let historyPosition;
  const mount = () => {
    if (mountedBody === doc.body) return;
    cleanup();
    mountedBody = doc.body;
    cleanup = mountPage() ?? (() => {});
    if (keyboardNavigation && !win.location.hash) doc.querySelector("main")?.focus({ preventScroll: true });
    keyboardNavigation = false;
  };
  const click = (event) => {
    const link = event.target.closest?.("a[href]");
    if (link && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey) keyboardNavigation = event.detail === 0;
  };
  const beforePreparation = (event) => {
    versionNavigationRequest(event, doc.querySelector('meta[name="site-build"]')?.content);
  };
  const beforeSwap = (event) => {
    // Popstate has already selected the destination history entry. Capture its
    // position before a temporary, shorter server-rendered layout can clamp it.
    const state = event.navigationType === "traverse" ? win.history?.state : undefined;
    historyPosition = Number.isFinite(state?.scrollY) ? { top: state.scrollY, left: state.scrollX ?? 0 } : undefined;
    // The parsed destination has not executed its head scripts yet, and Astro
    // replaces the root's attributes with its bare ones; the head script that
    // sets them stays in place and does not run again. Carry them over before
    // Astro captures them: the scripts flag (it would otherwise be lost after the
    // first in-site link, leaving each page in its no-script layout, e.g. the
    // Arknights Journal falling to one column under its sticky search rail),
    // and the current preferences, avoiding a light-theme flash.
    event.newDocument.documentElement.dataset.siteJs = "true";
    const mode = doc.documentElement.dataset.colorMode;
    if (mode) {
      event.newDocument.documentElement.dataset.colorMode = mode;
      const meta = event.newDocument.querySelector('meta[name="theme-color"]');
      const color = mode === "dark" ? meta?.dataset.colorModeDark : meta?.dataset.colorModeLight;
      if (color) meta.setAttribute("content", color);
    }
    const paused = motionIsPaused(win);
    event.newDocument.documentElement.dataset.motionPaused = String(paused);
    if (paused) {
      // Native skipTransition rejects `ready` with AbortError even though the
      // DOM update succeeds. Handle this transition's expected cancellation
      // before skipping it; unexpected rendering failures remain observable.
      event.viewTransition.ready?.catch((error) => {
        if (error?.name !== "AbortError") throw error;
      });
      event.viewTransition.skipTransition();
    }
    cleanup();
    cleanup = () => {};
    mountedBody = undefined;
  };
  const afterSwap = () => {
    // The URL is now current, but the new view-transition snapshot has not yet
    // been taken. Establish measured homepage heights before that snapshot.
    const fromKeyboard = keyboardNavigation;
    mount();
    if (historyPosition) {
      win.scrollTo({ ...historyPosition, behavior: "instant" });
      historyPosition = undefined;
    } else if (win.location.hash) {
      // Cross-page anchors must use the enhanced layout's final geometry too.
      let id;
      try { id = decodeURIComponent(win.location.hash.slice(1)); } catch { return; }
      const target = doc.getElementById(id);
      target?.scrollIntoView({ block: "start", behavior: "instant" });
      if (fromKeyboard) target?.focus({ preventScroll: true });
    }
  };
  doc.addEventListener("click", click, true);
  doc.addEventListener("astro:before-preparation", beforePreparation);
  doc.addEventListener("astro:before-swap", beforeSwap);
  doc.addEventListener("astro:after-swap", afterSwap);
  doc.addEventListener("astro:page-load", mount);
  // Document-level listeners: they outlive page swaps, so mount once.
  const unmountPrefetch = mountPrefetch(doc, win);
  mount();
  // Reload or full-page Back: the saved position was applied against the unmounted, often shorter
  // layout (SiteNavigation.astro). Apply it again now that the layout has its final height.
  // A theme's runtime can mount a moment later (themes/runtime.mjs) and change the height again, so
  // the position is applied once more then. It is dropped as soon as the reader acts or navigates.
  let restored = win.__siteRestoredScroll;
  win.__siteRestoredScroll = null;
  if (!restored || !(restored.top > 0 || restored.left > 0) || win.location.hash) restored = undefined;
  const restore = () => { if (restored) win.scrollTo({ ...restored, behavior: "instant" }); };
  const forget = () => { restored = undefined; };
  const inputs = ["wheel", "touchstart", "pointerdown", "keydown"];
  if (restored) {
    restore();
    doc.addEventListener("site:theme-runtime-mounted", restore);
    doc.addEventListener("astro:before-preparation", forget);
    for (const type of inputs) win.addEventListener(type, forget, { capture: true, passive: true });
  }
  return () => {
    cleanup();
    unmountPrefetch();
    forget();
    doc.removeEventListener("site:theme-runtime-mounted", restore);
    doc.removeEventListener("astro:before-preparation", forget);
    for (const type of inputs) win.removeEventListener(type, forget, { capture: true });
    doc.removeEventListener("click", click, true);
    doc.removeEventListener("astro:before-preparation", beforePreparation);
    doc.removeEventListener("astro:before-swap", beforeSwap);
    doc.removeEventListener("astro:after-swap", afterSwap);
    doc.removeEventListener("astro:page-load", mount);
  };
}

// Site-wide seasonal snowfall, the same weather on all five themes.
// Flip SEASONAL_SNOW_ENABLED to false after the holidays to remove the snow layer
// (and Blank's and Plain's temporary header pause button) in one line.
//
// This file owns the fixed <canvas class="site-snow"> (SeasonalSnow.astro, snow.css), the frame loop and the page
// lifecycle. What the snow looks like and how it moves is in snow-field.mjs.
import {
  buildSnowSprites, createDrawOrder, createSnowField, createSnowFlakes, drawSnowField, parseCssRgb,
  resizeSnowField, snowPixelRatio, snowTargetCount, stepSnowField,
} from "./snow-field.mjs";

export { snowDensityForPath } from "./snow-field.mjs";

export const SEASONAL_SNOW_ENABLED = true;
export const EMA_SNOW_REPLACES_PETALS = true;

/**
 * Drives the snow canvas across the first mount, in-site navigation (astro:after-swap), theme and colour-mode
 * changes, resizes and DPR changes, and stops and clears it for the pause button, reduced motion, forced colours,
 * print, hidden tabs and the back/forward cache. Returns a cleanup function; without a canvas it does nothing.
 */
export function keepSnowFalling(doc, win = doc?.defaultView ?? globalThis) {
  if (!doc || !win) return () => {};

  const match = (query) => {
    const never = { matches: false, addEventListener() {}, removeEventListener() {} };
    try { return win.matchMedia?.(query) ?? never; } catch { return never; }
  };
  const stops = [match("(prefers-reduced-motion: reduce)"), match("(forced-colors: active)"), match("print")];

  let canvas = null;
  let context = null;
  let field = null;
  let order = null;
  let sprites = null;
  let spriteKey = "";
  let width = 0;
  let height = 0;
  let ratio = 1;
  let density = "home";
  let count = 0;
  let time = 0;
  let lastFrame = null;
  let frameId = 0;
  let syncId = 0;
  let scrollTop = win.scrollY || 0;
  let scrollCarry = 0;
  let contentSkipped = false;
  let pageHidden = false;
  let disposed = false;
  let resizeObserver = null;
  let ratioMedia = null;

  const mayRun = () => !disposed && canvas && canvas.isConnected !== false
    && doc.documentElement?.dataset?.motionPaused !== "true"
    && !doc.hidden && !pageHidden && !contentSkipped
    && !stops.some((media) => media.matches);

  const stopLoop = () => {
    if (frameId) win.cancelAnimationFrame?.(frameId);
    frameId = 0;
    lastFrame = null;
  };

  const cancelSync = () => {
    if (syncId) win.cancelAnimationFrame?.(syncId);
    syncId = 0;
  };

  const clearCanvas = () => {
    context?.setTransform(1, 0, 0, 1, 0, 0);
    context?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const onContentVisibility = (event) => {
    contentSkipped = Boolean(event?.skipped);
    startOrStop();
  };

  const useCanvas = (next) => {
    if (next === canvas) return;
    if (canvas) {
      canvas.removeEventListener?.("contentvisibilityautostatechange", onContentVisibility);
      resizeObserver?.unobserve(canvas);
    }
    canvas = next;
    context = canvas?.getContext?.("2d") ?? null;
    contentSkipped = false;
    if (!canvas) return;
    canvas.addEventListener?.("contentvisibilityautostatechange", onContentVisibility);
    if (typeof win.ResizeObserver === "function") {
      resizeObserver ??= new win.ResizeObserver(() => scheduleSync());
      resizeObserver.observe(canvas);
    }
  };

  /** Match the canvas, the field and the sprites to the current page, window and colours. */
  const sync = () => {
    useCanvas(doc.querySelector?.("canvas.site-snow") ?? null);
    if (!context) return false;
    const nextWidth = Math.max(1, Math.round(canvas.clientWidth || win.innerWidth || 1440));
    const nextHeight = Math.max(1, Math.round(canvas.clientHeight || win.innerHeight || 900));
    density = canvas.dataset?.snowDensity || "home";
    count = snowTargetCount(density, nextWidth, nextHeight);

    if (!field) {
      field = createSnowField(createSnowFlakes(), nextWidth, nextHeight);
      order = createDrawOrder(field);
      // A long first step settles every flake's presence, so the first frame already shows a full field.
      stepSnowField(field, { dt: 1, time, width: nextWidth, height: nextHeight, count, density });
    } else if (nextWidth !== width || nextHeight !== height) {
      resizeSnowField(field, width, height, nextWidth, nextHeight);
    }
    width = nextWidth;
    height = nextHeight;

    ratio = snowPixelRatio(width, height, Number(win.devicePixelRatio) || 1);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;

    const style = win.getComputedStyle?.(canvas);
    const ink = style?.color ?? "";
    const light = style?.getPropertyValue?.("--snow-light").trim() ?? "";
    const key = `${ink}|${light}|${ratio}`;
    if (key !== spriteKey) {
      sprites = buildSnowSprites(doc, parseCssRgb(ink), light && light !== "none" ? parseCssRgb(light) : null, ratio);
      spriteKey = key;
    }
    return true;
  };

  const paint = (dt) => {
    time += dt;
    const scrolled = scrollCarry * (1 - Math.exp(-dt * 10));
    scrollCarry -= scrolled;
    stepSnowField(field, { dt, time, width, height, count, density, scrolled });
    drawSnowField(context, order, sprites, { time, width, height, ratio });
  };

  const tick = (now) => {
    frameId = 0;
    if (!mayRun()) {
      lastFrame = null;
      return;
    }
    // A stalled tab resumes where it stopped instead of jumping ahead.
    const dt = lastFrame === null ? 0 : Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    paint(dt);
    frameId = win.requestAnimationFrame?.(tick) ?? 0;
  };

  const startOrStop = () => {
    cancelSync();
    if (disposed || !sync()) {
      stopLoop();
      return;
    }
    if (!mayRun()) {
      stopLoop();
      clearCanvas();
      return;
    }
    // Paint at once, so page transitions and colour-mode reveals never catch an empty canvas.
    paint(0);
    if (!frameId) frameId = win.requestAnimationFrame?.(tick) ?? 0;
  };

  // Bursts of resize, visualViewport and DPR events become one sync in the next frame.
  const scheduleSync = () => {
    if (disposed || syncId) return;
    if (typeof win.requestAnimationFrame !== "function") return startOrStop();
    syncId = win.requestAnimationFrame(() => {
      syncId = 0;
      startOrStop();
    });
  };

  // The resolution query only matches one ratio, so it is made again after every change.
  const onRatioChange = () => {
    watchRatio();
    scheduleSync();
  };
  const watchRatio = () => {
    ratioMedia?.removeEventListener?.("change", onRatioChange);
    ratioMedia = disposed ? null : match(`(resolution: ${Number(win.devicePixelRatio) || 1}dppx)`);
    ratioMedia?.addEventListener?.("change", onRatioChange);
  };

  const onScroll = () => {
    const next = win.scrollY || 0;
    const moved = next - scrollTop;
    scrollTop = next;
    // Jumps (a new page, an anchor, a restored position) and scrolling while the snow is stopped do not move it.
    if (frameId && Math.abs(moved) < height * 0.6) scrollCarry += moved;
  };
  const onPageHide = () => {
    pageHidden = true;
    cancelSync();
    stopLoop();
    clearCanvas();
  };
  const onPageShow = () => {
    pageHidden = false;
    startOrStop();
  };

  const passive = { passive: true };
  doc.addEventListener("astro:after-swap", startOrStop);
  doc.addEventListener("site:motion-change", startOrStop);
  doc.addEventListener("visibilitychange", startOrStop);
  win.addEventListener?.("pagehide", onPageHide);
  win.addEventListener?.("pageshow", onPageShow);
  win.addEventListener?.("resize", scheduleSync, passive);
  win.addEventListener?.("scroll", onScroll, passive);
  win.visualViewport?.addEventListener?.("resize", scheduleSync, passive);
  stops.forEach((media) => media.addEventListener?.("change", startOrStop));
  watchRatio();

  let attributes = null;
  if (typeof win.MutationObserver === "function" && doc.documentElement) {
    attributes = new win.MutationObserver(startOrStop);
    attributes.observe(doc.documentElement, {
      attributes: true,
      attributeFilter: ["data-color-mode", "data-theme", "data-motion-paused"],
    });
  }

  startOrStop();

  return () => {
    disposed = true;
    stopLoop();
    cancelSync();
    watchRatio();
    useCanvas(null);
    resizeObserver?.disconnect();
    attributes?.disconnect();
    doc.removeEventListener("astro:after-swap", startOrStop);
    doc.removeEventListener("site:motion-change", startOrStop);
    doc.removeEventListener("visibilitychange", startOrStop);
    win.removeEventListener?.("pagehide", onPageHide);
    win.removeEventListener?.("pageshow", onPageShow);
    win.removeEventListener?.("resize", scheduleSync);
    win.removeEventListener?.("scroll", onScroll);
    win.visualViewport?.removeEventListener?.("resize", scheduleSync);
    stops.forEach((media) => media.removeEventListener?.("change", startOrStop));
  };
}

// Retain the original Ema key so existing visitors keep their preference.
export const MOTION_STORAGE_KEY = "ema-home-motion-paused";
const sessionPreferences = new WeakMap();

export function readMotionPreference(win) {
  // The old "false" only cancelled a pause. It never opted into playing against a browser request.
  if (sessionPreferences.has(win)) return sessionPreferences.get(win);
  try {
    const value = win.localStorage.getItem(MOTION_STORAGE_KEY);
    return value === "true" ? true : value === "play" ? false : null;
  } catch { return null; }
}

export function motionIsPaused(win) {
  return readMotionPreference(win) ?? win.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function mountMotionPreference(doc, win) {
  const media = win.matchMedia("(prefers-reduced-motion: reduce)");
  const buttons = [...doc.querySelectorAll("[data-motion-toggle]")];
  let preference = readMotionPreference(win);
  const apply = () => {
    const paused = preference ?? media.matches;
    doc.documentElement.dataset.motionPaused = String(paused);
    for (const button of buttons) {
      const label = !paused ? button.dataset.motionPause
        : preference === null ? button.dataset.motionReduced : button.dataset.motionResume;
      button.hidden = false;
      button.setAttribute("aria-pressed", String(paused));
      button.setAttribute("aria-label", label);
      button.title = label;
      button.querySelector("[data-motion-pause-icon]")?.toggleAttribute("hidden", paused);
      button.querySelector("[data-motion-play-icon]")?.toggleAttribute("hidden", !paused);
    }
    doc.dispatchEvent(new win.CustomEvent("site:motion-change", { detail: { paused, userPaused: preference === true, reduced: media.matches } }));
  };
  const toggle = () => {
    // As with colour mode, toggling back to the current browser preference restores automatic updates.
    const next = !(preference ?? media.matches);
    preference = next === media.matches ? null : next;
    try {
      if (preference === null) win.localStorage.removeItem(MOTION_STORAGE_KEY);
      else win.localStorage.setItem(MOTION_STORAGE_KEY, preference ? "true" : "play");
      sessionPreferences.delete(win);
    } catch { sessionPreferences.set(win, preference); }
    apply();
  };
  const restore = () => { preference = readMotionPreference(win); apply(); };
  const storage = (event) => { if (event.key === MOTION_STORAGE_KEY || event.key === null) restore(); };
  buttons.forEach((button) => button.addEventListener("click", toggle));
  doc.addEventListener("site:motion-toggle", toggle);
  media.addEventListener("change", apply);
  win.addEventListener("storage", storage);
  win.addEventListener("pageshow", restore);
  apply();
  return () => {
    buttons.forEach((button) => button.removeEventListener("click", toggle));
    doc.removeEventListener("site:motion-toggle", toggle);
    media.removeEventListener("change", apply);
    win.removeEventListener("storage", storage);
    win.removeEventListener("pageshow", restore);
  };
}

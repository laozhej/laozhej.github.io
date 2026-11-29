// A copy button with a tip above it ([data-site-handle], rendered by SocialLinks for entries that carry `copy` instead of
// `href`; the Discord username since 2026-11-29). Pointing at the button or reaching it with the keyboard opens the tip,
// which shows the text; one click or tap copies it and the tip says so for a moment. Each theme draws the tip and its
// motion from the wrapper's attributes:
//   data-ready             this script runs, so the tip may promise a copy
//   data-open              the tip is showing (pointer over the button or the tip, keyboard focus, or feedback)
//   data-state             "copied" or "failed" while the feedback shows
//   data-flip              too close to the top of the window: the tip opens below instead
//   --site-handle-shift    how far the tip moves sideways to stay inside the window
// The status element inside the tip is the live region, so a screen reader hears the same message a sighted reader sees.
// Escape closes the tip without moving the pointer or focus (WCAG 1.4.13). The wrapper also fires a bubbling
// `site:handle` event ({ detail: { type: "open" | "copied" | "failed" | "close" } }) for theme runtimes.

export const HANDLE_FEEDBACK_MS = 2000;
// Where the tip would end above this line (the fixed headers end by 80px), it opens below the button instead.
export const HANDLE_TOP_CLEARANCE = 96;
export const HANDLE_EDGE = 8;

// Sideways shift that keeps a tip of `width` inside [edge, viewWidth - edge]; `left` is where it would start.
export function tipShift(left, width, viewWidth, edge = HANDLE_EDGE) {
  if (width + 2 * edge >= viewWidth) return Math.round(edge - left);
  if (left < edge) return Math.round(edge - left);
  if (left + width > viewWidth - edge) return Math.round(viewWidth - edge - width - left);
  return 0;
}

// VoiceOver skips a message identical to the one it just read from the same region; a trailing no-break space makes a
// repeat differ without being spoken.
let lastMessage = "";
export function nextMessage(message) {
  const result = message === lastMessage ? `${message} ` : message;
  lastMessage = result;
  return result;
}

function legacyCopy(doc, text) {
  const previous = doc.activeElement;
  const field = doc.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.cssText = "position:fixed;inset-block-start:0;opacity:0";
  doc.body.append(field);
  field.select();
  try { return doc.execCommand("copy"); }
  catch { return false; }
  finally {
    field.remove();
    previous?.focus?.({ preventScroll: true });
  }
}

export function mountHandle(root, win) {
  const doc = root.ownerDocument;
  const button = root.querySelector("[data-site-handle-text]");
  const tip = root.querySelector("[data-site-handle-tip]");
  const status = root.querySelector("[data-site-handle-status]");
  const value = root.querySelector("[data-site-handle-value]");
  if (!button || !tip || !status) return () => {};
  const text = button.getAttribute("data-site-handle-text") ?? "";
  const listeners = [];
  const on = (target, type, handler, options) => {
    target.addEventListener(type, handler, options);
    listeners.push(() => target.removeEventListener(type, handler, options));
  };
  let hovered = false;
  let focused = false;
  let dismissed = false;
  let timer = 0;
  let open = false;

  const emit = (type) => root.dispatchEvent(new win.CustomEvent("site:handle", { bubbles: true, detail: { type } }));
  const place = () => {
    const box = root.getBoundingClientRect();
    const width = tip.offsetWidth;
    const height = tip.offsetHeight;
    const viewWidth = doc.documentElement.clientWidth || win.innerWidth;
    const start = win.getComputedStyle(root).getPropertyValue("--site-handle-align").trim() === "start";
    const left = start ? box.left : box.left + box.width / 2 - width / 2;
    root.style.setProperty("--site-handle-shift", `${tipShift(left, width, viewWidth)}px`);
    root.toggleAttribute("data-flip", box.top - height - 12 < HANDLE_TOP_CLEARANCE);
  };
  const update = () => {
    const next = !dismissed && (hovered || focused || Boolean(root.dataset.state));
    if (next === open) return;
    if (next) place();
    open = next;
    root.toggleAttribute("data-open", next);
    emit(next ? "open" : "close");
  };
  const reset = () => {
    timer = 0;
    root.removeAttribute("data-state");
    status.textContent = "";
    update();
  };
  const report = (ok) => {
    win.clearTimeout(timer);
    // Restart the theme's feedback animation on a repeated click.
    root.removeAttribute("data-state");
    status.textContent = "";
    void root.offsetWidth;
    root.dataset.state = ok ? "copied" : "failed";
    dismissed = false;
    update();
    const message = nextMessage(ok ? status.dataset.copied : status.dataset.failed);
    win.requestAnimationFrame(() => { status.textContent = message; });
    // When the browser refuses, select the text in the tip so it can be copied by hand.
    if (!ok && value) {
      try { win.getSelection()?.selectAllChildren(value); } catch {}
    }
    emit(ok ? "copied" : "failed");
    timer = win.setTimeout(reset, HANDLE_FEEDBACK_MS);
  };
  const copy = async () => {
    const clipboard = win.navigator.clipboard;
    if (!clipboard?.writeText) {
      report(legacyCopy(doc, text));
      return;
    }
    try {
      await clipboard.writeText(text);
      report(true);
    } catch {
      report(legacyCopy(doc, text));
    }
  };

  root.dataset.ready = "";
  on(root, "pointerenter", (event) => {
    if (event.pointerType === "touch") return;
    hovered = true;
    dismissed = false;
    update();
  });
  on(root, "pointerleave", (event) => {
    if (event.pointerType === "touch") return;
    hovered = false;
    dismissed = false;
    update();
  });
  on(button, "focus", () => {
    let keyboard = false;
    try { keyboard = button.matches(":focus-visible"); } catch {}
    focused = keyboard;
    dismissed = false;
    update();
  });
  on(button, "blur", () => {
    focused = false;
    update();
  });
  on(button, "click", () => { copy(); });
  on(doc, "keydown", (event) => {
    if (event.key !== "Escape" || !open) return;
    dismissed = true;
    update();
  });
  // The window moves under a resting tip only when the page scrolls or resizes; place it again then.
  const replace = () => { if (open) place(); };
  on(win, "resize", replace, { passive: true });
  on(win, "scroll", replace, { passive: true });

  return () => {
    for (const remove of listeners) remove();
    win.clearTimeout(timer);
    root.removeAttribute("data-ready");
    root.removeAttribute("data-open");
    root.removeAttribute("data-state");
    root.removeAttribute("data-flip");
    root.style.removeProperty("--site-handle-shift");
    status.textContent = "";
  };
}

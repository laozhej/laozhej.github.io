// Shared desktop hover & keyboard dropdown for the header's About group (`[data-site-nav-group]`).
// Clicking the About link always navigates straight to `/about/`. On fine-pointer desktop layouts where the
// chevron toggle (`[data-site-nav-toggle]`) is visible, hovering the group previews the native `popover="auto"`
// menu (About + Friend links); clicking the chevron pins or toggles it; moving focus out or activating a link
// closes it cleanly. On phones / coarse pointers the toggle button is hidden by CSS and this stays idle.
export function supportsNativePopover(win) {
  return Boolean(win?.HTMLElement?.prototype && Object.hasOwn(win.HTMLElement.prototype, "popover"));
}

export function supportsAnchorArea(win) {
  try {
    return Boolean(win?.CSS?.supports?.("position-area", "block-end"));
  } catch {
    return false;
  }
}

// Tracks when a navigation link inside the dropdown group was just clicked, so a synthetic pointerenter
// dispatched when an Astro View Transition finishes does not pop the menu back open under a still cursor.
// Keeping the clicked group reference ensures the synthetic pointerleave fired on the outgoing group when
// startViewTransition covers the page does not clear the suppression before the incoming group mounts.
const NAV_HOVER_SUPPRESS_MS = 1200;
let lastNavClickAt = -Infinity;
let suppressedGroup = null;
export function resetNavDropdownState() {
  lastNavClickAt = -Infinity;
  suppressedGroup = null;
}

export function mountNavDropdown(group, win) {
  const toggle = group?.querySelector?.("[data-site-nav-toggle]");
  const menu = group?.querySelector?.("[data-site-nav-menu]");
  if (!group || !toggle || !menu) return () => {};

  const doc = group.ownerDocument;
  const native = supportsNativePopover(win);
  const fine = win?.matchMedia?.("(hover: hover) and (pointer: fine)");
  const cleanups = [];
  const on = (target, type, handler, options) => {
    if (!target?.addEventListener) return;
    target.addEventListener(type, handler, options);
    cleanups.push(() => target.removeEventListener(type, handler, options));
  };

  let hoverPreview = false;
  let pinned = false;
  let fallbackOpen = false;

  const isVisible = () => {
    try {
      return win.getComputedStyle(toggle).display !== "none";
    } catch {
      return true;
    }
  };

  const isOpen = () => {
    if (!native) return fallbackOpen;
    try {
      return Boolean(menu.matches?.(":popover-open"));
    } catch {
      return false;
    }
  };

  const placeFallback = () => {
    if (supportsAnchorArea(win)) return;
    const anchor = (group.getBoundingClientRect?.() ?? toggle.getBoundingClientRect?.());
    const box = menu.getBoundingClientRect?.();
    if (!anchor || !box) return;
    const gap = 8;
    const vw = win.innerWidth || 1024;
    const vh = win.innerHeight || 768;
    let top = anchor.bottom + gap;
    if (top + box.height > vh - 8) {
      top = Math.max(8, anchor.top - box.height - gap);
    }
    const left = Math.max(8, Math.min(anchor.left, vw - box.width - 8));
    menu.style.top = `${Math.round(top)}px`;
    menu.style.left = `${Math.round(left)}px`;
  };

  const syncState = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    if (open) {
      group.dataset.navOpen = "true";
      placeFallback();
    } else {
      delete group.dataset.navOpen;
      hoverPreview = false;
      pinned = false;
    }
  };

  const show = () => {
    if (isOpen()) return;
    if (native) {
      try {
        menu.showPopover({ source: toggle });
      } catch {
        try { menu.showPopover(); } catch {}
      }
    } else {
      fallbackOpen = true;
      menu.classList.add(":popover-open");
      syncState(true);
    }
  };

  const hide = () => {
    if (!isOpen()) return;
    if (native) {
      try { menu.hidePopover(); } catch {}
    } else {
      fallbackOpen = false;
      menu.classList.remove(":popover-open");
      syncState(false);
    }
  };

  if (native) {
    on(menu, "toggle", (event) => {
      syncState(event.newState === "open");
    });
  } else {
    on(toggle, "click", (event) => {
      event.preventDefault();
      if (hoverPreview && isOpen()) {
        hoverPreview = false;
        pinned = true;
        return;
      }
      if (isOpen()) hide();
      else {
        pinned = true;
        show();
      }
    });
    on(doc, "click", (event) => {
      if (isOpen() && !group.contains(event.target)) hide();
    });
    on(doc, "keydown", (event) => {
      if (event.key === "Escape" && isOpen()) {
        hide();
        toggle.focus?.();
      }
    });
  }

  const now = () => win?.performance?.now?.() ?? Date.now();

  on(group, "pointerenter", (event) => {
    if (event.pointerType === "touch" || !fine?.matches || !isVisible()) return;
    if (now() - lastNavClickAt < NAV_HOVER_SUPPRESS_MS) return;
    suppressedGroup = null;
    if (isOpen()) return;
    hoverPreview = true;
    show();
  });

  on(group, "pointerleave", () => {
    if (group !== suppressedGroup) {
      lastNavClickAt = -Infinity;
      suppressedGroup = null;
    }
    if (hoverPreview && !pinned && isOpen()) {
      hoverPreview = false;
      hide();
    }
  });

  if (native) {
    // Clicking the chevron while hover-previewing pins the menu open instead of closing it.
    on(toggle, "click", (event) => {
      if (hoverPreview && isOpen()) {
        event.preventDefault();
        hoverPreview = false;
        pinned = true;
      } else if (!isOpen()) {
        pinned = true;
      }
    });
  }

  on(group, "focusout", (event) => {
    const next = event.relatedTarget;
    if (next && !group.contains(next) && isOpen()) {
      hide();
    }
  });

  // Hide immediately when activating any link in the group (direct About link or submenu links),
  // so client view transitions never leave a top-layer popover stranded across page swaps.
  on(group, "click", (event) => {
    if (event.target?.closest?.("a[href]")) {
      lastNavClickAt = now();
      suppressedGroup = group;
      if (isOpen()) hide();
    }
  });

  return () => {
    hide();
    for (const remove of cleanups.reverse()) remove();
  };
}

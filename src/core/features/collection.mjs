export function normalizeSearch(value) {
  return String(value ?? "").normalize("NFKC").toLowerCase().trim().replace(/\s+/g, " ");
}

// An entry's data-category may hold several keys separated by spaces (an anime filed under two genres).
export function matchesEntry(entry, query, category) {
  if (category !== "all" && !String(entry.category ?? "").split(" ").includes(category)) return false;
  const haystack = normalizeSearch(entry.search);
  return normalizeSearch(query).split(" ").filter(Boolean).every((term) => haystack.includes(term));
}

export function readCollectionState(url, categories) {
  const params = new URL(url).searchParams;
  const category = params.get("category") ?? "all";
  return {
    query: (params.get("q") ?? "").slice(0, 300),
    category: categories.includes(category) ? category : "all",
    sort: params.get("sort") === "oldest" ? "oldest" : "newest"
  };
}

export function collectionUrl(url, state) {
  const result = new URL(url);
  for (const [key, value] of [
    ["q", state.query.trim()],
    ["category", state.category === "all" ? "" : state.category],
    ["sort", state.sort === "oldest" ? "oldest" : ""]
  ]) {
    if (value) result.searchParams.set(key, value);
    else result.searchParams.delete(key);
  }
  return `${result.pathname}${result.search}${result.hash}`;
}

export function mountCollection(root, win) {
  const form = root.querySelector("[data-site-filter-form]");
  const list = root.querySelector("[data-site-entries]");
  if (!form || !list) return () => {};
  const input = root.querySelector("[data-site-query]");
  const sort = root.querySelector("[data-site-sort]");
  const buttons = [...root.querySelectorAll("[data-site-category]")];
  const clear = root.querySelector("[data-site-clear]");
  const reset = root.querySelector("[data-site-reset]");
  const empty = root.querySelector("[data-site-empty]");
  const count = root.querySelector("[data-site-count]");
  const entries = [...list.querySelectorAll("[data-site-entry]")];
  // Optional groups inside the list (the Collection's genres): hidden when none of their entries match, with a live count.
  const groups = [...list.querySelectorAll("[data-site-group]")];
  const categories = buttons.map((button) => button.dataset.siteCategory);
  const listeners = [];
  const on = (node, event, handler) => {
    if (!node) return;
    node.addEventListener(event, handler);
    listeners.push(() => node.removeEventListener(event, handler));
  };
  let state;
  let urlTimer = 0;
  let disposed = false;
  // With client-side navigation, Back/Forward to another page also fires popstate,
  // before the router swaps the page. Only restore for history entries of this page.
  const pathOf = () => new URL(win.location.href).pathname;
  const pathname = pathOf();

  const syncUrl = () => {
    if (disposed) return;
    win.clearTimeout(urlTimer);
    urlTimer = 0;
    try {
      win.history.replaceState(win.history.state, "", collectionUrl(win.location.href, state));
    } catch {
      // Filtering still works in restricted storage/history environments.
    }
  };
  const apply = (writeUrl = true, immediate = true) => {
    let visible = 0;
    for (const entry of entries) {
      entry.hidden = !matchesEntry(entry.dataset, input ? state.query : "", state.category);
      if (!entry.hidden) visible++;
    }
    if (sort) {
      const direction = state.sort === "oldest" ? 1 : -1;
      const ordered = entries.toSorted((a, b) => direction * (Number(a.dataset.date) - Number(b.dataset.date)));
      // Move rows only when the order changes: a re-inserted row restarts its theme's entry animation, so moving
      // every row on each keystroke made the list replay that animation while the reader typed (2026-11-29).
      const current = [...(list.children ?? [])].filter((child) => entries.includes(child));
      if (ordered.some((entry, index) => current[index] !== entry)) for (const entry of ordered) list.append(entry);
      sort.value = state.sort;
    }
    for (const group of groups) {
      const shown = group.querySelectorAll("[data-site-entry]:not([hidden])").length;
      group.hidden = shown === 0;
      const count = group.querySelector("[data-site-group-count]");
      if (count) count.textContent = String(shown).padStart(Number(count.dataset.siteGroupCount) || 0, "0");
    }
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.siteCategory === state.category));
    if (input && input.value !== state.query) input.value = state.query;
    if (clear) clear.hidden = !state.query;
    const unitText = visible === 1 ? (root.dataset.unitOne ?? root.dataset.unit) : root.dataset.unit;
    if (count) count.textContent = `${visible} ${unitText}`;
    // Opt-in header count sync (e.g. Works page): keeps the page head tally matched with active category filters.
    const headScope = root.dataset.siteSyncHead;
    if (headScope && doc?.querySelectorAll) {
      for (const el of doc.querySelectorAll(`[data-site-head-count="${headScope}"]`)) {
        const padWidth = Number(el.dataset.siteHeadPad) || 0;
        el.textContent = String(visible).padStart(padWidth, "0");
      }
      for (const el of doc.querySelectorAll(`[data-site-head-unit="${headScope}"]`)) {
        el.textContent = unitText;
      }
      for (const el of doc.querySelectorAll(`[data-site-head-combined="${headScope}"]`)) {
        el.textContent = `${visible} ${unitText}`;
      }
      if (typeof CustomEvent === "function") {
        root.dispatchEvent?.(new CustomEvent("site:collection-count", {
          bubbles: true,
          detail: { scope: headScope, count: visible, padded: String(visible).padStart(2, "0"), total: entries.length },
        }));
      }
    }
    // "No matches" is for filtered-out entries; an empty collection shows its own message.
    if (empty) empty.hidden = visible > 0 || entries.length === 0;
    if (writeUrl) {
      if (immediate) syncUrl();
      else {
        win.clearTimeout(urlTimer);
        urlTimer = win.setTimeout(syncUrl, 180);
      }
    }
  };
  const doc = root.ownerDocument;
  const html = doc?.documentElement;
  const clearTransition = () => {
    html?.classList?.remove("site-filtering");
    for (const entry of entries) {
      if (!entry.style) continue;
      entry.style.viewTransitionName = "";
      entry.style.viewTransitionClass = "";
    }
  };
  const canTransition = () => Boolean(
    doc && html &&
    typeof doc.startViewTransition === "function" &&
    html.dataset?.motionPaused !== "true" &&
    html.dataset?.theme !== "endfield" &&
    !win.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches &&
    !html.classList?.contains("site-filtering") &&
    !html.hasAttribute?.("data-shelf-swap")
  );
  const MAX_VT_ITEMS = 24;
  const inView = (entry) => {
    if (typeof entry.getBoundingClientRect !== "function" || typeof win?.innerHeight !== "number") return true;
    const rect = entry.getBoundingClientRect();
    return rect.height > 0 && rect.bottom >= -200 && rect.top <= win.innerHeight + 200;
  };
  const applyAnimated = (writeUrl = true, immediate = true) => {
    if (!canTransition()) {
      apply(writeUrl, immediate);
      return;
    }
    html.classList.add("site-filtering");
    const nameAll = entries.length <= MAX_VT_ITEMS;
    let named = 0;
    const nameEntry = (entry, index) => {
      if (!entry.style || entry.style.viewTransitionName || named >= MAX_VT_ITEMS) return;
      entry.style.viewTransitionName = `site-col-${index}`;
      entry.style.viewTransitionClass = "site-collection-item";
      named++;
    };
    entries.forEach((entry, index) => {
      if (nameAll || (!entry.hidden && inView(entry))) nameEntry(entry, index);
    });
    let transition;
    try {
      transition = doc.startViewTransition(() => {
        apply(writeUrl, immediate);
        if (!nameAll && named < MAX_VT_ITEMS) {
          entries.forEach((entry, index) => {
            if (!entry.hidden) nameEntry(entry, index);
          });
        }
      });
    } catch {
      clearTransition();
      apply(writeUrl, immediate);
      return;
    }
    transition?.finished?.finally(clearTransition).catch(() => {});
  };
  const restore = () => {
    win.clearTimeout(urlTimer);
    urlTimer = 0;
    state = readCollectionState(win.location.href, categories);
    if (!input) state.query = "";
    if (!sort) state.sort = "newest";
    apply(false);
  };
  on(form, "submit", (event) => { event.preventDefault(); syncUrl(); });
  const search = (event) => {
    if (event.isComposing) return;
    state.query = input.value.slice(0, 300);
    apply(true, false);
  };
  on(input, "input", search);
  on(input, "compositionend", search);
  on(sort, "change", () => { state.sort = sort.value === "oldest" ? "oldest" : "newest"; applyAnimated(); });
  for (const button of buttons) {
    on(button, "click", () => {
      if (state.category === button.dataset.siteCategory) return;
      state.category = button.dataset.siteCategory;
      applyAnimated();
    });
  }
  on(clear, "click", () => { input?.focus(); state.query = ""; apply(); });
  on(reset, "click", () => {
    state = { query: "", category: "all", sort: "newest" };
    // Clearing the last active query can collapse a compact archive search.
    (input ?? buttons[0])?.focus();
    applyAnimated();
  });
  on(win, "popstate", () => { if (pathOf() === pathname) restore(); });
  on(win, "pagehide", syncUrl);
  restore();
  form.hidden = false;
  return () => {
    disposed = true;
    win.clearTimeout(urlTimer);
    clearTransition();
    listeners.forEach((remove) => remove());
  };
}


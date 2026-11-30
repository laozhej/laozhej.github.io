// Article comments (Giscus, 2026-11-29). Builds giscus's comment frame inside [data-site-comments] once the reader
// scrolls near the end of the article, so pages that are never read to the end fetch nothing from giscus.
//
// This stands in for giscus's own client script (giscus/giscus client.ts, MIT): the same widget address, the same
// parameters and the same sign-in session (the `giscus` query parameter GitHub's sign-in returns with, kept in
// localStorage under giscus's key), plus what the site needs around it: one message listener per page that is
// removed when the router swaps the page, the theme following the site's colour mode, and a plain note with a link
// to the discussion on GitHub when giscus is slow or fails. Once the article's discussion has a comment, a line under the
// frame links to it on GitHub, where commenters edit or delete their own comments (giscus's frame has no menu for that).
export const GISCUS_SESSION_KEY = "giscus-session";
export const SLOW_AFTER_MS = 12000;

// Read the session GitHub's sign-in returns with, store it, and take it out of the address bar.
export function takeSession(win) {
  let session = "";
  try {
    const url = new URL(win.location.href);
    const returned = url.searchParams.get("giscus");
    if (returned) {
      session = returned;
      try { win.localStorage.setItem(GISCUS_SESSION_KEY, JSON.stringify(returned)); } catch {}
      url.searchParams.delete("giscus");
      // Keep the router's own history state; only the address changes.
      win.history.replaceState(win.history.state, "", url.toString());
      return { session, returned: true };
    }
    const saved = win.localStorage.getItem(GISCUS_SESSION_KEY);
    if (saved) session = JSON.parse(saved);
  } catch {
    try { win.localStorage.removeItem(GISCUS_SESSION_KEY); } catch {}
    session = "";
  }
  return { session: typeof session === "string" ? session : "", returned: false };
}

export function widgetUrl(data, { location, session, theme, description }) {
  const url = new URL(location);
  url.searchParams.delete("giscus");
  url.hash = "";
  const page = url.toString();
  const params = {
    origin: `${page}#site-comments`,
    session,
    theme,
    reactionsEnabled: data.reactions ?? "1",
    emitMetadata: "1",
    inputPosition: data.inputPosition ?? "top",
    repo: data.repo,
    repoId: data.repoId,
    category: data.category ?? "",
    categoryId: data.categoryId,
    strict: "1",
    description: description ?? "",
    backLink: page,
    term: data.term,
  };
  if (!session) delete params.session;
  return `${data.origin}/${data.lang}/widget?${new URLSearchParams(params)}`;
}

// The discussion's page on GitHub, from giscus's metadata message, or "" for anything else.
export function discussionPage(repo, discussion) {
  if (!discussion || typeof discussion.url !== "string") return "";
  try {
    const url = new URL(discussion.url);
    const [owner, name, kind, number, ...rest] = url.pathname.split("/").filter(Boolean);
    if (url.protocol !== "https:" || url.host !== "github.com" || `${owner}/${name}` !== repo || kind !== "discussions" || !/^\d+$/.test(number ?? "") || rest.length) return "";
    return `https://github.com/${repo}/discussions/${number}`;
  } catch {
    return "";
  }
}

// A discussion opens with the first reaction as well as the first comment; the line waits for a comment.
export const hasComments = (discussion) => Number(discussion?.totalCommentCount) + Number(discussion?.totalReplyCount || 0) > 0;

const BAD_SESSION = ["Bad credentials", "Invalid state value", "State has expired"];

export function mountComments(doc, win) {
  const root = doc.querySelector("[data-site-comments]");
  const box = root?.querySelector("[data-site-comments-frame]");
  if (!root || !box) return () => {};
  const data = root.dataset;
  const status = root.querySelector("[data-site-comments-status]");
  const fallback = root.querySelector("[data-site-comments-fallback]");
  const manage = root.querySelector("[data-site-comments-manage]");
  const manageLink = manage?.querySelector("a");
  const loadingText = status?.textContent ?? "";
  let { session, returned } = takeSession(win);
  let frame = null;
  let observer = null;
  let seen = null;
  let slow = 0;
  let failed = false;
  let disposed = false;

  const mode = () => (doc.documentElement.dataset.colorMode === "dark" ? "dark" : "light");
  const themeFor = (value) => (value === "dark" ? data.themeDark : data.themeLight);
  const say = (text, link) => {
    if (status) { status.textContent = text; status.hidden = !text; }
    if (fallback) fallback.hidden = !link;
  };
  const description = () => doc.querySelector('meta[property="og:description"],meta[name="description"]')?.content ?? "";
  const source = () => widgetUrl(data, { location: win.location.href, session, theme: themeFor(mode()), description: description() });

  const load = () => {
    if (frame || disposed) return;
    observer?.disconnect();
    observer = null;
    frame = doc.createElement("iframe");
    frame.className = "site-comments-iframe";
    frame.title = data.frameTitle ?? "";
    frame.setAttribute("scrolling", "no");
    frame.setAttribute("allow", "clipboard-write");
    // Matching colour schemes keep the frame transparent over the article's own surface.
    frame.style.colorScheme = mode();
    frame.src = source();
    box.append(frame);
    say(loadingText, false);
    // Browsers hold back drawing a cross-origin frame until it is on screen, so count the wait from when the reader
    // can see the section, not from when the frame was made.
    const startClock = () => {
      if (slow || "commentsReady" in data) return;
      slow = win.setTimeout(() => { if (!("commentsReady" in data)) say(data.slow ?? "", true); }, SLOW_AFTER_MS);
    };
    if (win.IntersectionObserver) {
      seen = new win.IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        seen?.disconnect();
        startClock();
      });
      seen.observe(root);
    } else startClock();
  };

  const reload = () => { if (frame) frame.src = source(); };

  const message = (event) => {
    if (!frame || event.origin !== data.origin || event.source !== frame.contentWindow) return;
    const giscus = event.data && typeof event.data === "object" ? event.data.giscus : null;
    if (!giscus || typeof giscus !== "object") return;
    if (giscus.resizeHeight) {
      frame.style.height = `${Math.ceil(Number(giscus.resizeHeight))}px`;
      if (!("commentsReady" in data)) {
        data.commentsReady = "";
        win.clearTimeout(slow);
        if (!failed) say("", false);
      }
    }
    if (giscus.discussion && manage && manageLink) {
      const page = discussionPage(data.repo, giscus.discussion);
      if (page) manageLink.href = page;
      manage.hidden = !(page && hasComments(giscus.discussion));
    }
    if (giscus.signOut) {
      try { win.localStorage.removeItem(GISCUS_SESSION_KEY); } catch {}
      session = "";
      reload();
      return;
    }
    const error = typeof giscus.error === "string" ? giscus.error : "";
    if (!error) return;
    // An article nobody has commented on yet has no discussion; giscus opens one with the first comment.
    if (error.includes("Discussion not found")) return;
    if (BAD_SESSION.some((text) => error.includes(text)) && session) {
      try { win.localStorage.removeItem(GISCUS_SESSION_KEY); } catch {}
      session = "";
      reload();
      return;
    }
    failed = true;
    // giscus's own error box only repeats the note in English; the note and the GitHub link stand in for it.
    data.commentsFailed = "";
    win.clearTimeout(slow);
    say(data.failed ?? "", true);
  };

  // The site's colour-mode button changes data-color-mode on <html>; giscus takes the new theme without reloading.
  const modes = win.MutationObserver ? new win.MutationObserver(() => {
    if (!frame) return;
    frame.style.colorScheme = mode();
    frame.contentWindow?.postMessage({ giscus: { setConfig: { theme: themeFor(mode()) } } }, data.origin);
  }) : null;
  modes?.observe(doc.documentElement, { attributes: true, attributeFilter: ["data-color-mode"] });
  win.addEventListener("message", message);

  // Coming back from GitHub's sign-in (or following a link to the comments): load at once.
  if (returned || win.location.hash === "#site-comments" || !win.IntersectionObserver) load();
  else {
    observer = new win.IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) load();
    }, { rootMargin: "0px 0px 900px 0px" });
    observer.observe(root);
  }

  return () => {
    disposed = true;
    observer?.disconnect();
    seen?.disconnect();
    modes?.disconnect();
    win.clearTimeout(slow);
    win.removeEventListener("message", message);
  };
}

const widgetsByWindow = new WeakMap();
const renderedPosts = new WeakSet();

function loadWidgets(doc, win) {
  if (win.twttr?.widgets?.createTweet) return Promise.resolve(win.twttr.widgets);
  if (!widgetsByWindow.has(win)) {
    const script = doc.createElement("script");
    script.src = "https://platform.twitter.com/widgets.js";
    script.async = true;
    const widgets = new Promise((resolve) => {
      script.onload = () => resolve(win.twttr?.widgets);
      script.onerror = () => resolve(undefined);
    }).then((api) => {
      if (!api) {
        widgetsByWindow.delete(win);
        script.remove();
      }
      return api;
    });
    widgetsByWindow.set(win, widgets);
    doc.head.append(script);
  }
  return widgetsByWindow.get(win);
}

export function mountBlogXPreviews(doc, win) {
  const posts = doc.querySelectorAll("[data-site-prose] [data-site-x-post]");
  if (!posts.length) return () => {};
  let disposed = false;

  const render = async (post) => {
    const widgets = await loadWidgets(doc, win);
    if (!widgets || disposed || !post.isConnected || renderedPosts.has(post)) return;
    renderedPosts.add(post);
    try {
      const widget = await widgets.createTweet(post.dataset.siteXPost, post, {
        theme: doc.documentElement.dataset.colorMode === "dark" ? "dark" : "light",
        lang: (post.closest("[lang]")?.lang || doc.documentElement.lang).toLowerCase(),
        conversation: "none",
        dnt: true,
      });
      if (!widget) post.replaceChildren();
      post.querySelector("iframe")?.setAttribute("title", post.dataset.siteXTitle);
    } catch {
      post.replaceChildren();
    }
  };

  const observer = new win.IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      void render(target);
    }
  }, { rootMargin: "400px 0px" });
  for (const post of posts) observer.observe(post);

  return () => {
    disposed = true;
    observer.disconnect();
  };
}

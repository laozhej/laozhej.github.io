// A browser media query cannot see a per-site opt-in. Use the effective preference
// set before paint by ColorModePreference and kept current by motion.mjs.
// Keep the browser's reduce rules for no-JS visits, including Astro's router CSS.
const feature = /\(prefers-reduced-motion(?:\s*:\s*(no-preference|reduce))?\)/;
const playing = '[data-motion-paused="false"]';

function gate(selector, enable, nested) {
  // Astro may run PostCSS twice on a component's styles.
  if (selector.includes(playing)) return selector;
  // Most themes already check this flag. Reuse their specificity.
  if (enable && selector.includes(':not([data-motion-paused="true"])')) {
    return selector.replace(':not([data-motion-paused="true"])', playing);
  }
  const condition = enable ? playing : `:not(${playing})`;
  const guard = `:where(${condition})`;
  if (/^(html\b|:root\b|&)/.test(selector)) return selector.replace(/^(html\b|:root\b|&)/, `$1${guard}`);
  // Plain nests media queries directly inside its html rule.
  if (nested) return `&${guard} ${selector}`;
  const root = `:where(html${condition})`;
  return selector.startsWith("::view-transition") ? root + selector : `${root} ${selector}`;
}

export function motionPreference() {
  return {
    postcssPlugin: "site-motion-preference",
    Once(root) {
      const file = root.source?.input.file ?? "";
      if (!/[\\/]src[\\/]|[\\/]astro[\\/]components[\\/]viewtransitions\.css/.test(file)) return;
      root.walkAtRules("media", (media) => {
        const match = feature.exec(media.params);
        if (!match) return;
        // Only rewrite conjunctions. Never turn an unfamiliar query into unrestricted motion.
        const parts = media.params.split(/\s+and\s+/);
        if (!parts.includes(match[0])) throw media.error("Unsupported motion media query");
        const enable = match[1] === "no-preference";
        media.walkRules((rule) => {
          // Children of a gated selector inherit its condition, including @starting-style.
          for (let ancestor = rule.parent; ancestor !== media; ancestor = ancestor.parent) {
            if (ancestor.type === "rule" || ancestor.name === "keyframes") return;
          }
          rule.selectors = rule.selectors.map(selector => gate(selector, enable, media.parent.type === "rule"));
        });
        if (enable) {
          const remaining = parts.filter(part => part !== match[0]);
          if (remaining.length) media.params = remaining.join(" and ");
          else media.replaceWith(...media.nodes);
        }
      });
    },
  };
}

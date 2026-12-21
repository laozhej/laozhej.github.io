// Giscus themes for the four site themes in light and dark (2026-11-29). giscus loads one of these from this site
// (https://neroarataki.com/giscus/<theme>-<mode>.css, built by src/pages/giscus/[name].css.ts) as the last stylesheet
// inside its comment frame, so they only set giscus's own colour variables and a few shapes. The colour variables are
// the set giscus's built-in light and dark themes define (giscus/giscus styles/themes, MIT; the syntax colours are
// GitHub Primer's, MIT, notice kept in the output); the values are each theme's own palette.
//
// The frame cannot use the site's fonts: they are trimmed to the characters this site's own pages use, and a comment
// can contain any character, so giscus keeps its system font stack.

const PRIMER_NOTICE = "/*! MIT License\n * Copyright (c) 2018 GitHub Inc.\n * https://github.com/primer/primitives/blob/main/LICENSE\n */";

const SYNTAX = {
  light: {
    comment: "#6e7781", constant: "#0550ae", entity: "#8250df", "storage-modifier-import": "#24292f", "entity-tag": "#116329",
    keyword: "#cf222e", string: "#0a3069", variable: "#953800", "brackethighlighter-unmatched": "#82071e",
    "invalid-illegal-text": "#f6f8fa", "invalid-illegal-bg": "#82071e", "carriage-return-text": "#f6f8fa", "carriage-return-bg": "#cf222e",
    "string-regexp": "#116329", "markup-list": "#3b2300", "markup-heading": "#0550ae", "markup-italic": "#24292f", "markup-bold": "#24292f",
    "markup-deleted-text": "#82071e", "markup-deleted-bg": "#ffebe9", "markup-inserted-text": "#116329", "markup-inserted-bg": "#dafbe1",
    "markup-changed-text": "#953800", "markup-changed-bg": "#ffd8b5", "markup-ignored-text": "#eaeef2", "markup-ignored-bg": "#0550ae",
    "meta-diff-range": "#8250df", "brackethighlighter-angle": "#57606a", "sublimelinter-gutter-mark": "#8c959f", "constant-other-reference-link": "#0a3069",
  },
  dark: {
    comment: "#8b949e", constant: "#79c0ff", entity: "#d2a8ff", "storage-modifier-import": "#c9d1d9", "entity-tag": "#7ee787",
    keyword: "#ff7b72", string: "#a5d6ff", variable: "#ffa657", "brackethighlighter-unmatched": "#f85149",
    "invalid-illegal-text": "#f0f6fc", "invalid-illegal-bg": "#8e1519", "carriage-return-text": "#f0f6fc", "carriage-return-bg": "#b62324",
    "string-regexp": "#7ee787", "markup-list": "#f2cc60", "markup-heading": "#1f6feb", "markup-italic": "#c9d1d9", "markup-bold": "#c9d1d9",
    "markup-deleted-text": "#ffdcd7", "markup-deleted-bg": "#67060c", "markup-inserted-text": "#aff5b4", "markup-inserted-bg": "#033a16",
    "markup-changed-text": "#ffdfb6", "markup-changed-bg": "#5a1e02", "markup-ignored-text": "#c9d1d9", "markup-ignored-bg": "#1158c7",
    "meta-diff-range": "#d2a8ff", "brackethighlighter-angle": "#8b949e", "sublimelinter-gutter-mark": "#484f58", "constant-other-reference-link": "#a5d6ff",
  },
};

const STATUS = {
  light: { success: "#1a7f37", attention: "#9a6700", attentionMuted: "rgb(212 167 44 / 40%)", attentionSubtle: "#fff8c5", danger: "#d1242f", dangerMuted: "rgb(255 129 130 / 40%)", dangerSubtle: "#ffebe9" },
  dark: { success: "#3fb950", attention: "#d29922", attentionMuted: "rgb(187 128 9 / 40%)", attentionSubtle: "rgb(187 128 9 / 15%)", danger: "#f85149", dangerMuted: "rgb(248 81 73 / 40%)", dangerSubtle: "rgb(248 81 73 / 10%)" },
};

// fg / muted: text; canvas: comment and box surfaces; inset: the box's tab bar and the text field; subtle: small fills;
// line / lineMuted: borders and the reply timeline; accent: links, focus, the selected tab and reactions already given;
// accentSubtle: a pale fill under default text (notices); reacted: the fill and text of a reaction you gave;
// button and primary: the two button kinds.
const PALETTES = {
  "blank-light": {
    scheme: "light", fg: "#000", muted: "#666", canvas: "#fff", inset: "#f5f5f5", subtle: "#f5f5f5", line: "#dedede", lineMuted: "#ececec",
    neutral: "rgb(0 0 0 / 6%)", accent: "#000", accentMuted: "rgb(0 0 0 / 22%)", accentSubtle: "#f0f0f0", reacted: { bg: "#000", fg: "#fff" },
    button: { fg: "#000", bg: "#fff", line: "#999", hover: "#f5f5f5", active: "#ececec" },
    primary: { fg: "#fff", bg: "#000", line: "#000", hover: "#333", active: "#1a1a1a", disabledFg: "#fff", disabledBg: "#999" },
    radius: "0", buttonRadius: "0", linkUnderline: true,
  },
  "blank-dark": {
    scheme: "dark", fg: "#eee", muted: "#aaa", canvas: "#141414", inset: "#222", subtle: "#222", line: "#383838", lineMuted: "#2c2c2c",
    neutral: "rgb(255 255 255 / 8%)", accent: "#eee", accentMuted: "rgb(238 238 238 / 28%)", accentSubtle: "#262626", reacted: { bg: "#eee", fg: "#141414" },
    button: { fg: "#eee", bg: "#1c1c1c", line: "#777", hover: "#262626", active: "#2e2e2e" },
    primary: { fg: "#141414", bg: "#eee", line: "#eee", hover: "#ccc", active: "#bbb", disabledFg: "#aaa", disabledBg: "#444" },
    radius: "0", buttonRadius: "0", linkUnderline: true,
  },
  "plain-light": {
    scheme: "light", fg: "#17181a", muted: "#63666b", canvas: "#fff", inset: "#f3f3f4", subtle: "#f3f3f4", line: "#dfe0e3", lineMuted: "#ebecee",
    neutral: "rgb(23 24 26 / 6%)", accent: "#17181a", accentMuted: "rgb(23 24 26 / 22%)", accentSubtle: "#f3f3f4", reacted: { bg: "#17181a", fg: "#fff" },
    button: { fg: "#17181a", bg: "#fff", line: "#dfe0e3", hover: "#f3f3f4", active: "#e9eaec" },
    primary: { fg: "#fff", bg: "#17181a", line: "#17181a", hover: "#33363a", active: "#000", disabledFg: "#fff", disabledBg: "#85888d" },
    radius: "12px", buttonRadius: "10px", linkUnderline: true,
  },
  "plain-dark": {
    scheme: "dark", fg: "#e9e9eb", muted: "#9da0a6", canvas: "#121315", inset: "#1c1e21", subtle: "#1c1e21", line: "#34363b", lineMuted: "#282a2e",
    neutral: "rgb(233 233 235 / 8%)", accent: "#e9e9eb", accentMuted: "rgb(233 233 235 / 28%)", accentSubtle: "#1c1e21", reacted: { bg: "#e9e9eb", fg: "#121315" },
    button: { fg: "#e9e9eb", bg: "#1c1e21", line: "#34363b", hover: "#282a2e", active: "#33353a" },
    primary: { fg: "#121315", bg: "#e9e9eb", line: "#e9e9eb", hover: "#fff", active: "#cfd0d3", disabledFg: "#9da0a6", disabledBg: "#34363b" },
    radius: "12px", buttonRadius: "10px", linkUnderline: true,
  },
  "ema-light": {
    scheme: "light", fg: "#434861", muted: "#62667e", canvas: "#fffdf9", inset: "#fbf7ef", subtle: "#f4ede0", line: "#e7dece", lineMuted: "#efe7da",
    neutral: "rgb(67 72 97 / 7%)", accent: "#9c4872", accentMuted: "rgb(156 72 114 / 32%)", accentSubtle: "#fbe9ee", reacted: { bg: "#fbe9ee", fg: "#9c4872" },
    button: { fg: "#434861", bg: "#fffdf9", line: "#d3c7b2", hover: "#fbe9ee", active: "#f6dbe4" },
    primary: { fg: "#fffdf9", bg: "#9c4872", line: "#9c4872", hover: "#873c62", active: "#7a3558", disabledFg: "#fffdf9", disabledBg: "#d3a3ba" },
    radius: "14px", buttonRadius: "999px",
  },
  "ema-dark": {
    scheme: "dark", fg: "#ece9f1", muted: "#b6b3c7", canvas: "#292832", inset: "#201f28", subtle: "#302e3b", line: "#3e3c4b", lineMuted: "#35333f",
    neutral: "rgb(236 233 241 / 8%)", accent: "#f2aec8", accentMuted: "rgb(242 174 200 / 32%)", accentSubtle: "#3b2c38", reacted: { bg: "#3b2c38", fg: "#f2aec8" },
    button: { fg: "#ece9f1", bg: "#302e3b", line: "#56536b", hover: "#3b2c38", active: "#45334a" },
    primary: { fg: "#2a1c25", bg: "#f2aec8", line: "#f2aec8", hover: "#f6c3d6", active: "#e99bb9", disabledFg: "#cdb8c3", disabledBg: "#5e4252" },
    radius: "14px", buttonRadius: "999px",
  },
  "endfield-light": {
    scheme: "light", fg: "#161616", muted: "#5c5c5c", canvas: "#fff", inset: "#f4f4f2", subtle: "#e4e4e0", line: "#d9d9d6", lineMuted: "#e4e4e0",
    neutral: "rgb(22 22 22 / 7%)", accent: "#161616", accentMuted: "rgb(22 22 22 / 25%)", accentSubtle: "#fffdc2", reacted: { bg: "#fffa00", fg: "#161616" },
    button: { fg: "#161616", bg: "#fff", line: "#161616", hover: "#fffa00", active: "#ece700" },
    primary: { fg: "#fff", bg: "#161616", line: "#161616", hover: "#fffa00", hoverFg: "#161616", active: "#ece700", disabledFg: "#f4f4f2", disabledBg: "#9a9a96" },
    radius: "0", buttonRadius: "0", cut: "7px", linkUnderline: true,
  },
  "endfield-dark": {
    scheme: "dark", fg: "#ededed", muted: "#a3a3a3", canvas: "#222", inset: "#191919", subtle: "#2e2e2e", line: "#353535", lineMuted: "#2e2e2e",
    neutral: "rgb(237 237 237 / 8%)", accent: "#fffa00", accentMuted: "rgb(255 250 0 / 30%)", accentSubtle: "#383600", reacted: { bg: "#fffa00", fg: "#161616" },
    button: { fg: "#ededed", bg: "#222", line: "#ededed", hover: "#fffa00", hoverFg: "#161616", active: "#ece700" },
    primary: { fg: "#161616", bg: "#ededed", line: "#ededed", hover: "#fffa00", active: "#ece700", disabledFg: "#777", disabledBg: "#3a3a3a" },
    radius: "0", buttonRadius: "0", cut: "7px", linkUnderline: true,
  },
  "arknights-light": {
    scheme: "light", fg: "#121416", muted: "#4e5358", canvas: "#f7f6f2", inset: "#eceae4", subtle: "#e2e0d9", line: "#cbc9c2", lineMuted: "#dcdad3",
    neutral: "rgb(18 20 22 / 7%)", accent: "#0b6f84", accentMuted: "rgb(25 207 242 / 40%)", accentSubtle: "#d6f4fa", reacted: { bg: "#19cff2", fg: "#0b0d0e" },
    button: { fg: "#121416", bg: "#f7f6f2", line: "#121416", hover: "#121416", hoverFg: "#f7f6f2", active: "#2a2e32" },
    primary: { fg: "#0b0d0e", bg: "#19cff2", line: "#19cff2", hover: "#0b0d0e", hoverFg: "#19cff2", active: "#121416", disabledFg: "#4e5358", disabledBg: "#b7e6ef" },
    radius: "0", buttonRadius: "0", rail: true, linkUnderline: true,
  },
  "arknights-dark": {
    scheme: "dark", fg: "#e9eae6", muted: "#a0a6ab", canvas: "#15181b", inset: "#0d0f11", subtle: "#1d2125", line: "#2a2e32", lineMuted: "#22262a",
    neutral: "rgb(233 234 230 / 7%)", accent: "#19cff2", accentMuted: "rgb(25 207 242 / 35%)", accentSubtle: "#0f2a31", reacted: { bg: "#19cff2", fg: "#0b0d0e" },
    button: { fg: "#e9eae6", bg: "#15181b", line: "#e9eae6", hover: "#e9eae6", hoverFg: "#0b0d0e", active: "#c9cbc6" },
    primary: { fg: "#0b0d0e", bg: "#19cff2", line: "#19cff2", hover: "#e9eae6", active: "#c9cbc6", disabledFg: "#6b7378", disabledBg: "#1f3a42" },
    radius: "0", buttonRadius: "0", rail: true, linkUnderline: true,
  },
};

export const giscusThemeNames = Object.keys(PALETTES);

const decls = (entries) => entries.map(([name, value]) => `  ${name}: ${value};`).join("\n");

export function giscusThemeCss(name) {
  const p = PALETTES[name];
  if (!p) throw new Error(`Unknown giscus theme: ${name}`);
  const status = STATUS[p.scheme];
  const vars = [
    ...Object.entries(SYNTAX[p.scheme]).map(([key, value]) => [`--color-prettylights-syntax-${key}`, value]),
    ["--color-btn-text", p.button.fg], ["--color-btn-bg", p.button.bg], ["--color-btn-border", p.button.line],
    ["--color-btn-shadow", "none"], ["--color-btn-inset-shadow", "none"],
    ["--color-btn-hover-bg", p.button.hover], ["--color-btn-hover-border", p.button.line],
    ["--color-btn-active-bg", p.button.active], ["--color-btn-active-border", p.button.line], ["--color-btn-selected-bg", p.button.active],
    ["--color-btn-primary-text", p.primary.fg], ["--color-btn-primary-bg", p.primary.bg], ["--color-btn-primary-border", p.primary.line],
    ["--color-btn-primary-shadow", "none"], ["--color-btn-primary-inset-shadow", "none"],
    ["--color-btn-primary-hover-bg", p.primary.hover], ["--color-btn-primary-hover-border", p.primary.hover],
    ["--color-btn-primary-selected-bg", p.primary.active], ["--color-btn-primary-selected-shadow", "none"],
    ["--color-btn-primary-disabled-text", p.primary.disabledFg], ["--color-btn-primary-disabled-bg", p.primary.disabledBg],
    ["--color-btn-primary-disabled-border", p.primary.disabledBg],
    ["--color-action-list-item-default-hover-bg", p.neutral],
    ["--color-segmented-control-bg", p.subtle], ["--color-segmented-control-button-bg", p.canvas],
    ["--color-segmented-control-button-selected-border", p.line],
    ["--color-fg-default", p.fg], ["--color-fg-muted", p.muted], ["--color-fg-subtle", p.muted],
    ["--color-canvas-default", p.canvas], ["--color-canvas-overlay", p.canvas], ["--color-canvas-inset", p.inset], ["--color-canvas-subtle", p.subtle],
    ["--color-border-default", p.line], ["--color-border-muted", p.lineMuted], ["--color-neutral-muted", p.neutral],
    ["--color-accent-fg", p.accent], ["--color-accent-emphasis", p.accent], ["--color-accent-muted", p.accentMuted], ["--color-accent-subtle", p.accentSubtle],
    ["--color-success-fg", status.success], ["--color-attention-fg", status.attention], ["--color-attention-muted", status.attentionMuted],
    ["--color-attention-subtle", status.attentionSubtle], ["--color-danger-fg", status.danger], ["--color-danger-muted", status.dangerMuted],
    ["--color-danger-subtle", status.dangerSubtle],
    ["--color-primer-shadow-inset", "none"], ["--color-scale-gray-1", p.subtle], ["--color-scale-blue-1", p.accentSubtle],
    ["--color-social-reaction-bg-hover", p.subtle], ["--color-social-reaction-bg-reacted-hover", p.reacted.bg],
  ];
  const r = p.radius;
  const rules = [
    // The frame sits on the article's own surface: the same colour scheme as the frame element keeps it transparent.
    `:root { color-scheme: ${p.scheme}; }`,
    `body, main { background: transparent; }`,
    `main {\n${decls(vars)}\n}`,
    `#__next main .pagination-loader-container { background-image: url("https://github.com/images/modules/pulls/progressive-disclosure-line${p.scheme === "dark" ? "-dark" : ""}.svg"); }`,
    // giscus's utility classes are scoped under #__next (one id), so shape rules start there to take precedence.
    // The site shows its own loading line outside the frame; giscus's animated mascot would be the only motion here.
    `#__next main .gsc-loading-image { display: none; }`,
    `#__next main :is(.gsc-comment-box:not(.gsc-comment-box-is-reply), .gsc-comment > div, .gsc-comment-box-write, .gsc-comment-box-textarea, .gsc-comment-box-textarea-extras, .gsc-pagination-button, .gsc-comment-content, .gsc-comment-box-tabs, .gsc-replies, .gsc-reply-box, .markdown pre, .markdown code, .form-control, .form-select) { border-radius: ${r}; }`,
    `#__next main .gsc-comment-box .gsc-comment-box-textarea { border-bottom-left-radius: 0; border-bottom-right-radius: 0; }`,
    `#__next main .gsc-comment-box .gsc-comment-box-textarea-extras { border-top-left-radius: 0; border-top-right-radius: 0; }`,
    `#__next main :is(.btn, .BtnGroup, .BtnGroup-item, .gsc-social-reaction-summary-item, .gsc-reactions-button) { border-radius: ${p.buttonRadius}; }`,
    `#__next main .gsc-social-reaction-summary-item.has-reacted { background-color: ${p.reacted.bg}; border-color: ${p.reacted.bg === p.accentSubtle ? p.accent : p.reacted.bg}; color: ${p.reacted.fg}; }`,
    p.button.hoverFg ? `#__next main .btn:not(.btn-primary):hover:enabled { color: ${p.button.hoverFg}; }` : "",
    p.primary.hoverFg ? `#__next main .btn-primary:hover:enabled { color: ${p.primary.hoverFg}; }` : "",
    p.cut ? `#__next main .btn-primary { clip-path: polygon(0 0, 100% 0, 100% calc(100% - ${p.cut}), calc(100% - ${p.cut}) 100%, 0 100%); }` : "",
    p.rail ? `#__next main .gsc-comment-box:not(.gsc-comment-box-is-reply), #__next main .gsc-comment > div:not(.gsc-tl-line) { border-left: 3px solid ${p.accent === "#19cff2" ? "#19cff2" : p.fg}; }` : "",
    p.linkUnderline ? `#__next main .markdown a { text-decoration: underline; text-underline-offset: 3px; }` : "",
    `#__next main :is(a, button, [role="button"], summary):focus-visible { outline: 2px solid ${p.accent}; outline-offset: 2px; }`,
    `@media (prefers-reduced-motion: reduce) { #__next main *, #__next main *::before, #__next main *::after { transition: none !important; animation: none !important; } #__next main :is(.gsc-emoji-button:focus, .gsc-emoji-button:hover) .gsc-emoji { transform: none; } }`,
  ].filter(Boolean);
  return `${PRIMER_NOTICE}\n/* ${name}: generated by src/core/content/giscus-themes.mjs */\n${rules.join("\n")}\n`;
}

// A short content hash for the theme URL, so a changed theme is never served from an old cache.
export function giscusThemeVersion(name) {
  const css = giscusThemeCss(name);
  let hash = 0x811c9dc5;
  for (let index = 0; index < css.length; index++) {
    hash ^= css.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

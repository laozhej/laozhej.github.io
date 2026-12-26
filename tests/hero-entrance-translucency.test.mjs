import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import postcss from "postcss";
import { fluidPx } from "../src/core/styles/fluid-px.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const emaStage = read("src/themes/ema/styles/stage.css");
const plainMotion = read("src/themes/plain/styles/motion.css");
const plainTheme = read("src/themes/plain/styles/theme.css");
const blankMotion = read("src/themes/blank/styles/motion.css");

async function compiledKeyframes(css, virtualPath) {
  const { css: out } = await postcss([fluidPx()]).process(css, { from: virtualPath });
  const map = new Map();
  for (const [, name, body] of out.matchAll(/@keyframes\s+([\w-]+)\s*\{([\s\S]*?\})\s*\}/g)) {
    map.set(name, body);
  }
  return map;
}

test("Ema hero entrance keyframes stay free of CSS variables after fluid-px rewriting", async () => {
  const frames = await compiledKeyframes(emaStage, "/repo/src/themes/ema/styles/stage.css");
  const expected = [
    "k-intro-fade",
    "k-intro-figure",
    "k-intro-eyebrow",
    "k-intro-title",
    "k-intro-alias",
    "k-intro-rise",
    "k-intro-glass",
    "k-intro-glint",
    "k-terminal-float",
  ];
  for (const name of expected) {
    assert.ok(frames.has(name), `missing @keyframes ${name}`);
    assert.doesNotMatch(frames.get(name), /var\(/, `@keyframes ${name} must not contain var() after fluid-px`);
  }
  // Frosted glass surfaces must not stack filter: blur() during entrance (Safari backdrop-filter glitch)
  // and must animate transform (not individual translate) so .k-cue/.k-theatre translate: -50% 0 composes intact.
  assert.doesNotMatch(frames.get("k-intro-glass"), /filter\s*:/);
  assert.doesNotMatch(frames.get("k-intro-glass"), /(^|[;\s])translate\s*:/);
  assert.match(frames.get("k-intro-glass"), /transform:\s*translate3d\(/);
  assert.doesNotMatch(frames.get("k-intro-figure"), /filter\s*:/);
});

test("Ema hero entrance choreography is motion-gated and pairs non-filter title depth with independent alias wake", () => {
  const titleRule = emaStage.match(/#ema-stage \.k-title \{[^}]*\}/)?.[0] ?? "";
  assert.doesNotMatch(titleRule, /filter\s*:/, ".k-title uses text-shadow instead of filter: drop-shadow");
  assert.match(titleRule, /text-shadow:/);

  const aliasRule = emaStage.match(/#ema-stage \.k-title-alias \{[^}]*\}/)?.[0] ?? "";
  assert.match(aliasRule, /display:\s*inline-block/);
  assert.match(aliasRule, /white-space:\s*pre/);

  const motionBlock = emaStage.slice(emaStage.indexOf("/* Motion (2026-11-27"));
  assert.match(motionBlock, /html\[data-intro\]:not\(\[data-motion-paused="true"\]\) #ema-stage \.k-eyebrow \{ animation: k-intro-eyebrow/);
  assert.match(motionBlock, /html\[data-intro\]:not\(\[data-motion-paused="true"\]\) #ema-stage \.k-title \{ animation: k-intro-title/);
  assert.match(motionBlock, /html\[data-intro\]:not\(\[data-motion-paused="true"\]\) #ema-stage \.k-title-alias \{ animation: k-intro-alias/);
  assert.match(motionBlock, /html\[data-intro\]:not\(\[data-motion-paused="true"\]\) #ema-stage \.k-diary \{ animation: k-intro-rise/);
  assert.match(motionBlock, /html\[data-intro\]:not\(\[data-motion-paused="true"\]\) #ema-stage \.k-terminal \{ animation: k-intro-glass/);
  assert.match(motionBlock, /html\[data-intro\]:not\(\[data-motion-paused="true"\]\) #ema-stage \.k-terminal::after \{ animation: k-intro-glint/);
  assert.match(motionBlock, /html\[data-intro\]:not\(\[data-motion-paused="true"\]\) #ema-stage \.k-theatre \{ animation: k-intro-glass/);
  assert.match(motionBlock, /html\[data-intro\]:not\(\[data-motion-paused="true"\]\) #ema-stage \.k-cue \{ animation: k-intro-glass/);
  assert.match(motionBlock, /@media \(hover: hover\) and \(pointer: fine\) and \(min-width: 1101px\), \(hover: hover\) and \(pointer: fine\) and \(min-width: 761px\) and \(orientation: landscape\) \{\s*html\[data-intro\]:not\(\[data-motion-paused="true"\]\) #ema-stage \.k-theatre \{ animation: none; \}/);
});

test("Ema hero implements 5-layer crystal translucency with light/dark tokens, backdrop-filter fallbacks, and forced-colors safety", () => {
  // 1. Window shaft & ambient backlight in both modes
  assert.match(emaStage, /html\[data-color-mode="dark"\] #ema-stage \.k-window-light::before \{[\s\S]*?mix-blend-mode:\s*screen/);
  assert.match(emaStage, /#ema-stage \.k-window-light::after \{/);
  assert.match(emaStage, /html\[data-color-mode="dark"\] #ema-stage \.k-window-light::after \{[\s\S]*?mix-blend-mode:\s*screen/);

  // 2. Translucent breathing veil (oklab mixing, no 92% opaque wall)
  assert.match(emaStage, /#ema-stage \.k-veil \{[\s\S]*?color-mix\(in oklab, var\(--blank-paper\) 64%, transparent\)/);
  assert.match(emaStage, /html\[data-color-mode="dark"\] #ema-stage \.k-veil \{[\s\S]*?color-mix\(in oklab, var\(--blank-paper\) 54%, transparent\)/);
  assert.doesNotMatch(emaStage, /var\(--blank-paper\) 92%/);

  // 3. Verified AA+ dark & light typography tokens
  assert.match(emaStage, /--k-terminal-ink:\s*#4a3444;/);
  assert.match(emaStage, /--k-terminal-ink:\s*#f5e8f1;/);
  assert.match(emaStage, /html\[data-color-mode="dark"\] #ema-stage \.k-title \{[^}]*color:\s*#f7f3fa;/);
  assert.match(emaStage, /html\[data-color-mode="dark"\] #ema-stage \.k-title-alias \{[^}]*color:\s*#f6bbd2;/);
  assert.match(emaStage, /html\[data-color-mode="dark"\] #ema-stage \.k-terminal-tag \{[^}]*color:\s*#d2cbe0;/);

  // 4. Crystal glass terminal, specular bevel, containment, fallback & forced-colors guard
  assert.match(emaStage, /#ema-stage \.k-terminal \{[\s\S]*?backdrop-filter:\s*blur\(18px\) saturate\(1\.55\) brightness\(1\.03\)/);
  assert.match(emaStage, /html\[data-color-mode="dark"\] #ema-stage \.k-terminal \{[\s\S]*?backdrop-filter:\s*blur\(18px\) saturate\(1\.6\) brightness\(1\.06\)/);
  assert.match(emaStage, /#ema-stage \.k-terminal::before \{[\s\S]*?mask-composite:\s*exclude/);
  assert.match(emaStage, /#ema-stage \.k-line \{[^}]*contain:\s*layout style;/);
  assert.match(emaStage, /@supports not \(\(backdrop-filter: blur\(1px\)\) or \(-webkit-backdrop-filter: blur\(1px\)\)\) \{[\s\S]*?#ema-stage \.k-terminal \{ background: rgba\(255, 253, 249, \.92\); \}/);
  assert.match(emaStage, /@media \(forced-colors: active\) \{[\s\S]*?#ema-stage \.k-terminal::before, #ema-stage \.k-terminal::after \{ display: none; \}/);

  // 5. Stage cohesion (.k-theatre & .k-cue) with backdrop-filter fallbacks and AA light cue contrast
  assert.match(emaStage, /#ema-stage \.k-theatre \{[\s\S]*?backdrop-filter:\s*blur\(16px\) saturate\(1\.5\)/);
  assert.match(emaStage, /--k-cue-bg:\s*rgba\(255, 253, 250, \.70\);/);
  assert.match(emaStage, /#ema-stage \.k-cue \{[\s\S]*?color:\s*var\(--ema-pink\);[\s\S]*?backdrop-filter:\s*blur\(16px\) saturate\(1\.5\)/);
  assert.match(emaStage, /@supports not \(\(backdrop-filter: blur\(1px\)\) or \(-webkit-backdrop-filter: blur\(1px\)\)\) \{\s*#ema-stage \.k-theatre \{ background: var\(--k-card\); \}/);
  assert.match(emaStage, /@supports not \(\(backdrop-filter: blur\(1px\)\) or \(-webkit-backdrop-filter: blur\(1px\)\)\) \{\s*#ema-stage \.k-cue \{ background: var\(--k-card\); \}/);
});

test("Plain refines optical settle without blurring photos and gates frosted chrome behind @supports", async () => {
  const frames = await compiledKeyframes(plainMotion, "/repo/src/themes/plain/styles/motion.css");
  for (const name of ["pl-rise", "pl-pop", "pl-menu"]) {
    assert.ok(frames.has(name), `missing @keyframes ${name}`);
    assert.doesNotMatch(frames.get(name), /var\(/, `@keyframes ${name} must not contain var()`);
  }
  assert.match(frames.get("pl-rise"), /blur\(/);
  assert.doesNotMatch(frames.get("pl-pop"), /blur\(/, "inline portraits/thumbs stay crisp");

  // Frosted chrome is strictly progressive enhancement via @supports and keeps opaque --pl-bg default.
  // Applied directly to .pl-header (which owns a view-transition-name backdrop root); .site-language-options stays opaque.
  assert.match(plainTheme, /\.pl-header \{[^}]*background:\s*var\(--pl-bg\);/);
  assert.doesNotMatch(plainTheme, /\.pl-header::before/);
  assert.match(plainTheme, /@supports \(\(backdrop-filter: blur\(1px\)\) or \(-webkit-backdrop-filter: blur\(1px\)\)\) \{\s*\.pl-header,\s*\.site-theme-options,\s*\.site-theme-dock summary \{[\s\S]*?color-mix\(in oklab, var\(--pl-bg\) 82%, transparent\)[\s\S]*?backdrop-filter:\s*blur\(14px\) saturate\(1\.4\)/);
});

test("Blank tightens editorial stagger and draws top index rules without glass or blur", async () => {
  const frames = await compiledKeyframes(blankMotion, "/repo/src/themes/blank/styles/motion.css");
  for (const name of ["bj-intro", "bj-rule-draw"]) {
    assert.ok(frames.has(name), `missing @keyframes ${name}`);
    assert.doesNotMatch(frames.get(name), /var\(/, `@keyframes ${name} must not contain var()`);
  }
  assert.match(blankMotion, /html\[data-theme="blank"\]\[data-intro\]:not\(\[data-motion-paused="true"\]\) \.bj-index a::before \{[^}]*animation:\s*bj-rule-draw 480ms var\(--blank-ease\) 280ms backwards/);
  assert.doesNotMatch(blankMotion, /backdrop-filter|blur\(/, "Blank stays strictly monochrome with zero glass or blur");
});

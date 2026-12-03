// Figures that settle: valid calendar dates cycle strictly through real dates in the same year,
// while counts and quantities keep their exact values so no frame ever flashes an invalid date or false count.

export const hasDigits = (text) => /\d/.test(text);

// Matches calendar dates formatted as YYYY/MM/DD, YYYY-MM-DD, YYYY.MM.DD or MM/DD/YYYY (en locale).
const YMD_DATE = /\b(\d{4})([/.-])(\d{2})\2(\d{2})\b/g;
const MDY_DATE = /\b(\d{2})([/.-])(\d{2})\2(\d{4})\b/g;

function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function validCalendarDate(year, month, day) {
  return year >= 1900 && year <= 2999 && month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

function pickInt(min, max, random) {
  const span = max - min + 1;
  return min + (Math.floor(Math.min(0.999999999, Math.max(0, random())) * span) % span);
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

function settleCalendarDate(match, yearStr, monthStr, dayStr, sep, order, clamped, random) {
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!validCalendarDate(year, month, day)) return match;
  if (clamped >= 1) return match;
  // Year stays fixed to the real year; month locks first, then day locks within the displayed month's real calendar days.
  const shownMonth = clamped >= 0.55 ? month : pickInt(1, 12, random);
  const shownDay = pickInt(1, daysInMonth(year, shownMonth), random);
  return order === "ymd"
    ? `${yearStr}${sep}${pad2(shownMonth)}${sep}${pad2(shownDay)}`
    : `${pad2(shownMonth)}${sep}${pad2(shownDay)}${sep}${yearStr}`;
}

export function hasCalendarDate(text) {
  let found = false;
  String(text ?? "").replace(YMD_DATE, (match, y, _s, m, d) => {
    if (validCalendarDate(Number(y), Number(m), Number(d))) found = true;
    return match;
  });
  if (found) return true;
  String(text ?? "").replace(MDY_DATE, (match, m, _s, d, y) => {
    if (validCalendarDate(Number(y), Number(m), Number(d))) found = true;
    return match;
  });
  return found;
}

// The text at `progress` (0 to 1): calendar dates step through real dates of the same year (valid month 01–12 and
// day 01–daysInMonth) before locking to the final date; counts and other numbers never deviate from their true values.
export function settleFrame(final, progress, random = Math.random) {
  const clamped = Math.min(1, Math.max(0, progress));
  if (clamped >= 1) return final;
  return String(final)
    .replace(YMD_DATE, (match, year, sep, month, day) => settleCalendarDate(match, year, month, day, sep, "ymd", clamped, random))
    .replace(MDY_DATE, (match, month, sep, day, year) => settleCalendarDate(match, year, month, day, sep, "mdy", clamped, random));
}

// Things that start together are spaced `step` ms apart, or closer when there are many,
// so that the last one never starts more than `spread` ms after the first.
export function staggerGap(count, step = 38, spread = 190) {
  return count > 1 ? Math.min(step, spread / (count - 1)) : 0;
}

export function createReadouts(win) {
  const running = new Map();
  const textNodes = (el) => {
    const out = [];
    const walker = el.ownerDocument.createTreeWalker(el, 4); // NodeFilter.SHOW_TEXT
    while (walker.nextNode()) out.push({ node: walker.currentNode, final: walker.currentNode.data });
    return out;
  };
  const restore = (el) => {
    const state = running.get(el);
    if (!state) return;
    win.cancelAnimationFrame(state.frame);
    for (const part of state.parts) part.node.data = part.final;
    running.delete(el);
  };
  const settle = (el, ms = 360) => {
    if (!el?.isConnected) return;
    // A second request while one is running starts over from the same final text.
    const parts = running.get(el)?.parts ?? textNodes(el);
    restore(el);
    // Only elements holding a real calendar date spin; counts and labels keep their exact truth on every frame.
    if (!parts.some((part) => hasCalendarDate(part.final))) return;
    const state = { parts, frame: 0 };
    running.set(el, state);
    const started = win.performance.now();
    const step = (now) => {
      const done = Math.min(1, (now - started) / ms);
      if (done >= 1 || !el.isConnected) return restore(el);
      for (const part of parts) {
        if (hasCalendarDate(part.final)) part.node.data = settleFrame(part.final, done);
      }
      state.frame = win.requestAnimationFrame(step);
    };
    state.frame = win.requestAnimationFrame(step);
  };
  // Leaving the page or pausing motion: every figure shows its real value at once.
  const stop = () => { for (const el of [...running.keys()]) restore(el); };
  return { settle, stop, get size() { return running.size; } };
}

// The day tip of the GitHub contribution heatmap ([data-site-heatmap], rendered by GitHubHeatmap.astro). Pointing at a
// day shows its date and count right away, as on a GitHub profile; a tap does the same on a touch screen. With the
// keyboard, focusing the chart shows the latest day and the arrow keys, Home and End move between days; those moves are
// also written to the status element for screen readers. Escape closes the tip (WCAG 1.4.13).
// Without this script each cell keeps its <title>, the browser's own slow tooltip. The script takes the text over and
// removes the titles, so the two never show together.
// The tip is placed against the figure, which is its positioning box:
//   data-open              the tip is showing
//   data-flip              too close to the top of the window: the tip opens below the day
//   --site-heat-x, -y      the day's centre and its top (or bottom) edge
//   --site-heat-shift      how far the tip moves sideways to stay inside the figure
import { HANDLE_TOP_CLEARANCE, nextMessage, tipShift } from "./handle.mjs";

// The day under a point given in the chart's own units. Each day owns half of the gap around it, so moving between two
// days never drops the tip; outside the days there is none.
export function dayAt(days, x, y, { size, gap }) {
  const reach = gap / 2;
  return days.findIndex((day) =>
    x >= day.x - reach && x < day.x + size + reach && y >= day.y - reach && y < day.y + size + reach);
}

// Where a key leads from day `index`. The list runs down each week, so a day is one step and a week is seven.
export function dayAfterKey(key, index, count) {
  const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[key];
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  if (step === undefined) return null;
  const next = index + step;
  return next < 0 || next >= count ? index : next;
}

export function mountHeatmap(root, win) {
  const doc = root.ownerDocument;
  const scroller = root.querySelector("[data-site-heatmap-scroll]");
  const chart = root.querySelector("[data-site-heatmap-chart]");
  const tip = root.querySelector("[data-site-heatmap-tip]");
  const status = root.querySelector("[data-site-heatmap-status]");
  if (!scroller || !chart || !tip || !status) return () => {};
  const days = [...chart.querySelectorAll("rect[data-date]")].map((cell) => {
    const title = cell.querySelector("title");
    // A remount finds the titles already taken over.
    if (title) {
      cell.setAttribute("data-tip", title.textContent.trim());
      title.remove();
    }
    return { cell, x: Number(cell.getAttribute("x")), y: Number(cell.getAttribute("y")), text: cell.getAttribute("data-tip") };
  });
  if (days.length === 0) return () => {};
  const grid = { size: Number(days[0].cell.getAttribute("width")), gap: Number(chart.getAttribute("data-gap")) };
  const listeners = [];
  const on = (target, type, handler, options) => {
    target.addEventListener(type, handler, options);
    listeners.push(() => target.removeEventListener(type, handler, options));
  };
  let active = -1;
  let byKeyboard = false;

  const place = () => {
    const frame = root.getBoundingClientRect();
    const cell = days[active].cell.getBoundingClientRect();
    const width = tip.offsetWidth;
    // Offsets count from inside the figure's border.
    const left = frame.left + root.clientLeft;
    const top = frame.top + root.clientTop;
    const centre = cell.left + cell.width / 2 - left;
    const flip = cell.top - tip.offsetHeight - 8 < HANDLE_TOP_CLEARANCE;
    root.toggleAttribute("data-flip", flip);
    root.style.setProperty("--site-heat-x", `${centre}px`);
    root.style.setProperty("--site-heat-y", `${(flip ? cell.bottom : cell.top) - top}px`);
    root.style.setProperty("--site-heat-shift", `${tipShift(centre - width / 2, width, root.clientWidth)}px`);
  };
  const close = () => {
    if (active < 0) return;
    days[active].cell.removeAttribute("data-active");
    active = -1;
    byKeyboard = false;
    root.removeAttribute("data-open");
    status.textContent = "";
  };
  const show = (index, keyboard = false) => {
    byKeyboard = keyboard;
    if (index === active) return;
    if (active >= 0) days[active].cell.removeAttribute("data-active");
    active = index;
    days[index].cell.setAttribute("data-active", "");
    tip.textContent = days[index].text;
    place();
    root.setAttribute("data-open", "");
  };
  const showByKey = (index) => {
    // On a phone-sized window the chart scrolls sideways: bring the day into it before placing the tip.
    const box = scroller.getBoundingClientRect();
    const cell = days[index].cell.getBoundingClientRect();
    if (cell.left < box.left) scroller.scrollLeft -= box.left - cell.left + 8;
    else if (cell.right > box.right) scroller.scrollLeft += cell.right - box.right + 8;
    if (index !== active) status.textContent = nextMessage(days[index].text);
    show(index, true);
  };
  const point = (event) => {
    const box = chart.getBoundingClientRect();
    const scale = Number(chart.getAttribute("width")) / box.width;
    const index = dayAt(days, (event.clientX - box.left) * scale, (event.clientY - box.top) * scale, grid);
    if (index < 0) close();
    else show(index);
  };

  on(chart, "pointermove", (event) => { if (event.pointerType !== "touch") point(event); });
  on(chart, "pointerleave", (event) => { if (event.pointerType !== "touch") close(); });
  // A tap: touch has no hover, and a drag must still scroll the chart.
  on(chart, "click", point);
  on(doc, "pointerdown", (event) => { if (!chart.contains(event.target)) close(); });
  on(scroller, "focus", () => { if (scroller.matches(":focus-visible")) showByKey(days.length - 1); });
  on(scroller, "blur", close);
  on(scroller, "keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const next = dayAfterKey(event.key, active < 0 ? days.length - 1 : active, days.length);
    if (next === null) return;
    event.preventDefault();
    showByKey(next);
  });
  on(doc, "keydown", (event) => { if (event.key === "Escape") close(); });
  // The chart slid under a still pointer, so the day it names is no longer the one pointed at.
  on(scroller, "scroll", () => { if (active >= 0) byKeyboard ? place() : close(); }, { passive: true });
  on(win, "resize", close);

  return () => {
    close();
    for (const remove of listeners) remove();
  };
}

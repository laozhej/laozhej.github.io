// Dates in the plain theme: short ones beside titles (12.09, with the year once it is not the newest post's year) and a
// written one under an article's title. Dates are stored in UTC.
const two = (value) => String(value).padStart(2, "0");

export function shortDate(date, currentYear) {
  const day = `${two(date.getUTCMonth() + 1)}.${two(date.getUTCDate())}`;
  return date.getUTCFullYear() === currentYear ? day : `${date.getUTCFullYear()}.${day}`;
}

export function writtenDate(date, locale) {
  const [year, month, day] = [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()];
  if (locale === "zh-CN" || locale === "zh-TW") return `${year}\u00A0年 ${month}\u00A0月 ${day}\u00A0日`;
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(date);
}

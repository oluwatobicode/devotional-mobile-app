/** "2026-12-11": a stable key for one calendar day in the phone's time zone. */
export function dayKey(date: Date) {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** Monday to Sunday of the week that contains `date`. */
export function weekOf(date: Date) {
  const sinceMonday = (date.getDay() + 6) % 7; // getDay(): Sunday = 0
  const monday = addDays(date, -sinceMonday);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** 1 on 1 January, 365 on 31 December. */
export function dayOfYear(date: Date) {
  const start = Date.UTC(date.getFullYear(), 0, 0);
  const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return (today - start) / 86_400_000;
}

/** "Today", "Yesterday", "Mon" within the last week, otherwise "3 Dec". */
export function relativeDay(date: Date, now = new Date()) {
  const days = Math.round((Date.parse(dayKey(now)) - Date.parse(dayKey(date))) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return date.toLocaleDateString("en-GB", { weekday: "short" });
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

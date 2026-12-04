// Trip date helpers. Dates are stored as local "YYYY-MM-DD" strings.
// (Written with help from Claude, Anthropic.)
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function fromISO(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export const today = () => {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
};

/** Whole days from a to b (b later = positive). */
export const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86400000);

/** "Fri, Dec 12" */
export const fmtDay = (d: Date) => `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;

/** "Dec 12 – 14" or "Dec 30 – Jan 2" */
export function fmtRange(start: Date, end: Date) {
  const a = `${MONTHS[start.getMonth()]} ${start.getDate()}`;
  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
    return end.getDate() === start.getDate() ? a : `${a} – ${end.getDate()}`;
  }
  return `${a} – ${MONTHS[end.getMonth()]} ${end.getDate()}`;
}

export const monthName = (d: Date) => `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][d.getMonth()]} ${d.getFullYear()}`;

type Dated = { startDate?: string | null; numDays: number };

/** Label for day n of a trip: "Fri 12" with dates, else "Day 1". */
export function dayLabel(trip: Dated, n: number) {
  if (!trip.startDate) return `Day ${n}`;
  const d = addDays(fromISO(trip.startDate), n - 1);
  return `${DAYS[d.getDay()]} ${d.getDate()}`;
}

/** "Dec 12 – 14" for a dated trip, else null. */
export function tripRange(trip: Dated) {
  if (!trip.startDate) return null;
  const s = fromISO(trip.startDate);
  return fmtRange(s, addDays(s, trip.numDays - 1));
}

/** "In 8 days", "Tomorrow", "Today", "Now", "Past", or null without dates. */
export function countdown(trip: Dated) {
  if (!trip.startDate) return null;
  const s = fromISO(trip.startDate);
  const until = daysBetween(today(), s);
  if (until > 1) return `In ${until} days`;
  if (until === 1) return "Tomorrow";
  if (until === 0) return "Today";
  return daysBetween(today(), addDays(s, trip.numDays - 1)) >= 0 ? "On the trip" : "Past trip";
}

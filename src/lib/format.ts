const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
/** Past a month, a date says more than a count of days does. */
const DAYS_BEFORE_ABSOLUTE = 30;

/** "3h ago" for something recent, a plain date once it stops feeling recent. */
export function relativeTime(date: Date): string {
  const minutes = Math.floor((Date.now() - date.getTime()) / MS_PER_MINUTE);
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const days = Math.floor(hours / HOURS_PER_DAY);

  if (days > DAYS_BEFORE_ABSOLUTE) return shortDate(date);
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return "Just now";
}

/** "Mar 2, 2026" */
export function shortDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** "March 2, 2026" */
export function longDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** "1 post" / "4 posts" — the plural everywhere a count is shown. */
export function postCount(count: number): string {
  return count === 1 ? "1 post" : `${count} posts`;
}

/** "1 place" / "3 places". */
export function placeCount(count: number): string {
  return count === 1 ? "1 place" : `${count} places`;
}

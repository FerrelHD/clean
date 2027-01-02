import saved from "@/data/activity.json";

/** GitHub contributions of the last weeks. `levels` has one digit a day, 0 to 4, and starts on a Sunday. */
export type Activity = { until: string; total: number; levels: string };

export const WEEKS = 18;
const DAY = 86_400_000;

/** The last weeks out of a list of days, oldest first. The current week can be incomplete. */
export function recent(days: { date: string; count: number }[]): Activity {
  const until = days[days.length - 1].date;
  const shown = days.slice(-((WEEKS - 1) * 7 + new Date(until).getUTCDay() + 1));
  // The busy days are split into four equal groups. Measured against the busiest day instead, one
  // very long day would leave all the others looking the same.
  const busy = shown.flatMap(({ count }) => count || []).sort((a, b) => a - b);
  const steps = [0.25, 0.5, 0.75].map((part) => busy[Math.floor(busy.length * part)]);
  const level = (count: number) => (count ? 1 + steps.filter((step) => count > step).length : 0);
  return {
    until,
    total: shown.reduce((sum, day) => sum + day.count, 0),
    levels: shown.map((day) => level(day.count)).join(""),
  };
}

let asked: Promise<Activity> | undefined;
/** Today's numbers, or the ones saved in the repository when they can't be had. */
export const loadActivity = () =>
  (asked ??= fetch("/activity", { signal: AbortSignal.timeout(4000) })
    .then((res) => (res.ok ? res.json() : saved))
    .catch(() => saved));

/** The weeks from left to right, each with its days and, where a month starts, its name. */
export function toWeeks({ until, levels }: Activity, lang: string) {
  const first = new Date(until).getTime() - (levels.length - 1) * DAY;
  const name = new Intl.DateTimeFormat(lang, { month: "short", timeZone: "UTC" });
  const months = Array.from({ length: WEEKS }, (_, w) => name.format(first + w * 7 * DAY));
  const starts = months.map((month, w) => month !== months[w - 1]);
  return months.map((month, w) => ({
    days: levels.slice(w * 7, w * 7 + 7),
    // The first month may only have a week left. Its name would run into the next one.
    month: starts[w] && !starts[w + 1] ? month : "",
  }));
}

/** On how many of the days there was something, and the most of those in a row. */
export const rhythm = (levels: string) => {
  const runs = levels.split("0").map((run) => run.length);
  return { all: levels.length, active: runs.reduce((a, b) => a + b, 0), longest: Math.max(...runs) };
};

export const isFresh = ({ until }: Activity) => Date.now() - new Date(until).getTime() < 3 * DAY;

"use client";

import { useEffect, useState } from "react";
import { isFresh, loadActivity, toWeeks, WEEKS, type Activity } from "@/lib/activity";
import { afterBoot } from "@/lib/timeline";
import { useOS } from "./os-provider";

const STEP = 17.4; // from one square to the next
const MONTHS = 16; // the height of their names

/** The activity on GitHub, once it is there, and how to say its total and which weeks it covers. */
export function useActivity() {
  const { t, lang } = useOS();
  const [activity, setActivity] = useState<Activity | null>(null);
  useEffect(() => {
    let current = true;
    const cancel = afterBoot(1, () => loadActivity().then((loaded) => current && setActivity(loaded)));
    return () => {
      current = false;
      cancel();
    };
  }, []);
  if (!activity) return null;
  const { weeks, until } = t.replies.activity;
  const last = new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(activity.until));
  return {
    ...activity,
    total: activity.total.toLocaleString(lang),
    when: isFresh(activity) ? weeks : `${until} ${last}`,
  };
}

/** A square a day and a column a week, the way the profile shows it. The colours are `--day-0` to `--day-4`. */
export function ActivityGraph({
  activity,
  months = true,
  className = "",
}: {
  activity: Pick<Activity, "until" | "levels"> | null;
  months?: boolean;
  className?: string;
}) {
  const { lang } = useOS();
  const top = months ? 0 : MONTHS;
  return (
    <svg viewBox={`0 ${top} ${WEEKS * STEP - 3} ${MONTHS - top + 7 * STEP - 3}`} className={`days ${className}`} aria-hidden>
      {activity &&
        toWeeks({ ...activity, total: 0 }, lang).map(({ days, month }, w) => (
          <g key={w} className={months ? "week" : undefined} style={{ "--w": w } as React.CSSProperties}>
            {months && (
              <text x={w * STEP} y="9" fontSize="10.5" fill="currentColor">
                {month}
              </text>
            )}
            {[...days].map((level, d) => (
              <rect key={d} x={w * STEP} y={MONTHS + d * STEP} width="14.4" height="14.4" rx="3.2" fill={`var(--day-${level})`} />
            ))}
          </g>
        ))}
    </svg>
  );
}

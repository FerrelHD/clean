/** The phone the page turns into, drawn at this size and scaled to fit the screen. */
export const PHONE = { w: 352, h: 741, rim: 9, icon: 62 };

/** What flies out of the headline into the first row of apps, in this order. */
export const flown = ["photo", "web", "phone", "game"] as const;
export type Flown = (typeof flown)[number];

export const PAD = 17; // between the screen's edge and its icons
export const ROW = 232; // top of the first row, from the top of the phone
const GAP = (PHONE.w - (PHONE.rim + PAD) * 2 - PHONE.icon * 4) / 3;

/** Where the phone stands on a stage of this size. `u` is how much it is scaled. */
export function phoneBox(W: number, H: number) {
  const u = Math.min(H * 0.95, 900, (W * 0.88 * PHONE.h) / PHONE.w) / PHONE.h;
  const [w, h] = [PHONE.w * u, PHONE.h * u];
  return { x: (W - w) / 2, y: (H - h) / 2, w, h, u };
}

/** The middle of an app of the first row on the stage, and the middle of the name below it. */
export function appSpot(box: ReturnType<typeof phoneBox>, app: Flown) {
  const left = PHONE.rim + PAD + flown.indexOf(app) * (PHONE.icon + GAP);
  return {
    x: box.x + (left + PHONE.icon / 2) * box.u,
    y: box.y + (ROW + PHONE.icon / 2) * box.u,
    label: box.y + (ROW + PHONE.icon + 12) * box.u,
    size: PHONE.icon * box.u,
  };
}

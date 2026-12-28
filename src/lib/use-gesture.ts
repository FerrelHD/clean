import { useEffect, useRef } from "react";
import { bootLeft } from "@/lib/timeline";

const PAUSE = 240; // ms without wheel events before the next one counts as a new gesture
const REST = 500; // ms to stay on a screen before the next gesture may leave it
const downKeys = [" ", "ArrowDown", "PageDown", "End"];
const upKeys = ["ArrowUp", "PageUp"];

/**
 * Turns one scroll, swipe or key press into one step: 1 is onwards, -1 is back.
 * With `hold` the page can't scroll at all. Without it only steps back are caught, and only
 * for a gesture that starts at the top, so scrolling up to the hero never overshoots it.
 */
export function useGesture({
  active,
  hold,
  onStep,
}: {
  active: boolean;
  hold: boolean;
  onStep: (direction: 1 | -1) => void;
}) {
  const step = useRef(onStep);
  useEffect(() => {
    step.current = onStep;
  }, [onStep]);
  const held = useRef(false);

  useEffect(() => {
    if (!active) return;
    const since = performance.now();
    let last = since;
    let spent = true; // whatever is still rolling from before doesn't count
    let from: number | null = null;
    // The gesture that brought the hero back must not go on to scroll the page.
    let rest = held.current && !hold;
    held.current = hold;
    const go = (direction: 1 | -1) => {
      if (bootLeft() || performance.now() - since < REST) return;
      step.current(direction);
    };
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // zooming
      if (e.timeStamp - last > PAUSE) spent = rest = false;
      last = e.timeStamp;
      if (hold || rest || (e.deltaY < 0 && !spent)) e.preventDefault();
      if (spent || Math.abs(e.deltaY) < 4 || (!hold && e.deltaY > 0)) return;
      spent = true;
      go(e.deltaY > 0 ? 1 : -1);
    };
    const start = (e: TouchEvent) => {
      const dragged = (e.target as Element).closest?.("[data-fly=sticker], input");
      rest = false;
      from = e.touches.length > 1 || dragged ? null : e.touches[0].clientY;
    };
    const swipe = (e: TouchEvent) => {
      if (e.touches.length > 1) return;
      if ((hold || rest) && e.cancelable) e.preventDefault();
      if (from === null) return;
      const moved = e.touches[0].clientY - from;
      if (moved > 0 && e.cancelable) e.preventDefault();
      if (Math.abs(moved) < (hold ? 24 : 60) || (!hold && moved < 0)) return;
      from = null;
      go(moved < 0 ? 1 : -1);
    };
    const key = (e: KeyboardEvent) => {
      const at = e.target as Element;
      if (at.closest?.("input, textarea") || (e.key === " " && at.closest?.("button, a"))) return;
      const direction = downKeys.includes(e.key) ? 1 : upKeys.includes(e.key) ? -1 : 0;
      if (!direction || (!hold && direction > 0)) return;
      e.preventDefault();
      if (!e.repeat) go(direction);
    };
    const live = { passive: false, capture: true }; // ahead of the smooth scrolling, which then leaves it alone
    window.addEventListener("wheel", wheel, live);
    window.addEventListener("touchstart", start);
    window.addEventListener("touchmove", swipe, live);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("wheel", wheel, live);
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", swipe, live);
      window.removeEventListener("keydown", key);
    };
  }, [active, hold]);
}

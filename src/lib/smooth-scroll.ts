import Lenis from "lenis";
import { cancelFrame, frame, type FrameData } from "motion/react";

let lenis: Lenis | null = null;

/**
 * After a reload the browser puts the page back where it was, but only once everything has loaded.
 * It leaves visitors alone who scrolled in the meantime, except that it doesn't see our own
 * scrolling as theirs. So from the first move until then, it is told to keep out of it.
 */
export function keepPlace() {
  if (document.readyState === "complete") return;
  let timer = 0;
  const hold = () => {
    history.scrollRestoration = "manual";
  };
  const release = () => {
    window.removeEventListener("scroll", hold);
    history.scrollRestoration = "auto";
  };
  const loaded = () => {
    timer = window.setTimeout(release, 500); // it moves the page just after this event
  };
  window.addEventListener("scroll", hold, { once: true });
  window.addEventListener("load", loaded);
  window.addEventListener("pagehide", release);
  return () => {
    clearTimeout(timer);
    window.removeEventListener("load", loaded);
    window.removeEventListener("pagehide", release);
    release();
  };
}

/** Glides the page after the wheel. Touch keeps its own momentum, and so do lists inside the page. */
export function startSmoothScroll() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const scroller = new Lenis({
    allowNestedScroll: true,
    // The lock screen, the chat and the way back to them take the wheel for themselves.
    virtualScroll: ({ event }) => !event.defaultPrevented,
  });
  lenis = scroller;
  // On the same clock as every animation, so nothing trails a frame behind the scroll.
  const tick = ({ timestamp }: FrameData) => scroller.raf(timestamp);
  frame.update(tick, true);
  return () => {
    cancelFrame(tick);
    scroller.destroy();
    lenis = null;
  };
}

/**
 * Holds the page still, going back to `top` if a swipe went past it, until the returned function
 * is called, or for 2 seconds at most. Our own scrolling, to a place from the menu, goes on.
 */
export function holdPage(top: number) {
  if (lenis?.isScrolling === "smooth") return () => {};
  const { style } = document.documentElement;
  style.overflow = "hidden"; // ends the momentum of the swipe
  if (scrollY > top) window.scrollTo({ top, behavior: "instant" });
  const letGo = () => {
    clearTimeout(timer);
    style.overflow = "";
  };
  const timer = setTimeout(letGo, 2000);
  return letGo;
}

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

export function scrollPage(top: number, smooth: boolean) {
  if (!lenis) window.scrollTo({ top, behavior: "instant" });
  else if (smooth) lenis.scrollTo(top, { duration: 1, easing: ease, force: true });
  else lenis.scrollTo(top, { immediate: true, force: true });
}

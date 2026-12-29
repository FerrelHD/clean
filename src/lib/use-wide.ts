import { useSyncExternalStore } from "react";

const query = "(min-width: 1024px)";

/** On large screens the desktop fits the screen. On small ones it scrolls. */
const isWide = () => window.matchMedia(query).matches;

const watch = (cb: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener("change", cb);
  return () => media.removeEventListener("change", cb);
};

export const useWide = () => useSyncExternalStore(watch, isWide, () => false);

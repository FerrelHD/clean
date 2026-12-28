import { useSyncExternalStore } from "react";

const query = "(min-width: 1024px)";

/** Large screens pin the desktop and the closing chat in place. Small ones let them scroll. */
export const isWide = () => window.matchMedia(query).matches;

const watch = (cb: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener("change", cb);
  return () => media.removeEventListener("change", cb);
};

export const useWide = () => useSyncExternalStore(watch, isWide, () => false);

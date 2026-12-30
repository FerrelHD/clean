import { useSyncExternalStore } from "react";
import { isWide, wideQuery } from "./is-wide";

const watch = (cb: () => void) => {
  const media = window.matchMedia(wideQuery);
  media.addEventListener("change", cb);
  return () => media.removeEventListener("change", cb);
};

/** The same as `isWide`, for components. While rendering on the server it says no. */
export const useWide = () => useSyncExternalStore(watch, isWide, () => false);

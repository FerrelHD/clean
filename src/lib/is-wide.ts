export const wideQuery = "(min-width: 1024px)";

/** On large screens the desktop fits the screen. On small ones it scrolls. */
export const isWide = () => window.matchMedia(wideQuery).matches;

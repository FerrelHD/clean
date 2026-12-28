"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { dict, type Dict, type Lang } from "@/lib/i18n";
import * as player from "@/lib/music";
import { beatSize, scenes } from "@/lib/timeline";
import { isWide } from "@/lib/use-wide";

export type AppId = "work" | "notes" | "music" | "terminal" | "photos";
export type Place = "top" | "about" | "work" | "chat";
/**
 * The lock screen and chat play once a day, before the page can scroll. "recall" is the chat
 * again, after scrolling back up from the hero.
 */
export type Phase = "lock" | "chat" | "recall" | "hero";
/** What the page has shrunk into after pressing a key in the headline. */
export type Device = "web" | "mac" | "game";

type OS = {
  lang: Lang;
  t: Dict;
  dark: boolean;
  toggleDark: () => void;
  app: AppId;
  openApp: (app: AppId) => void;
  goTo: (place: Place, smooth?: boolean) => void;
  atHome: boolean;
  phase: Phase;
  setPhase: (phase: Phase) => void;
  device: Device | null;
  setDevice: (device: Device | null) => void;
  music: {
    index: number;
    playing: boolean;
    toggle: () => void;
    skip: (by: number) => void;
    select: (index: number) => void;
    elapsed: () => number;
    length: () => number | null;
    seek: (to: number) => void;
  };
};

const Context = createContext<OS | null>(null);

export function useOS() {
  const os = useContext(Context);
  if (!os) throw new Error("useOS must be used inside <OSProvider>");
  return os;
}

// The theme lives on <html>, set before the first paint by the script in the layout.
const themeEvent = "themechange";
const readDark = () => document.documentElement.classList.contains("dark");
const watchTheme = (cb: () => void) => {
  window.addEventListener(themeEvent, cb);
  return () => window.removeEventListener(themeEvent, cb);
};

const watchClock = (cb: () => void) => {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
};
const minute = () => Math.floor(Date.now() / 60000) * 60000;

/** The current time to the minute, or null while rendering on the server. */
export const useNow = () => useSyncExternalStore(watchClock, minute, () => null);

// The layout's script reads the same key, to hide the lock screen before the first paint.
let seen: boolean | undefined;
const readSeen = () => {
  try {
    seen ??= localStorage.getItem("unlocked") === new Date().toDateString();
  } catch {
    seen = false;
  }
  return seen;
};
const markSeen = () => {
  if (seen) return;
  seen = true;
  try {
    localStorage.setItem("unlocked", new Date().toDateString());
  } catch {
    // Private mode: the lock screen just shows again next time.
  }
};
const never = () => () => {};

const matches = (query: string) => window.matchMedia(query).matches;

export function scrollToPlace(place: Place, smooth: boolean) {
  const topOf = (id: string) =>
    (document.getElementById(id)?.getBoundingClientRect().top ?? 0) + window.scrollY;
  let top = 0;
  if (place === "chat" && !isWide()) top = topOf("chat");
  else if (place === "work" && !isWide()) top = topOf("desk");
  else if (place !== "top") top = scenes[place] * beatSize();
  const calm = matches("(prefers-reduced-motion: reduce)");
  window.scrollTo({ top, behavior: smooth && !calm ? "smooth" : "instant" });
}

export function OSProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const router = useRouter();
  const home = `/${lang}`;
  const atHome = usePathname() === home;
  const dark = useSyncExternalStore(watchTheme, readDark, () => false);
  const [app, setApp] = useState<AppId>("work");

  const [device, setDevice] = useState<Device | null>(null);
  const [chosen, choose] = useState<Phase | null>(() => (atHome ? null : "hero"));
  const unlocked = useSyncExternalStore(never, readSeen, () => false);
  const phase = chosen ?? (unlocked ? "hero" : "lock");
  const setPhase = useCallback((next: Phase) => {
    if (next !== "lock") markSeen();
    // The class hides the lock screen before the first paint. Now it has to come back.
    else document.documentElement.classList.remove("unlocked");
    choose(next);
  }, []);

  // Switching language replaces <html>, which drops the class the inline script added.
  useLayoutEffect(() => {
    try {
      if (localStorage.getItem("theme") !== "dark" || readDark()) return;
      document.documentElement.classList.add("dark");
      window.dispatchEvent(new Event(themeEvent));
    } catch {
      // Storage is blocked: stay on the light theme.
    }
  }, []);

  const toggleDark = useCallback(() => {
    const next = !readDark();
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      // Private mode: the choice just isn't remembered.
    }
    window.dispatchEvent(new Event(themeEvent));
  }, []);

  const goTo = useCallback(
    (place: Place, smooth = true) => {
      setApp("work");
      setPhase("hero");
      setDevice(null);
      if (!atHome) router.push(home, { scroll: false });
      scrollToPlace(place, smooth);
    },
    [atHome, home, router, setPhase],
  );

  const openApp = useCallback(
    (next: AppId) => {
      if (!atHome) goTo("work", false);
      setApp(next);
    },
    [atHome, goTo],
  );

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const start = useCallback(function start(i: number, from: number) {
    setIndex(i);
    setPlaying(true);
    const next = () => start((i + 1) % player.tracks.length, 0);
    player.play(player.tracks[i], from, next, () => setPlaying(false));
  }, []);
  const pause = useCallback(() => {
    player.stop();
    setPlaying(false);
  }, []);
  useEffect(() => () => player.stop(), []);

  const music = useMemo<OS["music"]>(
    () => ({
      index,
      playing,
      toggle: () => (playing ? pause() : start(index, player.elapsed())),
      skip: (by) => start((index + by + player.tracks.length) % player.tracks.length, 0),
      select: (i) => {
        if (i === index && playing) pause();
        else start(i, i === index ? player.elapsed() : 0);
      },
      elapsed: player.elapsed,
      length: player.length,
      seek: player.seek,
    }),
    [index, playing, pause, start],
  );

  const value = useMemo(
    () => ({ lang, t: dict[lang], dark, toggleDark, app, openApp, goTo, atHome, phase, setPhase, device, setDevice, music }),
    [lang, dark, toggleDark, app, openApp, goTo, atHome, phase, setPhase, device, music],
  );
  return <Context value={value}>{children}</Context>;
}

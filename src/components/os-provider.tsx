"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { dict, type Dict, type Lang } from "@/lib/i18n";
import * as synth from "@/lib/synth";
import { beatSize, scenes } from "@/lib/timeline";

export type AppId = "work" | "notes" | "music" | "terminal" | "photos";
export type Place = "top" | "message" | "about" | "work" | "chat";

type OS = {
  lang: Lang;
  t: Dict;
  dark: boolean;
  toggleDark: () => void;
  app: AppId;
  openApp: (app: AppId) => void;
  goTo: (place: Place, smooth?: boolean) => void;
  music: {
    index: number;
    playing: boolean;
    toggle: () => void;
    skip: (by: number) => void;
    select: (index: number) => void;
    elapsed: () => number;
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

const matches = (query: string) => window.matchMedia(query).matches;

export function scrollToPlace(place: Place, smooth: boolean) {
  const topOf = (id: string) =>
    (document.getElementById(id)?.getBoundingClientRect().top ?? 0) + window.scrollY;
  let top = 0;
  if (place === "chat") top = topOf("chat");
  else if (place === "work" && !matches("(min-width: 1024px)")) top = topOf("desk");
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
      if (!atHome) router.push(home, { scroll: false });
      scrollToPlace(place, smooth);
    },
    [atHome, home, router],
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
  const clock = useRef<() => number>(() => 0);
  const start = useCallback(function start(i: number, from: number) {
    setIndex(i);
    setPlaying(true);
    clock.current = synth.play(synth.tracks[i], from, () => start((i + 1) % synth.tracks.length, 0));
  }, []);
  const pause = useCallback(() => {
    const at = clock.current();
    clock.current = () => at;
    synth.stop();
    setPlaying(false);
  }, []);
  useEffect(() => synth.stop, []);

  const music = useMemo<OS["music"]>(
    () => ({
      index,
      playing,
      toggle: () => (playing ? pause() : start(index, clock.current())),
      skip: (by) => start((index + by + synth.tracks.length) % synth.tracks.length, 0),
      select: (i) => {
        if (i === index && playing) pause();
        else start(i, i === index ? clock.current() : 0);
      },
      elapsed: () => clock.current(),
    }),
    [index, playing, pause, start],
  );

  const value = useMemo(
    () => ({ lang, t: dict[lang], dark, toggleDark, app, openApp, goTo, music }),
    [lang, dark, toggleDark, app, openApp, goTo, music],
  );
  return <Context value={value}>{children}</Context>;
}

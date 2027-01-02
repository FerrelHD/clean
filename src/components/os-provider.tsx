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
import type { LogoId } from "@/data/logos";
import { dict, type Dict, type Lang } from "@/lib/i18n";
import * as player from "@/lib/music";
import { keepPlace, scrollPage, startSmoothScroll } from "@/lib/smooth-scroll";
import { beatSize, scenes, scrollAt } from "@/lib/timeline";

export type AppId = "work" | "chat" | "notes" | "music" | "terminal" | "photos" | "maps" | "experience" | "github" | "stack";
export type Place = "top" | "about" | "work" | "chat";
/**
 * Every visit starts with the lock screen and the chat, before the page can scroll. "recall" is
 * the chat again, after scrolling back up from the hero.
 */
export type Phase = "lock" | "chat" | "recall" | "hero";
/** What the page has shrunk into after pressing a key in the headline. */
export type Device = "web" | "phone" | "game";

type OS = {
  lang: Lang;
  t: Dict;
  dark: boolean;
  toggleDark: () => void;
  /** The window in front, or null when all of them are minimized. */
  app: AppId | null;
  /** Every window that is running, from back to front. The Work folder always is. */
  open: AppId[];
  minimized: AppId[];
  openApp: (app: AppId) => void;
  minimizeApp: (app: AppId) => void;
  closeApp: () => void;
  resetWindows: () => void;
  goTo: (place: Place, smooth?: boolean) => void;
  /** The technology the Work folder is narrowed down to, picked in the Stack window. */
  tech: LogoId | null;
  setTech: (tech: LogoId | null) => void;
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
    volume: number;
    setVolume: (v: number) => void;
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

// Every visit opens on the lock screen. Only a reload further down goes back to its place, and then
// the layout's script has hidden the lock screen before the first paint. Kept out here, because
// switching language starts the components over.
let seen: boolean | undefined;
const readSeen = () => (seen ??= document.documentElement.classList.contains("unlocked"));
/** Tells that script, should this page be reloaded, whether it was left further down. */
const rememberDeep = () => {
  const leave = () => {
    try {
      sessionStorage.setItem("deep", scrollY > beatSize() * 0.02 ? "1" : "");
    } catch {
      // Storage is blocked: a reload further down just shows the lock screen lifting.
    }
  };
  window.addEventListener("pagehide", leave);
  return () => window.removeEventListener("pagehide", leave);
};
const never = () => () => {};

export function scrollToPlace(place: Place, smooth: boolean) {
  scrollPage(place === "top" ? 0 : scrollAt(scenes[place]), smooth);
}

type Windows = { open: AppId[]; minimized: AppId[] };
const onlyWork: Windows = { open: ["work"], minimized: [] };
const frontOf = ({ open, minimized }: Windows) => open.findLast((id) => !minimized.includes(id)) ?? null;

export function OSProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const router = useRouter();
  const home = `/${lang}`;
  const atHome = usePathname() === home;
  const dark = useSyncExternalStore(watchTheme, readDark, () => false);
  const [win, setWin] = useState(onlyWork);
  const app = frontOf(win);
  const [tech, setTech] = useState<LogoId | null>(null);

  const [device, setDevice] = useState<Device | null>(null);
  const [chosen, choose] = useState<Phase | null>(() => (atHome ? null : "hero"));
  const unlocked = useSyncExternalStore(never, readSeen, () => false);
  const phase = chosen ?? (unlocked ? "hero" : "lock");
  const setPhase = useCallback((next: Phase) => {
    seen = next !== "lock";
    // The class hides the lock screen before the first paint. Now it has to come back.
    if (!seen) document.documentElement.classList.remove("unlocked");
    choose(next);
  }, []);

  useEffect(keepPlace, []);
  useEffect(rememberDeep, []);
  useEffect(startSmoothScroll, []);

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
      setWin(onlyWork);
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
      setWin((s) => ({
        open: [...s.open.filter((id) => id !== next), next],
        minimized: s.minimized.filter((id) => id !== next),
      }));
    },
    [atHome, goTo],
  );

  const minimizeApp = useCallback((id: AppId) => {
    setWin((s) => (s.minimized.includes(id) ? s : { ...s, minimized: [...s.minimized, id] }));
  }, []);

  const closeApp = useCallback(() => {
    setWin((s) => {
      const front = frontOf(s);
      return !front || front === "work" ? s : { ...s, open: s.open.filter((id) => id !== front) };
    });
  }, []);

  const resetWindows = useCallback(() => setWin(onlyWork), []);

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolumeState] = useState(0.7);
  const setVolume = useCallback((v: number) => {
    const next = Math.min(1, Math.max(0, v));
    player.setVolume(next);
    setVolumeState(next);
  }, []);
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
      volume,
      setVolume,
    }),
    [index, playing, pause, start, volume, setVolume],
  );

  const value = useMemo(
    () => ({
      lang,
      t: dict[lang],
      dark,
      toggleDark,
      app,
      open: win.open,
      minimized: win.minimized,
      openApp,
      minimizeApp,
      closeApp,
      resetWindows,
      goTo,
      tech,
      setTech,
      atHome,
      phase,
      setPhase,
      device,
      setDevice,
      music,
    }),
    [lang, dark, toggleDark, app, win, openApp, minimizeApp, closeApp, resetWindows, goTo, tech, atHome, phase, setPhase, device, music],
  );
  return <Context value={value}>{children}</Context>;
}

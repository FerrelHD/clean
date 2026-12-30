import Image from "next/image";
import { useId } from "react";
import { logos, type LogoId } from "@/data/logos";

/** A rounded app tile with a brand mark on it. */
export function LogoTile({ id, className = "" }: { id: LogoId; className?: string }) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-[24%] text-white ${className}`}
      style={{ background: logos[id].color }}
    >
      <svg viewBox="0 0 24 24" className="size-[58%]" fill="currentColor" aria-hidden>
        <path d={logos[id].path} />
      </svg>
    </span>
  );
}

/** Marks of the places to find me at, 24 by 24. */
export const brands = {
  github:
    "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
  linkedin:
    "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
};

export type AppIconId = "work" | "chat" | "notes" | "music" | "terminal" | "photos" | "notchflow" | "leclerc";

const appIconSrc: Record<Exclude<AppIconId, "leclerc">, string> = {
  work: "/icons/finder.webp",
  chat: "/icons/messages.webp",
  notes: "/icons/notes.webp",
  music: "/icons/music.webp",
  terminal: "/icons/terminal.webp",
  photos: "/icons/photos.webp",
  notchflow: "/icons/notchflow.webp",
};

/** Drawn, not typed: every font puts the digits somewhere else. With the line below, they are centred on 32, 32. */
const sixteen =
  "M18.72 20.6L24.39 17.27H29.77L24.33 39.1H19.16L23.44 21.71L17.61 25.16ZM46.33 23.54H41.22C41.39 22.21 40.27 21.38 38.77 21.38C36.55 21.38 34.33 23.77 33.16 27.82C34.77 25.77 37.16 24.71 39.66 24.71C42.89 24.71 44.77 26.99 44.77 29.71C44.77 34.88 40.05 39.38 34.33 39.38C29.89 39.38 27.27 36.66 27.27 32.66C27.27 25.16 32.72 16.99 39.94 16.99C44.11 16.99 46.61 19.38 46.33 23.54ZM36.89 28.32C38.55 28.32 39.61 29.32 39.61 30.88C39.61 33.32 37.55 35.38 35.16 35.38C33.5 35.38 32.5 34.38 32.5 32.82C32.5 30.38 34.55 28.32 36.89 28.32Z";

export function AppIcon({ id, className }: { id: AppIconId; className?: string }) {
  const uid = useId();
  if (id !== "leclerc") {
    return (
      <Image
        src={appIconSrc[id]}
        alt=""
        width={256}
        height={256}
        sizes="80px"
        loading="eager"
        draggable={false}
        aria-hidden
        className={className}
      />
    );
  }

  const bg = `${uid}-bg`;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id={bg} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#ff3222" />
          <stop offset="1" stopColor="#be0810" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="13.5" fill={`url(#${bg})`} />
      <path d={sixteen} transform="translate(0 1.5)" fillRule="evenodd" fill="#6b0005" opacity=".32" />
      <path d={sixteen} fillRule="evenodd" fill="#fff" />
      <rect x="20" y="44.6" width="24" height="2.4" rx="1.2" fill="#ffd60a" />
      <rect
        x="4.5"
        y="4.5"
        width="55"
        height="55"
        rx="13"
        fill="none"
        stroke="#fff"
        strokeOpacity=".28"
        strokeWidth="1"
      />
    </svg>
  );
}

export function TrafficLights({
  onClose,
  label,
  onMinimize,
  minimizeLabel,
  onZoom,
  zoomLabel,
  zoomed,
}: {
  onClose?: () => void;
  label?: string;
  onMinimize?: () => void;
  minimizeLabel?: string;
  onZoom?: () => void;
  zoomLabel?: string;
  zoomed?: boolean;
}) {
  // Each can be pressed as far as halfway to the next one, and well above and below.
  const dot = "relative block size-3 rounded-full shadow-[inset_0_0_0_.5px_rgb(0_0_0/.2)] after:absolute after:-inset-x-1 after:-inset-y-3.5";
  const lights = [
    { color: "bg-[#ff5f57] after:-left-3.5", act: onClose, label, sign: "M4 4l4 4M8 4l-4 4" },
    { color: "bg-[#febc2e]", act: onMinimize, label: minimizeLabel, sign: "M3.5 6h5" },
    {
      color: "bg-[#28c840] after:-right-3.5",
      act: onZoom,
      label: zoomLabel,
      sign: zoomed ? "M9 5.2H6.8V3M3 6.8h2.2V9" : "M6.2 3.3h2.5v2.5M5.8 8.7H3.3V6.2",
    },
  ];
  return (
    <div className="group/lights flex items-center gap-2">
      {lights.map(({ color, act, label, sign }) =>
        act ? (
          <button key={color} type="button" onClick={act} aria-label={label} className={`${dot} ${color} active:brightness-85`}>
            {/* Drawn, not typed: a character sits wherever its font puts it. */}
            <svg
              viewBox="0 0 12 12"
              aria-hidden
              className="absolute inset-0 size-full fill-none stroke-black/60 stroke-[1.3] opacity-0 transition-opacity group-focus-within/lights:opacity-100 group-hover/lights:opacity-100"
            >
              <path d={sign} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ) : (
          <span key={color} className={`${dot} ${color}`} />
        ),
      )}
    </div>
  );
}

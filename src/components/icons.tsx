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
}: {
  onClose?: () => void;
  label?: string;
  onMinimize?: () => void;
  minimizeLabel?: string;
}) {
  const dot = "relative block size-3 rounded-full shadow-[inset_0_0_0_.5px_rgb(0_0_0/.2)]";
  const interactive = Boolean(onClose || onMinimize);
  // Drawn, not typed: a character sits wherever its font puts it.
  const sign = (d: string, show = interactive) =>
    show && (
      <svg
        viewBox="0 0 12 12"
        aria-hidden
        className="absolute inset-0 size-full stroke-black/60 stroke-[1.3] opacity-0 transition-opacity group-focus-within/lights:opacity-100 group-hover/lights:opacity-100"
      >
        <path d={d} strokeLinecap="round" />
      </svg>
    );
  return (
    <div className="group/lights flex items-center gap-2">
      {onClose ? (
        <button type="button" onClick={onClose} aria-label={label} className={`${dot} bg-[#ff5f57] after:absolute after:-inset-3.5`}>
          {sign("M4 4l4 4M8 4l-4 4", true)}
        </button>
      ) : (
        <span className={`${dot} bg-[#ff5f57]`} />
      )}
      {onMinimize ? (
        <button
          type="button"
          onClick={onMinimize}
          aria-label={minimizeLabel}
          className={`${dot} bg-[#febc2e] after:absolute after:-inset-3.5`}
        >
          {sign("M3.5 6h5", true)}
        </button>
      ) : (
        <span className={`${dot} bg-[#febc2e]`}>{sign("M3.5 6h5", Boolean(onClose))}</span>
      )}
      <span className={`${dot} bg-[#28c840]`}>{sign("M6 3.5v5M3.5 6h5", Boolean(onClose))}</span>
    </div>
  );
}

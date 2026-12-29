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

export type AppIconId = "work" | "chat" | "notes" | "music" | "terminal" | "photos" | "leclerc";

const petals = ["#ff9f0a", "#ffd60a", "#8fd14f", "#34c7a5", "#3f9bff", "#7d6bff", "#d45bd0", "#ff4f5e"];

const tiles: Partial<Record<AppIconId, [string, string]>> = {
  chat: ["#6be675", "#17b52f"],
  notes: ["#ffffff", "#f1f0ec"],
  music: ["#ff6d85", "#f2203e"],
  terminal: ["#3a3a3d", "#161618"],
  photos: ["#ffffff", "#f0f0f3"],
  work: ["#8fd3fb", "#5fb9f3"],
  leclerc: ["#ff3b2f", "#c40d12"],
};

export function AppIcon({ id, className }: { id: AppIconId; className?: string }) {
  const g = useId();
  const tile = tiles[id];
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      {tile && (
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={tile[0]} />
          <stop offset="1" stopColor={tile[1]} />
        </linearGradient>
      )}
      {tile && id !== "work" && (
        <rect x="4" y="4" width="56" height="56" rx="14" fill={`url(#${g})`} />
      )}
      {id === "work" && (
        <>
          <path d="M4 17a5 5 0 0 1 5-5h14l6 6h26a5 5 0 0 1 5 5v8H4z" fill="#3b9fe0" />
          <rect x="4" y="22" width="56" height="32" rx="5" fill={`url(#${g})`} />
        </>
      )}
      {id === "chat" && (
        <path
          d="M32 17c-10.500 0-18 6.300-18 14.300 0 4.800 2.700 8.800 7 11.400-.3 2-1.400 3.900-3.200 5.500 3.600-.2 6.600-1.400 8.900-3.200 1.700.4 3.500.6 5.300.6 10.500 0 18-6.300 18-14.300S42.500 17 32 17z"
          fill="#fff"
        />
      )}
      {id === "notes" && (
        <>
          <path d="M4 18a14 14 0 0 1 14-14h28a14 14 0 0 1 14 14v3H4z" fill="#ffcf24" />
          <path d="M14 32h36M14 41h36M14 50h22" stroke="#c9c7c0" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {id === "music" && (
        <>
          <path d="M26 44V22l18-4v21" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
          <ellipse cx="21.5" cy="44.5" rx="5.5" ry="4.5" fill="#fff" />
          <ellipse cx="39.5" cy="40" rx="5.5" ry="4.5" fill="#fff" />
        </>
      )}
      {id === "terminal" && (
        <path
          d="m15 20 8 7-8 7M27 35h11"
          fill="none"
          stroke="#fff"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {id === "photos" &&
        petals.map((c, i) => (
          <rect
            key={c}
            x="26.5"
            y="12"
            width="11"
            height="19"
            rx="5.5"
            fill={c}
            opacity=".86"
            transform={`rotate(${i * 45} 32 32)`}
          />
        ))}
      {id === "leclerc" && (
        <text x="31" y="43" textAnchor="middle" fontSize="31" fontWeight="800" fontStyle="italic" letterSpacing="-2" fill="#fff">
          16
        </text>
      )}
    </svg>
  );
}

export function TrafficLights({ onClose, label }: { onClose?: () => void; label?: string }) {
  const dot = "relative block size-3 rounded-full shadow-[inset_0_0_0_.5px_rgb(0_0_0/.2)]";
  // Drawn, not typed: a character sits wherever its font puts it.
  const sign = (d: string) =>
    onClose && (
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
          {sign("M4 4l4 4M8 4l-4 4")}
        </button>
      ) : (
        <span className={`${dot} bg-[#ff5f57]`} />
      )}
      <span className={`${dot} bg-[#febc2e]`}>{sign("M3.5 6h5")}</span>
      <span className={`${dot} bg-[#28c840]`}>{sign("M6 3.5v5M3.5 6h5")}</span>
    </div>
  );
}

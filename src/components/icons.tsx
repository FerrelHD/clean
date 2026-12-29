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

const petals = [
  "#ff9500",
  "#ffd60a",
  "#78d629",
  "#00c7be",
  "#0a84ff",
  "#5e5ce6",
  "#bf5af2",
  "#ff2d55",
];

const tiles: Record<Exclude<AppIconId, "work">, [string, string]> = {
  chat: ["#6ef56d", "#18bf35"],
  notes: ["#ffffff", "#eceae4"],
  music: ["#fc5e76", "#fa233b"],
  terminal: ["#f3f4f7", "#999da8"],
  photos: ["#ffffff", "#f1f2f6"],
  leclerc: ["#ff3222", "#be0810"],
};

export function AppIcon({ id, className }: { id: AppIconId; className?: string }) {
  const uid = useId();
  const bg = `${uid}-bg`;
  const alt = `${uid}-alt`;
  const alt2 = `${uid}-alt2`;
  const clip = `${uid}-clip`;
  const tile = id === "work" ? null : tiles[id];

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        {tile && (
          <linearGradient id={bg} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={tile[0]} />
            <stop offset="1" stopColor={tile[1]} />
          </linearGradient>
        )}
        {id === "work" && (
          <>
            <linearGradient id={alt} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#4db6f7" />
              <stop offset="1" stopColor="#2382cf" />
            </linearGradient>
            <linearGradient id={bg} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#8ed9ff" />
              <stop offset=".75" stopColor="#65c4fb" />
              <stop offset="1" stopColor="#4bb1f2" />
            </linearGradient>
            <clipPath id={clip}>
              <rect x="4" y="19.5" width="56" height="35" rx="6.5" />
            </clipPath>
          </>
        )}
        {id === "chat" && (
          <radialGradient id={alt} cx="46%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="68%" stopColor="#f4fbf5" />
            <stop offset="100%" stopColor="#c5e2cc" />
          </radialGradient>
        )}
        {id === "notes" && (
          <>
            <linearGradient id={alt} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#ffe14d" />
              <stop offset=".8" stopColor="#f9c210" />
              <stop offset="1" stopColor="#eab005" />
            </linearGradient>
            <clipPath id={clip}>
              <rect x="4" y="4" width="56" height="56" rx="13.5" />
            </clipPath>
          </>
        )}
        {id === "terminal" && (
          <>
            <linearGradient id={alt} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#121214" />
              <stop offset="1" stopColor="#050507" />
            </linearGradient>
            <linearGradient id={alt2} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#2b2c30" />
              <stop offset="1" stopColor="#1c1d20" />
            </linearGradient>
          </>
        )}
      </defs>

      {tile && (
        <rect x="4" y="4" width="56" height="56" rx="13.5" fill={`url(#${bg})`} />
      )}

      {id === "work" && (
        <>
          <path
            d="M4 16.5A6 6 0 0 1 10 10.5h10.8a5.5 5.5 0 0 1 4 1.8l2.2 2.4a3.5 3.5 0 0 0 2.6 1.1H54a6 6 0 0 1 6 6V31H4z"
            fill={`url(#${alt})`}
          />
          <g clipPath={`url(#${clip})`}>
            <rect x="4" y="19.5" width="56" height="35" fill={`url(#${bg})`} />
            <rect x="4" y="19.5" width="56" height="1.2" fill="#fff" opacity=".55" />
            <rect x="4" y="48.5" width="56" height="1.1" fill="#186fb8" opacity=".18" />
            <rect x="4" y="49.6" width="56" height="1" fill="#fff" opacity=".32" />
            <rect x="4" y="52.5" width="56" height="2" fill="#186fb8" opacity=".16" />
          </g>
          <rect
            x="4.25"
            y="19.75"
            width="55.5"
            height="34.5"
            rx="6.25"
            fill="none"
            stroke="#000"
            strokeOpacity=".08"
            strokeWidth=".5"
          />
        </>
      )}

      {id === "chat" && (
        <>
          <path
            d="M32 18c-11.2 0-20.2 7-20.2 15.6 0 4.9 2.9 9.2 7.5 12-.4 2.4-1.6 4.5-3.7 6.1 4.1-.2 7.6-1.4 10.2-3.3 2 .4 4.1.7 6.2.7 11.2 0 20.2-7 20.2-15.6S43.2 18 32 18z"
            fill="#0a6d1a"
            opacity=".24"
          />
          <path
            d="M32 15.8c-11.2 0-20.2 7-20.2 15.6 0 4.9 2.9 9.2 7.5 12-.4 2.4-1.6 4.5-3.7 6.1 4.1-.2 7.6-1.4 10.2-3.3 2 .4 4.1.7 6.2.7 11.2 0 20.2-7 20.2-15.6S43.2 15.8 32 15.8z"
            fill={`url(#${alt})`}
          />
        </>
      )}

      {id === "notes" && (
        <g clipPath={`url(#${clip})`}>
          <rect x="4" y="4" width="56" height="15.5" fill={`url(#${alt})`} />
          <rect x="4" y="19.5" width="56" height="1.5" fill="#000" opacity=".09" />
          <line
            x1="6"
            y1="22.8"
            x2="58"
            y2="22.8"
            stroke="#c6c3ba"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray="0.1 3.1"
          />
          <line x1="4" y1="31.5" x2="60" y2="31.5" stroke="#dedcd5" strokeWidth="1.1" />
          <line x1="4" y1="41" x2="60" y2="41" stroke="#dedcd5" strokeWidth="1.1" />
          <line x1="4" y1="50.5" x2="60" y2="50.5" stroke="#dedcd5" strokeWidth="1.1" />
        </g>
      )}

      {id === "music" && (
        <>
          <g transform="translate(0 1.4)" fill="#8c081a" opacity=".24">
            <path d="M25.5 20 45 15.8a1.6 1.6 0 0 1 1.9 1.55v22.4h-3.8V24l-13.8 3v17h-3.8z" />
            <ellipse cx="22.2" cy="44.2" rx="5.9" ry="4.3" transform="rotate(-16 22.2 44.2)" />
            <ellipse cx="39.8" cy="40.3" rx="5.9" ry="4.3" transform="rotate(-16 39.8 40.3)" />
          </g>
          <g fill="#fff">
            <path d="M25.5 20 45 15.8a1.6 1.6 0 0 1 1.9 1.55v22.4h-3.8V24l-13.8 3v17h-3.8z" />
            <ellipse cx="22.2" cy="44.2" rx="5.9" ry="4.3" transform="rotate(-16 22.2 44.2)" />
            <ellipse cx="39.8" cy="40.3" rx="5.9" ry="4.3" transform="rotate(-16 39.8 40.3)" />
          </g>
        </>
      )}

      {id === "terminal" && (
        <>
          <rect x="6.8" y="6.8" width="50.4" height="50.4" rx="11" fill={`url(#${alt})`} />
          <rect x="9.6" y="9.6" width="44.8" height="44.8" rx="8.5" fill={`url(#${alt2})`} />
          <path
            d="m15 19.5 6 4.6-6 4.6M23.5 29.8h7.8"
            fill="none"
            stroke="#fff"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {id === "photos" &&
        petals.map((c, i) => (
          <rect
            key={c}
            x="26.2"
            y="8.2"
            width="11.6"
            height="21.8"
            rx="5.8"
            fill={c}
            opacity=".88"
            style={{ mixBlendMode: "multiply" }}
            transform={`rotate(${i * 45} 32 32)`}
          />
        ))}

      {id === "leclerc" && (
        <>
          <text
            x="31"
            y="43.5"
            textAnchor="middle"
            fontSize="30"
            fontWeight="800"
            fontStyle="italic"
            letterSpacing="-2"
            fill="#6b0005"
            opacity=".32"
          >
            16
          </text>
          <text
            x="31"
            y="42"
            textAnchor="middle"
            fontSize="30"
            fontWeight="800"
            fontStyle="italic"
            letterSpacing="-2"
            fill="#fff"
          >
            16
          </text>
          <rect x="20" y="47.5" width="24" height="2.4" rx="1.2" fill="#ffd60a" />
        </>
      )}

      {tile && (
        <rect
          x="4.5"
          y="4.5"
          width="55"
          height="55"
          rx="13"
          fill="none"
          stroke="#fff"
          strokeOpacity={id === "notes" || id === "photos" ? ".7" : ".28"}
          strokeWidth="1"
        />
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

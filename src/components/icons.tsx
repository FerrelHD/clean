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
  "#ffd000",
  "#7fd323",
  "#00c7be",
  "#0a84ff",
  "#5e5ce6",
  "#bf5af2",
  "#ff2d55",
];

const tiles: Record<Exclude<AppIconId, "work">, [string, string]> = {
  chat: ["#7cf76a", "#13ab2e"],
  notes: ["#ffffff", "#f4f3ee"],
  music: ["#fd657b", "#fa233b"],
  terminal: ["#f0f1f4", "#8e929c"],
  photos: ["#ffffff", "#f2f3f7"],
  leclerc: ["#ff3222", "#be0810"],
};

export function AppIcon({ id, className }: { id: AppIconId; className?: string }) {
  const uid = useId();
  const bg = `${uid}-bg`;
  const alt = `${uid}-alt`;
  const clip = `${uid}-clip`;
  const gloss = `${uid}-gloss`;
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
        <linearGradient id={gloss} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#fff" stopOpacity=".35" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {id === "work" && (
          <>
            <linearGradient id={bg} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#8ed7ff" />
              <stop offset=".55" stopColor="#52b2f3" />
              <stop offset="1" stopColor="#3597e4" />
            </linearGradient>
            <linearGradient id={alt} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#5ac0f9" />
              <stop offset="1" stopColor="#2a8bd5" />
            </linearGradient>
          </>
        )}
        {id === "notes" && (
          <>
            <linearGradient id={alt} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#ffd93d" />
              <stop offset="1" stopColor="#f2b506" />
            </linearGradient>
            <clipPath id={clip}>
              <rect x="4" y="4" width="56" height="56" rx="13.5" />
            </clipPath>
          </>
        )}
        {id === "terminal" && (
          <linearGradient id={alt} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#2d2e33" />
            <stop offset="1" stopColor="#121215" />
          </linearGradient>
        )}
      </defs>

      {tile && (
        <rect x="4" y="4" width="56" height="56" rx="13.5" fill={`url(#${bg})`} />
      )}

      {id === "work" && (
        <>
          <path
            d="M4 16.5A5.5 5.5 0 0 1 9.5 11h11.6a5 5 0 0 1 3.7 1.6l2.4 2.7a3 3 0 0 0 2.2 1h25.1A5.5 5.5 0 0 1 60 21.8V30H4z"
            fill={`url(#${alt})`}
          />
          <rect x="4" y="20.5" width="56" height="33.5" rx="5.5" fill={`url(#${bg})`} />
          <path d="M9.5 21.2h45" stroke="#fff" strokeOpacity=".55" strokeWidth="1" strokeLinecap="round" />
          <path d="M4.8 48.2h54.4" stroke="#1868ae" strokeOpacity=".22" strokeWidth="1" />
          <path d="M4.8 49.2h54.4" stroke="#fff" strokeOpacity=".35" strokeWidth="1" />
          <rect
            x="4.25"
            y="20.75"
            width="55.5"
            height="33"
            rx="5.25"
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
            d="M32 17.5c-10.7 0-19.3 6.7-19.3 15 0 4.7 2.8 8.9 7.2 11.7-.4 2.4-1.6 4.5-3.7 6.2 4-.2 7.4-1.5 9.9-3.4 1.9.4 3.9.6 5.9.6 10.7 0 19.3-6.7 19.3-15s-8.6-15.1-19.3-15.1z"
            fill="#0b6e1c"
            opacity=".22"
          />
          <path
            d="M32 16c-10.7 0-19.3 6.7-19.3 15 0 4.7 2.8 8.9 7.2 11.7-.4 2.4-1.6 4.5-3.7 6.2 4-.2 7.4-1.5 9.9-3.4 1.9.4 3.9.6 5.9.6 10.7 0 19.3-6.7 19.3-15S42.7 16 32 16z"
            fill="#fff"
          />
        </>
      )}

      {id === "notes" && (
        <g clipPath={`url(#${clip})`}>
          <rect x="4" y="4" width="56" height="16" fill={`url(#${alt})`} />
          <rect x="4" y="20" width="56" height="1.5" fill="#000" opacity=".08" />
          <line x1="6" y1="24" x2="58" y2="24" stroke="#d5d2c9" strokeWidth="1.2" strokeDasharray="1.5 2.7" />
          <line x1="4" y1="32" x2="60" y2="32" stroke="#e4e2db" strokeWidth="1.2" />
          <line x1="4" y1="41.5" x2="60" y2="41.5" stroke="#e4e2db" strokeWidth="1.2" />
          <line x1="4" y1="51" x2="60" y2="51" stroke="#e4e2db" strokeWidth="1.2" />
        </g>
      )}

      {id === "music" && (
        <>
          <g transform="translate(0 1.4)" fill="#8c081a" opacity=".24">
            <path d="M26 20.5 44.5 16.5a1.5 1.5 0 0 1 1.8 1.45V39.5h-3.6V24.2l-13.1 2.85V43.5H26z" />
            <ellipse cx="22.8" cy="44" rx="5.6" ry="4.1" transform="rotate(-16 22.8 44)" />
            <ellipse cx="39.5" cy="40.3" rx="5.6" ry="4.1" transform="rotate(-16 39.5 40.3)" />
          </g>
          <g fill="#fff">
            <path d="M26 20.5 44.5 16.5a1.5 1.5 0 0 1 1.8 1.45V39.5h-3.6V24.2l-13.1 2.85V43.5H26z" />
            <ellipse cx="22.8" cy="44" rx="5.6" ry="4.1" transform="rotate(-16 22.8 44)" />
            <ellipse cx="39.5" cy="40.3" rx="5.6" ry="4.1" transform="rotate(-16 39.5 40.3)" />
          </g>
        </>
      )}

      {id === "terminal" && (
        <>
          <rect
            x="7.5"
            y="7.5"
            width="49"
            height="49"
            rx="10.2"
            fill={`url(#${alt})`}
            stroke="#000"
            strokeOpacity=".35"
            strokeWidth=".8"
          />
          <rect x="8" y="8" width="48" height="24" rx="9.5" fill={`url(#${gloss})`} opacity=".35" />
          <path
            d="m15 21.5 6.4 5-6.4 5M24.5 32.5h9.5"
            fill="none"
            stroke="#fff"
            strokeWidth="2.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {id === "photos" &&
        petals.map((c, i) => (
          <rect
            key={c}
            x="27.2"
            y="10.2"
            width="9.6"
            height="17.8"
            rx="4.8"
            fill={c}
            opacity=".84"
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

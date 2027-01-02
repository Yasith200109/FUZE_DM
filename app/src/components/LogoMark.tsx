import { useId } from "react";

const PATHS = ["M136 112V156C136 228 256 220 256 300", "M376 112V156C376 228 256 220 256 300", "M256 112V400", "M178 326L256 404L334 326"];

/** The Fuze mark: three streams merging into one download. `glass="white"` for gradient tiles, `"indigo"` works anywhere. */
export function LogoMark({ size = 22, glass = "white" }: { size?: number; glass?: "white" | "indigo" }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="64 64 384 384" fill="none" aria-hidden="true" className="logo-mark">
      <defs>
        <linearGradient id={id} x1="80" y1="80" x2="432" y2="432" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7c3aed" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <g stroke={glass === "white" ? "#fff" : `url(#${id})`} strokeWidth="44" strokeLinecap="round" strokeLinejoin="round">
        {PATHS.map((d) => <path key={d} d={d} />)}
      </g>
    </svg>
  );
}

/** Mark on the rounded gradient brand tile (reads the same in both themes). */
export function BrandTile({ size = 28 }: { size?: number }) {
  return (
    <span className="brand-tile" style={{ width: size, height: size, borderRadius: size * 0.29, background: "linear-gradient(135deg, #7c3aed, #22d3ee)" }}>
      <LogoMark size={Math.round(size * 0.78)} />
    </span>
  );
}

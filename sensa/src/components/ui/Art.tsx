import { cn } from "./cn";

/**
 * Original abstract organic artwork, generated in brand colours. Used where
 * editorial photography will eventually go; decorative, so hidden from screen readers.
 */
const palettes: Record<string, [string, string, string]> = {
  lavender: ["#e7dfeb", "#c2afca", "#785e72"],
  sage: ["#e1e7dd", "#a7b5a0", "#5f6f58"],
  terracotta: ["#f1ddd5", "#cb9785", "#8a5446"],
  plum: ["#e7dfeb", "#785e72", "#49384b"],
  cream: ["#f1e9df", "#e4cdbb", "#cb9785"],
};

export function OrganicArt({ theme = "lavender", seed = 1, className, variant = "blobs" }: { theme?: string; seed?: number; className?: string; variant?: "blobs" | "arches" | "waves" }) {
  const [bg, mid, deep] = palettes[theme] ?? palettes.lavender;
  const r = (n: number) => ((Math.sin(seed * 9301 + n * 49297) + 1) / 2);
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" className={cn("block h-full w-full", className)}>
      <rect width="400" height="300" fill={bg} />
      {variant === "blobs" && (
        <>
          <path d={`M${60 + r(1) * 40} ${200 + r(2) * 30} C ${40} ${100}, ${180 + r(3) * 40} ${40}, ${250} ${110} S ${360} ${260 - r(4) * 40}, ${210} ${270} S ${80} ${290}, ${60 + r(1) * 40} ${200 + r(2) * 30} Z`} fill={mid} opacity="0.85" />
          <circle cx={290 + r(5) * 50} cy={80 + r(6) * 40} r={38 + r(7) * 20} fill={deep} opacity="0.55" />
          <ellipse cx={120 + r(8) * 60} cy={90 + r(9) * 30} rx="46" ry="30" fill="#ffffff" opacity="0.45" />
        </>
      )}
      {variant === "arches" && (
        <>
          <path d="M40 300 V170 a90 90 0 0 1 180 0 V300 Z" fill={mid} opacity="0.9" />
          <path d="M200 300 V190 a75 75 0 0 1 150 0 V300 Z" fill={deep} opacity="0.5" />
          <circle cx={130 + r(2) * 20} cy="90" r="26" fill="#ffffff" opacity="0.6" />
        </>
      )}
      {variant === "waves" && (
        <>
          <path d={`M0 ${180 + r(1) * 20} Q 100 ${120 + r(2) * 30} 200 ${170} T 400 ${150 + r(3) * 30} V300 H0Z`} fill={mid} opacity="0.85" />
          <path d={`M0 ${230} Q 120 ${190 + r(4) * 20} 220 ${230} T 400 ${215} V300 H0Z`} fill={deep} opacity="0.5" />
          <circle cx={300 + r(5) * 40} cy={70 + r(6) * 20} r="30" fill="#ffffff" opacity="0.55" />
        </>
      )}
    </svg>
  );
}

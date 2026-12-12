import { fmtFull } from "@/lib/format";

/** Tiny static SVG sparkline (renders identically on the server and in the browser; no JS needed). */
export default function Sparkline({
  points,
  width = 72,
  height = 22,
  label,
  className = "spark",
}: {
  points: number[];
  width?: number;
  height?: number;
  label: string;
  className?: string;
}) {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const pad = 2;
  const span = max - min || 1;
  const x = (i: number) => pad + (i * (width - pad * 2)) / (points.length - 1);
  const y = (v: number) => height - pad - ((v - min) / span) * (height - pad * 2);
  const line = points.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `M${x(0).toFixed(1)},${height} L${line.replace(/ /g, " L")} L${x(points.length - 1).toFixed(1)},${height} Z`;
  const up = points[points.length - 1] >= points[0];
  return (
    <svg className={`${className} ${up ? "spark--up" : "spark--down"}`} viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={label}>
      <title>{label}</title>
      <path d={area} className="spark__area" />
      <polyline points={line} className="spark__line" fill="none" />
      <circle cx={x(points.length - 1)} cy={y(points[points.length - 1])} r="2" className="spark__dot" />
    </svg>
  );
}

export function sparkLabel(points: number[], window: "48h" | "30d" | undefined): string {
  const diff = points[points.length - 1] - points[0];
  const span = window === "30d" ? `${points.length} days` : "48 hours";
  return `Stars over the last ${span}: ${fmtFull(points[0])} to ${fmtFull(points[points.length - 1])} (${diff >= 0 ? "+" : ""}${fmtFull(diff)})`;
}

export function FlameIcon() {
  return (
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="currentColor">
      <path d="M8.3 1c.5 2.6-1.4 3.8-2.6 5.3C4.8 7.5 4 8.7 4 10.4a4 4 0 0 0 8 0c0-1.7-.8-3-1.6-3.9-.1 1-.6 1.8-1.4 2.1.5-2.5-.1-5.4-.7-7.6Z" />
    </svg>
  );
}

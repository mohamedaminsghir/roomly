/**
 * Dependency-free SVG charts — bar, donut and spark-line.
 * Server-renderable, RTL-safe, dark-mode aware.
 */
import { cn } from "@/lib/utils";

export function BarChart({
  data,
  className,
}: {
  data: { label: string; value: number }[];
  className?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className={cn("flex h-44 items-end gap-2", className)} dir="ltr">
      {data.length === 0 && <p className="text-sm text-slate-400">—</p>}
      {data.map((d) => (
        <div key={d.label} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{d.value}</span>
          <div
            className="w-full max-w-[42px] rounded-t-lg bg-teal-500/80 transition-all group-hover:bg-teal-600 dark:bg-teal-500/60 dark:group-hover:bg-teal-500"
            style={{ height: `${Math.max(3, (d.value / max) * 100)}%` }}
            title={`${d.label}: ${d.value}`}
          />
          <span className="w-full truncate text-center text-[10px] leading-tight text-slate-400 dark:text-slate-500">
            {d.label}
          </span>
        </div>
      ))}
    </div>
  );
}

const DONUT_COLORS = ["#0d9488", "#0ea5e9", "#8b5cf6", "#f59e0b", "#10b981", "#f43f5e", "#64748b", "#d946ef"];

export function DonutChart({
  data,
  className,
}: {
  data: { label: string; value: number }[];
  className?: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className={cn("flex flex-wrap items-center justify-center gap-6", className)}>
      {total === 0 ? (
        <p className="text-sm text-slate-400">—</p>
      ) : (
        <>
          <svg viewBox="0 0 140 140" className="h-36 w-36 -rotate-90" role="img">
            {data.map((d, i) => {
              const share = d.value / total;
              const len = share * circumference;
              const el = (
                <circle
                  key={d.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                  strokeWidth="16"
                  strokeDasharray={`${len} ${circumference - len}`}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                />
              );
              offset += len;
              return el;
            })}
          </svg>
          <ul className="space-y-1.5 text-xs">
            {data.map((d, i) => (
              <li key={d.label} className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }}
                />
                <span className="text-slate-500 dark:text-slate-400">{d.label}</span>
                <span className="font-medium">
                  {d.value} · {Math.round((d.value / total) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function LineChart({
  data,
  className,
}: {
  data: { label: string; value: number }[];
  className?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 320;
  const h = 96;
  const step = data.length > 1 ? w / (data.length - 1) : w;
  const points = data.map((d, i) => {
    const x = i * step;
    const y = h - (d.value / max) * (h - 8) - 4;
    return `${x},${y}`;
  });
  const area = `0,${h} ${points.join(" ")} ${w},${h}`;

  return (
    <div className={cn("w-full", className)} dir="ltr">
      <svg viewBox={`0 0 ${w} ${h}`} className="h-24 w-full overflow-visible" preserveAspectRatio="none">
        <polygon points={area} fill="url(#lineGradient)" opacity={0.25} />
        <polyline
          points={points.join(" ")}
          fill="none"
          stroke="#0d9488"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <defs>
          <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0d9488" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#0d9488" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-slate-400">
        {data.map((d) => (
          <span key={d.label} className="truncate">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

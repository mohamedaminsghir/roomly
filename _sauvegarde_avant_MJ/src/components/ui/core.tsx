import { cn, STATUS_STYLES, initials, avatarColor } from "@/lib/utils";
import type { BookingStatus } from "@/lib/constants";

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("card", className)}>{children}</div>;
}

export function CardBody({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("card-body", className)}>{children}</div>;
}

export function Badge({ className, children }: { className?: string; children: React.ReactNode }) {
  return <span className={cn("badge", className)}>{children}</span>;
}

export function StatusBadge({ status, label }: { status: BookingStatus; label: string }) {
  return (
    <Badge className={STATUS_STYLES[status]}>
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          status === "PENDING" && "bg-amber-500",
          status === "APPROVED" && "bg-emerald-500",
          status === "REJECTED" && "bg-rose-500",
          status === "CANCELLED" && "bg-slate-400"
        )}
      />
      {label}
    </Badge>
  );
}

export function Stars({ value, className }: { value: number; className?: string }) {
  const full = Math.round(value);
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${value}/5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg
          key={i}
          viewBox="0 0 20 20"
          className={cn(
            "h-4 w-4",
            i < full ? "fill-amber-400" : "fill-slate-300 dark:fill-slate-600"
          )}
          aria-hidden
        >
          <path d="M9.05 2.93c.3-.92 1.6-.92 1.9 0l1.29 3.97a1 1 0 0 0 .95.69h4.16c.97 0 1.37 1.04.59 1.54l-3.37 2.45a1 1 0 0 0-.36 1.12l1.29 3.96c.3.92-.75 1.69-1.54 1.12l-3.37-2.45a1 1 0 0 0-1.18 0l-3.37 2.45c-.78.57-1.83-.2-1.54-1.12l1.29-3.96a1 1 0 0 0-.36-1.12L2.06 9.13c-.78-.5-.38-1.54.59-1.54h4.16a1 1 0 0 0 .95-.69l1.29-3.97Z" />
        </svg>
      ))}
    </span>
  );
}

/**
 * Time range with fixed LTR direction — prevents bidi reordering of
 * "HH:MM – HH:MM" inside RTL (Arabic) pages.
 */
export function TimeRange({
  start,
  end,
  locale,
  className,
}: {
  start: string;
  end: string;
  locale: string;
  className?: string;
}) {
  return (
    <span dir="ltr" className={cn("inline-block tabular-nums", className)}>
      {formatTime12Local(start, locale)} – {formatTime12Local(end, locale)}
    </span>
  );
}

function formatTime12Local(hhmm: string, locale: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(locale === "ar" ? "ar-MA" : "fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** LTR-isolated date (YYYY-MM-DD or formatted) so digits keep their order in RTL. */
export function Ltr({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn("inline-block", className)}>
      {children}
    </span>
  );
}

export function Avatar({
  fullName,
  className,
}: {
  fullName: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-full text-xs font-semibold",
        avatarColor(fullName),
        className
      )}
      title={fullName}
    >
      {initials(fullName)}
    </span>
  );
}

export function EmptyState({
  title,
  body,
  icon,
  action,
}: {
  title: string;
  body?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      {icon && <div className="text-slate-300 dark:text-slate-600">{icon}</div>}
      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{title}</p>
      {body && <p className="max-w-sm text-xs text-slate-400 dark:text-slate-500">{body}</p>}
      {action}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  icon,
  tone = "teal",
  hint,
}: {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  tone?: "teal" | "sky" | "amber" | "violet" | "emerald";
  hint?: string;
}) {
  const tones = {
    teal: "bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-300",
    sky: "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300",
    amber: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300",
    violet: "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300",
    emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300",
  } as const;
  return (
    <div className="card card-hover card-body">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{hint}</p>}
        </div>
        {icon && (
          <span className={cn("grid h-10 w-10 place-items-center rounded-xl", tones[tone])}>{icon}</span>
        )}
      </div>
    </div>
  );
}

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/guard";
import { getDictionary } from "@/lib/i18n";
import {
  monthMatrix,
  weekdayLabels,
  monthTitle,
  todayISO,
  formatDate,
  formatTime12,
} from "@/lib/utils";
import { STATUS_CHIP_STYLES, cn } from "@/lib/utils";
import { TimeRange } from "@/components/ui/core";
import type { BookingStatus } from "@/lib/constants";
import { ChevronLeft, ChevronRight, CircleAlert } from "lucide-react";

export const metadata = { title: "Calendrier" };

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; room?: string; day?: string }>;
}) {
  const session = await requireSession();
  const { locale, dict } = await getDictionary();
  const params = await searchParams;

  const today = todayISO();
  const now = new Date();
  const [y, m] = (() => {
    if (params.month && /^\d{4}-\d{2}$/.test(params.month)) {
      const [yy, mm] = params.month.split("-").map(Number);
      return [yy, mm - 1];
    }
    return [now.getFullYear(), now.getMonth()];
  })();

  const prevMonth = new Date(y, m - 1, 1);
  const nextMonth = new Date(y, m + 1, 1);
  const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

  // Month boundaries including the leading/trailing days of adjacent months
  const matrix = monthMatrix(y, m);
  const flat = matrix.flat();
  const from = flat[0];
  const to = flat[flat.length - 1];

  // Role scoping: secretary sees her rooms' bookings; others see everything they may.
  const roomFilter = params.room || undefined;
  const bookings = await prisma.booking.findMany({
    where: {
      date: { gte: from, lte: to },
      status: { in: ["APPROVED", "PENDING", "REJECTED", "CANCELLED"] },
      ...(roomFilter ? { roomId: roomFilter } : {}),
      ...(session.role === "SECRETARY"
        ? roomFilter
          ? {}
          : { room: { secretaryId: session.uid } }
        : {}),
    },
    include: { room: true },
    orderBy: { startTime: "asc" },
  });

  const rooms = await prisma.room.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });

  const byDate = new Map<string, typeof bookings>();
  for (const b of bookings) {
    const list = byDate.get(b.date) ?? [];
    list.push(b);
    byDate.set(b.date, list);
  }

  const monthNumber = m + 1;
  const isCurrentMonth = y === now.getFullYear() && m === now.getMonth();
  const inMonth = (iso: string) => iso.startsWith(`${y}-${String(monthNumber).padStart(2, "0")}`);

  // Day detail (via ?day=)
  const dayBookings = params.day ? (byDate.get(params.day) ?? []) : null;

  const legend: { color: string; label: string }[] = [
    { color: "bg-emerald-500", label: dict.calendar.legendApproved },
    { color: "bg-amber-400", label: dict.calendar.legendPending },
    { color: "bg-rose-500", label: dict.calendar.legendRejected },
    { color: "bg-slate-400", label: dict.calendar.legendCancelled },
  ];

  const monthLink = (mDelta: number) => {
    const d = new Date(y, m + mDelta, 1);
    const mm = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const qs = new URLSearchParams();
    qs.set("month", mm);
    if (roomFilter) qs.set("room", roomFilter);
    return `/calendar?${qs.toString()}`;
  };

  return (
    <div className="page max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">{dict.calendar.title}</h1>
          <p className="page-subtitle">{dict.calendar.subtitle}</p>
        </div>

        {/* Room filter -------------------------------------------------------------- */}
        <form className="flex items-center gap-2" action="/calendar">
          <input type="hidden" name="month" value={`${y}-${String(monthNumber).padStart(2, "0")}`} />
          <select
            name="room"
            defaultValue={roomFilter ?? ""}
            className="input h-10 w-44 cursor-pointer py-2"
          >
            <option value="">{dict.calendar.allRooms}</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="h-10 rounded-xl bg-teal-600 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-teal-700"
          >
            {dict.common.confirm}
          </button>
        </form>
      </div>

      <div className="card mt-6 card-body">
        {/* Month navigation ---------------------------------------------------------- */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <Link
            href={monthLink(-1)}
            className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={dict.calendar.prevMonth}
          >
            <ChevronLeft className="h-5 w-5 rtl:-scale-x-100" />
          </Link>
          <div className="text-center">
            <p className="text-lg font-semibold tracking-tight">{monthTitle(y, m, locale)}</p>
            {isCurrentMonth && (
              <p className="text-xs text-teal-600 dark:text-teal-300">{dict.calendar.todayLabel}</p>
            )}
          </div>
          <Link
            href={monthLink(1)}
            className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={dict.calendar.nextMonth}
          >
            <ChevronRight className="h-5 w-5 rtl:-scale-x-100" />
          </Link>
        </div>

        {/* Weekday header ------------------------------------------------------------ */}
        <div className="grid grid-cols-7 gap-1.5 pb-2 text-center text-[11px] font-medium uppercase tracking-wider text-slate-400">
          {weekdayLabels(locale).map((d) => (
            <span key={d}>{d.slice(0, 3)}</span>
          ))}
        </div>

        {/* Day cells ------------------------------------------------------------------ */}
        <div className="grid grid-cols-7 gap-1.5">
          {matrix.flat().map((iso) => {
            const day = parseInt(iso.slice(-2), 10);
            const list = byDate.get(iso) ?? [];
            const isToday = iso === today;
            const selected = params.day === iso;
            const qs = new URLSearchParams();
            qs.set("day", iso);
            if (params.month) qs.set("month", params.month);
            if (roomFilter) qs.set("room", roomFilter);
            return (
              <Link
                key={iso}
                href={`/calendar?${qs.toString()}`}
                className={cn(
                  "flex min-h-[84px] flex-col gap-1 rounded-xl border p-2 text-start transition",
                  inMonth(iso)
                    ? "border-slate-200 bg-white hover:border-teal-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700"
                    : "border-transparent bg-slate-50/60 text-slate-300 dark:bg-slate-900/40 dark:text-slate-600",
                  isToday && "border-teal-500 ring-2 ring-teal-500/30 dark:border-teal-600",
                  selected && "border-teal-600 bg-teal-50/50 dark:bg-teal-500/10"
                )}
              >
                <span className={cn("text-xs font-semibold", isToday && "text-teal-600 dark:text-teal-300")}>
                  {day}
                </span>
                {list.slice(0, 2).map((b) => (
                  <span
                    key={b.id}
                    className={cn(
                      "truncate rounded px-1.5 py-0.5 text-[10px] font-medium leading-4",
                      STATUS_CHIP_STYLES[b.status as BookingStatus]
                    )}
                    title={b.title}
                  >
                    <span dir="ltr" className="tabular-nums">{b.startTime}</span> {b.title}
                  </span>
                ))}
                {list.length > 2 && (
                  <span className="text-[10px] text-slate-400">+{list.length - 2}</span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Legend --------------------------------------------------------------------- */}
        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="font-medium">{dict.calendar.legend}:</span>
          {legend.map((l) => (
            <span key={l.label} className="flex items-center gap-1.5">
              <span className={cn("h-2.5 w-2.5 rounded-full", l.color)} />
              {l.label}
            </span>
          ))}
        </div>
      </div>

      {/* Day detail ------------------------------------------------------------------ */}
      {dayBookings !== null && (
        <div className="card mt-6">
          <p className="border-b border-slate-100 px-5 py-3.5 text-sm font-semibold dark:border-slate-800">
            {dict.calendar.dayDetails.replace("{date}", formatDate(params.day!, locale))}
          </p>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {dayBookings.length === 0 && (
              <li className="px-5 py-8 text-sm text-slate-400">{dict.calendar.noBookingsDay}</li>
            )}
            {dayBookings.map((b) => (
              <li key={b.id} className="flex items-center gap-3 px-5 py-3.5">
                <span className="w-24 shrink-0 text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                  <TimeRange start={b.startTime} end={b.endTime} locale={locale} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{b.title}</p>
                  <p className="text-xs text-slate-400">{b.room.name}</p>
                </div>
                <span className={cn("badge", STATUS_CHIP_STYLES[b.status as BookingStatus])}>
                  {b.status === "APPROVED"
                    ? dict.bookings.statusApproved
                    : b.status === "PENDING"
                      ? dict.bookings.statusPending
                      : b.status === "REJECTED"
                        ? dict.bookings.statusRejected
                        : dict.bookings.statusCancelled}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

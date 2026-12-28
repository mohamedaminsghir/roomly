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
  addDaysISO,
  assignLanes,
} from "@/lib/utils";
import { STATUS_CHIP_STYLES, cn } from "@/lib/utils";
import { TimeRange } from "@/components/ui/core";
import type { BookingStatus } from "@/lib/constants";
import { DAY_START_MINUTES, DAY_END_MINUTES, hhmmToMinutes } from "@/lib/constants";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";

export const metadata = { title: "Calendrier" };

/** Timeline geometry: the booking day 08:00 → 20:00 mapped to 0 → 100 %. */
const DAY_SPAN = DAY_END_MINUTES - DAY_START_MINUTES;
const pct = (minutes: number) => ((minutes - DAY_START_MINUTES) / DAY_SPAN) * 100;
const HOURS = Array.from(
  { length: DAY_SPAN / 60 + 1 },
  (_, i) => DAY_START_MINUTES + i * 60
);

/** Bar style per status — stronger contrast than the month chips. */
const BAR_STYLES: Record<BookingStatus, string> = {
  APPROVED: "bg-emerald-500/90 text-white ring-emerald-600/40",
  PENDING: "bg-amber-400 text-amber-950 ring-amber-500/40",
  REJECTED: "bg-rose-500/80 text-white ring-rose-600/40 opacity-80",
  CANCELLED: "bg-slate-300 text-slate-700 ring-slate-400/40 opacity-70 dark:bg-slate-600 dark:text-slate-200",
};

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

  // Day detail (via ?day=YYYY-MM-DD)
  const dayOk = !!params.day && /^\d{4}-\d{2}-\d{2}$/.test(params.day);
  const dayBookings = dayOk ? (byDate.get(params.day!) ?? []) : null;

  // Rooms shown in the timeline: all active rooms (or the one filtered),
  // rooms with bookings first so the grid leads with information.
  const timelineRooms = (roomFilter ? rooms.filter((r) => r.id === roomFilter) : rooms)
    .slice()
    .sort((a, b) => {
      const aCount = dayBookings?.filter((b) => b.roomId === a.id).length ?? 0;
      const bCount = dayBookings?.filter((b) => b.roomId === b.id).length ?? 0;
      if (aCount !== bCount) return bCount - aCount;
      return a.name.localeCompare(b.name);
    });

  // Now-line position (only when viewing today).
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const showNowLine =
    dayBookings !== null &&
    params.day === today &&
    nowMinutes >= DAY_START_MINUTES &&
    nowMinutes <= DAY_END_MINUTES;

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

  const dayLink = (iso: string) => {
    const qs = new URLSearchParams();
    qs.set("day", iso);
    if (params.month) qs.set("month", params.month);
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

      {/* Day timeline — every room, overlapping slots stacked -------------------- */}
      {dayBookings !== null && (
        <div className="card mt-6 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <CalendarDays className="h-4 w-4 text-teal-600 dark:text-teal-300" />
                {dict.calendar.dayDetails.replace("{date}", formatDate(params.day!, locale))}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">{dict.calendar.timelineHint}</p>
            </div>
            <div className="flex items-center gap-1">
              <Link
                href={dayLink(addDaysISO(params.day!, -1))}
                aria-label={dict.calendar.prevDay}
                title={dict.calendar.prevDay}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-4 w-4 rtl:-scale-x-100" />
              </Link>
              <Link
                href={dayLink(addDaysISO(params.day!, 1))}
                aria-label={dict.calendar.nextDay}
                title={dict.calendar.nextDay}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
              </Link>
              <Link
                href={monthLink(0)}
                title={dict.calendar.backToMonth}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Time axis is always LTR (HH:MM order stays readable in Arabic). */}
          <div className="overflow-x-auto" dir="ltr">
            <div className="min-w-[760px] px-5 py-4">
              {/* Hour header */}
              <div className="mb-2 grid grid-cols-[170px_1fr]">
                <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  {dict.common.room}
                </span>
                <div className="relative h-4">
                  {HOURS.map((hm) => (
                    <span
                      key={hm}
                      className="absolute -top-1 text-[10px] tabular-nums text-slate-400"
                      style={{ left: `${pct(hm)}%`, transform: "translateX(-50%)" }}
                    >
                      {String(Math.floor(hm / 60)).padStart(2, "0")}:00
                    </span>
                  ))}
                  {/* Current-time chip — the single label for the red "now"
                      line that runs down the grid below. */}
                  {showNowLine && (
                    <span
                      className="absolute -top-2.5 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-rose-500 px-1.5 py-0.5 text-[9px] font-semibold tabular-nums text-white shadow"
                      style={{ left: `${pct(nowMinutes)}%` }}
                    >
                      {String(now.getHours()).padStart(2, "0")}:{String(now.getMinutes()).padStart(2, "0")}
                    </span>
                  )}
                </div>
              </div>

              {/* Room rows */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800">
                {timelineRooms.map((room, idx) => {
                  const roomBookings = dayBookings.filter((b) => b.roomId === room.id);
                  const { items, lanes } = assignLanes(roomBookings);
                  const rowHeight = lanes * 26 + 10;
                  return (
                    <div
                      key={room.id}
                      className={cn(
                        "grid grid-cols-[170px_1fr] border-slate-200 dark:border-slate-800",
                        idx !== timelineRooms.length - 1 && "border-b"
                      )}
                    >
                      {/* Room label */}
                      <div
                        className="flex flex-col justify-center gap-0.5 border-e border-slate-200 px-3 py-2 dark:border-slate-800"
                        style={{ minHeight: rowHeight }}
                      >
                        <p className="truncate text-xs font-semibold">{room.name}</p>
                        <p className="truncate text-[10px] text-slate-400">
                          {dict.common.capacity}: {room.capacity}
                        </p>
                      </div>

                      {/* Timeline */}
                      <div className="relative" style={{ minHeight: rowHeight }}>
                        {/* Hour gridlines */}
                        {HOURS.slice(0, -1).map((hm) => (
                          <span
                            key={hm}
                            aria-hidden
                            className="absolute inset-y-0 w-px bg-slate-100 dark:bg-slate-800/70"
                            style={{ left: `${pct(hm)}%` }}
                          />
                        ))}
                        {/* Free strip */}
                        <span
                          aria-hidden
                          className="absolute inset-y-1 bg-emerald-50/40 dark:bg-emerald-500/5"
                          style={{ left: 0, right: 0 }}
                        />

                        {/* Booking bars */}
                        {items.map((b) => {
                          const s = hhmmToMinutes(b.startTime);
                          const e = hhmmToMinutes(b.endTime);
                          const width = Math.max(((e - s) / DAY_SPAN) * 100, 1.5);
                          return (
                            <div
                              key={b.id}
                              title={`${b.title} · ${b.startTime} – ${b.endTime}`}
                              className={cn(
                                "absolute flex items-center gap-1 overflow-hidden rounded-md px-2 text-[10px] font-medium leading-3 ring-1 shadow-sm",
                                BAR_STYLES[b.status as BookingStatus]
                              )}
                              style={{
                                left: `${pct(s)}%`,
                                width: `${width}%`,
                                top: 5 + b.lane * 26,
                                height: 22,
                              }}
                            >
                              {/* Times never shrink; the title ellipsizes — a
                                  flex container makes `truncate` effective
                                  (it is a no-op on inline spans, which is
                                  what hid the text before). */}
                              <span className="shrink-0 tabular-nums" dir="ltr">
                                {b.startTime}–{b.endTime}
                              </span>
                              <span className="mx-1 shrink-0 opacity-60" aria-hidden>·</span>
                              <span className="min-w-0 flex-1 truncate">{b.title}</span>
                            </div>
                          );
                        })}

                        {/* Now indicator — labelled once, in the hour header
                            above, with the current time. */}
                        {showNowLine && (
                          <span
                            aria-hidden
                            className="absolute inset-y-0 z-10 w-0.5 bg-rose-500"
                            style={{ left: `${pct(nowMinutes)}%` }}
                          >
                            <span className="absolute -start-1 -top-0.5 h-2 w-2 rounded-full bg-rose-500" />
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Timeline legend */}
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                {legend.map((l) => (
                  <span key={l.label} className="flex items-center gap-1.5">
                    <span className={cn("h-2.5 w-2.5 rounded-sm", l.color)} />
                    {l.label}
                  </span>
                ))}
                {showNowLine && (
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-0.5 rounded bg-rose-500" />
                    {dict.calendar.nowLabel}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Day recap list --------------------------------------------------------------- */}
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

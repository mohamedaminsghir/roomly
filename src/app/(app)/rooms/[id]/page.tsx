import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/guard";
import { getDictionary } from "@/lib/i18n";
import { roomScheduleToday, roomOccupancyToday } from "@/lib/booking-service";
import { Stars, StatusBadge, TimeRange } from "@/components/ui/core";
import { formatTime12, formatDateShort, todayISO } from "@/lib/utils";
import { hhmmToMinutes } from "@/lib/constants";
import { CalendarClock, MapPin, Star, Users, MonitorPlay, Sparkles, CircleAlert } from "lucide-react";
import Link from "next/link";
import type { BookingStatus } from "@/lib/constants";

export default async function RoomDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireSession();
  const { locale, dict } = await getDictionary();

  const room = await prisma.room.findUnique({
    where: { id },
    include: { site: true, secretary: { select: { fullName: true } } },
  });
  if (!room || (!room.isActive && session.role !== "ADMIN")) notFound();

  const [schedule, { busy, openMinutes }, ratings, bookingCount] = await Promise.all([
    roomScheduleToday(room.id),
    roomOccupancyToday(room.id),
    prisma.rating.findMany({
      where: { roomId: room.id, status: "APPROVED" },
      include: { user: { select: { fullName: true } } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.booking.count({ where: { roomId: room.id, status: "APPROVED" } }),
  ]);

  const avg = ratings.length
    ? ratings.reduce((s, r) => s + r.stars, 0) / ratings.length
    : null;

  const nowHM = new Date().toTimeString().slice(0, 5);
  const isToday = todayISO();

  return (
    <div className="page max-w-5xl">
      {/* Header ------------------------------------------------------------------ */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-teal-600 text-white shadow-md">
            <Sparkles className="h-6 w-6" />
          </span>
          <div>
            <h1 className="page-title">{room.name}</h1>
            <p className="page-subtitle flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5" />
              {room.site.name}
              {room.floor ? ` · ${room.floor}` : ""}
              {room.secretary ? ` · ${dict.rooms.assignSecretary}: ${room.secretary.fullName}` : ""}
            </p>
          </div>
        </div>
        <Link
          href="/bookings/new"
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-teal-700"
        >
          <CalendarClock className="h-4 w-4" />
          {dict.bookings.create}
        </Link>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Facts ------------------------------------------------------------------ */}
        <div className="space-y-4">
          <div className="card card-body space-y-4">
            <div className="flex items-center gap-3 text-sm">
              <Users className="h-4 w-4 text-slate-400" />
              <span className="text-slate-500 dark:text-slate-400">{dict.common.capacity}:</span>
              <span className="font-semibold">{room.capacity} {dict.common.people}</span>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <MonitorPlay className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <span className="text-slate-500 dark:text-slate-400">{dict.common.equipment}:</span>
              <span className="font-medium">{room.equipment ?? dict.common.unknown}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <CalendarClock className="h-4 w-4 text-slate-400" />
              <span className="text-slate-500 dark:text-slate-400">{dict.dashboard.statApproved}:</span>
              <span className="font-semibold">{bookingCount}</span>
            </div>
            {avg !== null && (
              <div className="flex items-center gap-3 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
                <Star className="h-4 w-4 text-amber-400" />
                <span className="flex items-center gap-2">
                  <Stars value={avg} />
                  <span className="font-semibold tabular-nums">{avg.toFixed(1)}</span>
                </span>
              </div>
            )}
          </div>

          {/* Today's schedule ---------------------------------------------------- */}
          <div className="card">
            <p className="border-b border-slate-100 px-5 py-3.5 text-sm font-semibold dark:border-slate-800">
              {dict.rooms.schedule}
            </p>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {schedule.length === 0 && (
                <li className="px-5 py-8 text-sm text-slate-400">{dict.rooms.noBookingToday}</li>
              )}
              {schedule.map((b) => {
                const current = b.startTime <= nowHM && nowHM < b.endTime;
                return (
                  <li key={b.id} className="flex items-center gap-3 px-5 py-3">
                    <span
                      className={`w-28 shrink-0 text-xs font-semibold tabular-nums ${
                        current ? "text-teal-600 dark:text-teal-300" : "text-slate-400"
                      }`}
                    >
                      <TimeRange start={b.startTime} end={b.endTime} locale={locale} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{b.title}</span>
                    {current && (
                      <span className="badge bg-teal-50 text-teal-700 ring-teal-600/20 dark:bg-teal-500/10 dark:text-teal-300 dark:ring-teal-400/30">
                        {dict.common.today}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Ratings ------------------------------------------------------------------ */}
        <div className="card lg:col-span-2">
          <p className="border-b border-slate-100 px-5 py-3.5 text-sm font-semibold dark:border-slate-800">
            {dict.ratings.roomReviews}
          </p>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {ratings.length === 0 && (
              <li className="flex flex-col items-center gap-2 px-5 py-12 text-center">
                <CircleAlert className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="text-sm text-slate-400">{dict.ratings.noRatings}</p>
              </li>
            )}
            {ratings.map((r) => (
              <li key={r.id} className="px-5 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-medium">{r.user.fullName}</span>
                    <Stars value={r.stars} />
                  </div>
                  <span className="text-xs text-slate-400">{formatDateShort(isoOf(r.createdAt), locale)}</span>
                </div>
                {r.comment && (
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {r.comment}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function isoOf(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

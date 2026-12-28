import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/guard";
import { getDictionary } from "@/lib/i18n";
import { getSettings, dashboardStats } from "@/lib/settings-service";
import { bookingsVisibleTo, isRateable } from "@/lib/booking-service";
import {
  greetingKey,
  formatDateShort,
  formatTime12,
  todayISO,
} from "@/lib/utils";
import { t } from "@/lib/i18n";
import type { Dictionary } from "@/lib/i18n/dictionaries/fr";
import type { BookingStatus } from "@/lib/constants";
import {
  Building2,
  CalendarCheck2,
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  DoorOpen,
  Hourglass,
  PlusCircle,
  Star,
  Users,
} from "lucide-react";
import { KpiCard, StatusBadge, Card, CardBody, EmptyState, TimeRange, Ltr } from "@/components/ui/core";
import { BarChart, DonutChart, LineChart } from "@/components/charts/charts";

function statusLabel(status: BookingStatus, dict: Dictionary): string {
  switch (status) {
    case "PENDING":
      return dict.bookings.statusPending;
    case "APPROVED":
      return dict.bookings.statusApproved;
    case "REJECTED":
      return dict.bookings.statusRejected;
    default:
      return dict.bookings.statusCancelled;
  }
}

export const metadata = { title: "Tableau de bord" };

export default async function DashboardPage() {
  const session = await requireSession();
  const { locale, dict } = await getDictionary();
  const settings = await getSettings();
  const stats = await dashboardStats(session.role, session.uid);

  const today = todayISO();
  const hh = greetingKey();

  // ---- shared data ---------------------------------------------------------
  const myBookings = await bookingsVisibleTo(session.role, session.uid);
  const upcoming = myBookings
    .filter((b) => b.date >= today && (b.status === "APPROVED" || b.status === "PENDING"))
    .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))
    .slice(0, 5);

  const todayMeetings = myBookings
    .filter((b) => b.date === today && b.status === "APPROVED")
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  // Admin analytics -----------------------------------------------------------
  const bookingsPerRoom =
    session.role === "ADMIN"
      ? await prisma.booking.groupBy({
          by: ["roomId"],
          _count: { _all: true },
        }).then(async (rows) => {
          const rooms = await prisma.room.findMany({
            where: { id: { in: rows.map((r) => r.roomId) } },
            select: { id: true, name: true },
          });
          return rows
            .map((r) => ({
              label: rooms.find((x) => x.id === r.roomId)?.name ?? "?",
              value: r._count._all,
            }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 6);
        })
      : [];

  const usersPerDept =
    session.role === "ADMIN"
      ? await prisma.user.groupBy({ by: ["department"], _count: { _all: true } }).then((rows) =>
          rows
            .filter((r) => r.department)
            .map((r) => ({ label: r.department ?? "—", value: r._count._all }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 6)
        )
      : [];

  // Weekly trend (last 8 ISO weeks) ------------------------------------------
  const trend =
    session.role === "ADMIN"
      ? await prisma.booking.findMany({
          select: { date: true },
          where: { createdAt: { gte: new Date(Date.now() - 56 * 86400_000) } },
        }).then((rows) => {
          const weeks: { label: string; value: number }[] = [];
          for (let i = 7; i >= 0; i--) {
            const end = new Date();
            end.setDate(end.getDate() - i * 7);
            const start = new Date(end);
            start.setDate(start.getDate() - 6);
            const s = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(start.getDate()).padStart(2, "0")}`;
            const e = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`;
            weeks.push({
              label: `S${start.getMonth() + 1}/${start.getDate()}`,
              value: rows.filter((r) => r.date >= s && r.date <= e).length,
            });
          }
          return weeks;
        })
      : [];

  // Rating prompts (employees) -------------------------------------------------
  const ratingPrompt =
    session.role === "EMPLOYEE"
      ? myBookings
          .filter(
            (b) =>
              b.status === "APPROVED" &&
              isRateable(b, settings.ratingLockHours) &&
              !b.rating
          )
          .slice(0, 3)
      : [];

  const quickActions = (
    <div className="grid gap-3 sm:grid-cols-2">
      <Link
        href="/bookings/new"
        className="card card-hover card-body flex items-center gap-3"
      >
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-300">
          <PlusCircle className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-medium">{dict.dashboard.quickBook}</p>
          <p className="text-xs text-slate-400">{dict.bookings.formTitle}</p>
        </div>
      </Link>
      <Link href="/calendar" className="card card-hover card-body flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300">
          <CalendarRange className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-medium">{dict.nav.calendar}</p>
          <p className="text-xs text-slate-400">{dict.calendar.subtitle}</p>
        </div>
      </Link>
    </div>
  );

  return (
    <div className="page">
      {/* Greeting ------------------------------------------------------------- */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">
            {dict.dashboard[hh]}, {session.name.split(" ")[0]} 👋
          </h1>
          <p className="page-subtitle">{dict.dashboard.overview}</p>
        </div>
      </div>

      {/* KPIs ------------------------------------------------------------------ */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={dict.dashboard.statRooms}
          value={stats.rooms}
          icon={<DoorOpen className="h-5 w-5" />}
          tone="teal"
        />
        <KpiCard
          label={dict.dashboard.statUsers}
          value={stats.activeUsers}
          icon={<Users className="h-5 w-5" />}
          tone="sky"
        />
        <KpiCard
          label={dict.dashboard.statPending}
          value={session.role === "EMPLOYEE" ? stats.pendingForMe : stats.pendingAll}
          icon={<Hourglass className="h-5 w-5" />}
          tone="amber"
        />
        <KpiCard
          label={dict.dashboard.statBookings}
          value={stats.totalBookings}
          icon={<CalendarCheck2 className="h-5 w-5" />}
          tone="violet"
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Today ---------------------------------------------------------------- */}
        <Card className="lg:col-span-1">
          <CardBody className="border-b border-slate-100 py-4 dark:border-slate-800">
            <p className="text-sm font-semibold">{dict.dashboard.todayMeetings}</p>
          </CardBody>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {todayMeetings.length === 0 && (
              <p className="px-5 py-8 text-sm text-slate-400">{dict.dashboard.noToday}</p>
            )}
            {todayMeetings.map((b) => (
              <div key={b.id} className="flex items-center gap-3 px-5 py-3.5">
                <span className="w-14 shrink-0 text-sm font-semibold tabular-nums text-teal-600 dark:text-teal-300">
                  <Ltr>{formatTime12(b.startTime, locale)}</Ltr>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{b.title}</p>
                  <p className="truncate text-xs text-slate-400">{b.room.name}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Upcoming -------------------------------------------------------------- */}
        <Card className="lg:col-span-2">
          <CardBody className="flex items-center justify-between border-b border-slate-100 py-4 dark:border-slate-800">
            <p className="text-sm font-semibold">
              {session.role === "EMPLOYEE" ? dict.dashboard.myBookingsTitle : dict.dashboard.upcoming}
            </p>
            <Link href="/bookings" className="text-xs font-medium text-teal-600 hover:underline dark:text-teal-300">
              {dict.dashboard.viewAll}
            </Link>
          </CardBody>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {upcoming.length === 0 && (
              <EmptyState title={dict.dashboard.noUpcoming} icon={<CalendarCheck2 className="h-8 w-8" />} />
            )}
            {upcoming.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{b.title}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {b.room.name} · {formatDateShort(b.date, locale)} ·{" "}
                    <TimeRange start={b.startTime} end={b.endTime} locale={locale} />
                  </p>
                </div>
                <StatusBadge status={b.status as BookingStatus} label={statusLabel(b.status as BookingStatus, dict)} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Charts (admin) --------------------------------------------------------- */}
      {session.role === "ADMIN" && (
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardBody>
              <p className="text-sm font-semibold">{dict.dashboard.chartBookingsPerRoom}</p>
              <div className="mt-4">
                <BarChart data={bookingsPerRoom} />
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <p className="text-sm font-semibold">{dict.dashboard.chartUsersPerDept}</p>
              <div className="mt-4">
                <DonutChart data={usersPerDept} />
              </div>
            </CardBody>
          </Card>
          <Card className="lg:col-span-3">
            <CardBody>
              <p className="text-sm font-semibold">{dict.dashboard.chartTrend}</p>
              <div className="mt-4">
                <LineChart data={trend} />
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {/* Rating prompts (employee) ---------------------------------------------- */}
      {session.role === "EMPLOYEE" && ratingPrompt.length > 0 && (
        <Card className="mt-8 border-teal-200 dark:border-teal-800">
          <CardBody>
            <div className="flex items-center gap-2">
              <Star className="h-5 w-5 text-amber-400" />
              <p className="text-sm font-semibold">{dict.ratings.ratePromptTitle}</p>
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {dict.ratings.ratePromptBody}
            </p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-3">
              {ratingPrompt.map((b) => (
                <li key={b.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <p className="truncate text-sm font-medium">{b.title}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {b.room.name} · {formatDateShort(b.date, locale)}
                  </p>
                  <Link
                    href={`/bookings?rate=${b.id}`}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-teal-600 hover:underline dark:text-teal-300"
                  >
                    <Star className="h-3.5 w-3.5" />
                    {dict.bookings.rateNow}
                  </Link>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      )}

      {/* Quick actions ------------------------------------------------------------ */}
      <div className="mt-8">{quickActions}</div>
    </div>
  );
}

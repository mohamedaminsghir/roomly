import Link from "next/link";
import { requireSession } from "@/lib/auth/guard";
import { getDictionary } from "@/lib/i18n";
import { bookingsVisibleTo, isRateable, canCancel } from "@/lib/booking-service";
import { getSettings } from "@/lib/settings-service";
import { BookingsList, type BookingCard } from "@/components/bookings/bookings-list";
import type { BookingStatus } from "@/lib/constants";
import { todayISO } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { PlusCircle } from "lucide-react";

export const metadata = { title: "Réservations" };

const FILTERS = ["ALL", "PENDING", "APPROVED", "REJECTED", "CANCELLED"] as const;

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; rate?: string }>;
}) {
  const session = await requireSession();
  const { locale, dict } = await getDictionary();
  const params = await searchParams;
  const settings = await getSettings();

  const bookings = await bookingsVisibleTo(session.role, session.uid);
  const today = todayISO();
  const nowHM = new Date().toTimeString().slice(0, 5);

  const cards: BookingCard[] = bookings.map((b) => {
    const isPast = b.date < today || (b.date === today && b.endTime <= nowHM);
    const involved = b.createdById === session.uid || b.participants.some((p) => p.userId === session.uid);
    return {
      id: b.id,
      title: b.title,
      roomName: b.room.name,
      siteName: b.room.site.name,
      date: b.date,
      startTime: b.startTime,
      endTime: b.endTime,
      status: b.status as BookingStatus,
      motif: b.motif,
      purpose: b.purpose,
      createdBy: b.createdBy.fullName,
      decidedBy: b.decidedBy?.fullName ?? null,
      participants: b.participants.map((p) => p.user.fullName),
      isPast,
      canRate:
        b.status === "APPROVED" && involved && isRateable(b, settings.ratingLockHours) && !b.rating,
      canCancel:
        (b.status === "PENDING" || b.status === "APPROVED") &&
        canCancel(
          { date: b.date, startTime: b.startTime, createdById: b.createdById },
          session.uid,
          session.role,
          settings.cancellationDeadlineHours
        ),
    };
  });

  const filter = (params.status ?? "ALL").toUpperCase();
  const filtered =
    filter === "ALL" || !FILTERS.includes(filter as (typeof FILTERS)[number])
      ? cards
      : cards.filter((c) => c.status === filter);

  const statusLabels: Record<string, string> = {
    ALL: dict.common.all,
    PENDING: dict.bookings.statusPending,
    APPROVED: dict.bookings.statusApproved,
    REJECTED: dict.bookings.statusRejected,
    CANCELLED: dict.bookings.statusCancelled,
  };

  return (
    <div className="page max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">
            {session.role === "EMPLOYEE" ? dict.nav.myBookings : dict.nav.allBookings}
          </h1>
          <p className="page-subtitle">
            {session.role === "EMPLOYEE" ? dict.bookings.showMine : dict.bookings.showAll}
          </p>
        </div>
        <Link
          href="/bookings/new"
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-teal-700"
        >
          <PlusCircle className="h-4 w-4" />
          {dict.bookings.create}
        </Link>
      </div>

      {/* Status filter chips ------------------------------------------------------- */}
      <div className="mt-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={f === "ALL" ? "/bookings" : `/bookings?status=${f}`}
            className={cn(
              "rounded-xl px-3.5 py-2 text-sm font-medium transition",
              filter === f
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800 dark:hover:bg-slate-800"
            )}
          >
            {statusLabels[f]}
            {f !== "ALL" && (
              <span className="ms-1.5 opacity-60">
                {cards.filter((c) => c.status === f).length}
              </span>
            )}
          </Link>
        ))}
      </div>

      <div className="mt-6">
        <BookingsList bookings={filtered} dict={dict} locale={locale} rateId={params.rate} />
      </div>
    </div>
  );
}

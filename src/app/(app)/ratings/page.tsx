import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guard";
import { getDictionary } from "@/lib/i18n";
import {
  approveRatingFormAction,
  rejectRatingFormAction,
  deleteRatingFormAction,
} from "@/actions/bookings";
import { Stars, Avatar, EmptyState } from "@/components/ui/core";
import { formatDateShort } from "@/lib/utils";
import { Star, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

export const metadata = { title: "Évaluations" };

export default async function RatingsModerationPage() {
  await requireRole(["ADMIN"]);
  const { locale, dict } = await getDictionary();

  const ratings = await prisma.rating.findMany({
    include: {
      user: { select: { fullName: true } },
      room: { select: { name: true } },
      booking: { select: { title: true, date: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }], // PENDING first
  });

  const pending = ratings.filter((r) => r.status === "PENDING");
  const done = ratings.filter((r) => r.status !== "PENDING");

  const badge = (status: string) => {
    if (status === "PENDING")
      return "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/30";
    if (status === "APPROVED")
      return "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/30";
    return "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/30";
  };
  const statusText = (status: string) =>
    status === "PENDING"
      ? dict.ratings.pending
      : status === "APPROVED"
        ? dict.ratings.approved
        : dict.ratings.rejected;

  const Row = ({
    r,
    actions,
  }: {
    r: (typeof ratings)[number];
    actions?: React.ReactNode;
  }) => (
    <article className="card card-body">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <Avatar fullName={r.user.fullName} />
            <p className="font-semibold">{r.user.fullName}</p>
            <Stars value={r.stars} />
            <span className={cn("badge", badge(r.status))}>{statusText(r.status)}</span>
          </div>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {r.room.name} · {r.booking.title} · {formatDateShort(r.booking.date, locale)}
          </p>
          {r.comment && (
            <p className="mt-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              {r.comment}
            </p>
          )}
          {r.status === "REJECTED" && r.moderationNote && (
            <p className="mt-2 text-xs text-rose-600 dark:text-rose-300">
              {dict.ratings.rejectedNote}: {r.moderationNote}
            </p>
          )}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
    </article>
  );

  return (
    <div className="page max-w-4xl">
      <div>
        <h1 className="page-title">{dict.ratings.moderationTitle}</h1>
        <p className="page-subtitle">{dict.ratings.moderationSubtitle}</p>
      </div>

      {/* Pending moderation ------------------------------------------------------------ */}
      <section className="mt-6">
        <h2 className="text-sm font-semibold">
          {pending.length > 0
            ? dict.ratings.pendingCount.replace("{count}", String(pending.length))
            : dict.ratings.noPending}
        </h2>
        <div className="mt-3 grid gap-4">
          {pending.map((r) => (
            <Row
              key={r.id}
              r={r}
              actions={
                <>
                  <form action={approveRatingFormAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <button
                      type="submit"
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700"
                    >
                      <Star className="h-4 w-4" />
                      {dict.ratings.approve}
                    </button>
                  </form>
                  <form action={rejectRatingFormAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <button
                      type="submit"
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-sm font-medium text-rose-600 ring-1 ring-rose-200 transition hover:bg-rose-50 dark:bg-slate-900 dark:ring-rose-900 dark:hover:bg-rose-500/10"
                    >
                      {dict.ratings.reject}
                    </button>
                  </form>
                  <form action={deleteRatingFormAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <button
                      type="submit"
                      title={dict.common.delete}
                      className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </form>
                </>
              }
            />
          ))}
        </div>
      </section>

      {/* History -------------------------------------------------------------------------- */}
      {done.length > 0 && (
        <section className="mt-10">
          <h2 className="text-sm font-semibold">{dict.ratings.myRatings} — {done.length}</h2>
          <div className="mt-3 grid gap-4">
            {done.map((r) => (
              <Row key={r.id} r={r} />
            ))}
          </div>
        </section>
      )}

      {ratings.length === 0 && (
        <div className="mt-6">
          <EmptyState title={dict.ratings.noRatings} icon={<Star className="h-10 w-10" />} />
        </div>
      )}
    </div>
  );
}

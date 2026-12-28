import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guard";
import { getDictionary } from "@/lib/i18n";
import { ApprovalCard, type ApprovalItem } from "@/components/bookings/approval-card";
import { EmptyState } from "@/components/ui/core";
import type { BookingStatus } from "@/lib/constants";
import { ClipboardCheck } from "lucide-react";

export const metadata = { title: "Demandes en attente" };

export default async function ApprovalsPage() {
  const session = await requireRole(["SECRETARY", "ADMIN"]);
  const { locale, dict } = await getDictionary();

  // Secretary: only requests for rooms assigned to her; admin: everything.
  const pending = await prisma.booking.findMany({
    where: {
      status: "PENDING",
      ...(session.role === "SECRETARY"
        ? { room: { secretaryId: session.uid } }
        : {}),
    },
    include: {
      room: { include: { site: true } },
      createdBy: { select: { fullName: true } },
      participants: { include: { user: { select: { fullName: true } } } },
    },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
  });

  const decided = await prisma.booking.findMany({
    where: {
      status: { in: ["APPROVED", "REJECTED"] },
      decidedById: session.uid,
    },
    include: { room: true },
    orderBy: { decidedAt: "desc" },
    take: 8,
  });

  const items: ApprovalItem[] = pending.map((b) => ({
    id: b.id,
    title: b.title,
    purpose: b.purpose,
    roomName: b.room.name,
    siteName: b.room.site.name,
    date: b.date,
    startTime: b.startTime,
    endTime: b.endTime,
    requestedBy: b.createdBy.fullName,
    participants: b.participants.map((p) => p.user.fullName),
  }));

  const statusLabel = (s: BookingStatus) =>
    s === "APPROVED" ? dict.bookings.statusApproved : dict.bookings.statusRejected;

  return (
    <div className="page max-w-4xl">
      <div>
        <h1 className="page-title">{dict.approvals.title}</h1>
        <p className="page-subtitle">{dict.approvals.subtitle}</p>
      </div>

      <div className="mt-6">
        {items.length === 0 ? (
          <EmptyState
            title={dict.approvals.noPending}
            icon={<ClipboardCheck className="h-10 w-10" />}
          />
        ) : (
          <div className="grid gap-4">
            {items.map((item) => (
              <ApprovalCard key={item.id} item={item} dict={dict} locale={locale} />
            ))}
          </div>
        )}
      </div>

      {/* Recently decided --------------------------------------------------------- */}
      {decided.length > 0 && (
        <section className="mt-10">
          <h2 className="text-sm font-semibold">{dict.approvals.decided}</h2>
          <div className="card mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {decided.map((b) => (
              <div key={b.id} className="flex items-center gap-3 px-5 py-3">
                <span
                  className={
                    b.status === "APPROVED"
                      ? "badge bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/30"
                      : "badge bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/30"
                  }
                >
                  {statusLabel(b.status as BookingStatus)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{b.title}</p>
                  <p className="text-xs text-slate-400">{b.room.name}</p>
                </div>
                <span className="shrink-0 text-xs text-slate-400">
                  {b.date} · {b.startTime}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

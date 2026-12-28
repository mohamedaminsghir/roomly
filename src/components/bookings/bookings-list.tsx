"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { cancelBookingAction, submitRatingAction, type ActionResult } from "@/actions/bookings";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { SubmitButton, ActionFeedback } from "@/components/ui/submit";
import { StatusBadge, Stars, Avatar, EmptyState, TimeRange } from "@/components/ui/core";
import { Input, Textarea, Field } from "@/components/ui/form";
import type { Dictionary } from "@/lib/i18n/dictionaries/fr";
import type { BookingStatus } from "@/lib/constants";
import { cn, formatTime12, formatDateShort } from "@/lib/utils";
import { CalendarX2, CalendarCheck2, Star } from "lucide-react";

export type BookingCard = {
  id: string;
  title: string;
  roomName: string;
  siteName: string;
  date: string;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  motif: string | null;
  purpose: string | null;
  createdBy: string;
  decidedBy: string | null;
  participants: string[];
  isPast: boolean;
  canRate: boolean;
  canCancel: boolean;
};

export function BookingsList({
  bookings,
  dict,
  locale,
  rateId,
}: {
  bookings: BookingCard[];
  dict: Dictionary;
  locale: string;
  rateId?: string;
}) {
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);
  const [ratingFor, setRatingFor] = useState<string | null>(rateId ?? null);
  const [ratingState, ratingFormAction] = useActionState<ActionResult | null, FormData>(
    submitRatingAction,
    null
  );
  const [stars, setStars] = useState(0);

  if (bookings.length === 0) {
    return (
      <EmptyState
        title={dict.bookings.emptyTitle}
        body={dict.bookings.emptyBody}
        icon={<CalendarCheck2 className="h-10 w-10" />}
      />
    );
  }

  const statusLabels: Record<BookingStatus, string> = {
    PENDING: dict.bookings.statusPending,
    APPROVED: dict.bookings.statusApproved,
    REJECTED: dict.bookings.statusRejected,
    CANCELLED: dict.bookings.statusCancelled,
  };

  return (
    <>
      <div className="grid gap-4">
        {bookings.map((b) => (
          <article key={b.id} className="card card-hover card-body">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="truncate text-base font-semibold">{b.title}</h3>
                  <StatusBadge status={b.status} label={statusLabels[b.status]} />
                  {b.isPast && b.status !== "APPROVED" && (
                    <span className="text-xs text-slate-400">{dict.bookings.past}</span>
                  )}
                </div>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                  {b.roomName} · {b.siteName} · {formatDateShort(b.date, locale)} ·{" "}
                  <TimeRange start={b.startTime} end={b.endTime} locale={locale} />
                </p>
                {b.purpose && (
                  <p className="mt-2 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">
                    {b.purpose}
                  </p>
                )}
                {b.status === "REJECTED" && b.motif && (
                  <p className="mt-2.5 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                    <strong>{dict.bookings.rejectedReason}:</strong> {b.motif}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span>
                    {dict.bookings.bookedBy} {b.createdBy}
                  </span>
                  {b.decidedBy && (
                    <span>
                      · {dict.bookings.decidedBy} {b.decidedBy}
                    </span>
                  )}
                  {b.participants.length > 0 && (
                    <span className="flex items-center gap-1">
                      · {dict.common.participants}:
                      {b.participants.map((name, i) => (
                        <span key={i} className="flex items-center gap-1">
                          {i > 0 && "،"}
                          <Avatar fullName={name} className="h-5 w-5 text-[9px]" />
                        </span>
                      ))}
                    </span>
                  )}
                </div>
              </div>

              {/* Actions -------------------------------------------------------------- */}
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {b.canRate && (
                  <button
                    type="button"
                    onClick={() => setRatingFor(b.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-amber-50 px-3 text-sm font-medium text-amber-700 transition hover:bg-amber-100 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20"
                  >
                    <Star className="h-4 w-4" />
                    {dict.bookings.rateNow}
                  </button>
                )}
                {b.canCancel && (
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(b.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-100 px-3 text-sm font-medium text-slate-700 transition hover:bg-rose-50 hover:text-rose-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                  >
                    <CalendarX2 className="h-4 w-4" />
                    {dict.bookings.cancelBooking}
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Cancel confirm ----------------------------------------------------------- */}
      <ConfirmDialog
        open={!!confirmCancel}
        onClose={() => setConfirmCancel(null)}
        onConfirm={() => {
          if (confirmCancel) cancelBookingAction(confirmCancel);
          setConfirmCancel(null);
        }}
        title={dict.bookings.cancelConfirmTitle}
        body={dict.bookings.cancelConfirmBody}
        confirmLabel={dict.bookings.cancelBooking}
        cancelLabel={dict.common.cancel}
        danger
      />

      {/* Rating modal --------------------------------------------------------------- */}
      <Modal
        open={!!ratingFor}
        onClose={() => setRatingFor(null)}
        title={dict.ratings.rateTitle}
        description={dict.ratings.subtitle}
      >
        {ratingState && <ActionFeedback ok={ratingState.ok} message={ratingState.message} />}
        <form action={ratingFormAction} className="space-y-4">
          <input type="hidden" name="bookingId" value={ratingFor ?? ""} />
          <input type="hidden" name="stars" value={stars} />

          <div>
            <p className="label">{dict.ratings.stars}</p>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setStars(n)}
                  aria-label={`${n}`}
                  className="p-0.5 transition hover:scale-110"
                >
                  <svg viewBox="0 0 20 20" className={cn("h-8 w-8", n <= stars ? "fill-amber-400" : "fill-slate-300 dark:fill-slate-600")}>
                    <path d="M9.05 2.93c.3-.92 1.6-.92 1.9 0l1.29 3.97a1 1 0 0 0 .95.69h4.16c.97 0 1.37 1.04.59 1.54l-3.37 2.45a1 1 0 0 0-.36 1.12l1.29 3.96c.3.92-.75 1.69-1.54 1.12l-3.37-2.45a1 1 0 0 0-1.18 0l-3.37 2.45c-.78.57-1.83-.2-1.54-1.12l1.29-3.96a1 1 0 0 0-.36-1.12L2.06 9.13c-.78-.5-.38-1.54.59-1.54h4.16a1 1 0 0 0 .95-.69l1.29-3.97Z" />
                  </svg>
                </button>
              ))}
              <span className="ms-2 text-sm text-slate-400">
                {stars > 0
                  ? [dict.ratings.stars1, dict.ratings.stars2, dict.ratings.stars3, dict.ratings.stars4, dict.ratings.stars5][stars - 1]
                  : ""}
              </span>
            </div>
          </div>

          <Field label={dict.ratings.comment} htmlFor="comment">
            <Textarea
              id="comment"
              name="comment"
              rows={3}
              maxLength={400}
              placeholder={dict.ratings.commentPlaceholder}
            />
          </Field>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRatingFor(null)}
              className="h-10 rounded-xl bg-slate-100 px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              {dict.common.close}
            </button>
            <SubmitButton>{dict.ratings.submit}</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}

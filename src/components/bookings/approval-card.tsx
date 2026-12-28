"use client";

import { useActionState, useState } from "react";
import { decideBookingAction, type ActionResult } from "@/actions/bookings";
import { SubmitButton, ActionFeedback } from "@/components/ui/submit";
import { StatusBadge, Avatar, TimeRange } from "@/components/ui/core";
import { Textarea } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import type { Dictionary } from "@/lib/i18n/dictionaries/fr";
import { formatTime12, formatDateShort } from "@/lib/utils";
import { Check, X } from "lucide-react";
import type { BookingStatus } from "@/lib/constants";

export type ApprovalItem = {
  id: string;
  title: string;
  purpose: string | null;
  roomName: string;
  siteName: string;
  date: string;
  startTime: string;
  endTime: string;
  requestedBy: string;
  participants: string[];
};

export function ApprovalCard({
  item,
  dict,
  locale,
}: {
  item: ApprovalItem;
  dict: Dictionary;
  locale: string;
}) {
  const [state, formAction] = useActionState<ActionResult | null, FormData>(decideBookingAction, null);
  const [rejecting, setRejecting] = useState(false);
  const [rejected, setRejected] = useState(false);

  // After a decision, the card collapses to a small confirmation line.
  if (state?.ok) {
    return (
      <div className="card card-body flex items-center gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-300">
        <Check className="h-4 w-4" />
        {state.message}
      </div>
    );
  }

  return (
    <article className="card card-body">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h3 className="truncate text-base font-semibold">{item.title}</h3>
            <StatusBadge status="PENDING" label={dict.bookings.statusPending} />
          </div>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {item.roomName} · {item.siteName} · {formatDateShort(item.date, locale)} ·{" "}
            <TimeRange start={item.startTime} end={item.endTime} locale={locale} />
          </p>
          {item.purpose && (
            <p className="mt-2 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">
              {item.purpose}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>
              {dict.approvals.requester}: <strong className="text-slate-600 dark:text-slate-300">{item.requestedBy}</strong>
            </span>
            <span>
              · {dict.approvals.withParticipants.replace("{count}", String(item.participants.length))}
            </span>
            <span className="flex items-center gap-1">
              {item.participants.map((name, i) => (
                <Avatar key={i} fullName={name} className="h-5 w-5 text-[9px]" />
              ))}
            </span>
          </div>
        </div>

        {state && !state.ok && (
          <div className="w-full">
            <ActionFeedback ok={false} message={state.message} />
          </div>
        )}

        {/* Decision buttons ---------------------------------------------------------- */}
        {!rejected ? (
          <div className="flex shrink-0 gap-2">
            <form action={formAction}>
              <input type="hidden" name="id" value={item.id} />
              <input type="hidden" name="status" value="APPROVED" />
              <SubmitButton className="!bg-emerald-600 hover:!bg-emerald-700">
                <Check className="h-4 w-4" />
                {dict.approvals.approve}
              </SubmitButton>
            </form>
            <button
              type="button"
              onClick={() => setRejecting(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-medium text-rose-600 ring-1 ring-rose-200 transition hover:bg-rose-50 dark:bg-slate-900 dark:ring-rose-900 dark:hover:bg-rose-500/10"
            >
              <X className="h-4 w-4" />
              {dict.approvals.reject}
            </button>
          </div>
        ) : null}
      </div>

      {/* Reject dialog with motif -------------------------------------------------- */}
      <Modal
        open={rejecting}
        onClose={() => setRejecting(false)}
        title={dict.approvals.reject}
        description={item.title}
      >
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="status" value="REJECTED" />
          <div>
            <p className="label">
              {dict.approvals.rejectReason} <span className="text-rose-500">*</span>
            </p>
            <Textarea
              name="motif"
              rows={3}
              maxLength={300}
              required
              placeholder={dict.approvals.rejectPlaceholder}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejecting(false)}
              className="h-10 rounded-xl bg-slate-100 px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              {dict.common.close}
            </button>
            <SubmitButton variant="danger">{dict.approvals.reject}</SubmitButton>
          </div>
        </form>
      </Modal>
    </article>
  );
}

export function DecidedRow({
  title,
  roomName,
  date,
  startTime,
  status,
  statusLabel,
}: {
  title: string;
  roomName: string;
  date: string;
  startTime: string;
  status: BookingStatus;
  statusLabel: string;
}) {
  return (
    <div className="flex items-center gap-3 px-5 py-3">
      <StatusBadge status={status} label={statusLabel} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title}</p>
        <p className="text-xs text-slate-400">{roomName}</p>
      </div>
      <span className="shrink-0 text-xs text-slate-400">
        {date} · {startTime}
      </span>
    </div>
  );
}

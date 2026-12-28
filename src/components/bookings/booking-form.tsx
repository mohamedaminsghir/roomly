"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createBookingAction, type ActionResult } from "@/actions/bookings";
import { Input, Field, Select, Textarea } from "@/components/ui/form";
import { SubmitButton, ActionFeedback } from "@/components/ui/submit";
import { Avatar } from "@/components/ui/core";
import type { Dictionary } from "@/lib/i18n/dictionaries/fr";
import { cn } from "@/lib/utils";
import { timeOptions } from "@/lib/constants";
import { AlertTriangle, ArrowRight, CheckCircle2, Search, UserPlus } from "lucide-react";

export type RoomOption = {
  id: string;
  name: string;
  siteName: string;
  capacity: number;
  equipment: string | null;
};

export type PersonOption = {
  id: string;
  fullName: string;
  department: string | null;
  role: string;
};

export function BookingForm({
  rooms,
  people,
  dict,
  currentUserId,
  minBookingMinutes,
}: {
  rooms: RoomOption[];
  people: PersonOption[];
  dict: Dictionary;
  currentUserId: string;
  minBookingMinutes: number;
}) {
  const [state, formAction] = useActionState<ActionResult | null, FormData>(createBookingAction, null);

  // Feedback is rendered right above the submit button (where the user is
  // looking) and scrolled into view, so a submitted request can never be missed.
  const feedbackRef = useRef<HTMLDivElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const [roomId, setRoomId] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");

  const [participantQuery, setParticipantQuery] = useState("");
  const [participants, setParticipants] = useState<string[]>([]);

  const [availability, setAvailability] = useState<
    { status: "idle" | "checking" | "conflict" | "free"; title?: string; start?: string; end?: string }
  >({ status: "idle" });

  useEffect(() => {
    if (!state) return;
    feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (state.ok) {
      // Success: clear the form so the next booking starts clean.
      setRoomId("");
      setDate(new Date().toISOString().slice(0, 10));
      setStartTime("09:00");
      setEndTime("10:00");
      setParticipantQuery("");
      setParticipants([]);
      setAvailability({ status: "idle" });
      formRef.current?.reset();
    }
  }, [state]);

  const others = people.filter((p) => p.id !== currentUserId);
  const filteredPeople = useMemo(() => {
    const q = participantQuery.trim().toLowerCase();
    if (!q) return others.slice(0, 6);
    return others
      .filter(
        (p) =>
          p.fullName.toLowerCase().includes(q) ||
          (p.department ?? "").toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [participantQuery, others]);

  const duration = useMemo(() => {
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    return eh * 60 + em - (sh * 60 + sm);
  }, [startTime, endTime]);

  const timeValid = duration >= minBookingMinutes;

  // Live availability check (debounced)
  useEffect(() => {
    if (!roomId || !date || !timeValid) {
      setAvailability({ status: "idle" });
      return;
    }
    let cancelled = false;
    setAvailability({ status: "checking" });
    const handle = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/availability?roomId=${roomId}&date=${date}&start=${startTime}&end=${endTime}`
        );
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (cancelled) return;
        if (data.conflict) {
          setAvailability({ status: "conflict", ...data.booking });
        } else {
          setAvailability({ status: "free" });
        }
      } catch {
        if (!cancelled) setAvailability({ status: "idle" });
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [roomId, date, startTime, endTime, timeValid]);

  const toggleParticipant = (id: string) =>
    setParticipants((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );

  return (
    <form action={formAction} ref={formRef} className="space-y-6">
      {/* Room ------------------------------------------------------------------ */}
      <Field label={dict.bookings.room} htmlFor="roomId" required>
        <Select
          id="roomId"
          name="roomId"
          required
          value={roomId}
          onChange={(e) => setRoomId(e.target.value)}
        >
          <option value="">{dict.bookings.roomPlaceholder}</option>
          {rooms.map((r) => (
            <option key={r.id} value={r.id}>
              {r.siteName} — {r.name} ({r.capacity})
            </option>
          ))}
        </Select>
      </Field>

      {/* Date & time ------------------------------------------------------------- */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={dict.bookings.date} htmlFor="date" required>
          <Input
            id="date"
            name="date"
            type="date"
            required
            value={date}
            min={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        <Field label={dict.bookings.starts} htmlFor="startTime" required>
          <Select
            id="startTime"
            name="startTime"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          >
            {timeOptions().map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={dict.bookings.ends} htmlFor="endTime" required>
          <Select
            id="endTime"
            name="endTime"
            required
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          >
            {timeOptions().map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {/* Duration + live availability --------------------------------------------- */}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-medium",
            timeValid
              ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              : "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300"
          )}
        >
          {dict.bookings.duration}: {duration > 0 ? duration : 0} {dict.common.minutes}
        </span>

        {availability.status === "checking" && (
          <span className="text-xs text-slate-400">{dict.common.loading}</span>
        )}
        {availability.status === "free" && (
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            {dict.rooms.freeNow}
          </span>
        )}
        {availability.status === "conflict" && (
          <span className="inline-flex items-start gap-1.5 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {dict.bookings.conflict}: {availability.title} ({availability.start} – {availability.end})
          </span>
        )}
      </div>

      {/* Title & purpose ------------------------------------------------------------ */}
      <Field label={dict.bookings.title} htmlFor="title" required>
        <Input
          id="title"
          name="title"
          required
          minLength={3}
          maxLength={120}
          placeholder={dict.bookings.titlePlaceholder}
        />
      </Field>
      <Field label={dict.bookings.purpose} htmlFor="purpose">
        <Textarea
          id="purpose"
          name="purpose"
          rows={3}
          maxLength={500}
          placeholder={dict.bookings.purposePlaceholder}
        />
      </Field>

      {/* Participants picker ---------------------------------------------------------- */}
      <div>
        <p className="label">{dict.bookings.participants}</p>
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={participantQuery}
            onChange={(e) => setParticipantQuery(e.target.value)}
            placeholder={dict.bookings.participantsPlaceholder}
            className="input ps-9"
          />
        </div>

        {participants.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {participants.map((id) => {
              const p = people.find((x) => x.id === id);
              if (!p) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleParticipant(id)}
                  className="flex items-center gap-2 rounded-full bg-teal-50 py-1 pe-3 ps-1.5 text-xs font-medium text-teal-700 transition hover:bg-teal-100 dark:bg-teal-500/10 dark:text-teal-300 dark:hover:bg-teal-500/20"
                >
                  <Avatar fullName={p.fullName} className="h-5 w-5 text-[10px]" />
                  {p.fullName}
                </button>
              );
            })}
          </div>
        )}

        <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
          {filteredPeople.map((p) => {
            const checked = participants.includes(p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => toggleParticipant(p.id)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-start text-sm transition",
                    checked
                      ? "border-teal-300 bg-teal-50/60 dark:border-teal-700 dark:bg-teal-500/10"
                      : "border-slate-200 hover:border-teal-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
                  )}
                >
                  <Avatar fullName={p.fullName} className="h-7 w-7" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{p.fullName}</span>
                    <span className="block truncate text-xs text-slate-400">
                      {p.department ?? p.role}
                    </span>
                  </span>
                  <UserPlus
                    className={cn(
                      "h-4 w-4 shrink-0",
                      checked ? "text-teal-600 dark:text-teal-300" : "text-slate-300 dark:text-slate-600"
                    )}
                  />
                </button>
              </li>
            );
          })}
        </ul>
        {participants.map((id) => (
          <input key={id} type="hidden" name="participants" value={id} />
        ))}
        {participants.length === 0 && (
          <p className="mt-2 text-xs text-slate-400">{dict.bookings.noParticipants}</p>
        )}
      </div>

      {/* Result feedback — adjacent to the submit button ------------------------- */}
      <div ref={feedbackRef} className="border-t border-slate-100 pt-5 dark:border-slate-800">
        {state && !state.ok && <ActionFeedback ok={false} message={state.message} />}
        {state && state.ok && (
          <div
            role="status"
            className="animate-fade-in rounded-xl border border-teal-200 bg-teal-50 p-4 dark:border-teal-800 dark:bg-teal-500/10"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-teal-600 dark:text-teal-300" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-teal-800 dark:text-teal-200">{dict.bookings.submitted}</p>
                <p className="mt-0.5 text-sm text-teal-700/80 dark:text-teal-300/80">
                  {dict.bookings.submittedBody}
                </p>
                <Link
                  href="/bookings"
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 underline-offset-2 hover:underline dark:text-teal-300"
                >
                  {dict.bookings.trackRequests}
                  <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <SubmitButton size="lg">{dict.bookings.submit}</SubmitButton>
      </div>
    </form>
  );
}

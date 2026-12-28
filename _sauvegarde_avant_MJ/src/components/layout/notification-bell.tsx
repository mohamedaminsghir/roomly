"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, Check, Trash2 } from "lucide-react";
import { cn, relativeTime } from "@/lib/utils";
import { markAllReadAction } from "@/actions/notifications";

type NotificationItem = {
  id: string;
  title: string;
  body: string;
  type: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
};

export type BellLabels = {
  title: string;
  empty: string;
  markAllRead: string;
  unread: string;
  markRead: string;
  viewAll: string;
  bellLabel: string;
};

export function NotificationBell({ labels, locale }: { labels: BellLabels; locale: string }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { items: NotificationItem[]; unread: number };
      setItems(data.items);
      setUnread(data.unread);
    } catch {
      /* network hiccup — retry on next tick */
    }
  }, []);

  useEffect(() => {
    refresh();
    timer.current = setInterval(refresh, 25_000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [refresh]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={labels.bellLabel}
        onClick={() => setOpen((v) => !v)}
        className="relative grid h-9 w-9 place-items-center rounded-xl text-slate-500 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-100 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute -top-1.5 -end-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-900">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute end-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-scale-in dark:border-slate-800 dark:bg-slate-900 sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <p className="text-sm font-semibold">{labels.title}</p>
            {unread > 0 && (
              <form action={markAllReadAction}>
                <button
                  type="submit"
                  className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-teal-600 transition hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-500/10"
                >
                  <Check className="h-3.5 w-3.5" />
                  {labels.markAllRead}
                </button>
              </form>
            )}
          </div>

          <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {items.length === 0 && (
              <li className="px-4 py-10 text-center text-sm text-slate-400">{labels.empty}</li>
            )}
            {items.slice(0, 10).map((n) => (
              <li
                key={n.id}
                className={cn(
                  "flex items-start gap-2.5 px-4 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/60",
                  !n.isRead && "bg-teal-50/60 dark:bg-teal-500/5"
                )}
              >
                <span
                  className={cn(
                    "mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full",
                    n.type.includes("approved")
                      ? "bg-emerald-500"
                      : n.type.includes("rejected")
                        ? "bg-rose-500"
                        : n.type.includes("cancelled")
                          ? "bg-slate-400"
                          : "bg-sky-500"
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{n.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                    {n.body}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {relativeTime(new Date(n.createdAt), locale)}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="border-t border-slate-100 px-4 py-2.5 text-center dark:border-slate-800">
            <Link
              href="/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-teal-600 hover:underline dark:text-teal-300"
            >
              {labels.viewAll}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

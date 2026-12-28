import { requireSession } from "@/lib/auth/guard";
import { getDictionary } from "@/lib/i18n";
import { listNotifications, unreadCount } from "@/lib/notification-service";
import {
  deleteNotificationAction,
  markAllReadAction,
  markOneReadAction,
} from "@/actions/notifications";
import { relativeTime } from "@/lib/utils";
import { Bell, Check, Trash2 } from "lucide-react";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const session = await requireSession();
  const { locale, dict } = await getDictionary();
  const [items, unread] = await Promise.all([
    listNotifications(session.uid, 100),
    unreadCount(session.uid),
  ]);

  return (
    <div className="page max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">{dict.notifications.title}</h1>
          <p className="page-subtitle">
            {unread > 0
              ? dict.notifications.unread.replace("{count}", String(unread))
              : dict.notifications.empty}
          </p>
        </div>
        {unread > 0 && (
          <form action={markAllReadAction}>
            <button className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-100 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
              <Check className="h-4 w-4" />
              {dict.notifications.markAllRead}
            </button>
          </form>
        )}
      </div>

      <div className="card mt-6 overflow-hidden">
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.length === 0 && (
            <li className="px-6 py-16 text-center">
              <Bell className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
              <p className="mt-3 text-sm text-slate-400">{dict.notifications.empty}</p>
            </li>
          )}
          {items.map((n) => (
            <li
              key={n.id}
              className={`flex items-start gap-3 px-5 py-4 transition ${
                n.isRead ? "" : "bg-teal-50/50 dark:bg-teal-500/5"
              }`}
            >
              <span
                className={`mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full ${
                  n.type.includes("approved")
                    ? "bg-emerald-500"
                    : n.type.includes("rejected")
                      ? "bg-rose-500"
                      : n.type.includes("cancelled")
                        ? "bg-slate-400"
                        : "bg-sky-500"
                }`}
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{n.title}</p>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{n.body}</p>
                <p className="mt-1 text-xs text-slate-400">{relativeTime(n.createdAt, locale)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {!n.isRead && (
                  <form action={markOneReadAction.bind(null, n.id)}>
                    <button
                      type="submit"
                      title={dict.notifications.markRead}
                      className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-teal-600 dark:hover:bg-slate-800"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  </form>
                )}
                <form action={deleteNotificationAction.bind(null, n.id)}>
                  <button
                    type="submit"
                    title={dict.common.delete}
                    className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

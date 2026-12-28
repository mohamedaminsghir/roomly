"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Building2,
  Calendar,
  CalendarRange,
  CheckCircle2,
  CircleHelp,
  ClipboardCheck,
  DoorOpen,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PlusCircle,
  Settings,
  Star,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { cn } from "@/lib/utils";
import { APP_VERSION } from "@/lib/constants";
import { LanguageSwitch } from "./language-switch";
import { ThemeToggle } from "./theme-toggle";
import { NotificationBell } from "./notification-bell";

export type NavItem = { href: string; label: string; icon: string; section: string };

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  rooms: DoorOpen,
  newBooking: PlusCircle,
  bookings: CalendarRange,
  approvals: ClipboardCheck,
  calendar: Calendar,
  users: Users,
  sites: MapPin,
  settings: Settings,
  faq: CircleHelp,
  profile: UserRound,
  ratings: Star,
  organization: Building2,
};

export type ShellLabels = {
  appName: string;
  tagline: string;
  logout: string;
  profile: string;
  organization: string;
  notifications: { title: string; empty: string; markAllRead: string; unread: string; markRead: string; viewAll: string; bellLabel: string };
};

export function AppShell({
  navItems,
  sectionTitles,
  labels,
  user,
  theme,
  locale,
  children,
}: {
  navItems: NavItem[];
  sectionTitles: Record<string, string>;
  labels: ShellLabels;
  user: { name: string; role: string; roleClass: string };
  theme: "dark" | "light";
  locale: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isActive = (href: string) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(href + "/"));

  const sections = Array.from(new Set(navItems.map((i) => i.section)));

  const SidebarContent = (
    <div className="flex h-full flex-col">
      <Link href="/dashboard" className="flex items-center gap-3 px-5 py-6">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-teal-600 text-white shadow-sm">
          <svg viewBox="0 0 32 32" className="h-6 w-6 fill-white">
            <path d="M9 10.5A2.5 2.5 0 0 1 11.5 8h9A2.5 2.5 0 0 1 23 10.5v7a2.5 2.5 0 0 1-2.5 2.5H14l-4.2 3.5c-.6.5-1.5 0-1.5-.8v-12Z" />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold tracking-tight">{labels.appName}</p>
          <p className="truncate text-xs text-slate-400 dark:text-slate-500">{labels.tagline}</p>
        </div>
      </Link>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-6">
        {sections.map((section) => (
          <div key={section}>
            <p className="nav-section-title">{sectionTitles[section] ?? ""}</p>
            {navItems
              .filter((i) => i.section === section)
              .map((item) => {
                const Icon = ICONS[item.icon] ?? LayoutDashboard;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={cn("nav-link", isActive(item.href) && "nav-link-active")}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-3 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={cn(
                "grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-semibold",
                user.roleClass
              )}
            >
              {user.name
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() ?? "")
                .join("")}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-slate-400">{user.role}</p>
            </div>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              title={labels.logout}
              aria-label={labels.logout}
              className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
            >
              <LogOut className="h-[18px] w-[18px] rtl:-scale-x-100" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-72 border-e border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="close menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
          />
          <aside className="absolute inset-y-0 start-0 w-72 animate-scale-in border-e border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="absolute end-3 top-4 z-10 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="close"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-h-screen flex-col lg:ps-72">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:px-6">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
            aria-label="open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex min-w-0 items-center gap-2">
            <p className="hidden text-sm font-medium text-slate-400 sm:block">
              {labels.organization}
            </p>
          </div>

          <div className="ms-auto flex items-center gap-2">
            <NotificationBell labels={labels.notifications} locale={locale} />
            <LanguageSwitch compact />
            <ThemeToggle initial={theme} />
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
          © {new Date().getFullYear()} {labels.appName} · v{APP_VERSION}
        </footer>
      </div>
    </div>
  );
}

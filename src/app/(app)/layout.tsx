import { cookies } from "next/headers";
import { requireSession } from "@/lib/auth/guard";
import { getDictionary } from "@/lib/i18n";
import { ROLE_STYLES } from "@/lib/utils";
import { THEME_COOKIE } from "@/lib/constants";
import { organizationName } from "@/lib/settings-service";
import { AppShell, type NavItem } from "@/components/layout/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const { locale, dict } = await getDictionary();
  const jar = await cookies();
  const theme = jar.get(THEME_COOKIE)?.value === "dark" ? "dark" : "light";
  const org = await organizationName();

  const nav = (role: string): NavItem[] => {
    const common: NavItem[] = [
      { href: "/dashboard", label: dict.nav.dashboard, icon: "dashboard", section: "main" },
    ];
    if (role === "ADMIN") {
      return [
        ...common,
        { href: "/bookings/new", label: dict.nav.newBooking, icon: "newBooking", section: "bookings" },
        { href: "/bookings", label: dict.nav.allBookings, icon: "bookings", section: "bookings" },
        { href: "/approvals", label: dict.nav.approvals, icon: "approvals", section: "bookings" },
        { href: "/calendar", label: dict.nav.calendar, icon: "calendar", section: "bookings" },
        { href: "/rooms", label: dict.nav.rooms, icon: "rooms", section: "spaces" },
        { href: "/sites", label: dict.nav.sites, icon: "sites", section: "spaces" },
        { href: "/users", label: dict.nav.users, icon: "users", section: "admin" },
        { href: "/ratings", label: dict.nav.ratings, icon: "ratings", section: "admin" },
        { href: "/settings", label: dict.nav.settings, icon: "settings", section: "admin" },
        { href: "/faq", label: dict.nav.faq, icon: "faq", section: "support" },
        { href: "/profile", label: dict.nav.profile, icon: "profile", section: "support" },
      ];
    }
    if (role === "SECRETARY") {
      return [
        ...common,
        { href: "/bookings/new", label: dict.nav.newBooking, icon: "newBooking", section: "bookings" },
        { href: "/bookings", label: dict.nav.allBookings, icon: "bookings", section: "bookings" },
        { href: "/approvals", label: dict.nav.approvals, icon: "approvals", section: "bookings" },
        { href: "/calendar", label: dict.nav.calendar, icon: "calendar", section: "bookings" },
        { href: "/rooms", label: dict.nav.rooms, icon: "rooms", section: "spaces" },
        { href: "/faq", label: dict.nav.faq, icon: "faq", section: "support" },
        { href: "/profile", label: dict.nav.profile, icon: "profile", section: "support" },
      ];
    }
    return [
      ...common,
      { href: "/bookings/new", label: dict.nav.newBooking, icon: "newBooking", section: "bookings" },
      { href: "/bookings", label: dict.nav.myBookings, icon: "bookings", section: "bookings" },
      { href: "/calendar", label: dict.nav.calendar, icon: "calendar", section: "bookings" },
      { href: "/rooms", label: dict.nav.rooms, icon: "rooms", section: "spaces" },
      { href: "/faq", label: dict.nav.faq, icon: "faq", section: "support" },
      { href: "/profile", label: dict.nav.profile, icon: "profile", section: "support" },
    ];
  };

  const roleLabel =
    session.role === "ADMIN"
      ? dict.roles.admin
      : session.role === "SECRETARY"
        ? dict.roles.secretary
        : dict.roles.employee;

  const sectionTitles: Record<string, string> = {
    main: org,
    bookings: dict.nav.bookingSection,
    spaces: dict.nav.spaceSection,
    admin: dict.nav.administration,
    support: "",
  };

  return (
    <AppShell
      navItems={nav(session.role)}
      sectionTitles={sectionTitles}
      labels={{
        appName: org,
        tagline: dict.common.tagline,
        logout: dict.nav.logout,
        profile: dict.nav.profile,
        organization: "",
        notifications: {
          title: dict.notifications.title,
          empty: dict.notifications.empty,
          markAllRead: dict.notifications.markAllRead,
          unread: dict.notifications.unread,
          markRead: dict.notifications.markRead,
          viewAll: dict.notifications.viewAll,
          bellLabel: dict.notifications.bellLabel,
        },
      }}
      user={{ name: session.name, role: roleLabel, roleClass: ROLE_STYLES[session.role] }}
      theme={theme}
      locale={locale}
    >
      {children}
    </AppShell>
  );
}

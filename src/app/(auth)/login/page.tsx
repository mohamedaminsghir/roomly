import { redirect } from "next/navigation";
import { getFreshSession } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/auth/redirect";
import { getDictionary } from "@/lib/i18n";
import { organizationName } from "@/lib/settings-service";
import LoginForm from "./login-form";
import { LanguageSwitch } from "@/components/layout/language-switch";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Building2, CalendarCheck2, CheckCircle2, Star } from "lucide-react";

export const metadata = { title: "Connexion" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  // Fresh check — a signed-but-ghost cookie (user deleted/deactivated) must
  // land on the login form, not bounce back to /dashboard in a redirect loop.
  const session = await getFreshSession();
  if (session) redirect("/dashboard");

  // Open-redirect hardening: only internal forward-only paths survive.
  const next = safeNextPath((await searchParams).next);

  const { dict } = await getDictionary();
  const org = await organizationName();

  const features = [
    { icon: Building2, label: dict.login.featureRooms },
    { icon: CheckCircle2, label: dict.login.featureApprovals },
    { icon: CalendarCheck2, label: dict.login.featureCalendar },
    { icon: Star, label: dict.login.featureRatings },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950 lg:flex-row">
      {/* Brand panel */}
      <aside className="relative flex min-h-[240px] flex-col justify-between overflow-hidden bg-teal-700 p-8 text-white lg:w-[46%] lg:p-14 dark:bg-teal-900">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, #fff 2px, transparent 2.5px), radial-gradient(circle at 70% 60%, #fff 1.5px, transparent 2px)",
            backgroundSize: "80px 80px, 120px 120px",
          }}
        />
        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15 text-2xl backdrop-blur">
              <svg viewBox="0 0 32 32" className="h-7 w-7 fill-white">
                <path d="M9 10.5A2.5 2.5 0 0 1 11.5 8h9A2.5 2.5 0 0 1 23 10.5v7a2.5 2.5 0 0 1-2.5 2.5H14l-4.2 3.5c-.6.5-1.5 0-1.5-.8v-12Z" />
              </svg>
            </span>
            <div>
              <p className="text-xl font-bold tracking-tight">{org}</p>
              <p className="text-sm text-white/70">{dict.common.tagline}</p>
            </div>
          </div>

          <h1 className="mt-12 max-w-md text-3xl font-semibold leading-snug tracking-tight lg:mt-20 lg:text-4xl">
            {dict.login.welcomeTitle}
          </h1>
          <p className="mt-4 max-w-md text-white/80">{dict.login.welcomeBody}</p>

          <ul className="mt-10 grid max-w-md gap-3 sm:grid-cols-2">
            {features.map((f) => (
              <li
                key={f.label}
                className="flex items-center gap-2.5 rounded-xl bg-white/10 px-3.5 py-3 text-sm backdrop-blur"
              >
                <f.icon className="h-5 w-5 shrink-0 text-teal-200" />
                <span>{f.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative mt-10 text-xs text-white/50">
          © {new Date().getFullYear()} {org}. {dict.footer.rights}
        </p>
      </aside>

      {/* Form panel */}
      <main className="relative flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="absolute end-4 top-4 flex items-center gap-2">
          <LanguageSwitch compact />
          <ThemeToggle />
        </div>

        <div className="w-full max-w-md">
          <div className="card card-body">
            <h2 className="text-xl font-semibold tracking-tight">{dict.login.title}</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{dict.login.subtitle}</p>
            <LoginForm dict={dict} next={next} />
          </div>

          <div className="card mt-5 border-dashed card-body">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              {dict.login.demoTitle}{" "}
              <span className="normal-case font-normal">— {dict.login.demoHint}</span>
            </p>
            <div className="mt-3 grid gap-1 font-mono text-xs text-slate-600 dark:text-slate-300">
              <span>admin@roomly.local · Admin@2026</span>
              <span>secretary@roomly.local · Secret@2026</span>
              <span>karim@roomly.local · Karim@2026</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

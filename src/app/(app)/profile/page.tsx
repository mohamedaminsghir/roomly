import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/guard";
import { redirect } from "next/navigation";
import { getDictionary } from "@/lib/i18n";
import { Avatar } from "@/components/ui/core";
import ChangePasswordForm from "./change-password-form";
import { ShieldCheck } from "lucide-react";
import { formatDateShort } from "@/lib/utils";

export const metadata = { title: "Mon profil" };

export default async function ProfilePage() {
  const session = await requireSession();
  const { locale, dict } = await getDictionary();

  const user = await prisma.user.findUnique({
    where: { id: session.uid },
    select: {
      fullName: true,
      username: true,
      email: true,
      role: true,
      department: true,
      phone: true,
      createdAt: true,
    },
  });
  // A session that outlived its user (database reset) self-heals to /login
  // instead of rendering an empty page.
  if (!user) redirect("/login");

  const roleLabel =
    user.role === "ADMIN"
      ? dict.roles.admin
      : user.role === "SECRETARY"
        ? dict.roles.secretary
        : dict.roles.employee;

  return (
    <div className="page max-w-4xl">
      <div>
        <h1 className="page-title">{dict.profile.title}</h1>
        <p className="page-subtitle">{dict.profile.subtitle}</p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Identity card ------------------------------------------------------------ */}
        <section className="card card-body">
          <div className="flex items-center gap-4">
            <Avatar fullName={user.fullName} className="h-14 w-14 text-lg" />
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold">{user.fullName}</p>
              <p className="truncate text-sm text-slate-400">{roleLabel}</p>
            </div>
          </div>

          <dl className="mt-6 space-y-3.5 text-sm">
            {[
              [dict.profile.username, user.username],
              [dict.profile.email, user.email],
              [dict.profile.department, user.department ?? "—"],
              [dict.profile.phone, user.phone ?? "—"],
              [dict.profile.memberSince, formatDateShort(user.createdAt.toISOString().slice(0, 10), locale)],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4">
                <dt className="text-slate-400">{label}</dt>
                <dd className="min-w-0 truncate font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Security ------------------------------------------------------------------ */}
        <section className="card card-body">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-300" />
            {dict.profile.securityTitle}
          </h2>
          <p className="mt-1 text-xs text-slate-400">{dict.profile.passwordPolicy}</p>
          <ChangePasswordForm dict={dict} />
        </section>
      </div>
    </div>
  );
}

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center dark:bg-slate-950">
      <p className="text-6xl font-bold text-teal-600/30 dark:text-teal-400/20">404</p>
      <h1 className="text-xl font-semibold">Page introuvable · الصفحة غير موجودة</h1>
      <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">
        Cette page n&apos;existe pas ou a été déplacée. · هذه الصفحة غير موجودة.
      </p>
      <Link
        href="/dashboard"
        className="mt-2 inline-flex h-10 items-center rounded-xl bg-teal-600 px-5 text-sm font-medium text-white shadow-sm transition hover:bg-teal-700"
      >
        Tableau de bord · لوحة التحكم
      </Link>
    </div>
  );
}

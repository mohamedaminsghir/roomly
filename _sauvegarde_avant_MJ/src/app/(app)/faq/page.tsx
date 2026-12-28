import { requireSession } from "@/lib/auth/guard";
import { getDictionary } from "@/lib/i18n";
import { CircleHelp } from "lucide-react";

export const metadata = { title: "Questions fréquentes" };

export default async function FaqPage() {
  await requireSession();
  const { dict } = await getDictionary();

  return (
    <div className="page max-w-3xl">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-300">
          <CircleHelp className="h-6 w-6" />
        </span>
        <div>
          <h1 className="page-title">{dict.faq.title}</h1>
          <p className="page-subtitle">{dict.faq.subtitle}</p>
        </div>
      </div>

      <div className="card mt-6 divide-y divide-slate-100 dark:divide-slate-800">
        {dict.faq.items.map((item, i) => (
          <details key={i} className="faq-item group">
            <summary className="flex items-center gap-3 px-5 py-4">
              <svg viewBox="0 0 20 20" className="chevron h-4 w-4 shrink-0 fill-slate-400" aria-hidden>
                <path d="M7 5l6 5-6 5V5z" />
              </svg>
              <span className="text-sm font-medium">{item.q}</span>
            </summary>
            <p className="px-5 pb-4 ps-12 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {item.a}
            </p>
          </details>
        ))}
      </div>
    </div>
  );
}

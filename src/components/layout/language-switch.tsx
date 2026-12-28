"use client";

import { Languages } from "lucide-react";
import { setLocaleAction } from "@/actions/auth";
import { cn } from "@/lib/utils";

/** Switches the UI language (FR / AR) via a server action + cookie. */
export function LanguageSwitch({ compact }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-xl bg-white/70 p-1 text-xs font-medium shadow-sm ring-1 ring-slate-200 backdrop-blur dark:bg-slate-900/70 dark:ring-slate-700",
        compact && "text-slate-600 dark:text-slate-300"
      )}
      role="group"
      aria-label="language"
    >
      <Languages className="mx-1.5 h-4 w-4 text-slate-400" aria-hidden />
      <LangButton target="fr" label="FR" />
      <LangButton target="ar" label="عربية" />
    </div>
  );
}

function LangButton({ target, label }: { target: string; label: string }) {
  return (
    <button
      type="button"
      onClick={() => setLocaleAction(target)}
      className="rounded-lg px-2.5 py-1.5 transition hover:bg-teal-50 hover:text-teal-700 dark:hover:bg-teal-500/10 dark:hover:text-teal-300"
    >
      {label}
    </button>
  );
}

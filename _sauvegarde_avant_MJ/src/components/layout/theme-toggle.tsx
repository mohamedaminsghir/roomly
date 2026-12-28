"use client";

import { Moon, Sun } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { setThemeAction } from "@/actions/auth";
import { cn } from "@/lib/utils";

/** Light/dark toggle — reads nothing, optimistically flips then persists via cookie. */
export function ThemeToggle({ initial }: { initial?: "dark" | "light" }) {
  const [optimisticTheme, setOptimisticTheme] = useOptimistic(initial ?? "light");
  const [, startTransition] = useTransition();
  const isDark = optimisticTheme === "dark";

  return (
    <button
      type="button"
      aria-label={isDark ? "Activer le mode clair" : "Activer le mode sombre"}
      onClick={() =>
        startTransition(async () => {
          setOptimisticTheme(isDark ? "light" : "dark");
          await setThemeAction(isDark ? "light" : "dark");
        })
      }
      className={cn(
        "grid h-9 w-9 place-items-center rounded-xl shadow-sm ring-1 transition",
        isDark
          ? "bg-slate-800 text-amber-300 ring-slate-700 hover:bg-slate-700"
          : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-100"
      )}
    >
      {isDark ? <Sun className="h-4.5 w-4.5 h-5 w-5" /> : <Moon className="h-4.5 w-4.5 h-5 w-5" />}
    </button>
  );
}

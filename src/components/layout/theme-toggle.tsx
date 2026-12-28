"use client";

import { Moon, Sun } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { setThemeAction } from "@/actions/auth";
import { cn } from "@/lib/utils";

/**
 * Light/dark toggle.
 *
 * The `dark` class on <html> is rendered server-side from the theme cookie
 * (zero flash on load). On click the class is flipped on <html> IMMEDIATELY
 * from the client — the visual change can never get stuck behind a server
 * round-trip. Persistence is double:
 *   1. `document.cookie` right away (survives even if the action fails),
 *   2. `setThemeAction` which stores it and refreshes the server layout,
 *      keeping the server-rendered value in sync for future navigations.
 */
export function ThemeToggle({ initial }: { initial?: "dark" | "light" }) {
  const [theme, setTheme] = useState<"dark" | "light">(initial ?? "light");

  // Follow the server value if the layout re-renders with a fresh cookie
  // (soft navigation, language switch, another tab changing the theme).
  useEffect(() => {
    if (initial) setTheme(initial);
  }, [initial]);

  const toggle = useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    // 1. Immediate visual flip — never round-trips through the server.
    document.documentElement.classList.toggle("dark", next === "dark");
    // 2. Persist client-side straight away.
    document.cookie = `roomly_theme=${next};path=/;max-age=${60 * 60 * 24 * 365};samesite=lax`;
    // 3. Persist server-side so future server renders agree.
    void setThemeAction(next);
  }, [theme]);

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      aria-label={isDark ? "Activer le mode clair" : "Activer le mode sombre"}
      aria-pressed={isDark}
      onClick={toggle}
      className={cn(
        "grid h-9 w-9 place-items-center rounded-xl shadow-sm ring-1 transition",
        isDark
          ? "bg-slate-800 text-amber-300 ring-slate-700 hover:bg-slate-700"
          : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-100"
      )}
    >
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}

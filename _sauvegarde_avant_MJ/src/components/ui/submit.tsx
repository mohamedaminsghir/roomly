"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Submit button that shows a spinner automatically while a server action runs. */
export function SubmitButton({
  children,
  className,
  variant = "primary",
  size = "md",
  formAction,
  name,
  value,
  title,
}: {
  children: React.ReactNode;
  className?: string;
  variant?: "primary" | "secondary" | "danger" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  formAction?: (formData: FormData) => void | Promise<void>;
  name?: string;
  value?: string;
  title?: string;
}) {
  const { pending } = useFormStatus();

  const variants = {
    primary:
      "bg-teal-600 text-white shadow-sm hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500",
    secondary:
      "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700",
    danger: "bg-rose-600 text-white shadow-sm hover:bg-rose-700",
    outline:
      "border border-slate-300 bg-white text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800",
    ghost: "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
  } as const;
  const sizes = {
    sm: "h-8 px-3 text-xs",
    md: "h-10 px-4 text-sm",
    lg: "h-11 px-5 text-sm",
  } as const;

  return (
    <button
      type="submit"
      formAction={formAction}
      name={name}
      value={value}
      title={title}
      disabled={pending}
      className={cn(
        "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition-all",
        "disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

/** Inline feedback (success / error) rendered from server action results. */
export function ActionFeedback({
  ok,
  message,
}: {
  ok: boolean;
  message: string;
}) {
  return (
    <div
      className={cn(
        "mb-4 flex items-start gap-2 rounded-xl px-3.5 py-3 text-sm",
        ok
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
          : "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"
      )}
      role="status"
    >
      <span
        className={cn(
          "mt-0.5 inline-block h-2 w-2 shrink-0 rounded-full",
          ok ? "bg-emerald-500" : "bg-rose-500"
        )}
      />
      <span>{message}</span>
    </div>
  );
}

/** Simple copy-to-clipboard chip (used for generated passwords). */
export function CopyButton({ text, labels }: { text: string; labels: { copy: string; copied: string } }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        const btn = e.currentTarget;
        navigator.clipboard?.writeText(text);
        const prev = btn.textContent;
        btn.textContent = labels.copied;
        setTimeout(() => (btn.textContent = prev ?? labels.copy), 1600);
      }}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-teal-50 px-2.5 text-xs font-medium text-teal-700 transition hover:bg-teal-100 dark:bg-teal-500/10 dark:text-teal-300 dark:hover:bg-teal-500/20"
    >
      {labels.copy}
    </button>
  );
}

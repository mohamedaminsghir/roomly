"use client";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center dark:bg-slate-950">
      <p className="text-5xl">⚠️</p>
      <h1 className="text-xl font-semibold">Une erreur est survenue · حدث خطأ ما</h1>
      <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">
        Veuillez réessayer. يرجى المحاولة مرة أخرى.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-2 inline-flex h-10 items-center rounded-xl bg-teal-600 px-5 text-sm font-medium text-white shadow-sm transition hover:bg-teal-700"
      >
        Réessayer · إعادة المحاولة
      </button>
    </div>
  );
}

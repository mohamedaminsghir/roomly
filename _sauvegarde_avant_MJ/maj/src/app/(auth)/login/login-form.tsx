"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "@/actions/auth";
import { Input, Field } from "@/components/ui/form";
import { SubmitButton, ActionFeedback } from "@/components/ui/submit";
import type { Dictionary } from "@/lib/i18n/dictionaries/fr";

export default function LoginForm({ dict, next }: { dict: Dictionary; next: string | null }) {
  const [state, formAction] = useActionState<LoginState, FormData>(loginAction, null);

  return (
    <form action={formAction} className="mt-6 space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />
      {state && !state.ok && <ActionFeedback ok={false} message={state.message} />}

      <Field label={dict.login.email} htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="prenom.nom@organisation.com"
          required
        />
      </Field>

      <Field label={dict.login.password} htmlFor="password">
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          required
        />
      </Field>

      <SubmitButton className="w-full" size="lg">
        {dict.login.submit}
      </SubmitButton>
    </form>
  );
}

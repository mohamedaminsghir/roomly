"use client";

import { useActionState } from "react";
import { changeMyPasswordAction } from "@/actions/auth";
import { Input, Field } from "@/components/ui/form";
import { SubmitButton, ActionFeedback } from "@/components/ui/submit";
import type { Dictionary } from "@/lib/i18n/dictionaries/fr";
import { KeyRound } from "lucide-react";

export default function ChangePasswordForm({ dict }: { dict: Dictionary }) {
  const [state, formAction] = useActionState<{ ok: boolean; message: string } | null, FormData>(
    changeMyPasswordAction,
    null
  );

  return (
    <form action={formAction} className="mt-5 space-y-4">
      {state && <ActionFeedback ok={state.ok} message={state.message} />}
      <Field label={dict.profile.currentPassword} htmlFor="currentPassword" required>
        <Input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
        />
      </Field>
      <Field label={dict.profile.newPassword} htmlFor="newPassword" required>
        <Input
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
        />
      </Field>
      <Field label={dict.profile.confirmPassword} htmlFor="confirmPassword" required>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
        />
      </Field>
      <div className="flex justify-end pt-1">
        <SubmitButton>
          <KeyRound className="h-4 w-4" />
          {dict.profile.changePassword}
        </SubmitButton>
      </div>
    </form>
  );
}

import { requireRole } from "@/lib/auth/guard";
import { getDictionary } from "@/lib/i18n";
import { getSettings } from "@/lib/settings-service";
import { updateSettingsFormAction } from "@/actions/admin";
import { Input, Field } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit";
import { Building2, SlidersHorizontal } from "lucide-react";

export const metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  await requireRole(["ADMIN"]);
  const { dict } = await getDictionary();
  const settings = await getSettings();

  return (
    <div className="page max-w-3xl">
      <div>
        <h1 className="page-title">{dict.settings.title}</h1>
        <p className="page-subtitle">{dict.settings.subtitle}</p>
      </div>

      <form action={updateSettingsFormAction} className="mt-6 space-y-6">
        {/* Organization -------------------------------------------------------------- */}
        <section className="card card-body">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Building2 className="h-4 w-4 text-teal-600 dark:text-teal-300" />
            {dict.settings.organization}
          </h2>
          <div className="mt-4">
            <Field label={dict.settings.organizationName} htmlFor="organizationName" required>
              <Input
                id="organizationName"
                name="organizationName"
                defaultValue={settings.organizationName}
                required
                minLength={2}
                maxLength={60}
              />
            </Field>
          </div>
        </section>

        {/* Booking rules ---------------------------------------------------------------- */}
        <section className="card card-body">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <SlidersHorizontal className="h-4 w-4 text-teal-600 dark:text-teal-300" />
            {dict.settings.rules}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field
              label={dict.settings.cancellationDeadline}
              htmlFor="cancellationDeadlineHours"
              required
            >
              <Input
                id="cancellationDeadlineHours"
                name="cancellationDeadlineHours"
                type="number"
                min={1}
                max={168}
                defaultValue={settings.cancellationDeadlineHours}
                required
              />
            </Field>
            <Field label={dict.settings.ratingLock} htmlFor="ratingLockHours" required>
              <Input
                id="ratingLockHours"
                name="ratingLockHours"
                type="number"
                min={0}
                max={168}
                defaultValue={settings.ratingLockHours}
                required
              />
            </Field>
            <Field label={dict.settings.maxAdvance} htmlFor="maxAdvanceDays" required>
              <Input
                id="maxAdvanceDays"
                name="maxAdvanceDays"
                type="number"
                min={1}
                max={365}
                defaultValue={settings.maxAdvanceDays}
                required
              />
            </Field>
            <Field label={dict.settings.minBooking} htmlFor="minBookingMinutes" required>
              <Input
                id="minBookingMinutes"
                name="minBookingMinutes"
                type="number"
                min={15}
                max={480}
                defaultValue={settings.minBookingMinutes}
                required
              />
            </Field>
          </div>
        </section>

        <div className="flex justify-end">
          <SubmitButton size="lg">{dict.common.save}</SubmitButton>
        </div>
      </form>
    </div>
  );
}

"use client";

import { useActionState, useState } from "react";
import { createSiteAction, updateSiteAction, deleteSiteAction } from "@/actions/admin";
import { Modal, ConfirmDialog } from "@/components/ui/modal";
import { Input, Field } from "@/components/ui/form";
import { SubmitButton, ActionFeedback } from "@/components/ui/submit";
import type { ActionResult } from "@/actions/bookings";
import type { Dictionary } from "@/lib/i18n/dictionaries/fr";
import { MapPin, Pencil, PlusCircle, Trash2, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type SiteRow = {
  id: string;
  name: string;
  address: string | null;
  roomsCount: number;
};

export function SitesManager({
  sites,
  dict,
}: {
  sites: SiteRow[];
  dict: Dictionary;
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<SiteRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SiteRow | null>(null);
  const [createState, createFormAction] = useActionState<ActionResult | null, FormData>(
    createSiteAction,
    null
  );
  const [editState, editFormAction] = useActionState<ActionResult | null, FormData>(
    updateSiteAction,
    null
  );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="page-subtitle">{dict.sites.subtitle}</p>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal-600 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-teal-700"
        >
          <PlusCircle className="h-4 w-4" />
          {dict.sites.add}
        </button>
      </div>

      {(createState || editState) && (
        <div className="mt-4">
          <ActionFeedback
            ok={(createState?.ok ?? true) && (editState?.ok ?? true)}
            message={(createState ?? editState)?.message ?? ""}
          />
        </div>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {sites.map((s) => (
          <div key={s.id} className="card card-body">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-300">
                  <Building2 className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold leading-tight">{s.name}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                    {s.address ? <><MapPin className="h-3 w-3" /> {s.address}</> : "—"}
                  </p>
                </div>
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setEditing(s)}
                  title={dict.sites.edit}
                  className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(s)}
                  title={dict.sites.delete}
                  className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            <p className={cn("mt-4 border-t border-slate-100 pt-3 text-xs dark:border-slate-800",
              s.roomsCount === 0 ? "text-slate-400" : "text-slate-500 dark:text-slate-400")}>
              {s.roomsCount > 0
                ? dict.sites.roomsCount.replace("{count}", String(s.roomsCount))
                : dict.sites.noRooms}
            </p>
          </div>
        ))}
      </div>

      {/* Create modal ------------------------------------------------------------- */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={dict.sites.add}>
        {createState && <ActionFeedback ok={createState.ok} message={createState.message} />}
        <form action={createFormAction} className="space-y-4">
          <Field label={dict.sites.name} htmlFor="s-name" required>
            <Input id="s-name" name="name" required minLength={2} maxLength={80} />
          </Field>
          <Field label={dict.sites.address} htmlFor="s-address">
            <Input id="s-address" name="address" maxLength={160} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="h-10 rounded-xl bg-slate-100 px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              {dict.common.close}
            </button>
            <SubmitButton>{dict.common.create}</SubmitButton>
          </div>
        </form>
      </Modal>

      {/* Edit modal ----------------------------------------------------------------- */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={dict.sites.edit}>
        {editState && <ActionFeedback ok={editState.ok} message={editState.message} />}
        {editing && (
          <form action={editFormAction} className="space-y-4">
            <input type="hidden" name="id" value={editing.id} />
            <Field label={dict.sites.name} htmlFor="se-name" required>
              <Input id="se-name" name="name" defaultValue={editing.name} required minLength={2} />
            </Field>
            <Field label={dict.sites.address} htmlFor="se-address">
              <Input id="se-address" name="address" defaultValue={editing.address ?? ""} maxLength={160} />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-10 rounded-xl bg-slate-100 px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
              >
                {dict.common.close}
              </button>
              <SubmitButton>{dict.common.save}</SubmitButton>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteSiteAction(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title={dict.sites.delete}
        body={
          deleteTarget && deleteTarget.roomsCount > 0
            ? dict.sites.deleteBlocked
            : dict.common.deleteConfirmBody
        }
        confirmLabel={dict.common.delete}
        cancelLabel={dict.common.cancel}
        danger
      />
    </div>
  );
}

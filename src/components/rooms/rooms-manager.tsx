"use client";

import { useActionState, useState } from "react";
import { createRoomAction, updateRoomAction, toggleRoomAction, deleteRoomAction } from "@/actions/admin";
import { Modal, ConfirmDialog } from "@/components/ui/modal";
import { Input, Field, Select, Textarea } from "@/components/ui/form";
import { SubmitButton, ActionFeedback } from "@/components/ui/submit";
import type { ActionResult } from "@/actions/bookings";
import type { Dictionary } from "@/lib/i18n/dictionaries/fr";
import { Pencil, PlusCircle, Trash2, Power } from "lucide-react";
import { cn } from "@/lib/utils";

export type RoomRow = {
  id: string;
  name: string;
  siteId: string;
  siteName: string;
  capacity: number;
  floor: string | null;
  equipment: string | null;
  secretaryId: string | null;
  isActive: boolean;
};

export type SiteOption = { id: string; name: string };
export type SecretaryOption = { id: string; fullName: string };

export function RoomsManager({
  rooms,
  sites,
  secretaries,
  dict,
}: {
  rooms: RoomRow[];
  sites: SiteOption[];
  secretaries: SecretaryOption[];
  dict: Dictionary;
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<RoomRow | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<RoomRow | null>(null);
  const [createState, createFormAction] = useActionState<ActionResult | null, FormData>(
    createRoomAction,
    null
  );
  const [editState, editFormAction] = useActionState<ActionResult | null, FormData>(
    updateRoomAction,
    null
  );
  const [toggleTarget, setToggleTarget] = useState<RoomRow | null>(null);

  return (
    <div className="card mt-6 overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <p className="text-sm font-semibold">{dict.rooms.count.replace("{count}", String(rooms.length))}</p>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 text-sm font-medium text-white shadow-sm transition hover:bg-teal-700"
        >
          <PlusCircle className="h-4 w-4" />
          {dict.rooms.add}
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>{dict.common.room}</th>
              <th>{dict.common.site}</th>
              <th>{dict.common.capacity}</th>
              <th>{dict.rooms.assignSecretary}</th>
              <th>{dict.common.status}</th>
              <th className="text-end">{dict.common.actions}</th>
            </tr>
          </thead>
          <tbody>
            {rooms.map((r) => (
              <tr key={r.id} className={cn(!r.isActive && "opacity-60")}>
                <td>
                  <p className="font-medium">{r.name}</p>
                  <p className="text-xs text-slate-400">{r.floor ?? "—"}</p>
                </td>
                <td className="text-slate-500 dark:text-slate-400">{r.siteName}</td>
                <td>{r.capacity}</td>
                <td className="text-slate-500 dark:text-slate-400">
                  {secretaries.find((s) => s.id === r.secretaryId)?.fullName ?? dict.rooms.noSecretary}
                </td>
                <td>
                  <span
                    className={cn(
                      "badge",
                      r.isActive
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/30"
                        : "bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-500/10 dark:text-slate-300 dark:ring-slate-400/30"
                    )}
                  >
                    {r.isActive ? dict.rooms.statusActive : dict.rooms.statusInactive}
                  </span>
                </td>
                <td>
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setEditing(r)}
                      title={dict.common.edit}
                      className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setToggleTarget(r)}
                      title={r.isActive ? dict.rooms.deactivate : dict.rooms.activate}
                      className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-500/10"
                    >
                      <Power className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(r)}
                      title={dict.common.delete}
                      className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create modal ---------------------------------------------------------- */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={dict.rooms.add}
        wide
      >
        {createState && (
          <ActionFeedback ok={createState.ok} message={createState.message} />
        )}
        <form
          action={(fd) => {
            createFormAction(fd);
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={dict.rooms.name} htmlFor="name" required>
              <Input id="name" name="name" required minLength={2} maxLength={80} />
            </Field>
            <Field label={dict.common.site} htmlFor="siteId" required>
              <Select id="siteId" name="siteId" required>
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={dict.rooms.capacity} htmlFor="capacity" required>
              <Input id="capacity" name="capacity" type="number" min={1} max={500} defaultValue={10} required />
            </Field>
            <Field label={dict.rooms.floor} htmlFor="floor">
              <Input id="floor" name="floor" maxLength={60} placeholder="R+1 / RDC" />
            </Field>
          </div>
          <Field label={dict.rooms.assignSecretary} htmlFor="secretaryId">
            <Select id="secretaryId" name="secretaryId" defaultValue="">
              <option value="">{dict.rooms.noSecretary}</option>
              {secretaries.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={dict.rooms.equipment} htmlFor="equipment" hint={dict.rooms.equipmentHint}>
            <Textarea id="equipment" name="equipment" maxLength={300} rows={2} />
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

      {/* Edit modal ---------------------------------------------------------- */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={dict.rooms.edit} wide>
        {editState && <ActionFeedback ok={editState.ok} message={editState.message} />}
        {editing && (
          <form action={editFormAction} className="space-y-4">
            <input type="hidden" name="id" value={editing.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={dict.rooms.name} htmlFor="e-name" required>
                <Input id="e-name" name="name" defaultValue={editing.name} required minLength={2} maxLength={80} />
              </Field>
              <Field label={dict.common.site} htmlFor="e-site" required>
                <Select id="e-site" name="siteId" defaultValue={editing.siteId} required>
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={dict.rooms.capacity} htmlFor="e-cap" required>
                <Input id="e-cap" name="capacity" type="number" min={1} max={500} defaultValue={editing.capacity} required />
              </Field>
              <Field label={dict.rooms.floor} htmlFor="e-floor">
                <Input id="e-floor" name="floor" defaultValue={editing.floor ?? ""} maxLength={60} />
              </Field>
            </div>
            <Field label={dict.rooms.assignSecretary} htmlFor="e-sec">
              <Select id="e-sec" name="secretaryId" defaultValue={editing.secretaryId ?? ""}>
                <option value="">{dict.rooms.noSecretary}</option>
                {secretaries.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={dict.rooms.equipment} htmlFor="e-eq" hint={dict.rooms.equipmentHint}>
              <Textarea id="e-eq" name="equipment" defaultValue={editing.equipment ?? ""} maxLength={300} rows={2} />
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

      {/* Confirmations ---------------------------------------------------------- */}
      <ConfirmDialog
        open={!!toggleTarget}
        onClose={() => setToggleTarget(null)}
        onConfirm={() => {
          if (toggleTarget) toggleRoomAction(toggleTarget.id);
          setToggleTarget(null);
        }}
        title={toggleTarget?.isActive ? dict.rooms.deactivate : dict.rooms.activate}
        body={dict.rooms.equipmentHint}
        confirmLabel={dict.common.confirm}
        cancelLabel={dict.common.cancel}
      />
      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) deleteRoomAction(confirmDelete.id);
          setConfirmDelete(null);
        }}
        title={dict.rooms.delete}
        body={dict.rooms.deleteBlocked}
        confirmLabel={dict.common.delete}
        cancelLabel={dict.common.cancel}
        danger
      />
    </div>
  );
}

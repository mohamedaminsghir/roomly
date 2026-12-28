"use client";

import { useActionState, useMemo, useState } from "react";
import {
  createUserAction,
  updateUserAction,
  resetUserPasswordAction,
  toggleUserActivationAction,
  deleteUserAction,
  type CreateUserResult,
} from "@/actions/users";
import { Modal, ConfirmDialog } from "@/components/ui/modal";
import { Input, Field, Select, Textarea } from "@/components/ui/form";
import { SubmitButton, ActionFeedback, CopyButton } from "@/components/ui/submit";
import { Avatar, EmptyState } from "@/components/ui/core";
import type { ActionResult } from "@/actions/bookings";
import type { Dictionary } from "@/lib/i18n/dictionaries/fr";
import { cn, formatDateShort } from "@/lib/utils";
import { Pencil, PlusCircle, KeyRound, Power, Trash2, UserPlus } from "lucide-react";

export type UserRow = {
  id: string;
  fullName: string;
  username: string;
  email: string;
  role: string;
  department: string | null;
  phone: string | null;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
};

export function UsersManager({ users, dict }: { users: UserRow[]; dict: Dictionary }) {
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [resetTarget, setResetTarget] = useState<UserRow | null>(null);
  const [resetResult, setResetResult] = useState<{ password: string } | null>(null);
  const [toggleTarget, setToggleTarget] = useState<UserRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserRow | null>(null);

  const [createState, createFormAction] = useActionState<CreateUserResult | null, FormData>(
    createUserAction,
    null
  );
  const [editState, editFormAction] = useActionState<ActionResult | null, FormData>(
    updateUserAction,
    null
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.department ?? "").toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q)
      );
    });
  }, [users, query, roleFilter]);

  const roleBadge = (role: string) => {
    const map: Record<string, string> = {
      ADMIN: "bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-400/30",
      SECRETARY:
        "bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-400/30",
      EMPLOYEE:
        "bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-500/10 dark:text-slate-300 dark:ring-slate-400/30",
    };
    const label =
      role === "ADMIN"
        ? dict.roles.admin
        : role === "SECRETARY"
          ? dict.roles.secretary
          : dict.roles.employee;
    return <span className={cn("badge", map[role])}>{label}</span>;
  };

  return (
    <div className="mt-6">
      {/* Toolbar ------------------------------------------------------------------ */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={dict.users.searchPlaceholder}
            className="ps-9"
          />
          <UserPlus className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>
        <Select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="w-44 cursor-pointer"
        >
          <option value="ALL">{dict.users.filterRole}</option>
          <option value="ADMIN">{dict.roles.admin}</option>
          <option value="SECRETARY">{dict.roles.secretary}</option>
          <option value="EMPLOYEE">{dict.roles.employee}</option>
        </Select>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-teal-600 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-teal-700"
        >
          <PlusCircle className="h-4 w-4" />
          {dict.users.add}
        </button>
      </div>

      {/* Table ---------------------------------------------------------------------- */}
      <div className="card mt-4 overflow-hidden">
        <p className="border-b border-slate-100 px-5 py-3 text-xs text-slate-400 dark:border-slate-800">
          {dict.users.count.replace("{count}", String(filtered.length))}
        </p>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>{dict.users.fullName}</th>
                <th>{dict.users.email}</th>
                <th>{dict.users.role}</th>
                <th>{dict.users.department}</th>
                <th>{dict.users.memberSince}</th>
                <th className="text-end">{dict.common.actions}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id} className={cn(!u.isActive && "opacity-60")}>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <Avatar fullName={u.fullName} />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{u.fullName}</p>
                        <p className="truncate text-xs text-slate-400">{u.username}</p>
                      </div>
                    </div>
                  </td>
                  <td className="text-slate-500 dark:text-slate-400">{u.email}</td>
                  <td>{roleBadge(u.role)}</td>
                  <td className="text-slate-500 dark:text-slate-400">{u.department ?? "—"}</td>
                  <td className="text-xs text-slate-400">{formatDateShort(u.createdAt, "fr")}</td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing(u)}
                        title={dict.users.edit}
                        className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResetResult(null);
                          setResetTarget(u);
                        }}
                        title={dict.users.resetPassword}
                        className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-500/10"
                      >
                        <KeyRound className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setToggleTarget(u)}
                        title={u.isActive ? dict.users.deactivate : dict.users.activate}
                        className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-500/10"
                      >
                        <Power className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(u)}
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
          {filtered.length === 0 && (
            <div className="p-6">
              <EmptyState title={dict.users.emptyTitle} />
            </div>
          )}
        </div>
      </div>

      {/* Create modal ----------------------------------------------------------------- */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={dict.users.add} wide>
        {createState && (
          <div className="mb-4">
            <ActionFeedback ok={createState.ok} message={createState.message} />
            {createState.ok && createState.password && (
              <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm dark:border-teal-800 dark:bg-teal-500/10">
                <p className="font-medium text-teal-700 dark:text-teal-300">
                  {dict.users.passwordGenerated}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <code className="rounded-lg bg-white px-3 py-1.5 font-mono dark:bg-slate-900">
                    {createState.username} · {createState.password}
                  </code>
                  <CopyButton
                    text={`${createState.username} / ${createState.password}`}
                    labels={{ copy: dict.common.copy, copied: dict.common.copied }}
                  />
                </div>
                <p className="mt-2 text-xs text-teal-700/80 dark:text-teal-300/80">
                  {dict.users.passwordShownOnce}
                </p>
              </div>
            )}
          </div>
        )}
        <form action={createFormAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={dict.users.fullName} htmlFor="c-name" required>
              <Input id="c-name" name="fullName" required minLength={2} maxLength={80} />
            </Field>
            <Field label={dict.users.email} htmlFor="c-email" required>
              <Input id="c-email" name="email" type="email" required />
            </Field>
            <Field label={dict.users.role} htmlFor="c-role" required>
              <Select id="c-role" name="role" defaultValue="EMPLOYEE" required>
                <option value="EMPLOYEE">{dict.roles.employee}</option>
                <option value="SECRETARY">{dict.roles.secretary}</option>
                <option value="ADMIN">{dict.roles.admin}</option>
              </Select>
            </Field>
            <Field label={dict.users.department} htmlFor="c-dept">
              <Input id="c-dept" name="department" maxLength={80} />
            </Field>
            <Field label={dict.users.phone} htmlFor="c-phone">
              <Input id="c-phone" name="phone" maxLength={30} />
            </Field>
          </div>
          <Field label={dict.users.notes} htmlFor="c-notes">
            <Textarea id="c-notes" name="notes" rows={2} maxLength={300} />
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

      {/* Edit modal --------------------------------------------------------------------- */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={dict.users.edit} wide>
        {editState && <ActionFeedback ok={editState.ok} message={editState.message} />}
        {editing && (
          <form action={editFormAction} className="space-y-4">
            <input type="hidden" name="id" value={editing.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={dict.users.fullName} htmlFor="e-name" required>
                <Input id="e-name" name="fullName" defaultValue={editing.fullName} required />
              </Field>
              <Field label={dict.users.email} htmlFor="e-email" required>
                <Input id="e-email" name="email" type="email" defaultValue={editing.email} required />
              </Field>
              <Field label={dict.users.role} htmlFor="e-role" required>
                <Select id="e-role" name="role" defaultValue={editing.role} required>
                  <option value="EMPLOYEE">{dict.roles.employee}</option>
                  <option value="SECRETARY">{dict.roles.secretary}</option>
                  <option value="ADMIN">{dict.roles.admin}</option>
                </Select>
              </Field>
              <Field label={dict.users.department} htmlFor="e-dept">
                <Input id="e-dept" name="department" defaultValue={editing.department ?? ""} />
              </Field>
              <Field label={dict.users.phone} htmlFor="e-phone">
                <Input id="e-phone" name="phone" defaultValue={editing.phone ?? ""} />
              </Field>
            </div>
            <Field label={dict.users.notes} htmlFor="e-notes">
              <Textarea id="e-notes" name="notes" rows={2} defaultValue={editing.notes ?? ""} />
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

      {/* Reset password confirm + result ------------------------------------------------- */}
      <ConfirmDialog
        open={!!resetTarget}
        onClose={() => {
          setResetTarget(null);
          setResetResult(null);
        }}
        onConfirm={async () => {
          if (resetTarget) {
            const res = await resetUserPasswordAction(resetTarget.id);
            if (res.ok && res.password) setResetResult({ password: res.password });
          }
          setResetTarget(null);
        }}
        title={dict.users.resetConfirmTitle}
        body={dict.users.resetConfirmBody}
        confirmLabel={dict.users.resetPassword}
        cancelLabel={dict.common.cancel}
      />
      <Modal
        open={!!resetResult}
        onClose={() => setResetResult(null)}
        title={dict.users.passwordGenerated}
        description={dict.users.passwordShownOnce}
      >
        <div className="flex flex-wrap items-center gap-3">
          <code className="rounded-lg bg-slate-100 px-3 py-2 font-mono text-sm dark:bg-slate-800">
            {resetResult?.password}
          </code>
          <CopyButton
            text={resetResult?.password ?? ""}
            labels={{ copy: dict.common.copy, copied: dict.common.copied }}
          />
        </div>
      </Modal>

      {/* Toggle activation --------------------------------------------------------------- */}
      <ConfirmDialog
        open={!!toggleTarget}
        onClose={() => setToggleTarget(null)}
        onConfirm={() => {
          if (toggleTarget) toggleUserActivationAction(toggleTarget.id);
          setToggleTarget(null);
        }}
        title={toggleTarget?.isActive ? dict.users.deactivate : dict.users.activate}
        body={dict.users.deactivateBody}
        confirmLabel={dict.common.confirm}
        cancelLabel={dict.common.cancel}
      />

      {/* Delete ---------------------------------------------------------------------------- */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteUserAction(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title={dict.common.deleteConfirmTitle}
        body={dict.common.deleteConfirmBody}
        confirmLabel={dict.common.delete}
        cancelLabel={dict.common.cancel}
        danger
      />
    </div>
  );
}

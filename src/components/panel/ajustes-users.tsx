"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  UserCheck,
  UserPlus,
  UserX,
  Users,
} from "lucide-react";
import {
  changeUserPasswordAction,
  createUserAction,
  toggleUserActiveAction,
  type AjustesFeedback,
} from "@/app/panel/ajustes/actions";
import type { UserRole } from "@/db/schema";

export interface UserRowItem {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
}

const initialState: AjustesFeedback = { ok: false, message: null };

function FeedbackAlert({ state }: { state: AjustesFeedback }) {
  if (!state.message) return null;
  return (
    <div
      role="alert"
      className={`mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
        state.ok
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : "border-red-200 bg-red-50 text-red-800"
      }`}
    >
      {state.ok ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
      ) : (
        <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
      )}
      <span>{state.message}</span>
    </div>
  );
}

function UserRowActions({
  user,
  isSelf,
}: {
  user: UserRowItem;
  isSelf: boolean;
}) {
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [toggleState, toggleAction, togglePending] = useActionState(
    toggleUserActiveAction,
    initialState
  );
  const [passState, passAction, passPending] = useActionState(
    changeUserPasswordAction,
    initialState
  );

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <form action={toggleAction}>
          <input type="hidden" name="userId" value={user.id} />
          <input
            type="hidden"
            name="nextActive"
            value={user.active ? "false" : "true"}
          />
          <button
            type="submit"
            disabled={togglePending || (isSelf && user.active)}
            title={
              isSelf && user.active
                ? "No puedes desactivar tu propia sesión"
                : undefined
            }
            className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50 ${
              user.active
                ? "border-red-200 text-red-700 hover:bg-red-50"
                : "border-emerald-200 text-emerald-800 hover:bg-emerald-50"
            }`}
          >
            {user.active ? (
              <>
                <UserX className="h-3.5 w-3.5" />
                Desactivar
              </>
            ) : (
              <>
                <UserCheck className="h-3.5 w-3.5" />
                Activar
              </>
            )}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setShowPasswordForm((prev) => !prev)}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border-subtle px-2.5 py-1 text-xs font-semibold text-brand-action hover:bg-surface"
        >
          <KeyRound className="h-3.5 w-3.5" />
          Cambiar clave
        </button>
      </div>

      {showPasswordForm ? (
        <form
          action={passAction}
          className="flex flex-wrap items-center gap-2 rounded-lg border border-border-subtle bg-surface p-2.5"
        >
          <input type="hidden" name="userId" value={user.id} />
          <label htmlFor={`pwd-${user.id}`} className="sr-only">
            Nueva contraseña para {user.email}
          </label>
          <input
            id={`pwd-${user.id}`}
            name="newPassword"
            type="password"
            minLength={8}
            required
            placeholder="Nueva clave (mín. 8 caracteres)"
            className="min-h-[36px] flex-1 rounded-md border border-border-subtle bg-white px-2.5 text-xs"
          />
          <button
            type="submit"
            disabled={passPending}
            className="min-h-[36px] rounded-md bg-brand-action px-3 py-1 text-xs font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
          >
            {passPending ? "Guardando..." : "Actualizar"}
          </button>
        </form>
      ) : null}

      <FeedbackAlert state={toggleState} />
      <FeedbackAlert state={passState} />
    </div>
  );
}

export function UsersManagementPanel({
  usersList,
  currentUserId,
}: {
  usersList: UserRowItem[];
  currentUserId: string;
}) {
  const [createState, createAction, createPending] = useActionState(
    createUserAction,
    initialState
  );

  return (
    <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs space-y-5">
      <div>
        <h2 className="flex items-center gap-2 text-base font-bold text-brand-deep">
          <Users className="h-4 w-4 text-brand-deep" />
          Gestión de usuarios del sistema ({usersList.length})
        </h2>
        <p className="mt-1 text-xs text-text-secondary">
          Crea cuentas nuevas para recepción o propietario, cambia contraseñas o
          desactiva accesos. Todas las acciones quedan en el registro de
          auditoría.
        </p>
      </div>

      <form
        action={createAction}
        className="grid gap-3 rounded-xl border border-border-subtle bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div>
          <label
            htmlFor="new-user-name"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Nombre completo
          </label>
          <input
            id="new-user-name"
            name="name"
            type="text"
            required
            minLength={2}
            placeholder="Ej. Ana Torres"
            className="min-h-[40px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="new-user-email"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Correo
          </label>
          <input
            id="new-user-email"
            name="email"
            type="email"
            required
            placeholder="usuario@bombonera.test"
            className="min-h-[40px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="new-user-role"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Rol
          </label>
          <select
            id="new-user-role"
            name="role"
            defaultValue="recepcion"
            className="min-h-[40px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
          >
            <option value="recepcion">Recepción</option>
            <option value="marketing">Marketing</option>
            <option value="propietario">Propietario</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="new-user-password"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Contraseña inicial
          </label>
          <input
            id="new-user-password"
            name="password"
            type="password"
            required
            minLength={8}
            placeholder="Mín. 8 caracteres"
            className="min-h-[40px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={createPending}
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            {createPending ? "Creando..." : "Crear usuario"}
          </button>
        </div>
      </form>
      <FeedbackAlert state={createState} />

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border-subtle text-xs uppercase text-text-secondary">
              <th className="py-2 pr-4">Nombre</th>
              <th className="py-2 pr-4">Correo</th>
              <th className="py-2 pr-4">Rol</th>
              <th className="py-2 pr-4">Estado</th>
              <th className="py-2">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {usersList.map((u) => (
              <tr key={u.id} className="align-top">
                <td className="py-3 pr-4 font-medium">
                  {u.name}
                  {u.id === currentUserId ? (
                    <span className="ml-1.5 rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-brand-action">
                      Tu sesión
                    </span>
                  ) : null}
                </td>
                <td className="py-3 pr-4 text-xs">{u.email}</td>
                <td className="py-3 pr-4 text-xs font-semibold uppercase text-brand-action">
                  {u.role}
                </td>
                <td className="py-3 pr-4 text-xs">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      u.active
                        ? "bg-emerald-100 text-emerald-900"
                        : "bg-stone-200 text-stone-700"
                    }`}
                  >
                    {u.active ? "Activo" : "Inactivo"}
                  </span>
                </td>
                <td className="py-3">
                  <UserRowActions
                    user={u}
                    isSelf={u.id === currentUserId}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

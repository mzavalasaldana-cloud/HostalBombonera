"use client";

import { useActionState, useState } from "react";
import { Download, FileText } from "lucide-react";
import type { PanelComplaintRow } from "@/lib/complaints";
import {
  updateComplaintAction,
  type ComplaintActionResult,
} from "@/app/panel/reclamaciones/actions";

const SEMAPHORE_BADGE = {
  green: "bg-emerald-100 text-emerald-900",
  amber: "bg-amber-100 text-amber-900",
  red: "bg-red-100 text-red-900",
} as const;

const STATUS_LABEL = {
  nuevo: "Nuevo",
  en_atencion: "En atención",
  respondido: "Respondido",
} as const;

const initialFeedback: ComplaintActionResult = { ok: false, message: null };

export function ComplaintsManager({
  initialRows,
}: {
  initialRows: PanelComplaintRow[];
}) {
  const [selected, setSelected] = useState<PanelComplaintRow | null>(
    initialRows[0] ?? null
  );
  const [state, formAction, isPending] = useActionState(
    updateComplaintAction,
    initialFeedback
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-white px-5 py-4 shadow-xs">
        <div className="text-xs text-text-secondary">
          Plazo legal DS 101-2022-PCM: <strong>15 días hábiles</strong>{" "}
          (excluye sábados, domingos y feriados configurados en Ajustes).
        </div>
        <a
          href="/api/reclamaciones/csv"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-brand-action px-3.5 py-2 text-xs font-semibold text-brand-action hover:bg-surface"
        >
          <Download className="h-4 w-4" />
          Exportar CSV
        </a>
      </div>

      {initialRows.length === 0 ? (
        <div className="rounded-2xl border border-border-subtle bg-white p-8 text-center text-sm text-text-secondary">
          No hay reclamos ni quejas registradas.
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-6">
            {initialRows.map((row) => {
              const isSelected = selected?.id === row.id;
              const deadlineLabel =
                row.status === "respondido"
                  ? "Respondido"
                  : row.remainingBusinessDays <= 0
                    ? `Vencido (${Math.abs(row.remainingBusinessDays)} d. háb.)`
                    : `${row.remainingBusinessDays} d. háb. restantes`;

              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setSelected(row)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    isSelected
                      ? "border-brand-action bg-surface shadow-xs"
                      : "border-border-subtle bg-white hover:bg-surface/60"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-brand-deep">
                      {row.code} · {row.type.toUpperCase()}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${SEMAPHORE_BADGE[row.semaphore]}`}
                    >
                      {deadlineLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-text-primary">
                    {row.consumerName}
                  </p>
                  <p className="mt-0.5 text-xs text-text-secondary">
                    Registrado: {row.createdDateLima} · Límite: {row.dueDateISO} ·{" "}
                    <strong>{STATUS_LABEL[row.status]}</strong>
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-6">
            {selected ? (
              <div className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                  <h2 className="flex items-center gap-2 text-lg font-bold text-brand-deep">
                    <FileText className="h-5 w-5 text-brand-action" />
                    Hoja {selected.code}
                  </h2>
                  <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-brand-deep">
                    {STATUS_LABEL[selected.status]}
                  </span>
                </div>

                <dl className="grid gap-2 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-text-secondary">Consumidor</dt>
                    <dd className="font-semibold text-text-primary">
                      {selected.consumerName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-text-secondary">Documento</dt>
                    <dd className="font-semibold text-text-primary">
                      {selected.docType} {selected.docNumber}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-text-secondary">Teléfono / Correo</dt>
                    <dd className="font-semibold text-text-primary">
                      {selected.phone}
                      {selected.email ? ` · ${selected.email}` : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-text-secondary">Fecha incidente</dt>
                    <dd className="font-semibold text-text-primary">
                      {selected.incidentDate}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-text-secondary">Domicilio</dt>
                    <dd className="font-semibold text-text-primary">
                      {selected.address || "No especificado"}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-text-secondary">Bien / Servicio</dt>
                    <dd className="font-semibold text-text-primary">
                      {selected.serviceDetail}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-text-secondary">Detalle</dt>
                    <dd className="rounded-lg bg-surface p-2.5 text-text-primary">
                      {selected.description}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-text-secondary">Pedido del consumidor</dt>
                    <dd className="rounded-lg bg-surface p-2.5 text-text-primary">
                      {selected.request}
                    </dd>
                  </div>
                </dl>

                {state.message ? (
                  <div
                    role="status"
                    className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                      state.ok
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                        : "border-red-200 bg-red-50 text-red-800"
                    }`}
                  >
                    {state.message}
                  </div>
                ) : null}

                <form
                  key={selected.id}
                  action={formAction}
                  className="space-y-3 border-t border-border-subtle pt-4"
                >
                  <input type="hidden" name="id" value={selected.id} />

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-text-secondary">
                        Estado de atención
                      </label>
                      <select
                        name="status"
                        defaultValue={selected.status}
                        className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-xs"
                      >
                        <option value="nuevo">Nuevo</option>
                        <option value="en_atencion">En atención</option>
                        <option value="respondido">Respondido</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-text-secondary">
                        Medio de respuesta
                      </label>
                      <select
                        name="responseMedium"
                        defaultValue={selected.responseMedium ?? "correo"}
                        className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-xs"
                      >
                        <option value="correo">Correo electrónico</option>
                        <option value="carta">Carta física</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-text-secondary">
                      Respuesta al consumidor
                    </label>
                    <textarea
                      name="responseText"
                      rows={3}
                      defaultValue={selected.responseText ?? ""}
                      placeholder="Redacta la respuesta formal registrada..."
                      className="w-full rounded-lg border border-border-subtle p-2.5 text-xs outline-none focus:border-brand-action"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isPending}
                    className="min-h-[44px] rounded-lg bg-brand-action px-4 py-2 text-xs font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
                  >
                    {isPending ? "Guardando..." : "Guardar atención / respuesta"}
                  </button>
                </form>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useActionState, useState, useTransition } from "react";
import { AlertTriangle, CheckCircle2, Copy, ShieldCheck, Tag } from "lucide-react";
import {
  approveTemplateAction,
  saveReplyTemplateAction,
  updateDetractorCaseAction,
  updateReviewTagsAction,
  type ReputacionActionResult,
} from "@/app/panel/reputacion/actions";

const initialState: ReputacionActionResult = { ok: false, message: null };

export function ReputacionHub({
  isOwner,
  npsScore,
  npsTotal,
  avgReviewResponseHours,
  avgComplaintResponseHours,
  detractorCases,
  recentReviews,
  tagCounts,
  templates,
}: {
  isOwner: boolean;
  npsScore: number | null;
  npsTotal: number;
  avgReviewResponseHours: number | null;
  avgComplaintResponseHours: number | null;
  detractorCases: Array<{
    id: string;
    reservationCode: string;
    guestName: string;
    score: number;
    improvement: string | null;
    caseStatus: string;
    caseNotes: string | null;
  }>;
  recentReviews: Array<{
    id: string;
    name: string;
    rating: number;
    comment: string;
    tags: string[];
  }>;
  tagCounts: Array<{ tag: string; count: number }>;
  templates: Array<{
    id: string;
    title: string;
    category: string;
    body: string;
    approvedByOwner: boolean;
  }>;
}) {
  const [tplState, tplAction, tplPending] = useActionState(
    saveReplyTemplateAction,
    initialState
  );
  const [caseState, caseAction, casePending] = useActionState(
    updateDetractorCaseAction,
    initialState
  );
  const [isTagPending, startTag] = useTransition();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {/* KPIs de Reputación */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border-subtle bg-white p-4">
          <p className="text-xs font-semibold uppercase text-text-secondary">
            NPS del periodo ({npsTotal} resp.)
          </p>
          <p className="mt-1 text-2xl font-bold text-brand-deep">
            {npsScore !== null ? `${npsScore}` : "—"}
          </p>
        </div>
        <div className="rounded-xl border border-border-subtle bg-white p-4">
          <p className="text-xs font-semibold uppercase text-text-secondary">
            1ra respuesta a reseñas
          </p>
          <p className="mt-1 text-2xl font-bold text-brand-action">
            {avgReviewResponseHours !== null
              ? `${avgReviewResponseHours.toFixed(1)} h`
              : "—"}
          </p>
        </div>
        <div className="rounded-xl border border-border-subtle bg-white p-4">
          <p className="text-xs font-semibold uppercase text-text-secondary">
            1ra respuesta a reclamos
          </p>
          <p className="mt-1 text-2xl font-bold text-brand-action">
            {avgComplaintResponseHours !== null
              ? `${avgComplaintResponseHours.toFixed(1)} h`
              : "—"}
          </p>
        </div>
      </div>

      {/* Casos internos (puntajes 0-6) */}
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="flex items-center gap-2 text-lg font-bold text-brand-deep">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          Casos de seguimiento NPS (0–6) ({detractorCases.length})
        </h2>
        {caseState.message ? (
          <p className="mt-2 text-xs font-semibold text-emerald-800">
            {caseState.message}
          </p>
        ) : null}

        {detractorCases.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">
            Sin casos detractor pendientes.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {detractorCases.map((c) => (
              <form
                key={c.id}
                action={caseAction}
                className="rounded-xl border border-border-subtle bg-surface p-4 text-xs space-y-2"
              >
                <input type="hidden" name="id" value={c.id} />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-brand-deep">
                    {c.reservationCode} · {c.guestName} · Puntaje: {c.score}/10
                  </span>
                  <select
                    name="caseStatus"
                    defaultValue={c.caseStatus}
                    className="rounded border border-border-subtle bg-white px-2 py-1 font-semibold"
                  >
                    <option value="abierto">Abierto</option>
                    <option value="en_seguimiento">En seguimiento</option>
                    <option value="cerrado">Cerrado</option>
                  </select>
                </div>
                {c.improvement ? (
                  <p className="text-text-primary">“{c.improvement}”</p>
                ) : null}
                <div className="flex gap-2">
                  <input
                    name="caseNotes"
                    defaultValue={c.caseNotes ?? ""}
                    placeholder="Notas de seguimiento interno..."
                    className="flex-1 rounded-lg border border-border-subtle bg-white px-3 py-1.5"
                  />
                  <button
                    type="submit"
                    disabled={casePending}
                    className="rounded-lg bg-brand-action px-3 py-1.5 font-semibold text-white"
                  >
                    Guardar
                  </button>
                </div>
              </form>
            ))}
          </div>
        )}
      </section>

      {/* Temas recurrentes (etiquetas manuales en reseñas) */}
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="flex items-center gap-2 text-lg font-bold text-brand-deep">
          <Tag className="h-5 w-5 text-brand-action" />
          Temas recurrentes (etiquetas)
        </h2>

        {tagCounts.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {tagCounts.map((t) => (
              <span
                key={t.tag}
                className="rounded-full bg-surface px-3 py-1 text-xs font-semibold text-brand-deep"
              >
                #{t.tag} ({t.count})
              </span>
            ))}
          </div>
        ) : null}

        <div className="mt-4 space-y-3">
          {recentReviews.map((r) => (
            <form
              key={r.id}
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const val = String(fd.get("tags") ?? "");
                startTag(() => {
                  void updateReviewTagsAction(r.id, val);
                });
              }}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle p-3 text-xs"
            >
              <div className="min-w-0 flex-1">
                <p className="font-bold text-brand-deep">
                  {r.name} ({r.rating}/5)
                </p>
                <p className="truncate text-text-secondary">{r.comment}</p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  name="tags"
                  defaultValue={r.tags.join(", ")}
                  placeholder="cochera, limpieza, wifi"
                  className="rounded-lg border border-border-subtle px-2.5 py-1.5"
                />
                <button
                  type="submit"
                  disabled={isTagPending}
                  className="rounded-lg border border-brand-action px-3 py-1.5 font-semibold text-brand-action"
                >
                  Etiquetar
                </button>
              </div>
            </form>
          ))}
        </div>
      </section>

      {/* Plantillas de respuesta aprobadas por el propietario */}
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="flex items-center gap-2 text-lg font-bold text-brand-deep">
          <ShieldCheck className="h-5 w-5 text-brand-action" />
          Plantillas de respuesta aprobadas
        </h2>

        <form action={tplAction} className="mt-4 space-y-3 rounded-xl bg-surface p-4">
          {tplState.message ? (
            <p className="text-xs font-semibold text-brand-deep">
              {tplState.message}
            </p>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              name="title"
              required
              placeholder="Título (ej. Respuesta reseña positiva)"
              className="min-h-[40px] rounded-lg border border-border-subtle bg-white px-3 text-xs"
            />
            <select
              name="category"
              defaultValue="resena"
              className="min-h-[40px] rounded-lg border border-border-subtle bg-white px-3 text-xs"
            >
              <option value="resena">Reseña</option>
              <option value="reclamo">Reclamo</option>
              <option value="nps">Seguimiento NPS</option>
            </select>
          </div>
          <textarea
            name="body"
            required
            rows={2}
            placeholder="Texto de la plantilla..."
            className="w-full rounded-lg border border-border-subtle bg-white p-3 text-xs"
          />
          <button
            type="submit"
            disabled={tplPending}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-brand-action px-4 py-2 text-xs font-semibold text-white"
          >
            <CheckCircle2 className="h-4 w-4" />
            Guardar plantilla
          </button>
        </form>

        <div className="mt-4 space-y-2.5">
          {templates.map((t) => (
            <div
              key={t.id}
              className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border-subtle p-3.5 text-xs"
            >
              <div className="min-w-0 flex-1">
                <p className="font-bold text-brand-deep">
                  {t.title}{" "}
                  <span className="ml-1 rounded-full bg-surface px-2 py-0.5 text-[10px]">
                    {t.category}
                  </span>{" "}
                  {t.approvedByOwner ? (
                    <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] text-emerald-900">
                      Aprobada por propietario
                    </span>
                  ) : (
                    <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-900">
                      Pendiente aprobación
                    </span>
                  )}
                </p>
                <p className="mt-1 text-text-primary">{t.body}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(t.body);
                    setCopiedId(t.id);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-border-subtle px-2.5 py-1.5 font-semibold"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedId === t.id ? "Copiada" : "Copiar"}
                </button>
                {isOwner ? (
                  <button
                    type="button"
                    onClick={() =>
                      startTag(() => {
                        void approveTemplateAction(t.id, !t.approvedByOwner);
                      })
                    }
                    className="rounded-lg border border-brand-action px-2.5 py-1.5 font-semibold text-brand-action"
                  >
                    {t.approvedByOwner ? "Quitar aprobación" : "Aprobar"}
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

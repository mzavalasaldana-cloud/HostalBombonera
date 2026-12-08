"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, ExternalLink, Pencil, Sparkles } from "lucide-react";
import type { PublicLandingPage } from "@/lib/marketing";
import { SeoPreviewFields } from "@/components/panel/seo-preview-fields";
import {
  saveLandingAction,
  type LandingActionResult,
} from "@/app/panel/landings/actions";

const initialState: LandingActionResult = { ok: false, message: null };

export function LandingsManager({
  landings,
  abStats,
  editorialCalendar,
}: {
  landings: PublicLandingPage[];
  abStats: {
    visitsA: number;
    visitsB: number;
    bookingsA: number;
    bookingsB: number;
    convA: number;
    convB: number;
    sampleNotice: string | null;
  };
  editorialCalendar: Array<{
    kind: "Blog" | "Landing";
    title: string;
    slug: string;
    status: string;
    dateLabel: string;
  }>;
}) {
  const [selected, setSelected] = useState<PublicLandingPage | null>(
    landings[0] ?? null
  );
  const [formKey, setFormKey] = useState(0);
  const [state, action, isPending] = useActionState(saveLandingAction, initialState);

  function selectLanding(l: PublicLandingPage) {
    setSelected(l);
    setFormKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="space-y-6">
      {/* Resultados A/B */}
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brand-deep">
            <Sparkles className="h-5 w-5 text-brand-action" />
            Pruebas A/B de titulares (Portada y Landings)
          </h2>
          {abStats.sampleNotice ? (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-950">
              {abStats.sampleNotice}
            </span>
          ) : null}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border-subtle bg-surface p-4">
            <p className="text-xs font-bold uppercase text-text-secondary">
              Variante A
            </p>
            <p className="mt-1 text-xl font-bold text-brand-deep">
              {abStats.visitsA} visitas · {abStats.bookingsA} reservas
            </p>
            <p className="text-xs text-brand-action font-semibold">
              Conversión: {abStats.convA.toFixed(1)}%
            </p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-surface p-4">
            <p className="text-xs font-bold uppercase text-text-secondary">
              Variante B
            </p>
            <p className="mt-1 text-xl font-bold text-brand-deep">
              {abStats.visitsB} visitas · {abStats.bookingsB} reservas
            </p>
            <p className="text-xs text-brand-action font-semibold">
              Conversión: {abStats.convB.toFixed(1)}%
            </p>
          </div>
        </div>
      </section>

      {/* Editor de Landing SEO / Oferta */}
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-brand-deep">
            {selected ? `Editar /${selected.slug}` : "Nueva landing SEO / Oferta"}
          </h2>
          <button
            type="button"
            onClick={() => {
              setSelected(null);
              setFormKey((k) => k + 1);
            }}
            className="rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-semibold text-brand-deep hover:bg-surface"
          >
            + Nueva landing / oferta
          </button>
        </div>

        <form key={formKey} action={action} className="mt-4 space-y-4">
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="landing-field-1" className="mb-1 block text-xs font-semibold">Slug URL *</label>
              <input id="landing-field-1"
                name="slug"
                required
                defaultValue={selected?.slug ?? ""}
                placeholder="hospedaje-en-chepen"
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="landing-field-2" className="mb-1 block text-xs font-semibold">Título *</label>
              <input id="landing-field-2"
                name="title"
                required
                defaultValue={selected?.title ?? ""}
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="landing-field-3" className="mb-1 block text-xs font-semibold">H1 (ES) *</label>
              <input id="landing-field-3"
                name="h1"
                required
                defaultValue={selected?.h1 ?? ""}
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="landing-field-4" className="mb-1 block text-xs font-semibold">H1 (EN, opcional)</label>
              <input id="landing-field-4"
                name="h1En"
                defaultValue={selected?.h1En ?? ""}
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="landing-field-5" className="mb-1 block text-xs font-semibold">
                Titular Variante A (A/B)
              </label>
              <input id="landing-field-5"
                name="abHeadlineA"
                defaultValue={selected?.abHeadlineA ?? ""}
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="landing-field-6" className="mb-1 block text-xs font-semibold">
                Titular Variante B (A/B)
              </label>
              <input id="landing-field-6"
                name="abHeadlineB"
                defaultValue={selected?.abHeadlineB ?? ""}
                className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="landing-field-7" className="mb-1 block text-xs font-semibold">Intro (ES) *</label>
            <textarea id="landing-field-7"
              name="intro"
              required
              rows={2}
              defaultValue={selected?.intro ?? ""}
              className="w-full rounded-lg border border-border-subtle p-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="landing-field-8" className="mb-1 block text-xs font-semibold">
              Contenido (ES)
            </label>
            <textarea id="landing-field-8"
              name="content"
              rows={4}
              defaultValue={selected?.content ?? ""}
              className="w-full rounded-lg border border-border-subtle p-3 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                name="isOfferLanding"
                defaultChecked={selected?.isOfferLanding ?? false}
                className="h-4 w-4 accent-brand-action"
              />
              Es landing de anuncio SEM (/oferta/slug, sin menú y noindex)
            </label>
            <input
              name="campaignSlug"
              defaultValue={selected?.campaignSlug ?? ""}
              placeholder="utm_campaign (opcional)"
              className="min-h-[38px] rounded-lg border border-border-subtle px-3 text-xs"
            />
          </div>

          <SeoPreviewFields
            defaultMetaTitle={selected?.metaTitle}
            defaultMetaDescription={selected?.metaDescription}
            defaultStatus={selected?.editorialStatus ?? "publicado"}
            defaultScheduledAt={selected?.scheduledAt}
            previewSlug={
              selected?.isOfferLanding
                ? `oferta/${selected.slug}`
                : selected?.slug ?? "hospedaje-en-chepen"
            }
            fallbackTitle={selected?.title ?? "Hostal La Bombonera | Chepén"}
          />

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-5 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {isPending ? "Guardando..." : "Guardar landing"}
          </button>
        </form>
      </section>

      {/* Lista de landings */}
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-brand-deep">
          Landings configuradas ({landings.length})
        </h2>
        <div className="mt-3 divide-y divide-border-subtle text-sm">
          {landings.map((l) => (
            <div
              key={l.slug}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div>
                <p className="font-bold text-brand-deep">
                  {l.h1}{" "}
                  <span className="ml-2 rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold">
                    {l.editorialStatus}
                  </span>
                </p>
                <p className="font-mono text-xs text-text-secondary">
                  {l.isOfferLanding ? `/oferta/${l.slug}` : `/${l.slug}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={l.isOfferLanding ? `/oferta/${l.slug}` : `/${l.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-semibold text-brand-action hover:bg-surface"
                >
                  Ver <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => selectLanding(l)}
                  className="inline-flex items-center gap-1 rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-semibold text-brand-deep hover:bg-surface"
                >
                  <Pencil className="h-3.5 w-3.5" /> Editar
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Calendario editorial mensual */}
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="flex items-center gap-2 text-lg font-bold text-brand-deep">
          <Calendar className="h-5 w-5 text-brand-action" />
          Calendario editorial
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle text-text-secondary">
                <th className="py-2 pr-3">Fecha</th>
                <th className="py-2 pr-3">Tipo</th>
                <th className="py-2 pr-3">Título</th>
                <th className="py-2">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {editorialCalendar.map((item, idx) => (
                <tr key={`${item.slug}-${idx}`}>
                  <td className="py-2 pr-3 font-medium">{item.dateLabel}</td>
                  <td className="py-2 pr-3">{item.kind}</td>
                  <td className="py-2 pr-3 font-semibold text-brand-deep">
                    {item.title}
                  </td>
                  <td className="py-2">
                    <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-bold">
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

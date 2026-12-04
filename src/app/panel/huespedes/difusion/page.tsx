import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Info, MessageCircle, Star } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { formatDateTimeLima } from "@/lib/dates";
import {
  buildWhatsAppChatUrl,
  getBroadcastEligibleGuests,
} from "@/lib/guests";
import { CHANNEL_LABELS, SEGMENT_LABELS } from "@/lib/ui-labels";

async function DifusionContent() {
  await requireSession();
  const rows = await getBroadcastEligibleGuests();

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/panel/huespedes"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-brand-action hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Volver a huéspedes
          </Link>
          <h1 className="text-2xl font-bold text-brand-deep">
            Lista de difusión (Promociones vigentes)
          </h1>
          <p className="text-sm text-text-secondary">
            {rows.length} contacto(s) con autorización vigente para recibir
            promociones.
          </p>
        </div>

        <a
          href="/api/huespedes/difusion/csv"
          download="lista-difusion-bombonera.csv"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#1A7F4B] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#14653b]"
        >
          <Download className="h-4 w-4" />
          Exportar CSV
        </a>
      </div>

      {/* Aviso obligatorio sobre límite mensual y Ley N.° 29733 */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-xl border border-brand-light bg-brand-light/15 p-4 text-sm text-text-primary"
      >
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-action" />
        <div>
          <p className="font-bold text-brand-action">
            Regla de envíos promocionales (Ley N.° 29733)
          </p>
          <p className="mt-0.5 text-xs leading-relaxed">
            Solo se muestran huéspedes con consentimiento{" "}
            <strong>promociones</strong> vigente y no revocado. Los envíos por
            WhatsApp se limitan a un <strong>máximo de 2 al mes</strong> y
            deben ofrecer al cliente responder <strong>«BAJA»</strong> para
            revocar su suscripción al instante.
          </p>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-center text-sm text-text-secondary">
          No hay contactos con consentimiento de promociones vigente en este
          momento.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border-subtle bg-white shadow-xs">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border-subtle bg-surface text-xs font-semibold uppercase text-text-secondary">
                <th className="px-4 py-3">Huésped</th>
                <th className="px-4 py-3">Celular</th>
                <th className="px-4 py-3">Segmento / Canal</th>
                <th className="px-4 py-3">Consentimiento</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {rows.map((r) => {
                const waUrl = buildWhatsAppChatUrl(r.phone, r.firstName);
                return (
                  <tr key={r.guestId} className="hover:bg-surface/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/panel/huespedes/${r.guestId}`}
                          className="font-semibold text-brand-action hover:underline"
                        >
                          {r.firstName} {r.lastName}
                        </Link>
                        {r.isFrequent ? (
                          <Star className="h-3.5 w-3.5 text-brand-deep" />
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">
                      {r.phone ?? "Sin celular"}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {SEGMENT_LABELS[r.segment]} ·{" "}
                      {CHANNEL_LABELS[r.sourceChannel]}
                    </td>
                    <td className="px-4 py-3 text-xs text-text-secondary">
                      {formatDateTimeLima(r.grantedAt)} ({r.medium})
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        {waUrl ? (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#1A7F4B] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#14653b]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            WhatsApp
                          </a>
                        ) : null}
                        <Link
                          href={`/panel/huespedes/${r.guestId}`}
                          className="inline-flex min-h-[34px] items-center rounded-lg border border-border-subtle px-2.5 py-1 text-xs font-medium text-brand-action hover:bg-surface"
                        >
                          Ficha
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function DifusionPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando lista de difusión...
        </div>
      }
    >
      <DifusionContent />
    </Suspense>
  );
}

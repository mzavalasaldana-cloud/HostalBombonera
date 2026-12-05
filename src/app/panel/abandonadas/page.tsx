import { Suspense } from "react";
import { and, desc, eq, isNotNull, isNull, lt, ne } from "drizzle-orm";
import { MessageCircle, ShieldCheck, UserX } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { consents, guests, reservations, roomTypes } from "@/db/schema";
import { formatDateLima, formatDateTimeLima } from "@/lib/dates";
import { buildPublicWhatsAppUrl } from "@/lib/public-constants";
import { formatMoney } from "@/lib/money";

async function AbandonadasContent() {
  await requireRole(["propietario", "marketing"]);

  const now = new Date();
  let totalAbandoned = 0;
  let recoveredCount = 0;
  let withoutConsentCount = 0;
  const consentedLeads: Array<{
    id: string;
    code: string;
    guestName: string;
    phone: string;
    roomTypeName: string;
    checkIn: string;
    checkOut: string;
    total: string;
    expiredAt: Date;
    recovered: boolean;
  }> = [];

  if (process.env.DATABASE_URL) {
    try {
      const abandonedRows = await db
        .select({
          id: reservations.id,
          code: reservations.code,
          guestId: reservations.guestId,
          guestFirst: guests.firstName,
          guestLast: guests.lastName,
          phone: guests.phone,
          roomTypeName: roomTypes.name,
          checkIn: reservations.checkIn,
          checkOut: reservations.checkOut,
          total: reservations.total,
          holdExpiresAt: reservations.holdExpiresAt,
          recoveredFromHold: reservations.recoveredFromHold,
        })
        .from(reservations)
        .innerJoin(guests, eq(reservations.guestId, guests.id))
        .innerJoin(roomTypes, eq(reservations.roomTypeId, roomTypes.id))
        .where(
          and(
            eq(reservations.channel, "web"),
            isNotNull(reservations.holdExpiresAt),
            lt(reservations.holdExpiresAt, now),
            eq(reservations.paymentReported, false),
            ne(reservations.status, "confirmada"),
            ne(reservations.status, "en_casa"),
            ne(reservations.status, "finalizada")
          )
        )
        .orderBy(desc(reservations.holdExpiresAt))
        .limit(100);

      const promoConsents = await db
        .select({ guestId: consents.guestId })
        .from(consents)
        .where(
          and(
            eq(consents.purpose, "promociones"),
            eq(consents.granted, true),
            isNull(consents.revokedAt)
          )
        );
      const consentedSet = new Set(promoConsents.map((c) => c.guestId));

      const activeBookings = await db
        .select({ guestId: reservations.guestId })
        .from(reservations)
        .where(ne(reservations.status, "cancelada"));
      const activeGuestSet = new Set(activeBookings.map((r) => r.guestId));

      totalAbandoned = abandonedRows.length;
      for (const r of abandonedRows) {
        const isRecovered = r.recoveredFromHold || activeGuestSet.has(r.guestId);
        if (isRecovered) recoveredCount += 1;

        if (!consentedSet.has(r.guestId)) {
          withoutConsentCount += 1;
          continue;
        }

        consentedLeads.push({
          id: r.id,
          code: r.code,
          guestName: `${r.guestFirst} ${r.guestLast}`,
          phone: r.phone ?? "",
          roomTypeName: r.roomTypeName,
          checkIn: r.checkIn,
          checkOut: r.checkOut,
          total: r.total,
          expiredAt: r.holdExpiresAt!,
          recovered: isRecovered,
        });
      }
    } catch {
      // Fallback
    }
  }

  const recoveryRate =
    totalAbandoned > 0 ? (recoveredCount / totalAbandoned) * 100 : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-brand-deep">
          <UserX className="h-6 w-6 text-brand-action" />
          Reservas Abandonadas (Paso 3+)
        </h1>
        <p className="text-sm text-text-secondary">
          Solo se muestran datos de contacto de quienes aceptaron promociones
          (Ley N.° 29733). Los demás se contabilizan de forma anónima.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border-subtle bg-white p-4">
          <p className="text-xs font-semibold uppercase text-text-secondary">
            Total abandonadas
          </p>
          <p className="mt-1 text-2xl font-bold text-brand-deep">
            {totalAbandoned}
          </p>
        </div>
        <div className="rounded-xl border border-border-subtle bg-white p-4">
          <p className="text-xs font-semibold uppercase text-text-secondary">
            Tasa de recuperación
          </p>
          <p className="mt-1 text-2xl font-bold text-brand-action">
            {recoveryRate.toFixed(1)}% ({recoveredCount})
          </p>
        </div>
        <div className="rounded-xl border border-border-subtle bg-white p-4">
          <p className="text-xs font-semibold uppercase text-text-secondary">
            Sin consentimiento (ocultas)
          </p>
          <p className="mt-1 text-2xl font-bold text-text-secondary">
            {withoutConsentCount}
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="flex items-center gap-2 text-base font-bold text-brand-deep">
          <ShieldCheck className="h-4 w-4 text-brand-action" />
          Contactables con consentimiento ({consentedLeads.length})
        </h2>

        {consentedLeads.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">
            No hay reservas abandonadas con consentimiento en este momento.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border-subtle text-text-secondary">
                  <th className="py-2 pr-3">Código</th>
                  <th className="py-2 pr-3">Huésped</th>
                  <th className="py-2 pr-3">Estancia</th>
                  <th className="py-2 pr-3">Venció</th>
                  <th className="py-2 pr-3">Estado</th>
                  <th className="py-2">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {consentedLeads.map((lead) => {
                  const waMsg = `Hola ${lead.guestName}, vimos que iniciaste tu reserva ${lead.code} en Hostal La Bombonera (${formatDateLima(lead.checkIn)} al ${formatDateLima(lead.checkOut)}, ${formatMoney(lead.total)}). ¿Te ayudamos a completarla?`;
                  const waHref = buildPublicWhatsAppUrl(waMsg, lead.phone);
                  return (
                    <tr key={lead.id}>
                      <td className="py-2.5 pr-3 font-mono font-bold text-brand-deep">
                        {lead.code}
                      </td>
                      <td className="py-2.5 pr-3">
                        <p className="font-semibold">{lead.guestName}</p>
                        <p className="text-text-secondary">{lead.phone}</p>
                      </td>
                      <td className="py-2.5 pr-3">
                        {lead.roomTypeName} · {formatDateLima(lead.checkIn)} →{" "}
                        {formatDateLima(lead.checkOut)}
                      </td>
                      <td className="py-2.5 pr-3">
                        {formatDateTimeLima(lead.expiredAt)}
                      </td>
                      <td className="py-2.5 pr-3">
                        {lead.recovered ? (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900">
                            Recuperada
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                            Pendiente
                          </span>
                        )}
                      </td>
                      <td className="py-2.5">
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-[#1A7F4B] px-3 py-1.5 font-semibold text-white hover:bg-[#14653b]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function PanelAbandonadasPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando reservas abandonadas...
        </div>
      }
    >
      <AbandonadasContent />
    </Suspense>
  );
}

import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq, or } from "drizzle-orm";
import {
  ArrowLeft,
  CheckCircle2,
  Gift,
  MessageCircle,
  Plus,
  Star,
} from "lucide-react";
import { db } from "@/lib/db";
import {
  benefits,
  consents,
  guests,
  reservations,
  rooms,
  waConversations,
  waMessages,
} from "@/db/schema";
import { formatDateLima, formatDateTimeLima } from "@/lib/dates";
import { buildWhatsAppChatUrl, hasActivePromoConsent } from "@/lib/guests";
import { formatMoney } from "@/lib/money";
import {
  RESERVATION_STATUS_BADGE,
  RESERVATION_STATUS_LABELS,
} from "@/lib/ui-labels";
import {
  GuestEditForm,
  PromoConsentToggle,
} from "@/components/panel/guest-detail-forms";

async function GuestDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ creado?: string; fusionado?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;

  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  if (!isUuid) notFound();

  const [guest] = await db
    .select()
    .from(guests)
    .where(eq(guests.id, id))
    .limit(1);

  if (!guest) notFound();

  const [guestReservations, guestConsents, guestBenefits, guestConvs] =
    await Promise.all([
      db
        .select({
          id: reservations.id,
          code: reservations.code,
          checkIn: reservations.checkIn,
          checkOut: reservations.checkOut,
          nights: reservations.nights,
          total: reservations.total,
          paid: reservations.paid,
          status: reservations.status,
          roomNumber: rooms.number,
        })
        .from(reservations)
        .innerJoin(rooms, eq(reservations.roomId, rooms.id))
        .where(eq(reservations.guestId, id))
        .orderBy(desc(reservations.checkIn)),
      db
        .select()
        .from(consents)
        .where(eq(consents.guestId, id))
        .orderBy(desc(consents.grantedAt)),
      db
        .select()
        .from(benefits)
        .where(eq(benefits.guestId, id))
        .orderBy(desc(benefits.grantedAt)),
      db
        .select()
        .from(waConversations)
        .where(
          guest.phone
            ? or(
                eq(waConversations.guestId, id),
                eq(waConversations.phone, guest.phone)
              )
            : eq(waConversations.guestId, id)
        )
        .orderBy(desc(waConversations.lastMessageAt)),
    ]);

  const convIds = guestConvs.map((c) => c.id);
  const recentMessages =
    convIds.length > 0
      ? await db
          .select()
          .from(waMessages)
          .where(eq(waMessages.conversationId, convIds[0]))
          .orderBy(desc(waMessages.createdAt))
          .limit(6)
      : [];

  const promoActive = hasActivePromoConsent(guestConsents);
  const waUrl = buildWhatsAppChatUrl(guest.phone, guest.firstName);
  const unusedBenefitsCount = guestBenefits.filter((b) => !b.usedAt).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {query.creado === "1" ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          Huésped registrado correctamente.
        </div>
      ) : null}

      {query.fusionado === "1" ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          Huéspedes duplicados fusionados correctamente.
        </div>
      ) : null}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/panel/huespedes"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-brand-action hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Volver a huéspedes
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-brand-deep">
              {guest.firstName} {guest.lastName}
            </h1>
            {guest.isFrequent ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-light/25 px-3 py-0.5 text-xs font-bold text-brand-action">
                <Star className="h-3.5 w-3.5 text-brand-deep" /> Cliente
                frecuente
              </span>
            ) : null}
          </div>
          <p className="text-sm text-text-secondary">
            {guest.staysCount} estancia(s) completada(s) · Registrado el{" "}
            {formatDateLima(guest.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {waUrl ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#1A7F4B] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#14653b]"
            >
              <MessageCircle className="h-4 w-4" />
              Escribir por WhatsApp
            </a>
          ) : null}
          <Link
            href={`/panel/reservas/nueva?guestId=${guest.id}`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-action-hover"
          >
            <Plus className="h-4 w-4" />
            Nueva reserva
          </Link>
        </div>
      </div>

      {/* Datos editables */}
      <GuestEditForm guest={guest} />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Fidelización y beneficios */}
        <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-brand-deep">
              <Gift className="h-4 w-4 text-brand-deep" />
              Fidelización y beneficios
            </h2>
            <span className="rounded-full bg-surface px-3 py-0.5 text-xs font-semibold text-brand-action">
              {guest.staysCount} / 5 estancias
            </span>
          </div>

          <p className="mt-2 text-xs text-text-secondary">
            {guest.isFrequent
              ? "Este huésped alcanzó la categoría Cliente Frecuente."
              : `Faltan ${Math.max(0, 5 - guest.staysCount)} estancia(s) para obtener una noche de descuento.`}
          </p>

          {guestBenefits.length === 0 ? (
            <p className="mt-3 text-sm text-text-secondary">
              Aún no tiene beneficios otorgados.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border-subtle">
              {guestBenefits.map((b) => (
                <li
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-semibold text-text-primary">
                      Noche de descuento
                    </p>
                    <p className="text-xs text-text-secondary">
                      Otorgado: {formatDateLima(b.grantedAt)}
                      {b.usedAt ? ` · Usado: ${formatDateLima(b.usedAt)}` : ""}
                    </p>
                  </div>
                  {b.usedAt ? (
                    <div className="text-right">
                      <span className="rounded-full bg-stone-200 px-2.5 py-0.5 text-xs font-semibold text-stone-700">
                        Usado
                      </span>
                      {b.reservationId ? (
                        <div>
                          <Link
                            href={`/panel/reservas/${b.reservationId}`}
                            className="text-[11px] font-medium text-brand-action hover:underline"
                          >
                            Ver reserva
                          </Link>
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <Link
                      href={`/panel/reservas/nueva?guestId=${guest.id}`}
                      className="rounded-lg bg-brand-light px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-brand-light/85"
                    >
                      Disponible — Aplicar en reserva
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}

          {unusedBenefitsCount > 0 ? (
            <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
              Tiene {unusedBenefitsCount} beneficio(s) disponible(s) para usar
              en su próxima reserva.
            </p>
          ) : null}
        </section>

        {/* Consentimientos Ley N.° 29733 */}
        <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-brand-deep">
              Consentimientos (Ley N.° 29733)
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                promoActive
                  ? "bg-[#1A7F4B]/15 text-[#1A7F4B]"
                  : "bg-stone-100 text-stone-600"
              }`}
            >
              {promoActive ? "Promociones vigentes" : "Sin promociones"}
            </span>
          </div>

          {guestConsents.length === 0 ? (
            <p className="mt-3 text-sm text-text-secondary">
              No hay consentimientos registrados aún.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border-subtle">
              {guestConsents.map((c) => {
                const isActive = c.granted && !c.revokedAt;
                return (
                  <li
                    key={c.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-text-primary">
                        {c.purpose === "promociones"
                          ? "Promociones y novedades"
                          : "Tratamiento de datos (Reserva)"}
                      </p>
                      <p className="text-text-secondary">
                        Medio: {c.medium} · {formatDateTimeLima(c.grantedAt)}
                        {c.revokedAt
                          ? ` · Revocado: ${formatDateTimeLima(c.revokedAt)}`
                          : ""}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        isActive
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {isActive ? "Vigente" : "Revocado"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          <PromoConsentToggle guestId={guest.id} hasActivePromo={promoActive} />
        </section>
      </div>

      {/* Historial de estancias */}
      <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-brand-deep">
          Historial de estancias y reservas ({guestReservations.length})
        </h2>
        {guestReservations.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">
            Este huésped aún no registra reservas.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-xs uppercase text-text-secondary">
                  <th className="py-2 pr-4">Código</th>
                  <th className="py-2 pr-4">Habitación</th>
                  <th className="py-2 pr-4">Fechas</th>
                  <th className="py-2 pr-4">Estado</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {guestReservations.map((res) => (
                  <tr key={res.id}>
                    <td className="py-2.5 pr-4 font-semibold text-brand-action">
                      <Link
                        href={`/panel/reservas/${res.id}`}
                        className="hover:underline"
                      >
                        {res.code}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-4">Hab. {res.roomNumber}</td>
                    <td className="py-2.5 pr-4 text-xs">
                      {formatDateLima(res.checkIn)} →{" "}
                      {formatDateLima(res.checkOut)} ({res.nights} n.)
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${RESERVATION_STATUS_BADGE[res.status]}`}
                      >
                        {RESERVATION_STATUS_LABELS[res.status]}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-semibold">
                      {formatMoney(res.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Conversaciones de WhatsApp */}
      <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#1A7F4B]">
            <MessageCircle className="h-4 w-4" />
            Conversaciones de WhatsApp ({guestConvs.length})
          </h2>
          <Link
            href="/panel/whatsapp"
            className="text-xs font-semibold text-[#1A7F4B] hover:underline"
          >
            Ir a bandeja WhatsApp →
          </Link>
        </div>

        {guestConvs.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">
            Sin conversaciones registradas en el bot.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {recentMessages
              .slice()
              .reverse()
              .map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-lg px-3 py-2 text-xs ${
                    msg.direction === "in"
                      ? "bg-surface text-text-primary"
                      : "bg-[#1A7F4B]/10 text-[#145333]"
                  }`}
                >
                  <span className="font-semibold uppercase">
                    {msg.sender}:{" "}
                  </span>
                  <span>{msg.body}</span>
                </div>
              ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function GuestDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ creado?: string; fusionado?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando ficha del huésped...
        </div>
      }
    >
      <GuestDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

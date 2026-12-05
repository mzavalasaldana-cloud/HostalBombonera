import { Suspense } from "react";
import { and, eq, gte, inArray, lte, ne } from "drizzle-orm";
import { CheckCircle2, MessageCircle, Send } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { guests, npsResponses, reservations, rooms } from "@/db/schema";
import { addDaysISO, todayLimaISO } from "@/lib/dates";
import {
  buildPublicWhatsAppUrl,
  getPublicSiteUrl,
} from "@/lib/public-constants";
import { getPublicHostelData } from "@/lib/public-data";
import { markDailyMessageSentAction } from "@/app/panel/mensajes-del-dia/actions";

async function MensajesDelDiaContent() {
  await requireRole(["propietario", "recepcion"]);

  const today = todayLimaISO();
  const tomorrow = addDaysISO(today, 1);
  const yesterday = addDaysISO(today, -1);
  const siteUrl = getPublicSiteUrl();
  const hostel = await getPublicHostelData();

  let preArrival: Array<{
    id: string;
    code: string;
    guestName: string;
    phone: string;
    roomNumber: string;
    sent: boolean;
  }> = [];
  let welcome: typeof preArrival = [];
  let postStay: Array<{
    id: string;
    code: string;
    guestName: string;
    phone: string;
    roomNumber: string;
    sent: boolean;
    npsToken: string | null;
  }> = [];

  if (process.env.DATABASE_URL) {
    try {
      const [preRows, welRows, postRows] = await Promise.all([
        db
          .select({
            id: reservations.id,
            code: reservations.code,
            guestFirst: guests.firstName,
            guestLast: guests.lastName,
            phone: guests.phone,
            roomNumber: rooms.number,
            sentAt: reservations.preArrivalSentAt,
          })
          .from(reservations)
          .innerJoin(guests, eq(reservations.guestId, guests.id))
          .innerJoin(rooms, eq(reservations.roomId, rooms.id))
          .where(
            and(
              eq(reservations.checkIn, tomorrow),
              ne(reservations.status, "cancelada")
            )
          ),
        db
          .select({
            id: reservations.id,
            code: reservations.code,
            guestFirst: guests.firstName,
            guestLast: guests.lastName,
            phone: guests.phone,
            roomNumber: rooms.number,
            sentAt: reservations.welcomeSentAt,
          })
          .from(reservations)
          .innerJoin(guests, eq(reservations.guestId, guests.id))
          .innerJoin(rooms, eq(reservations.roomId, rooms.id))
          .where(
            and(
              eq(reservations.checkIn, today),
              inArray(reservations.status, ["confirmada", "en_casa"])
            )
          ),
        db
          .select({
            id: reservations.id,
            code: reservations.code,
            guestFirst: guests.firstName,
            guestLast: guests.lastName,
            phone: guests.phone,
            roomNumber: rooms.number,
            sentAt: reservations.postStaySentAt,
          })
          .from(reservations)
          .innerJoin(guests, eq(reservations.guestId, guests.id))
          .innerJoin(rooms, eq(reservations.roomId, rooms.id))
          .where(
            and(
              gte(reservations.checkOut, yesterday),
              lte(reservations.checkOut, today),
              eq(reservations.status, "finalizada")
            )
          ),
      ]);

      preArrival = preRows.map((r) => ({
        id: r.id,
        code: r.code,
        guestName: `${r.guestFirst} ${r.guestLast}`,
        phone: r.phone ?? "",
        roomNumber: r.roomNumber,
        sent: Boolean(r.sentAt),
      }));

      welcome = welRows.map((r) => ({
        id: r.id,
        code: r.code,
        guestName: `${r.guestFirst} ${r.guestLast}`,
        phone: r.phone ?? "",
        roomNumber: r.roomNumber,
        sent: Boolean(r.sentAt),
      }));

      const npsRows =
        postRows.length > 0
          ? await db
              .select({
                reservationId: npsResponses.reservationId,
                token: npsResponses.token,
              })
              .from(npsResponses)
              .where(
                inArray(
                  npsResponses.reservationId,
                  postRows.map((p) => p.id)
                )
              )
          : [];
      const tokenMap = new Map(npsRows.map((n) => [n.reservationId, n.token]));

      postStay = postRows.map((r) => ({
        id: r.id,
        code: r.code,
        guestName: `${r.guestFirst} ${r.guestLast}`,
        phone: r.phone ?? "",
        roomNumber: r.roomNumber,
        sent: Boolean(r.sentAt),
        npsToken: tokenMap.get(r.id) ?? null,
      }));
    } catch {
      // Fallback
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-brand-deep">
          <Send className="h-6 w-6 text-brand-action" />
          Mensajes del Día (Recorrido del Cliente)
        </h1>
        <p className="text-sm text-text-secondary">
          Envía mensajes por WhatsApp con un clic en cada etapa: pre-llegada,
          bienvenida y encuesta post-estancia.
        </p>
      </div>

      {/* 1. Pre-llegada (mañana) */}
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-brand-deep">
          1. Pre-llegada (llegadas de mañana: {tomorrow}) — {preArrival.length}
        </h2>
        {preArrival.length === 0 ? (
          <p className="mt-2 text-xs text-text-secondary">
            Sin llegadas programadas para mañana.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-border-subtle text-xs">
            {preArrival.map((r) => {
              const msg = `Hola ${r.guestName}, ¡te esperamos mañana en Hostal La Bombonera (${hostel.info.address}, Chepén)! Check-in desde ${hostel.info.checkInTime}. Contamos con cochera gratis. Revisa tu reserva ${r.code} aquí: ${siteUrl}/mi-reserva?codigo=${r.code}`;
              return (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div>
                    <p className="font-bold text-brand-deep">
                      {r.code} · {r.guestName} (Hab. {r.roomNumber})
                    </p>
                    <p className="text-text-secondary">{r.phone}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={buildPublicWhatsAppUrl(msg, r.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1A7F4B] px-3 py-1.5 font-semibold text-white"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                    {r.sent ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 font-bold text-emerald-900">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Enviado
                      </span>
                    ) : (
                      <form action={markDailyMessageSentAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="kind" value="pre_arrival" />
                        <button
                          type="submit"
                          className="rounded-lg border border-border-subtle px-3 py-1.5 font-semibold text-brand-deep hover:bg-surface"
                        >
                          Marcar enviado
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Bienvenida (hoy) */}
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-brand-deep">
          2. Bienvenida (check-ins de hoy: {today}) — {welcome.length}
        </h2>
        {welcome.length === 0 ? (
          <p className="mt-2 text-xs text-text-secondary">
            Sin check-ins registrados hoy.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-border-subtle text-xs">
            {welcome.map((r) => {
              const msg = `¡Bienvenido/a ${r.guestName} a la Hab. ${r.roomNumber} del Hostal La Bombonera! Wi-Fi disponible en recepción. Si deseas bebidas o snacks a tu habitación, pide desde aquí: ${siteUrl}/bar-y-tienda?hab=${r.roomNumber}`;
              return (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div>
                    <p className="font-bold text-brand-deep">
                      {r.code} · {r.guestName} (Hab. {r.roomNumber})
                    </p>
                    <p className="text-text-secondary">{r.phone}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={buildPublicWhatsAppUrl(msg, r.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1A7F4B] px-3 py-1.5 font-semibold text-white"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                    {r.sent ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 font-bold text-emerald-900">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Enviado
                      </span>
                    ) : (
                      <form action={markDailyMessageSentAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="kind" value="welcome" />
                        <button
                          type="submit"
                          className="rounded-lg border border-border-subtle px-3 py-1.5 font-semibold text-brand-deep hover:bg-surface"
                        >
                          Marcar enviado
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Post-estancia (encuesta NPS) */}
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-brand-deep">
          3. Post-estancia (encuesta NPS) — {postStay.length}
        </h2>
        {postStay.length === 0 ? (
          <p className="mt-2 text-xs text-text-secondary">
            Sin check-outs recientes para encuesta.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-border-subtle text-xs">
            {postStay.map((r) => {
              const surveyUrl = r.npsToken
                ? `${siteUrl}/encuesta/${r.npsToken}`
                : `${siteUrl}/resenas`;
              const msg = `Hola ${r.guestName}, ¡gracias por hospedarte en Hostal La Bombonera! ¿Nos ayudas respondiendo esta breve encuesta (30 s)? ${surveyUrl}`;
              return (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div>
                    <p className="font-bold text-brand-deep">
                      {r.code} · {r.guestName} (Hab. {r.roomNumber})
                    </p>
                    <p className="text-text-secondary">{r.phone}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={buildPublicWhatsAppUrl(msg, r.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1A7F4B] px-3 py-1.5 font-semibold text-white"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                    {r.sent ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 font-bold text-emerald-900">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Enviado
                      </span>
                    ) : (
                      <form action={markDailyMessageSentAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="kind" value="post_stay" />
                        <button
                          type="submit"
                          className="rounded-lg border border-border-subtle px-3 py-1.5 font-semibold text-brand-deep hover:bg-surface"
                        >
                          Generar enlace y marcar enviado
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default function PanelMensajesDelDiaPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando mensajes del día...
        </div>
      }
    >
      <MensajesDelDiaContent />
    </Suspense>
  );
}

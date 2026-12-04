import { Suspense } from "react";
import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { Bot, MessageCircle, PlayCircle, User } from "lucide-react";
import { db } from "@/lib/db";
import { guests, waConversations, waMessages } from "@/db/schema";
import { formatDateTimeLima } from "@/lib/dates";
import { getWhatsAppConfig } from "@/lib/whatsapp-api";
import { returnToBotAction } from "@/app/panel/whatsapp/actions";
import { ReceptionReplyForm } from "@/components/panel/whatsapp-reply-form";

async function WhatsAppInboxContent({
  searchParams,
}: {
  searchParams: Promise<{ chat?: string }>;
}) {
  const params = await searchParams;
  const waCfg = getWhatsAppConfig();

  // Derivadas primero, luego más recientes (SPEC §7 y Prompt 5)
  const conversations = await db
    .select({
      id: waConversations.id,
      phone: waConversations.phone,
      guestId: waConversations.guestId,
      state: waConversations.state,
      handoff: waConversations.handoff,
      unknownCount: waConversations.unknownCount,
      lastMessageAt: waConversations.lastMessageAt,
      guestFirst: guests.firstName,
      guestLast: guests.lastName,
    })
    .from(waConversations)
    .leftJoin(guests, eq(waConversations.guestId, guests.id))
    .orderBy(desc(waConversations.handoff), desc(waConversations.lastMessageAt));

  const selectedConv =
    conversations.find((c) => c.id === params.chat) ?? conversations[0] ?? null;

  const messages = selectedConv
    ? await db
        .select()
        .from(waMessages)
        .where(eq(waMessages.conversationId, selectedConv.id))
        .orderBy(asc(waMessages.createdAt))
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-deep">
            WhatsApp — Bandeja y Asistente
          </h1>
          <p className="text-sm text-text-secondary">
            {waCfg.isSendingEnabled
              ? "WhatsApp Cloud API conectada (envío en vivo activo)."
              : "Modo simulador activo (sin credenciales Meta; las conversaciones y reservas funcionan en la BD real)."}
          </p>
        </div>

        <Link
          href="/panel/whatsapp/simulador"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#1A7F4B] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#14653b]"
        >
          <PlayCircle className="h-4 w-4" />
          Abrir Simulador del bot
        </Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Lista de conversaciones */}
        <section className="rounded-xl border border-border-subtle bg-white p-4 shadow-xs">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-text-secondary">
            Conversaciones ({conversations.length})
          </h2>

          {conversations.length === 0 ? (
            <p className="text-sm text-text-secondary">
              Aún no hay conversaciones registradas. Prueba el{" "}
              <Link
                href="/panel/whatsapp/simulador"
                className="font-semibold text-[#1A7F4B] underline"
              >
                Simulador del bot
              </Link>
              .
            </p>
          ) : (
            <ul className="space-y-2">
              {conversations.map((c) => {
                const isSelected = selectedConv?.id === c.id;
                return (
                  <li key={c.id}>
                    <Link
                      href={`/panel/whatsapp?chat=${c.id}`}
                      className={`block rounded-xl border p-3 transition ${
                        isSelected
                          ? "border-brand-action bg-surface"
                          : "border-border-subtle hover:bg-surface/60"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-text-primary">
                            {c.guestFirst
                              ? `${c.guestFirst} ${c.guestLast}`
                              : c.phone}
                          </p>
                          <p className="text-xs text-text-secondary">{c.phone}</p>
                        </div>
                        {c.handoff ? (
                          <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                            Derivada
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full bg-[#1A7F4B]/15 px-2 py-0.5 text-[11px] font-semibold text-[#1A7F4B]">
                            Bot
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-text-secondary">
                        Estado: {c.state}
                        {c.lastMessageAt
                          ? ` · ${formatDateTimeLima(c.lastMessageAt)}`
                          : ""}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Historial y respuesta */}
        <section className="flex min-h-[460px] flex-col rounded-xl border border-border-subtle bg-white p-4 shadow-xs lg:col-span-2">
          {!selectedConv ? (
            <div className="flex flex-1 items-center justify-center text-sm text-text-secondary">
              Selecciona una conversación para ver su historial.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-[#1A7F4B]" />
                    <h2 className="font-bold text-brand-deep">
                      {selectedConv.guestFirst
                        ? `${selectedConv.guestFirst} ${selectedConv.guestLast}`
                        : selectedConv.phone}
                    </h2>
                  </div>
                  <p className="text-xs text-text-secondary">
                    {selectedConv.phone} · Estado actual:{" "}
                    <strong>{selectedConv.state}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedConv.guestId ? (
                    <Link
                      href={`/panel/huespedes/${selectedConv.guestId}`}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border-subtle px-3 text-xs font-semibold text-brand-action hover:bg-surface"
                    >
                      <User className="h-3.5 w-3.5" />
                      Ver ficha
                    </Link>
                  ) : null}

                  {selectedConv.handoff ? (
                    <form action={returnToBotAction}>
                      <input
                        type="hidden"
                        name="conversationId"
                        value={selectedConv.id}
                      />
                      <button
                        type="submit"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-brand-action px-3 text-xs font-semibold text-white hover:bg-brand-action-hover"
                      >
                        <Bot className="h-3.5 w-3.5" />
                        Devolver al bot
                      </button>
                    </form>
                  ) : null}
                </div>
              </div>

              <div className="my-4 flex-1 space-y-2.5 overflow-y-auto rounded-xl bg-surface p-4 max-h-[420px]">
                {messages.length === 0 ? (
                  <p className="text-xs text-text-secondary">Sin mensajes aún.</p>
                ) : (
                  messages.map((m) => {
                    const isIncoming = m.direction === "in";
                    return (
                      <div
                        key={m.id}
                        className={`flex ${
                          isIncoming ? "justify-start" : "justify-end"
                        }`}
                      >
                        <div
                          className={`max-w-[82%] rounded-xl px-3.5 py-2 text-sm shadow-2xs ${
                            isIncoming
                              ? "bg-white text-text-primary"
                              : m.sender === "recepcion"
                                ? "bg-brand-action text-white"
                                : "bg-[#1A7F4B] text-white"
                          }`}
                        >
                          <p className="whitespace-pre-line">{m.body}</p>
                          <p className="mt-1 text-[10px] opacity-75">
                            {m.sender} · {formatDateTimeLima(m.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <ReceptionReplyForm conversationId={selectedConv.id} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default function WhatsAppPage({
  searchParams,
}: {
  searchParams: Promise<{ chat?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando bandeja de WhatsApp...
        </div>
      }
    >
      <WhatsAppInboxContent searchParams={searchParams} />
    </Suspense>
  );
}

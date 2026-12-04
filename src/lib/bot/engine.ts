import { addDaysISO, formatDateLima } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { GOOGLE_MAPS_DIRECT_URL } from "@/lib/public-constants";
import { validateRuc } from "@/lib/reservations";
import {
  normalizeText,
  parseGuestFullName,
  parsePositiveIntInRange,
  parseSpanishCheckInDate,
  parseYesNo,
} from "./parsers";
import type {
  AvailableTypeSnapshot,
  BotAction,
  BotConversationInput,
  BotData,
  BotDeps,
  BotHandleResult,
  BotIncomingMessage,
  BotReply,
  BotStateName,
} from "./types";

function buildMainMenuReply(hostelName: string): BotReply {
  return {
    type: "list",
    body: `¡Hola! Soy el asistente del *${hostelName}* (Chepén). ¿En qué te ayudo hoy?\n\n1) Habitaciones y precios\n2) Ver disponibilidad y reservar\n3) Ubicación y cómo llegar\n4) Preguntas frecuentes\n5) Hablar con recepción\n\nEscribe el número de tu opción o *"menú"* en cualquier momento.`,
    buttonLabel: "Ver opciones",
    rows: [
      { id: "menu_rooms", title: "1. Habitaciones y precios" },
      { id: "menu_book", title: "2. Reservar habitación" },
      { id: "menu_location", title: "3. Ubicación y mapa" },
      { id: "menu_faq", title: "4. Preguntas frecuentes" },
      { id: "menu_handoff", title: "5. Hablar con recepción" },
    ],
  };
}

function triggerHandoff(
  data: BotData,
  reason: "solicitud_cliente" | "mensajes_no_entendidos"
): BotHandleResult {
  const body =
    reason === "mensajes_no_entendidos"
      ? "Disculpa, no logré entender tu respuesta. Te estoy comunicando con recepción para atenderte personalmente."
      : "Te estoy comunicando con recepción. En un momento te responde nuestro equipo.";

  return {
    replies: [{ type: "text", body }],
    newState: "HANDOFF",
    newData: data,
    newHandoff: true,
    newUnknownCount: 0,
    actions: [{ type: "NOTIFY_HANDOFF", phone: "", reason }],
  };
}

function handleUnrecognized(
  currentState: BotStateName,
  data: BotData,
  unknownCount: number,
  phone: string,
  hintMessage: string
): BotHandleResult {
  const nextUnknown = unknownCount + 1;
  if (nextUnknown >= 2) {
    const handoff = triggerHandoff(data, "mensajes_no_entendidos");
    handoff.actions = [
      {
        type: "NOTIFY_HANDOFF",
        phone,
        reason: "mensajes_no_entendidos",
      },
    ];
    return handoff;
  }

  return {
    replies: [
      {
        type: "text",
        body: `${hintMessage}\n\n(Escribe *"menú"* para reiniciar o *"asesor"* para hablar con recepción.)`,
      },
    ],
    newState: currentState,
    newData: data,
    newHandoff: false,
    newUnknownCount: nextUnknown,
    actions: [],
  };
}

function buildBookingSummaryReply(data: BotData): BotReply {
  const checkInFmt = data.checkIn ? formatDateLima(data.checkIn) : "";
  const checkOutFmt = data.checkOut ? formatDateLima(data.checkOut) : "";
  const totalFmt = formatMoney(data.total ?? 0);
  const depositFmt = formatMoney(data.deposit ?? 0);

  return {
    type: "buttons",
    body: `*Resumen de tu reserva:*\n• Habitación: ${data.roomTypeName}\n• Fechas: ${checkInFmt} al ${checkOutFmt} (${data.nights} noche${data.nights === 1 ? "" : "s"})\n• Personas: ${data.adults}\n• Huésped: ${data.firstName} ${data.lastName}\n• Comprobante: ${data.invoiceType === "factura" ? `Factura (RUC ${data.ruc})` : "Boleta"}\n• *Total:* ${totalFmt}\n• *Adelanto (1 noche):* ${depositFmt}\n\nElige cómo deseas pagar:`,
    buttons: [
      { id: "pay_yape", title: "1. Yape / Plin" },
      { id: "pay_recepcion", title: "2. En recepción" },
    ],
  };
}

/**
 * Motor conversacional determinista (SPEC §8).
 * Función pura sin efectos secundarios ni IA generativa.
 */
export async function handleIncoming(
  conversation: BotConversationInput,
  message: BotIncomingMessage,
  deps: BotDeps
): Promise<BotHandleResult> {
  const data: BotData = { ...(conversation.data as BotData) };
  const currentState = (conversation.state || "MENU") as BotStateName;

  // SPEC §8: Si está derivado a recepción, el bot no responde hasta que recepción cierre la derivación.
  if (conversation.handoff) {
    return {
      replies: [],
      newState: currentState,
      newData: data,
      newHandoff: true,
      newUnknownCount: conversation.unknownCount,
      actions: [],
    };
  }

  const rawText = message.body.trim();
  const inputSignal = message.interactiveId?.trim() || rawText;
  const norm = normalizeText(inputSignal);

  // Comando BAJA: revoca consentimiento de promociones (SPEC §6.8 y §8)
  if (norm === "baja") {
    return {
      replies: [
        {
          type: "text",
          body: "Listo, hemos dado de *BAJA* tus envíos promocionales. Ya no recibirás promociones por WhatsApp. Si necesitas reservar, escribe *menú*.",
        },
      ],
      newState: "MENU",
      newData: {},
      newHandoff: false,
      newUnknownCount: 0,
      actions: [{ type: "REVOKE_PROMOTIONS", phone: conversation.phone }],
    };
  }

  // Comando menú: reinicia al menú principal (SPEC §8)
  if (
    norm === "menu" ||
    norm === "inicio" ||
    norm === "reiniciar" ||
    norm === "hola"
  ) {
    return {
      replies: [buildMainMenuReply(deps.hostelInfo.name)],
      newState: "MENU",
      newData: {},
      newHandoff: false,
      newUnknownCount: 0,
      actions: [],
    };
  }

  // Palabras de derivación inmediata (SPEC §8)
  if (
    norm === "asesor" ||
    norm === "recepcion" ||
    norm === "ayuda humana" ||
    norm === "hablar con recepcion" ||
    norm === "menu_handoff"
  ) {
    const handoff = triggerHandoff(data, "solicitud_cliente");
    handoff.actions = [
      {
        type: "NOTIFY_HANDOFF",
        phone: conversation.phone,
        reason: "solicitud_cliente",
      },
    ];
    return handoff;
  }

  // Estado MENU o COMPLETED (un mensaje nuevo fuera de palabras clave en COMPLETED actúa como menú)
  if (currentState === "MENU" || currentState === "COMPLETED") {
    if (norm === "1" || norm === "menu_rooms" || norm.includes("precio")) {
      const lines = deps.roomTypesSummary
        .map(
          (rt) =>
            `• *${rt.name}*: desde ${formatMoney(rt.basePrice)}/noche (hasta ${rt.capacity} pers.)`
        )
        .join("\n");
      return {
        replies: [
          {
            type: "buttons",
            body: `*Nuestras habitaciones:*\n${lines}\n\nIncluyen cochera gratis, Wi-Fi en los 3 pisos, TV con Netflix, Disney Plus y YouTube, agua caliente y recepción 24 h.`,
            buttons: [
              { id: "menu_book", title: "Reservar ahora" },
              { id: "menu", title: "Volver al menú" },
            ],
          },
        ],
        newState: "MENU",
        newData: {},
        newHandoff: false,
        newUnknownCount: 0,
        actions: [],
      };
    }

    if (
      norm === "2" ||
      norm === "menu_book" ||
      norm === "reservar" ||
      norm === "disponibilidad"
    ) {
      return {
        replies: [
          {
            type: "text",
            body: "¡Genial! ¿Para qué *fecha de ingreso* deseas reservar?\nPuedes escribir *hoy*, *mañana* o una fecha como *15/12* o *15/12/2026*.",
          },
        ],
        newState: "BOOK_CHECK_IN",
        newData: {},
        newHandoff: false,
        newUnknownCount: 0,
        actions: [],
      };
    }

    if (norm === "3" || norm === "menu_location" || norm.includes("ubicacion")) {
      return {
        replies: [
          {
            type: "text",
            body: `Estamos en *${deps.hostelInfo.address}* (${deps.hostelInfo.reference}).\nCheck-in: ${deps.hostelInfo.checkInTime} · Check-out: ${deps.hostelInfo.checkOutTime}.\nMapa: ${GOOGLE_MAPS_DIRECT_URL}\n\nEscribe *menú* para ver otras opciones.`,
          },
        ],
        newState: "MENU",
        newData: {},
        newHandoff: false,
        newUnknownCount: 0,
        actions: [],
      };
    }

    if (norm === "4" || norm === "menu_faq" || norm.includes("preguntas")) {
      const faqText = deps.faq
        .slice(0, 4)
        .map((f) => `*${f.question}*\n${f.answer}`)
        .join("\n\n");
      return {
        replies: [
          {
            type: "buttons",
            body: `*Preguntas frecuentes:*\n\n${faqText}`,
            buttons: [
              { id: "menu_book", title: "Reservar ahora" },
              { id: "menu", title: "Menú principal" },
            ],
          },
        ],
        newState: "MENU",
        newData: {},
        newHandoff: false,
        newUnknownCount: 0,
        actions: [],
      };
    }

    if (norm === "5") {
      const handoff = triggerHandoff(data, "solicitud_cliente");
      handoff.actions = [
        {
          type: "NOTIFY_HANDOFF",
          phone: conversation.phone,
          reason: "solicitud_cliente",
        },
      ];
      return handoff;
    }

    return handleUnrecognized(
      "MENU",
      {},
      conversation.unknownCount,
      conversation.phone,
      "No entendí tu mensaje. Por favor elige una opción del *1 al 5*."
    );
  }

  // Flujo de reserva paso a paso
  switch (currentState) {
    case "BOOK_CHECK_IN": {
      const checkInIso = parseSpanishCheckInDate(rawText, deps.now);
      if (!checkInIso) {
        return handleUnrecognized(
          "BOOK_CHECK_IN",
          data,
          conversation.unknownCount,
          conversation.phone,
          "La fecha no es válida o ya pasó. Escribe *hoy*, *mañana* o un formato como *15/12* o *15/12/2026*."
        );
      }

      return {
        replies: [
          {
            type: "text",
            body: `Ingreso registrado para el *${formatDateLima(checkInIso)}*.\n¿Cuántas *noches* te quedarás? (escribe un número, por ejemplo *1* o *2*).`,
          },
        ],
        newState: "BOOK_NIGHTS",
        newData: { ...data, checkIn: checkInIso },
        newHandoff: false,
        newUnknownCount: 0,
        actions: [],
      };
    }

    case "BOOK_NIGHTS": {
      const nights = parsePositiveIntInRange(rawText, 1, 30);
      if (!nights || !data.checkIn) {
        return handleUnrecognized(
          "BOOK_NIGHTS",
          data,
          conversation.unknownCount,
          conversation.phone,
          "Indica un número válido de noches (entre 1 y 30)."
        );
      }

      const checkOut = addDaysISO(data.checkIn, nights);
      const availability = await deps.checkAvailability({
        checkIn: data.checkIn,
        checkOut,
      });
      const openTypes = availability.filter((t) => t.availableCount > 0);

      if (openTypes.length === 0) {
        return {
          replies: [
            {
              type: "buttons",
              body: `Lo sentimos, no tenemos habitaciones disponibles del *${formatDateLima(data.checkIn)}* al *${formatDateLima(checkOut)}*.\n\nPuedes intentar con otra fecha de ingreso.`,
              buttons: [
                { id: "menu_book", title: "Probar otra fecha" },
                { id: "menu_handoff", title: "Hablar con asesor" },
              ],
            },
          ],
          newState: "BOOK_CHECK_IN",
          newData: {},
          newHandoff: false,
          newUnknownCount: 0,
          actions: [],
        };
      }

      const optionsText = openTypes
        .map(
          (t, i) =>
            `${i + 1}) *${t.name}* (${t.availableCount} disp., máx. ${t.capacity} pers.) — Total *${formatMoney(t.total)}*`
        )
        .join("\n");

      return {
        replies: [
          {
            type: "buttons",
            body: `Disponibilidad del *${formatDateLima(data.checkIn)}* al *${formatDateLima(checkOut)}* (${nights} noche${nights === 1 ? "" : "s"}):\n${optionsText}\n\nElige el tipo de habitación:`,
            buttons: openTypes.slice(0, 3).map((t) => ({
              id: `type_${t.code}`,
              title: t.code === "MAT" ? "Matrimonial" : "Doble",
            })),
          },
        ],
        newState: "BOOK_ROOM_TYPE",
        newData: {
          ...data,
          nights,
          checkOut,
          availableTypes: openTypes,
        },
        newHandoff: false,
        newUnknownCount: 0,
        actions: [],
      };
    }

    case "BOOK_ROOM_TYPE": {
      const available = data.availableTypes ?? [];
      let chosen: AvailableTypeSnapshot | undefined;

      if (norm === "type_mat" || norm === "matrimonial" || norm === "mat") {
        chosen = available.find((t) => t.code === "MAT");
      } else if (norm === "type_dob" || norm === "doble" || norm === "dob") {
        chosen = available.find((t) => t.code === "DOB");
      } else {
        const idx = parsePositiveIntInRange(rawText, 1, available.length);
        if (idx) chosen = available[idx - 1];
      }

      if (!chosen) {
        return handleUnrecognized(
          "BOOK_ROOM_TYPE",
          data,
          conversation.unknownCount,
          conversation.phone,
          "Por favor selecciona uno de los tipos disponibles (ej. *Matrimonial* o *Doble*)."
        );
      }

      return {
        replies: [
          {
            type: "text",
            body: `Elegiste *${chosen.name}* (capacidad máxima ${chosen.capacity} personas).\n¿Cuántas *personas* se alojarán?`,
          },
        ],
        newState: "BOOK_GUESTS",
        newData: {
          ...data,
          roomTypeId: chosen.roomTypeId,
          roomTypeCode: chosen.code,
          roomTypeName: chosen.name,
          capacity: chosen.capacity,
          basePrice: chosen.basePrice,
          total: chosen.total,
          deposit: chosen.basePrice,
        },
        newHandoff: false,
        newUnknownCount: 0,
        actions: [],
      };
    }

    case "BOOK_GUESTS": {
      const maxCap = data.capacity ?? 4;
      const guestsNum = parsePositiveIntInRange(rawText, 1, maxCap);
      if (!guestsNum) {
        return handleUnrecognized(
          "BOOK_GUESTS",
          data,
          conversation.unknownCount,
          conversation.phone,
          `Ingresa un número de personas entre *1* y *${maxCap}*.`
        );
      }

      return {
        replies: [
          {
            type: "text",
            body: `Perfecto (${guestsNum} persona${guestsNum === 1 ? "" : "s"}).\n¿Cuál es tu *nombre y apellido* completo para registrar la reserva?`,
          },
        ],
        newState: "BOOK_NAME",
        newData: { ...data, adults: guestsNum },
        newHandoff: false,
        newUnknownCount: 0,
        actions: [],
      };
    }

    case "BOOK_NAME": {
      const parsedName = parseGuestFullName(rawText);
      if (!parsedName) {
        return handleUnrecognized(
          "BOOK_NAME",
          data,
          conversation.unknownCount,
          conversation.phone,
          "Por favor escribe tu nombre y apellido (ej. *Ana Rojas*)."
        );
      }

      const privacyUrl = `${deps.appUrl.replace(/\/$/, "")}/legal/privacidad`;
      return {
        replies: [
          {
            type: "buttons",
            body: `Gracias, *${parsedName.firstName}*. Para registrar tu reserva necesitamos tu aceptación de nuestra Política de Privacidad (Ley N.° 29733):\n${privacyUrl}\n\n¿Aceptas la Política de Privacidad?`,
            buttons: [
              { id: "priv_yes", title: "Sí, acepto" },
              { id: "priv_no", title: "No acepto" },
            ],
          },
        ],
        newState: "BOOK_PRIVACY",
        newData: {
          ...data,
          firstName: parsedName.firstName,
          lastName: parsedName.lastName,
        },
        newHandoff: false,
        newUnknownCount: 0,
        actions: [],
      };
    }

    case "BOOK_PRIVACY": {
      const accepted =
        norm === "priv_yes" ? true : norm === "priv_no" ? false : parseYesNo(rawText);

      if (accepted === null) {
        return handleUnrecognized(
          "BOOK_PRIVACY",
          data,
          conversation.unknownCount,
          conversation.phone,
          "Responde *Sí* para aceptar la Política de Privacidad o *No* para cancelar."
        );
      }

      if (!accepted) {
        return {
          replies: [
            {
              type: "text",
              body: "Entendido, sin tu aceptación de privacidad no podemos registrar la reserva. Si deseas atención directa escribe *asesor* o *menú* para volver al inicio.",
            },
          ],
          newState: "MENU",
          newData: {},
          newHandoff: false,
          newUnknownCount: 0,
          actions: [],
        };
      }

      return {
        replies: [
          {
            type: "buttons",
            body: "¿Deseas recibir promociones y descuentos del hostal por WhatsApp? (opcional, máximo 2 mensajes al mes; puedes escribir *BAJA* en cualquier momento).",
            buttons: [
              { id: "promo_yes", title: "Sí, quiero promos" },
              { id: "promo_no", title: "No, gracias" },
            ],
          },
        ],
        newState: "BOOK_PROMO",
        newData: { ...data, acceptPrivacy: true },
        newHandoff: false,
        newUnknownCount: 0,
        actions: [],
      };
    }

    case "BOOK_PROMO": {
      const wantsPromo =
        norm === "promo_yes"
          ? true
          : norm === "promo_no"
            ? false
            : parseYesNo(rawText);

      if (wantsPromo === null) {
        return handleUnrecognized(
          "BOOK_PROMO",
          data,
          conversation.unknownCount,
          conversation.phone,
          "Por favor responde *Sí* o *No* sobre las promociones."
        );
      }

      return {
        replies: [
          {
            type: "buttons",
            body: "¿Qué tipo de comprobante necesitas?",
            buttons: [
              { id: "inv_boleta", title: "1. Boleta" },
              { id: "inv_factura", title: "2. Factura (+RUC)" },
            ],
          },
        ],
        newState: "BOOK_INVOICE",
        newData: { ...data, acceptPromotions: wantsPromo },
        newHandoff: false,
        newUnknownCount: 0,
        actions: [],
      };
    }

    case "BOOK_INVOICE": {
      const isBoleta =
        norm === "1" || norm === "inv_boleta" || norm.includes("boleta");
      const isFactura =
        norm === "2" || norm === "inv_factura" || norm.includes("factura");

      if (!isBoleta && !isFactura) {
        return handleUnrecognized(
          "BOOK_INVOICE",
          data,
          conversation.unknownCount,
          conversation.phone,
          "Elige *Boleta* (1) o *Factura* (2)."
        );
      }

      if (isFactura) {
        return {
          replies: [
            {
              type: "text",
              body: "Ingresa tu número de *RUC de 11 dígitos* (inicia con 10 o 20):",
            },
          ],
          newState: "BOOK_RUC",
          newData: { ...data, invoiceType: "factura" },
          newHandoff: false,
          newUnknownCount: 0,
          actions: [],
        };
      }

      const nextData: BotData = { ...data, invoiceType: "boleta", ruc: null };
      return {
        replies: [buildBookingSummaryReply(nextData)],
        newState: "BOOK_PAYMENT",
        newData: nextData,
        newHandoff: false,
        newUnknownCount: 0,
        actions: [],
      };
    }

    case "BOOK_RUC": {
      const cleanRuc = rawText.replace(/\s+/g, "");
      if (!validateRuc(cleanRuc)) {
        return handleUnrecognized(
          "BOOK_RUC",
          data,
          conversation.unknownCount,
          conversation.phone,
          "El RUC no es válido. Debe tener exactamente *11 dígitos* e iniciar con *10* o *20*."
        );
      }

      const nextData: BotData = { ...data, invoiceType: "factura", ruc: cleanRuc };
      return {
        replies: [buildBookingSummaryReply(nextData)],
        newState: "BOOK_PAYMENT",
        newData: nextData,
        newHandoff: false,
        newUnknownCount: 0,
        actions: [],
      };
    }

    case "BOOK_PAYMENT": {
      const isYape =
        norm === "1" ||
        norm === "pay_yape" ||
        norm.includes("yape") ||
        norm.includes("plin");
      const isRecepcion =
        norm === "2" ||
        norm === "pay_recepcion" ||
        norm.includes("llegar") ||
        norm.includes("efectivo");

      if (!isYape && !isRecepcion) {
        return handleUnrecognized(
          "BOOK_PAYMENT",
          data,
          conversation.unknownCount,
          conversation.phone,
          "Elige *1* (Yape / Plin) o *2* (Pagar en recepción)."
        );
      }

      if (isRecepcion) {
        return {
          replies: [
            {
              type: "text",
              body: "Para reservar con pago en recepción, indícanos tu *hora estimada de llegada* (ej. *14:00* o *18:30*). La habitación se libera si no llegas dentro de las 2 h posteriores.",
            },
          ],
          newState: "BOOK_ARRIVAL_TIME",
          newData: { ...data, paymentMode: "recepcion" },
          newHandoff: false,
          newUnknownCount: 0,
          actions: [],
        };
      }

      const action: BotAction = {
        type: "CREATE_WHATSAPP_RESERVATION",
        payload: {
          phone: conversation.phone,
          roomTypeId: data.roomTypeId!,
          checkIn: data.checkIn!,
          checkOut: data.checkOut!,
          adults: data.adults ?? 1,
          firstName: data.firstName ?? "Huésped",
          lastName: data.lastName ?? "(WhatsApp)",
          acceptPrivacy: true,
          acceptPromotions: Boolean(data.acceptPromotions),
          invoiceType: data.invoiceType ?? "boleta",
          ruc: data.ruc ?? null,
          paymentMode: "yape_plin",
          arrivalTime: null,
        },
      };

      return {
        replies: [
          {
            type: "text",
            body: `Tu reserva quedó registrada con bloqueo temporal de 15 min.\nPara confirmar, abona ${formatMoney(data.deposit ?? 0)} por *Yape / Plin* al *${deps.hostelInfo.phone}* (modo prototipo). Recepción verificará tu abono directamente en el panel.`,
          },
        ],
        newState: "COMPLETED",
        newData: { ...data, paymentMode: "yape_plin" },
        newHandoff: false,
        newUnknownCount: 0,
        actions: [action],
      };
    }

    case "BOOK_ARRIVAL_TIME": {
      if (rawText.length < 3) {
        return handleUnrecognized(
          "BOOK_ARRIVAL_TIME",
          data,
          conversation.unknownCount,
          conversation.phone,
          "Indica una hora estimada de llegada válida (ej. *15:00*)."
        );
      }

      const action: BotAction = {
        type: "CREATE_WHATSAPP_RESERVATION",
        payload: {
          phone: conversation.phone,
          roomTypeId: data.roomTypeId!,
          checkIn: data.checkIn!,
          checkOut: data.checkOut!,
          adults: data.adults ?? 1,
          firstName: data.firstName ?? "Huésped",
          lastName: data.lastName ?? "(WhatsApp)",
          acceptPrivacy: true,
          acceptPromotions: Boolean(data.acceptPromotions),
          invoiceType: data.invoiceType ?? "boleta",
          ruc: data.ruc ?? null,
          paymentMode: "recepcion",
          arrivalTime: rawText.slice(0, 30),
        },
      };

      return {
        replies: [
          {
            type: "text",
            body: `¡Listo! Registramos tu reserva con pago en recepción para las *${rawText.slice(0, 30)}*. Recuerda avisar si te demoras más de 2 horas.`,
          },
        ],
        newState: "COMPLETED",
        newData: { ...data, paymentMode: "recepcion", arrivalTime: rawText },
        newHandoff: false,
        newUnknownCount: 0,
        actions: [action],
      };
    }

    case "HANDOFF": {
      return {
        replies: [],
        newState: "HANDOFF",
        newData: data,
        newHandoff: true,
        newUnknownCount: 0,
        actions: [],
      };
    }
  }
}

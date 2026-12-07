import { config } from "dotenv";
import path from "node:path";
import bcrypt from "bcryptjs";
import { count, eq } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";
import { SAMPLE_BLOG_POSTS } from "@/lib/blog-data";
import {
  SAMPLE_PRODUCT_CATEGORIES,
  SAMPLE_PRODUCTS,
} from "@/lib/store-data";
import { addDaysISO, todayLimaISO, diffNights } from "@/lib/dates";

config({ path: ".env.local" });
config({ path: ".env" });

// Generador pseudoaleatorio determinista (Mulberry32) para datos reproducibles
function createRng(seedValue: number): () => number {
  let a = seedValue;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST_NAMES = [
  "Luis", "María", "José", "Ana", "Carlos", "Rosa", "Juan", "Carmen",
  "Pedro", "Elena", "Jorge", "Sofía", "Miguel", "Valeria", "Diego", "Claudia",
  "Fernando", "Lucía", "Ricardo", "Patricia", "Andrés", "Gabriela", "Raúl",
  "Andrea", "Héctor", "Daniela", "César", "Fiorella", "Óscar", "Karla",
];

const LAST_NAMES = [
  "Quispe", "Flores", "Rodríguez", "Sánchez", "García", "Rojas", "Díaz",
  "Vásquez", "Castro", "Chávez", "Salazar", "Pérez", "Mendoza", "Paredes",
  "Torres", "Ramírez", "Cabrera", "Gutiérrez", "Espinoza", "Vega",
  "Alvarado", "Morales", "Reyes", "Castillo", "Ruiz", "Huamán", "Silva",
  "Herrera", "Romero", "Medina",
];

const SEGMENTS: schema.GuestSegment[] = [
  "pareja",
  "trabajo",
  "familia",
  "turismo",
  "otro",
];

const CHANNELS: schema.Channel[] = [
  "web",
  "whatsapp",
  "recepcion",
  "telefono",
  "facebook",
  "instagram",
  "tiktok",
  "google",
  "booking",
  "otro",
];

const PAYMENT_METHODS: schema.PaymentMethod[] = [
  "yape",
  "plin",
  "efectivo",
  "transferencia",
  "tarjeta",
];

function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

function makeCode(index: number, rng: () => number): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(rng() * chars.length)];
  }
  const tag = String(index).padStart(2, "0");
  return `LB-${suffix.slice(0, 2)}${tag}`;
}

export async function runSeed(externalDb?: ReturnType<typeof drizzle<typeof schema>>): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!externalDb && !databaseUrl) {
    throw new Error("DATABASE_URL no está configurada.");
  }

  const client = externalDb
    ? null
    : postgres(databaseUrl!, { max: 1, prepare: false });
  const db = externalDb ?? drizzle(client!, { schema });

  try {
    const [{ value: existingUsers }] = await db
      .select({ value: count() })
      .from(schema.users);

    if (existingUsers > 0) {
      console.log("La base de datos ya contiene datos. Usa `npm run db:reset` para reiniciar.");
      return;
    }

    const rng = createRng(20261203);
    const today = todayLimaISO();

    // 1. Ajustes del hostal (SPEC §3 y §10)
    await db.insert(schema.settings).values([
      {
        key: "hostel_info",
        value: {
          name: "Hostal La Bombonera",
          slogan: "Tu descanso, en el centro de Chepén",
          address: "Calle Arequipa 712, Chepén",
          phone: "906 849 277",
          whatsappNumber: "51906849277",
          email: "contacto@bombonera.test",
          ruc: "20601234567",
          referenceLandmark: "A unas cuadras de la Plaza de Armas de Chepén",
        },
      },
      {
        key: "policies",
        value: {
          checkInTime: "13:00",
          checkOutTime: "12:00",
          freeCancellationHours: 24,
          depositNights: 1,
          holdMinutes: 15,
          receptionPayHoldHours: 2,
        },
      },
      {
        key: "kpi_goals",
        value: {
          occupancyPct: 65,
          digitalReservationsPct: 15,
          waConversionPct: 25,
          botResolvedPct: 60,
          cancelNoShowMaxPct: 10,
          repeatRatePct: 20,
          optInContacts: 120,
        },
      },
      {
        key: "bar_schedule",
        value: {
          openTime: "08:00",
          closeTime: "23:00",
          enabled: true,
        },
      },
      {
        key: "national_holidays",
        value: [
          "2026-01-01",
          "2026-04-02",
          "2026-04-03",
          "2026-05-01",
          "2026-06-07",
          "2026-06-29",
          "2026-07-23",
          "2026-07-28",
          "2026-07-29",
          "2026-08-06",
          "2026-08-30",
          "2026-10-08",
          "2026-11-01",
          "2026-12-08",
          "2026-12-09",
          "2026-12-25",
        ],
      },
      {
        key: "campaign_variants",
        value: {
          cochera: {
            title: "Viaja tranquilo: cochera gratis en el centro de Chepén",
            subtitle:
              "Estaciona dentro del hostal sin costo adicional, a pasos de la Plaza de Armas.",
            image: "/fotos/cochera.jpg",
          },
          fiestas: {
            title: "Vive las fiestas de Chepén descansando en el centro",
            subtitle:
              "Reserva directo sin comisiones y asegura tu habitación con recepción 24 h.",
            image: "/fotos/recepcion.jpg",
          },
          parejas: {
            title: "Escapada en pareja en el centro de Chepén",
            subtitle:
              "Habitaciones matrimoniales desde S/ 50,00 con TV con Netflix y agua caliente.",
            image: "/fotos/matrimonial-1.jpg",
          },
        },
      },
      {
        key: "faq",
        value: [
          {
            question: "¿Cuál es el horario de ingreso y salida?",
            answer:
              "El check-in es desde las 13:00 y el check-out hasta las 12:00. Contamos con recepción 24 horas.",
          },
          {
            question: "¿Tienen cochera disponible?",
            answer:
              "Sí, ofrecemos cochera gratis para huéspedes sujeta a orden de llegada.",
          },
          {
            question: "¿Qué servicios incluyen las habitaciones?",
            answer:
              "Wi-Fi en todos los pisos, TV con Netflix, Disney Plus y YouTube, agua caliente y cámaras de seguridad.",
          },
          {
            question: "¿Qué medios de pago aceptan?",
            answer:
              "Aceptamos Yape, Plin, efectivo, transferencia bancaria y tarjeta. Emitimos boleta y factura electrónica.",
          },
        ],
      },
    ]);

    // 2. Usuarios de ejemplo (SPEC §4)
    const [ownerHash, receptionHash, marketingHash] = await Promise.all([
      bcrypt.hash("Propietario123!", 10),
      bcrypt.hash("Recepcion123!", 10),
      bcrypt.hash("Marketing123!", 10),
    ]);

    const seedUsers = [
      {
        name: "Carlos Mendoza (Propietario)",
        email: "propietario@bombonera.test",
        passwordHash: ownerHash,
        role: "propietario" as const,
        active: true,
      },
      {
        name: "Lucía Paredes (Recepción)",
        email: "recepcion@bombonera.test",
        passwordHash: receptionHash,
        role: "recepcion" as const,
        active: true,
      },
      ...(process.env.NODE_ENV !== "production"
        ? [
            {
              name: "Sofía Vargas (Marketing)",
              email: "marketing@bombonera.test",
              passwordHash: marketingHash,
              role: "marketing" as const,
              active: true,
            },
          ]
        : []),
    ];

    const insertedUsers = await db
      .insert(schema.users)
      .values(seedUsers)
      .returning();

    const ownerUser = insertedUsers[0];
    const receptionUser = insertedUsers[1];

    // 3. Tipos de habitación (SPEC §3 y §10)
    const insertedTypes = await db
      .insert(schema.roomTypes)
      .values([
        {
          code: "MAT",
          name: "Habitación Matrimonial",
          capacity: 2,
          basePrice: "50.00",
          description:
            "Habitación cómoda con cama de dos plazas, ideal para parejas o viajeros por trabajo en el centro de Chepén.",
          amenities: [
            "Wi-Fi en todos los pisos",
            "TV con Netflix, Disney Plus y YouTube",
            "Agua caliente",
            "Cochera gratis",
            "Recepción 24 h",
          ],
          photos: ["/fotos/matrimonial-1.jpg", "/fotos/matrimonial-2.jpg"],
        },
        {
          code: "DOB",
          name: "Habitación Doble",
          capacity: 4,
          basePrice: "70.00",
          description:
            "Habitación amplia con dos camas, perfecta para familias, grupos o estadías de trabajo compartidas.",
          amenities: [
            "Wi-Fi en todos los pisos",
            "TV con Netflix, Disney Plus y YouTube",
            "Agua caliente",
            "Cochera gratis",
            "Recepción 24 h",
          ],
          photos: ["/fotos/doble-1.jpg", "/fotos/doble-2.jpg"],
        },
      ])
      .returning();

    const matType = insertedTypes.find((t) => t.code === "MAT")!;
    const dobType = insertedTypes.find((t) => t.code === "DOB")!;

    // 4. 12 habitaciones (101-104, 201-204, 301-304; dobles: 104 y 204)
    const roomSpecs: Array<{
      number: string;
      floor: number;
      roomTypeId: string;
      price: number;
    }> = [
      { number: "101", floor: 1, roomTypeId: matType.id, price: 50 },
      { number: "102", floor: 1, roomTypeId: matType.id, price: 50 },
      { number: "103", floor: 1, roomTypeId: matType.id, price: 50 },
      { number: "104", floor: 1, roomTypeId: dobType.id, price: 70 },
      { number: "201", floor: 2, roomTypeId: matType.id, price: 50 },
      { number: "202", floor: 2, roomTypeId: matType.id, price: 50 },
      { number: "203", floor: 2, roomTypeId: matType.id, price: 50 },
      { number: "204", floor: 2, roomTypeId: dobType.id, price: 70 },
      { number: "301", floor: 3, roomTypeId: matType.id, price: 50 },
      { number: "302", floor: 3, roomTypeId: matType.id, price: 50 },
      { number: "303", floor: 3, roomTypeId: matType.id, price: 50 },
      { number: "304", floor: 3, roomTypeId: matType.id, price: 50 },
    ];

    const insertedRooms = await db
      .insert(schema.rooms)
      .values(
        roomSpecs.map((r) => ({
          number: r.number,
          floor: r.floor,
          roomTypeId: r.roomTypeId,
          status: "disponible" as const,
          notes:
            r.number === "104" || r.number === "204"
              ? "Habitación doble con 2 camas"
              : null,
        }))
      )
      .returning();

    const roomPriceMap = new Map<string, number>();
    for (const r of insertedRooms) {
      const spec = roomSpecs.find((s) => s.number === r.number)!;
      roomPriceMap.set(r.id, spec.price);
    }

    // 5. ~60 huéspedes
    const guestValues: Array<typeof schema.guests.$inferInsert> = [];
    for (let i = 0; i < 60; i++) {
      const firstName = FIRST_NAMES[i % FIRST_NAMES.length];
      const lastName =
        LAST_NAMES[(i * 3 + Math.floor(rng() * 5)) % LAST_NAMES.length];
      const phone = `+519${String(10000000 + i * 13791).slice(0, 8)}`;
      const segment = SEGMENTS[i % SEGMENTS.length];
      const sourceChannel = CHANNELS[i % CHANNELS.length];
      const hasDoc = i < 45;
      const docType: schema.DocType | null = hasDoc
        ? i % 15 === 0
          ? "CE"
          : "DNI"
        : null;
      const docNumber = hasDoc
        ? String(40000000 + i * 123456).slice(0, 8)
        : null;

      guestValues.push({
        firstName,
        lastName,
        phone,
        email:
          i % 2 === 0
            ? `${firstName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")}.${i}@correo.test`
            : null,
        docType,
        docNumber,
        segment,
        sourceChannel,
        staysCount: 0,
        isFrequent: false,
      });
    }

    const insertedGuests = await db
      .insert(schema.guests)
      .values(guestValues)
      .returning();

    // 6. Reservas (~150) en [-90, +30] días sin cruces por habitación
    // Controlador de ocupación por habitación: lista de intervalos [checkIn, checkOut)
    const roomIntervals = new Map<
      string,
      Array<{ start: string; end: string }>
    >();
    for (const r of insertedRooms) {
      roomIntervals.set(r.id, []);
    }

    function canBookRoom(
      roomId: string,
      checkIn: string,
      checkOut: string
    ): boolean {
      const intervals = roomIntervals.get(roomId) ?? [];
      return !intervals.some((iv) => iv.start < checkOut && iv.end > checkIn);
    }

    function reserveInterval(
      roomId: string,
      checkIn: string,
      checkOut: string
    ): void {
      roomIntervals.get(roomId)!.push({ start: checkIn, end: checkOut });
    }

    const reservationRows: Array<typeof schema.reservations.$inferInsert> = [];
    const guestStays = new Map<string, number>();

    let codeSeq = 1;

    function addSeedReservation(params: {
      room: (typeof insertedRooms)[number];
      guest: (typeof insertedGuests)[number];
      checkIn: string;
      checkOut: string;
      status: schema.ReservationStatus;
      channel: schema.Channel;
      paidRatio?: number;
      holdInFuture?: boolean;
    }): boolean {
      if (!canBookRoom(params.room.id, params.checkIn, params.checkOut)) {
        return false;
      }
      const isBlocking =
        params.status === "pendiente_pago" ||
        params.status === "confirmada" ||
        params.status === "en_casa";

      // También evitamos cruces en finalizadas para mantener historial limpio sin solapes
      if (isBlocking || params.status === "finalizada") {
        reserveInterval(params.room.id, params.checkIn, params.checkOut);
      }

      const nights = diffNights(params.checkIn, params.checkOut);
      const price = roomPriceMap.get(params.room.id) ?? 50;
      const total = nights * price;
      const deposit = price; // 1 noche por defecto (SPEC §3)

      let paid = 0;
      if (params.status === "finalizada" || params.status === "en_casa") {
        paid = params.paidRatio !== undefined ? Math.round(total * params.paidRatio) : total;
      } else if (params.status === "confirmada") {
        paid = params.paidRatio !== undefined ? Math.round(total * params.paidRatio) : deposit;
      }

      const isDigital =
        params.channel === "web" ||
        params.channel === "whatsapp" ||
        params.channel === "facebook" ||
        params.channel === "instagram" ||
        params.channel === "tiktok";

      const isFactura = rng() < 0.15;
      const now = new Date();

      reservationRows.push({
        code: makeCode(codeSeq++, rng),
        guestId: params.guest.id,
        roomId: params.room.id,
        roomTypeId: params.room.roomTypeId,
        checkIn: params.checkIn,
        checkOut: params.checkOut,
        adults: params.room.roomTypeId === dobType.id ? 3 : 2,
        children: params.room.roomTypeId === dobType.id ? 1 : 0,
        total: total.toFixed(2),
        deposit: deposit.toFixed(2),
        paid: paid.toFixed(2),
        status: params.status,
        channel: params.channel,
        utmSource: isDigital ? params.channel : null,
        utmMedium: isDigital
          ? params.channel === "web"
            ? "organic"
            : "social"
          : null,
        utmCampaign: isDigital ? "chepen_2026" : null,
        invoiceType: isFactura ? "factura" : "boleta",
        ruc: isFactura ? "20548712345" : null,
        arrivalTime: "14:00",
        notes: null,
        holdExpiresAt:
          params.status === "pendiente_pago" && params.holdInFuture
            ? new Date(now.getTime() + 15 * 60 * 1000)
            : null,
        createdBy:
          params.channel === "recepcion" || params.channel === "telefono"
            ? receptionUser.id
            : null,
        checkedInAt:
          params.status === "en_casa" || params.status === "finalizada"
            ? new Date(`${params.checkIn}T18:30:00Z`)
            : null,
        checkedOutAt:
          params.status === "finalizada"
            ? new Date(`${params.checkOut}T16:30:00Z`)
            : null,
        cancelledAt:
          params.status === "cancelada" || params.status === "no_show"
            ? new Date(`${params.checkIn}T10:00:00Z`)
            : null,
      });

      if (params.status === "finalizada") {
        guestStays.set(
          params.guest.id,
          (guestStays.get(params.guest.id) ?? 0) + 1
        );
      }
      return true;
    }

    // 6a. Reservas activas para HOY (llegadas, salidas, en casa, pendientes de verificar pago)
    // Salidas hoy (en_casa checkOut = today)
    addSeedReservation({
      room: insertedRooms[0], // 101
      guest: insertedGuests[0],
      checkIn: addDaysISO(today, -2),
      checkOut: today,
      status: "en_casa",
      channel: "recepcion",
      paidRatio: 1,
    });
    addSeedReservation({
      room: insertedRooms[4], // 201
      guest: insertedGuests[1],
      checkIn: addDaysISO(today, -1),
      checkOut: today,
      status: "en_casa",
      channel: "web",
      paidRatio: 0.5,
    });

    // En casa continuando (checkIn < today, checkOut > today)
    addSeedReservation({
      room: insertedRooms[1], // 102
      guest: insertedGuests[2],
      checkIn: addDaysISO(today, -1),
      checkOut: addDaysISO(today, 2),
      status: "en_casa",
      channel: "whatsapp",
      paidRatio: 1,
    });
    addSeedReservation({
      room: insertedRooms[3], // 104 (doble)
      guest: insertedGuests[3],
      checkIn: addDaysISO(today, -2),
      checkOut: addDaysISO(today, 1),
      status: "en_casa",
      channel: "recepcion",
      paidRatio: 1,
    });
    addSeedReservation({
      room: insertedRooms[5], // 202
      guest: insertedGuests[4],
      checkIn: addDaysISO(today, -1),
      checkOut: addDaysISO(today, 3),
      status: "en_casa",
      channel: "booking",
      paidRatio: 0.5,
    });

    // Llegadas hoy (confirmada y pendiente_pago)
    addSeedReservation({
      room: insertedRooms[2], // 103
      guest: insertedGuests[5],
      checkIn: today,
      checkOut: addDaysISO(today, 2),
      status: "confirmada",
      channel: "web",
    });
    addSeedReservation({
      room: insertedRooms[6], // 203
      guest: insertedGuests[6],
      checkIn: today,
      checkOut: addDaysISO(today, 1),
      status: "pendiente_pago",
      channel: "whatsapp",
      holdInFuture: true,
    });
    addSeedReservation({
      room: insertedRooms[8], // 301
      guest: insertedGuests[7],
      checkIn: today,
      checkOut: addDaysISO(today, 3),
      status: "pendiente_pago",
      channel: "web",
      holdInFuture: true,
    });

    // 6b. Garantizar 3 clientes frecuentes (5+ estancias finalizadas cada uno en los últimos 90 días)
    const frequentGuests = insertedGuests.slice(0, 3);
    for (let fgIdx = 0; fgIdx < frequentGuests.length; fgIdx++) {
      const guest = frequentGuests[fgIdx];
      let added = 0;
      for (let slot = 0; slot < 12 && added < 5; slot++) {
        const startOffset = -88 + slot * 7 + fgIdx * 2;
        const nights = 1 + (slot % 2);
        const checkIn = addDaysISO(today, startOffset);
        const checkOut = addDaysISO(checkIn, nights);
        if (checkOut >= today) continue;
        const room = insertedRooms[(fgIdx * 3 + slot) % insertedRooms.length];
        if (
          addSeedReservation({
            room,
            guest,
            checkIn,
            checkOut,
            status: "finalizada",
            channel: slot % 2 === 0 ? "whatsapp" : "recepcion",
          })
        ) {
          added++;
        }
      }
    }

    // 6c. Completar hasta ~150 reservas en [-90, -1] y [+1, +30]
    let attempts = 0;
    while (reservationRows.length < 150 && attempts < 2000) {
      attempts++;
      const isFuture = rng() < 0.25;
      const offset = isFuture
        ? 1 + Math.floor(rng() * 27)
        : -90 + Math.floor(rng() * 87);
      const nights = 1 + Math.floor(rng() * 3); // 1 a 3 noches
      const checkIn = addDaysISO(today, offset);
      const checkOut = addDaysISO(checkIn, nights);

      // Evitar que reservas pasadas crucen hoy sin ser en_casa
      if (!isFuture && checkOut > today) continue;

      const room = pick(insertedRooms, rng);
      const guest = pick(insertedGuests, rng);
      const channel = pick(CHANNELS, rng);

      let status: schema.ReservationStatus;
      if (isFuture) {
        const r = rng();
        status = r < 0.72 ? "confirmada" : r < 0.9 ? "pendiente_pago" : "cancelada";
      } else {
        const r = rng();
        status = r < 0.85 ? "finalizada" : r < 0.95 ? "cancelada" : "no_show";
      }

      addSeedReservation({
        room,
        guest,
        checkIn,
        checkOut,
        status,
        channel,
        holdInFuture: status === "pendiente_pago" && offset <= 2,
      });
    }

    const insertedReservations = await db
      .insert(schema.reservations)
      .values(reservationRows)
      .returning();

    // 7. Actualizar staysCount e isFrequent + crear beneficios para clientes frecuentes
    for (const guest of insertedGuests) {
      const stays = guestStays.get(guest.id) ?? 0;
      const isFrequent = stays >= 5;
      if (stays > 0) {
        await db
          .update(schema.guests)
          .set({ staysCount: stays, isFrequent })
          .where(eq(schema.guests.id, guest.id));
      }
      if (isFrequent) {
        const used = frequentGuests[2]?.id === guest.id;
        await db.insert(schema.benefits).values({
          guestId: guest.id,
          type: "noche_descuento",
          usedAt: used ? new Date() : null,
          reservationId: null,
        });
      }
    }

    // 8. Actualizar estados de habitaciones según ocupación actual
    const inHouseRoomIds = new Set(
      insertedReservations
        .filter((r) => r.status === "en_casa")
        .map((r) => r.roomId)
    );
    let setLimpieza = false;
    for (const room of insertedRooms) {
      if (inHouseRoomIds.has(room.id)) {
        await db
          .update(schema.rooms)
          .set({ status: "ocupada" })
          .where(eq(schema.rooms.id, room.id));
      } else if (!setLimpieza && room.number === "303") {
        setLimpieza = true;
        await db
          .update(schema.rooms)
          .set({ status: "limpieza" })
          .where(eq(schema.rooms.id, room.id));
      }
    }

    // 9. Pagos (Caja) para reservas pagadas o con adelanto
    const paymentValues: Array<typeof schema.payments.$inferInsert> = [];
    for (const res of insertedReservations) {
      const paidAmt = Number(res.paid);
      if (paidAmt > 0) {
        const method = pick(PAYMENT_METHODS, rng);
        const isTodayRes =
          res.checkIn === today || res.checkOut === today;
        paymentValues.push({
          reservationId: res.id,
          amount: paidAmt.toFixed(2),
          method,
          reference:
            method === "efectivo"
              ? null
              : `OP-${String(Math.floor(100000 + rng() * 899999))}`,
          verifiedBy: rng() < 0.7 ? receptionUser.id : ownerUser.id,
          paidAt: isTodayRes
            ? new Date()
            : new Date(`${res.checkIn}T15:00:00Z`),
        });
      }
    }
    if (paymentValues.length > 0) {
      await db.insert(schema.payments).values(paymentValues);
    }

    // 10. Consentimientos (Ley N.° 29733)
    const consentValues: Array<typeof schema.consents.$inferInsert> = [];
    for (let i = 0; i < insertedGuests.length; i++) {
      const g = insertedGuests[i];
      const medium: schema.ConsentMedium =
        g.sourceChannel === "whatsapp"
          ? "whatsapp"
          : g.sourceChannel === "web"
            ? "web"
            : "recepcion";

      consentValues.push({
        guestId: g.id,
        purpose: "reserva",
        granted: true,
        medium,
      });

      if (i % 2 === 0) {
        const revoked = i % 10 === 0;
        consentValues.push({
          guestId: g.id,
          purpose: "promociones",
          granted: !revoked,
          medium,
          revokedAt: revoked ? new Date() : null,
        });
      }
    }
    await db.insert(schema.consents).values(consentValues);

    // 11. Conversaciones de WhatsApp de ejemplo
    const convSeeds = [
      {
        phone: insertedGuests[2].phone!,
        guestId: insertedGuests[2].id,
        state: "COMPLETED",
        handoff: false,
        unknownCount: 0,
        messages: [
          { direction: "in" as const, sender: "cliente" as const, body: "Hola, quiero reservar para mañana" },
          { direction: "out" as const, sender: "bot" as const, body: "¡Hola! Bienvenido al Hostal La Bombonera. Elige una opción: 1) Habitaciones 2) Disponibilidad y reservar..." },
          { direction: "in" as const, sender: "cliente" as const, body: "2" },
          { direction: "out" as const, sender: "bot" as const, body: "Tu reserva fue registrada. En breve recepción verificará tu abono." },
        ],
      },
      {
        phone: insertedGuests[6].phone!,
        guestId: insertedGuests[6].id,
        state: "HANDOFF",
        handoff: true,
        unknownCount: 2,
        messages: [
          { direction: "in" as const, sender: "cliente" as const, body: "Necesito factura corporativa para 4 trabajadores" },
          { direction: "out" as const, sender: "bot" as const, body: "No entendí esa opción. Escribe 'menú' o 'asesor' si deseas atención." },
          { direction: "in" as const, sender: "cliente" as const, body: "asesor por favor" },
          { direction: "out" as const, sender: "bot" as const, body: "Te estoy comunicando con recepción. En un momento te atendemos." },
        ],
      },
      {
        phone: "+51988776655",
        guestId: null,
        state: "HANDOFF",
        handoff: true,
        unknownCount: 1,
        messages: [
          { direction: "in" as const, sender: "cliente" as const, body: "¿Tienen cochera para camioneta grande?" },
          { direction: "out" as const, sender: "bot" as const, body: "Te derivo con recepción para confirmar el espacio de cochera." },
        ],
      },
    ];

    for (const c of convSeeds) {
      const [conv] = await db
        .insert(schema.waConversations)
        .values({
          phone: c.phone,
          guestId: c.guestId,
          state: c.state,
          data: {},
          handoff: c.handoff,
          unknownCount: c.unknownCount,
          lastMessageAt: new Date(),
        })
        .returning();

      await db.insert(schema.waMessages).values(
        c.messages.map((m, idx) => ({
          conversationId: conv.id,
          direction: m.direction,
          sender: m.sender,
          body: m.body,
          createdAt: new Date(Date.now() - (c.messages.length - idx) * 60000),
        }))
      );
    }

    // 12. Entradas iniciales del blog (sin datos inventados de clientes)
    await db
      .insert(schema.posts)
      .values(
        SAMPLE_BLOG_POSTS.map((p) => ({
          title: p.title,
          slug: p.slug,
          summary: p.summary,
          content: p.content,
          image: p.image,
          published: true,
          publishedAt: new Date(p.publishedAt),
        }))
      )
      .onConflictDoNothing();

    // 13. Bar y Tienda: categorías y 15 productos con precio referencial
    const insertedCats = await db
      .insert(schema.productCategories)
      .values(
        SAMPLE_PRODUCT_CATEGORIES.map((c) => ({
          name: c.name,
          slug: c.slug,
          sortOrder: c.sortOrder,
        }))
      )
      .onConflictDoNothing()
      .returning();

    const catBySlug = new Map(insertedCats.map((c) => [c.slug, c.id]));
    if (catBySlug.size > 0) {
      await db
        .insert(schema.products)
        .values(
          SAMPLE_PRODUCTS.map((p) => ({
            categoryId: catBySlug.get(p.categorySlug)!,
            name: p.name,
            slug: p.slug,
            description: p.description,
            priceCents: p.priceCents,
            stock: p.stock,
            minStock: p.minStock,
            photo: p.photo,
            isAlcohol: p.isAlcohol,
            isReservationExtra: p.isReservationExtra,
            isReferentialPrice: p.isReferentialPrice,
            active: true,
          }))
        )
        .onConflictDoNothing();
    }

    // 14. Registro inicial en audit_log
    await db.insert(schema.auditLog).values({
      userId: ownerUser.id,
      action: "seed_inicial",
      entity: "system",
      entityId: "seed",
      detail: {
        rooms: insertedRooms.length,
        guests: insertedGuests.length,
        reservations: insertedReservations.length,
        payments: paymentValues.length,
      },
    });

    console.log(
      `Seed completado: ${insertedRooms.length} habitaciones, ${insertedGuests.length} huéspedes, ${insertedReservations.length} reservas, ${paymentValues.length} pagos.`
    );
  } finally {
    if (client) {
      await client.end();
    }
  }
}

const isMain =
  typeof process !== "undefined" &&
  process.argv[1] &&
  path.resolve(process.argv[1]).endsWith("seed.ts");

if (isMain) {
  runSeed().catch((err) => {
    console.error("Error al ejecutar seed:", err);
    process.exit(1);
  });
}

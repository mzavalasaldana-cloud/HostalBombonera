import { randomInt } from "node:crypto";
import { and, asc, eq, isNotNull, lte, ne } from "drizzle-orm";
import { db, type Database } from "@/lib/db";
import {
  reservations,
  rooms,
  roomTypes,
  type Channel,
  type ReservationStatus,
  type RoomStatus,
  type RoomTypeCode,
} from "@/db/schema";
import { addDaysISO, diffNights, todayLimaISO } from "@/lib/dates";
import { roundMoney, toNumber } from "@/lib/money";

export const ACTIVE_BLOCKING_STATUSES: readonly ReservationStatus[] = [
  "pendiente_pago",
  "confirmada",
  "en_casa",
];

export const DEFAULT_HOLD_MINUTES = 15;

export class AvailabilityError extends Error {
  readonly code: "INVALID_DATES" | "NO_AVAILABILITY" | "ROOM_TYPE_NOT_FOUND";

  constructor(
    code: "INVALID_DATES" | "NO_AVAILABILITY" | "ROOM_TYPE_NOT_FOUND",
    message: string
  ) {
    super(message);
    this.name = "AvailabilityError";
    this.code = code;
  }
}

export interface RoomCandidate {
  id: string;
  number: string;
  floor: number;
  roomTypeId: string;
  status: RoomStatus;
}

export interface ReservationInterval {
  id?: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  status: ReservationStatus;
  holdExpiresAt: Date | null;
  paymentReported?: boolean;
}

export interface RoomTypeAvailability {
  roomTypeId: string;
  code: RoomTypeCode;
  name: string;
  capacity: number;
  basePrice: number;
  nights: number;
  total: number;
  availableCount: number;
  availableRooms: RoomCandidate[];
}

export interface StayQuote {
  nights: number;
  nightlyRate: number;
  total: number;
}

/**
 * Regla 1 (intervalos): Dos estancias [checkIn, checkOut) se cruzan si
 * checkInA < checkOutB && checkOutA > checkInB.
 */
export function hasDateOverlap(
  checkInA: string,
  checkOutA: string,
  checkInB: string,
  checkOutB: string
): boolean {
  return checkInA < checkOutB && checkOutA > checkInB;
}

/**
 * Regla 1 y Regla 3: Determina si una reserva bloquea disponibilidad en `now`.
 * - Solo estados activos (`pendiente_pago`, `confirmada`, `en_casa`).
 * - Ignora holds `pendiente_pago` cuyo `holdExpiresAt` ya venció.
 */
export function isBlockingReservation(
  reservation: Pick<
    ReservationInterval,
    "status" | "holdExpiresAt" | "paymentReported"
  >,
  now: Date = new Date()
): boolean {
  if (!ACTIVE_BLOCKING_STATUSES.includes(reservation.status)) {
    return false;
  }
  if (
    reservation.status === "pendiente_pago" &&
    !reservation.paymentReported &&
    reservation.holdExpiresAt !== null &&
    reservation.holdExpiresAt.getTime() <= now.getTime()
  ) {
    return false;
  }
  return true;
}

/**
 * Regla 3: Calcula la fecha de vencimiento del bloqueo temporal (15 min por defecto).
 */
export function computeHoldExpiry(
  now: Date = new Date(),
  holdMinutes: number = DEFAULT_HOLD_MINUTES
): Date {
  return new Date(now.getTime() + holdMinutes * 60 * 1000);
}

/**
 * Regla 5: Total = noches × tarifa del tipo (SPEC §6.5).
 */
export function calculateStayTotal(
  checkIn: string,
  checkOut: string,
  nightlyRate: number | string
): StayQuote {
  const nights = diffNights(checkIn, checkOut);
  if (nights <= 0) {
    throw new AvailabilityError(
      "INVALID_DATES",
      "La fecha de salida debe ser posterior a la fecha de ingreso."
    );
  }
  const rate = roundMoney(toNumber(nightlyRate));
  if (rate < 0) {
    throw new AvailabilityError(
      "INVALID_DATES",
      "La tarifa nocturna no puede ser negativa."
    );
  }
  const total = roundMoney(nights * rate);
  return { nights, nightlyRate: rate, total };
}

/**
 * Regla 1 y Regla 2 (función pura):
 * Filtra habitaciones que no están en mantenimiento y no tienen reservas
 * bloqueantes cruzadas con `[checkIn, checkOut)`, y devuelve la de menor número.
 */
export function filterAvailableRooms(
  candidateRooms: readonly RoomCandidate[],
  existingReservations: readonly ReservationInterval[],
  checkIn: string,
  checkOut: string,
  now: Date = new Date()
): RoomCandidate[] {
  if (checkOut <= checkIn) {
    throw new AvailabilityError(
      "INVALID_DATES",
      "La fecha de salida debe ser posterior a la fecha de ingreso."
    );
  }

  const blockedRoomIds = new Set<string>();
  for (const res of existingReservations) {
    if (
      isBlockingReservation(res, now) &&
      hasDateOverlap(checkIn, checkOut, res.checkIn, res.checkOut)
    ) {
      blockedRoomIds.add(res.roomId);
    }
  }

  const preferDisponible = checkIn === todayLimaISO(now);

  return candidateRooms
    .filter(
      (room) =>
        room.status !== "mantenimiento" && !blockedRoomIds.has(room.id)
    )
    .sort((a, b) => {
      if (preferDisponible) {
        const aAvail = a.status === "disponible" ? 0 : 1;
        const bAvail = b.status === "disponible" ? 0 : 1;
        if (aAvail !== bAvail) return aAvail - bAvail;
      }
      return a.number.localeCompare(b.number, "es", { numeric: true });
    });
}

/**
 * Regla 2: Selecciona automáticamente la habitación libre de menor número.
 */
export function selectLowestNumberAvailableRoom(
  candidateRooms: readonly RoomCandidate[],
  existingReservations: readonly ReservationInterval[],
  checkIn: string,
  checkOut: string,
  now: Date = new Date()
): RoomCandidate | null {
  const available = filterAvailableRooms(
    candidateRooms,
    existingReservations,
    checkIn,
    checkOut,
    now
  );
  return available[0] ?? null;
}

/**
 * Detecta si un error proviene de la restricción EXCLUDE anti-sobreventa de PostgreSQL (SQLSTATE 23P01).
 */
export function isExclusionConstraintError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as { code?: unknown; cause?: unknown };
  if (record.code === "23P01") return true;
  if (record.cause && typeof record.cause === "object") {
    const cause = record.cause as { code?: unknown };
    if (cause.code === "23P01") return true;
  }
  return false;
}

/**
 * Regla 3: Libera (pasa a `cancelada`) los holds `pendiente_pago` cuyo plazo expiró.
 */
export async function releaseExpiredHolds(
  database: Database = db,
  now: Date = new Date()
): Promise<number> {
  const updated = await database
    .update(reservations)
    .set({
      status: "cancelada",
      cancelledAt: now,
    })
    .where(
      and(
        eq(reservations.status, "pendiente_pago"),
        eq(reservations.paymentReported, false),
        isNotNull(reservations.holdExpiresAt),
        lte(reservations.holdExpiresAt, now)
      )
    )
    .returning({ id: reservations.id });

  return updated.length;
}

/**
 * Regla 1 y Regla 5 (BD): Consulta disponibilidad real por tipo de habitación.
 */
export async function getAvailabilityByRoomType(
  params: {
    checkIn: string;
    checkOut: string;
    guestsCount?: number;
    now?: Date;
  },
  database: Database = db
): Promise<RoomTypeAvailability[]> {
  const { checkIn, checkOut, guestsCount = 1, now = new Date() } = params;

  if (checkOut <= checkIn) {
    throw new AvailabilityError(
      "INVALID_DATES",
      "La fecha de salida debe ser posterior a la fecha de ingreso."
    );
  }

  const [allTypes, allRooms, activeReservations] = await Promise.all([
    database.select().from(roomTypes).orderBy(asc(roomTypes.basePrice)),
    database
      .select({
        id: rooms.id,
        number: rooms.number,
        floor: rooms.floor,
        roomTypeId: rooms.roomTypeId,
        status: rooms.status,
      })
      .from(rooms)
      .where(ne(rooms.status, "mantenimiento"))
      .orderBy(asc(rooms.number)),
    database
      .select({
        id: reservations.id,
        roomId: reservations.roomId,
        checkIn: reservations.checkIn,
        checkOut: reservations.checkOut,
        status: reservations.status,
        holdExpiresAt: reservations.holdExpiresAt,
        paymentReported: reservations.paymentReported,
      })
      .from(reservations)
      .where(
        and(
          ne(reservations.status, "finalizada"),
          ne(reservations.status, "cancelada"),
          ne(reservations.status, "no_show")
        )
      ),
  ]);

  return allTypes
    .filter((rt) => rt.capacity >= guestsCount)
    .map((rt) => {
      const roomsOfType = allRooms.filter((r) => r.roomTypeId === rt.id);
      const availableRooms = filterAvailableRooms(
        roomsOfType,
        activeReservations,
        checkIn,
        checkOut,
        now
      );
      const quote = calculateStayTotal(checkIn, checkOut, rt.basePrice);

      return {
        roomTypeId: rt.id,
        code: rt.code,
        name: rt.name,
        capacity: rt.capacity,
        basePrice: quote.nightlyRate,
        nights: quote.nights,
        total: quote.total,
        availableCount: availableRooms.length,
        availableRooms,
      };
    });
}

export interface DailyCalendarSlot {
  date: string;
  availableCount: number;
  minNightlyRate: number;
  matAvailable: number;
  dobAvailable: number;
}

/**
 * C.2: Calendario de disponibilidad con tarifa mínima por noche para los próximos N días.
 */
export async function getDailyAvailabilityCalendar(
  params: {
    days?: number;
    guestsCount?: number;
    startDate?: string;
  } = {},
  database: Database = db
): Promise<DailyCalendarSlot[]> {
  const days = params.days ?? 14;
  const guestsCount = params.guestsCount ?? 1;
  const startDate = params.startDate ?? todayLimaISO();
  const endDate = addDaysISO(startDate, days);

  if (!process.env.DATABASE_URL) {
    return [];
  }

  const [typeRows, roomRows, reservationRows] = await Promise.all([
    database.select().from(roomTypes),
    database.select().from(rooms),
    database
      .select({
        id: reservations.id,
        roomId: reservations.roomId,
        checkIn: reservations.checkIn,
        checkOut: reservations.checkOut,
        status: reservations.status,
        holdExpiresAt: reservations.holdExpiresAt,
        paymentReported: reservations.paymentReported,
      })
      .from(reservations)
      .where(
        and(
          ne(reservations.status, "cancelada"),
          ne(reservations.status, "finalizada"),
          ne(reservations.status, "no_show"),
          lte(reservations.checkIn, endDate)
        )
      ),
  ]);

  const now = new Date();
  const eligibleTypes = typeRows.filter((t) => t.capacity >= guestsCount);
  const eligibleTypeMap = new Map(eligibleTypes.map((t) => [t.id, t]));
  const eligibleRooms = roomRows.filter((r) => eligibleTypeMap.has(r.roomTypeId));

  const slots: DailyCalendarSlot[] = [];
  for (let i = 0; i < days; i++) {
    const day = addDaysISO(startDate, i);
    const nextDay = addDaysISO(day, 1);
    const avail = filterAvailableRooms(
      eligibleRooms,
      reservationRows,
      day,
      nextDay,
      now
    );
    let minRate = 0;
    if (avail.length > 0) {
      const prices = avail.map((r) =>
        toNumber(eligibleTypeMap.get(r.roomTypeId)?.basePrice ?? 50)
      );
      minRate = Math.min(...prices);
    }
    const matAvailable = avail.filter(
      (r) => eligibleTypeMap.get(r.roomTypeId)?.code === "MAT"
    ).length;
    const dobAvailable = avail.filter(
      (r) => eligibleTypeMap.get(r.roomTypeId)?.code === "DOB"
    ).length;
    slots.push({
      date: day,
      availableCount: avail.length,
      minNightlyRate: minRate,
      matAvailable,
      dobAvailable,
    });
  }
  return slots;
}

export function generateReservationCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "LB-";
  for (let i = 0; i < 8; i++) {
    code += chars[randomInt(0, chars.length)];
  }
  return code;
}

export interface CreateReservationInput {
  guestId: string;
  roomTypeId: string;
  checkIn: string;
  checkOut: string;
  adults?: number;
  children?: number;
  channel?: Channel;
  status?: ReservationStatus;
  holdMinutes?: number | null;
  preferredRoomId?: string;
  arrivalTime?: string | null;
  notes?: string | null;
  createdBy?: string | null;
  now?: Date;
}

/**
 * Reglas 1, 2, 3 y 5 combinadas de forma segura contra concurrencia:
 * - Libera holds vencidos.
 * - Calcula el total con la tarifa del tipo.
 * - Asigna la habitación libre de menor número (o `preferredRoomId` si se indica).
 * - Inserta la reserva; si ocurre violación EXCLUDE (23P01) por carrera concurrente,
 *   devuelve error controlado sin doble reserva.
 */
export async function createReservationWithAssignment(
  input: CreateReservationInput,
  database: Database = db
) {
  const now = input.now ?? new Date();
  const status: ReservationStatus = input.status ?? "pendiente_pago";

  const [roomType] = await database
    .select()
    .from(roomTypes)
    .where(eq(roomTypes.id, input.roomTypeId))
    .limit(1);

  if (!roomType) {
    throw new AvailabilityError(
      "ROOM_TYPE_NOT_FOUND",
      "El tipo de habitación seleccionado no existe."
    );
  }

  const quote = calculateStayTotal(
    input.checkIn,
    input.checkOut,
    roomType.basePrice
  );
  const deposit = quote.nightlyRate; // 1 noche por defecto (SPEC §3)
  const holdExpiresAt =
    status === "pendiente_pago"
      ? computeHoldExpiry(now, input.holdMinutes ?? DEFAULT_HOLD_MINUTES)
      : null;

  // Limpiar holds vencidos antes de asignar habitación para evitar bloqueos falsos en la restricción EXCLUDE
  await releaseExpiredHolds(database, now);

  const maxAttempts = input.preferredRoomId ? 1 : 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const [roomsOfType, activeReservations] = await Promise.all([
      database
        .select({
          id: rooms.id,
          number: rooms.number,
          floor: rooms.floor,
          roomTypeId: rooms.roomTypeId,
          status: rooms.status,
        })
        .from(rooms)
        .where(
          and(
            eq(rooms.roomTypeId, input.roomTypeId),
            ne(rooms.status, "mantenimiento")
          )
        )
        .orderBy(asc(rooms.number)),
      database
        .select({
          id: reservations.id,
          roomId: reservations.roomId,
          checkIn: reservations.checkIn,
          checkOut: reservations.checkOut,
          status: reservations.status,
          holdExpiresAt: reservations.holdExpiresAt,
          paymentReported: reservations.paymentReported,
        })
        .from(reservations)
        .where(
          and(
            eq(reservations.roomTypeId, input.roomTypeId),
            ne(reservations.status, "finalizada"),
            ne(reservations.status, "cancelada"),
            ne(reservations.status, "no_show")
          )
        ),
    ]);

    const available = filterAvailableRooms(
      roomsOfType,
      activeReservations,
      input.checkIn,
      input.checkOut,
      now
    );

    const chosenRoom = input.preferredRoomId
      ? (available.find((r) => r.id === input.preferredRoomId) ?? null)
      : (available[0] ?? null);

    if (!chosenRoom) {
      throw new AvailabilityError(
        "NO_AVAILABILITY",
        "No hay habitaciones disponibles del tipo elegido para esas fechas."
      );
    }

    try {
      const [inserted] = await database
        .insert(reservations)
        .values({
          code: generateReservationCode(),
          guestId: input.guestId,
          roomId: chosenRoom.id,
          roomTypeId: input.roomTypeId,
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          adults: input.adults ?? 1,
          children: input.children ?? 0,
          total: quote.total.toFixed(2),
          deposit: deposit.toFixed(2),
          paid: "0.00",
          status,
          channel: input.channel ?? "web",
          arrivalTime: input.arrivalTime ?? null,
          notes: input.notes ?? null,
          holdExpiresAt,
          createdBy: input.createdBy ?? null,
        })
        .returning();

      return {
        reservation: inserted,
        room: chosenRoom,
        quote,
      };
    } catch (err) {
      if (isExclusionConstraintError(err)) {
        if (attempt < maxAttempts) {
          continue;
        }
        throw new AvailabilityError(
          "NO_AVAILABILITY",
          "La habitación seleccionada acaba de ser reservada simultáneamente. Intenta nuevamente."
        );
      }
      throw err;
    }
  }

  throw new AvailabilityError(
    "NO_AVAILABILITY",
    "No hay habitaciones disponibles del tipo elegido para esas fechas."
  );
}

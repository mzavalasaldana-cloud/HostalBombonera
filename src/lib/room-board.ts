import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  guests,
  reservations,
  rooms,
  roomTypes,
  type RoomStatus,
  type RoomTypeCode,
} from "@/db/schema";
import { todayLimaISO } from "@/lib/dates";
import { computeReservationBalance } from "@/lib/reservations";

export type RoomBoardState =
  | "disponible"
  | "reservada_hoy"
  | "ocupada"
  | "sale_hoy"
  | "limpieza"
  | "mantenimiento";

export interface RoomBoardReservationInfo {
  reservationId: string;
  code: string;
  checkIn: string;
  checkOut: string;
  total: number;
  paid: number;
  balance: number;
  guestFirst: string;
  guestLast: string;
  docType: "DNI" | "CE" | "PAS" | null;
  docNumber: string | null;
}

export interface RoomBoardItem {
  id: string;
  number: string;
  floor: number;
  rawStatus: RoomStatus;
  boardState: RoomBoardState;
  typeCode: RoomTypeCode;
  shortType: string;
  notes: string | null;
  activeReservation: RoomBoardReservationInfo | null;
}

export function computeRoomBoardState(params: {
  rawStatus: RoomStatus;
  hasInHouse: boolean;
  inHouseCheckOut?: string | null;
  hasConfirmedArrivalToday: boolean;
  todayIso: string;
}): RoomBoardState {
  if (params.rawStatus === "ocupada") {
    if (params.hasInHouse && params.inHouseCheckOut === params.todayIso) {
      return "sale_hoy";
    }
    return "ocupada";
  }
  if (params.rawStatus === "limpieza") return "limpieza";
  if (params.rawStatus === "mantenimiento") return "mantenimiento";
  if (params.rawStatus === "disponible" && params.hasConfirmedArrivalToday) {
    return "reservada_hoy";
  }
  return "disponible";
}

export async function getRoomBoardData(): Promise<{
  today: string;
  items: RoomBoardItem[];
}> {
  const today = todayLimaISO();

  const [roomRows, activeResRows] = await Promise.all([
    db
      .select({
        id: rooms.id,
        number: rooms.number,
        floor: rooms.floor,
        status: rooms.status,
        notes: rooms.notes,
        typeCode: roomTypes.code,
      })
      .from(rooms)
      .innerJoin(roomTypes, eq(rooms.roomTypeId, roomTypes.id))
      .orderBy(asc(rooms.floor), asc(rooms.number)),
    db
      .select({
        reservationId: reservations.id,
        code: reservations.code,
        roomId: reservations.roomId,
        status: reservations.status,
        checkIn: reservations.checkIn,
        checkOut: reservations.checkOut,
        total: reservations.total,
        paid: reservations.paid,
        guestFirst: guests.firstName,
        guestLast: guests.lastName,
        docType: guests.docType,
        docNumber: guests.docNumber,
      })
      .from(reservations)
      .innerJoin(guests, eq(reservations.guestId, guests.id))
      .where(
        inArray(reservations.status, ["en_casa", "confirmada"])
      ),
  ]);

  const inHouseByRoom = new Map<string, RoomBoardReservationInfo>();
  const arrivalTodayByRoom = new Map<string, RoomBoardReservationInfo>();

  for (const r of activeResRows) {
    const info: RoomBoardReservationInfo = {
      reservationId: r.reservationId,
      code: r.code,
      checkIn: r.checkIn,
      checkOut: r.checkOut,
      total: Number(r.total),
      paid: Number(r.paid),
      balance: computeReservationBalance(r.total, r.paid),
      guestFirst: r.guestFirst,
      guestLast: r.guestLast,
      docType: r.docType,
      docNumber: r.docNumber,
    };

    if (r.status === "en_casa") {
      inHouseByRoom.set(r.roomId, info);
    } else if (r.status === "confirmada" && r.checkIn === today) {
      arrivalTodayByRoom.set(r.roomId, info);
    }
  }

  const items: RoomBoardItem[] = roomRows.map((rm) => {
    const inHouse = inHouseByRoom.get(rm.id) ?? null;
    const arrivalToday = arrivalTodayByRoom.get(rm.id) ?? null;
    const boardState = computeRoomBoardState({
      rawStatus: rm.status,
      hasInHouse: Boolean(inHouse),
      inHouseCheckOut: inHouse?.checkOut ?? null,
      hasConfirmedArrivalToday: Boolean(arrivalToday),
      todayIso: today,
    });

    const activeReservation =
      boardState === "ocupada" || boardState === "sale_hoy"
        ? inHouse
        : boardState === "reservada_hoy"
          ? arrivalToday
          : null;

    return {
      id: rm.id,
      number: rm.number,
      floor: rm.floor,
      rawStatus: rm.status,
      boardState,
      typeCode: rm.typeCode,
      shortType: rm.typeCode === "DOB" ? "Doble" : "Matrimonial",
      notes: rm.notes,
      activeReservation,
    };
  });

  return { today, items };
}

import { config } from "dotenv";
import { eq } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import {
  AvailabilityError,
  calculateStayTotal,
  computeHoldExpiry,
  createReservationWithAssignment,
  filterAvailableRooms,
  hasDateOverlap,
  isBlockingReservation,
  selectLowestNumberAvailableRoom,
  type ReservationInterval,
  type RoomCandidate,
} from "@/lib/availability";
import type { Database } from "@/lib/db";

config({ path: ".env.local" });
config({ path: ".env" });

const sampleRooms: RoomCandidate[] = [
  { id: "r-201", number: "201", floor: 2, roomTypeId: "mat", status: "disponible" },
  { id: "r-101", number: "101", floor: 1, roomTypeId: "mat", status: "disponible" },
  { id: "r-102", number: "102", floor: 1, roomTypeId: "mat", status: "limpieza" },
  { id: "r-103", number: "103", floor: 1, roomTypeId: "mat", status: "mantenimiento" },
];

describe("availability rules (SPEC §6 reglas 1, 2, 3 y 5)", () => {
  it("Regla 1: detecta cruces de fechas semiabiertos [checkIn, checkOut)", () => {
    expect(hasDateOverlap("2026-12-10", "2026-12-12", "2026-12-11", "2026-12-13")).toBe(true);
    expect(hasDateOverlap("2026-12-10", "2026-12-12", "2026-12-12", "2026-12-14")).toBe(false);
    expect(hasDateOverlap("2026-12-12", "2026-12-14", "2026-12-10", "2026-12-12")).toBe(false);
  });

  it("Regla 1: excluye habitaciones en mantenimiento y con reservas activas cruzadas", () => {
    const existing: ReservationInterval[] = [
      {
        roomId: "r-101",
        checkIn: "2026-12-10",
        checkOut: "2026-12-12",
        status: "confirmada",
        holdExpiresAt: null,
      },
      {
        roomId: "r-102",
        checkIn: "2026-12-10",
        checkOut: "2026-12-12",
        status: "cancelada",
        holdExpiresAt: null,
      },
    ];

    const available = filterAvailableRooms(
      sampleRooms,
      existing,
      "2026-12-10",
      "2026-12-12"
    );

    // r-101 ocupada, r-103 en mantenimiento; quedan r-102 y r-201
    expect(available.map((r) => r.number)).toEqual(["102", "201"]);
  });

  it("Regla 2: asigna automáticamente la habitación libre de menor número", () => {
    const existing: ReservationInterval[] = [
      {
        roomId: "r-101",
        checkIn: "2026-12-15",
        checkOut: "2026-12-17",
        status: "en_casa",
        holdExpiresAt: null,
      },
    ];

    const chosen = selectLowestNumberAvailableRoom(
      sampleRooms,
      existing,
      "2026-12-16",
      "2026-12-18"
    );

    expect(chosen?.number).toBe("102");
  });

  it("Regla 3: bloqueo temporal de 15 min; ignora holds vencidos en disponibilidad", () => {
    const now = new Date("2026-12-10T15:00:00Z");
    const expiry = computeHoldExpiry(now);
    expect(expiry.getTime() - now.getTime()).toBe(15 * 60 * 1000);

    const expiredHold: ReservationInterval = {
      roomId: "r-101",
      checkIn: "2026-12-10",
      checkOut: "2026-12-12",
      status: "pendiente_pago",
      holdExpiresAt: new Date("2026-12-10T14:59:59Z"),
    };
    const activeHold: ReservationInterval = {
      roomId: "r-201",
      checkIn: "2026-12-10",
      checkOut: "2026-12-12",
      status: "pendiente_pago",
      holdExpiresAt: new Date("2026-12-10T15:10:00Z"),
    };

    expect(isBlockingReservation(expiredHold, now)).toBe(false);
    expect(isBlockingReservation(activeHold, now)).toBe(true);

    const available = filterAvailableRooms(
      sampleRooms,
      [expiredHold, activeHold],
      "2026-12-10",
      "2026-12-12",
      now
    );

    expect(available.map((r) => r.number)).toEqual(["101", "102"]);
  });

  it("Regla 5: calcula total = noches × tarifa del tipo y valida fechas", () => {
    expect(calculateStayTotal("2026-12-10", "2026-12-13", "50.00")).toEqual({
      nights: 3,
      nightlyRate: 50,
      total: 150,
    });
    expect(calculateStayTotal("2026-12-10", "2026-12-12", 70)).toEqual({
      nights: 2,
      nightlyRate: 70,
      total: 140,
    });
    expect(() =>
      calculateStayTotal("2026-12-12", "2026-12-12", 50)
    ).toThrowError(AvailabilityError);
  });

  it("Concurrencia (simulación restricción EXCLUDE 23P01): dos reservas simultáneas sobre la última habitación libre -> solo una se guarda", async () => {
    const savedRows: Array<{
      id: string;
      roomId: string;
      checkIn: string;
      checkOut: string;
      status: string;
    }> = [];

    function createRaceDb(): Database {
      const mockDb = {
        update() {
          return {
            set() {
              return {
                where() {
                  return {
                    returning: async () => [],
                  };
                },
              };
            },
          };
        },
        select() {
          // roomTypes, rooms y reservations según la tabla consultada
          return {
            from(table: unknown) {
              if (table === schema.roomTypes) {
                return {
                  where() {
                    return {
                      limit: async () => [
                        {
                          id: "type-dob",
                          code: "DOB",
                          name: "Habitación Doble",
                          capacity: 4,
                          basePrice: "70.00",
                          description: "",
                          amenities: [],
                          photos: [],
                        },
                      ],
                    };
                  },
                };
              }
              if (table === schema.rooms) {
                return {
                  where() {
                    return {
                      orderBy: async () => [
                        {
                          id: "room-204",
                          number: "204",
                          floor: 2,
                          roomTypeId: "type-dob",
                          status: "disponible",
                        },
                      ],
                    };
                  },
                };
              }
              return {
                where: async () => [...savedRows],
              };
            },
          };
        },
        insert() {
          return {
            values(payload: {
              roomId: string;
              checkIn: string;
              checkOut: string;
              status: string;
              code: string;
              guestId: string;
              roomTypeId: string;
              total: string;
              deposit: string;
            }) {
              return {
                returning: async () => {
                  // Simular latencia de red antes de que Postgres evalúe EXCLUDE
                  await new Promise((r) => setTimeout(r, 15));
                  const conflict = savedRows.some(
                    (row) =>
                      row.roomId === payload.roomId &&
                      hasDateOverlap(
                        row.checkIn,
                        row.checkOut,
                        payload.checkIn,
                        payload.checkOut
                      )
                  );
                  if (conflict) {
                    const pgErr = Object.assign(
                      new Error("conflicting key value violates exclusion constraint"),
                      { code: "23P01" }
                    );
                    throw pgErr;
                  }
                  const created = {
                    id: `res-${savedRows.length + 1}`,
                    ...payload,
                  };
                  savedRows.push(created);
                  return [created];
                },
              };
            },
          };
        },
      };

      return mockDb as unknown as Database;
    }

    const dbMock = createRaceDb();

    const results = await Promise.allSettled([
      createReservationWithAssignment(
        {
          guestId: "guest-1",
          roomTypeId: "type-dob",
          checkIn: "2026-12-20",
          checkOut: "2026-12-22",
          channel: "web",
        },
        dbMock
      ),
      createReservationWithAssignment(
        {
          guestId: "guest-2",
          roomTypeId: "type-dob",
          checkIn: "2026-12-20",
          checkOut: "2026-12-22",
          channel: "whatsapp",
        },
        dbMock
      ),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(savedRows).toHaveLength(1);
    if (rejected[0]?.status === "rejected") {
      expect(rejected[0].reason).toBeInstanceOf(AvailabilityError);
    }
  });
});

// Prueba real de concurrencia contra PostgreSQL (se ejecuta cuando DATABASE_URL responde)
describe("PostgreSQL EXCLUDE concurrency integration", () => {
  let client: postgres.Sql | null = null;
  let liveDb: Database | null = null;
  let dbAvailable = false;

  const createdIds = {
    roomTypeId: null as string | null,
    roomId: null as string | null,
    guestIds: [] as string[],
    reservationIds: [] as string[],
  };

  beforeAll(async () => {
    const url = process.env.DATABASE_URL;
    if (!url) return;
    try {
      client = postgres(url, { max: 4, connect_timeout: 2, prepare: false });
      await client`SELECT 1`;
      // Verificar que las tablas migradas existan
      const [{ exists }] = await client<Array<{ exists: boolean }>>`
        SELECT to_regclass('public.reservations') IS NOT NULL AS exists
      `;
      if (exists) {
        liveDb = drizzle(client, { schema });
        dbAvailable = true;
      }
    } catch {
      dbAvailable = false;
    }
  });

  afterAll(async () => {
    if (liveDb && dbAvailable) {
      for (const id of createdIds.reservationIds) {
        await liveDb.delete(schema.reservations).where(eq(schema.reservations.id, id));
      }
      if (createdIds.roomId) {
        await liveDb.delete(schema.rooms).where(eq(schema.rooms.id, createdIds.roomId));
      }
      for (const gid of createdIds.guestIds) {
        await liveDb.delete(schema.guests).where(eq(schema.guests.id, gid));
      }
    }
    if (client) {
      await client.end();
    }
  });

  it("PostgreSQL real: dos reservas simultáneas sobre la última habitación libre -> solo una se guarda", async (ctx) => {
    if (!dbAvailable || !liveDb) {
      // Base de datos no disponible en este entorno (ej. sin Docker activo)
      ctx.skip();
      return;
    }

    const [dobType] = await liveDb
      .select()
      .from(schema.roomTypes)
      .where(eq(schema.roomTypes.code, "DOB"))
      .limit(1);

    expect(dobType).toBeDefined();

    const [testRoom] = await liveDb
      .insert(schema.rooms)
      .values({
        number: `999-${Date.now().toString().slice(-4)}`,
        floor: 9,
        roomTypeId: dobType.id,
        status: "disponible",
      })
      .returning();
    createdIds.roomId = testRoom.id;

    const [guestA, guestB] = await liveDb
      .insert(schema.guests)
      .values([
        { firstName: "Test", lastName: "Concurrencia A", segment: "otro", sourceChannel: "web" },
        { firstName: "Test", lastName: "Concurrencia B", segment: "otro", sourceChannel: "web" },
      ])
      .returning();
    createdIds.guestIds.push(guestA.id, guestB.id);

    const results = await Promise.allSettled([
      createReservationWithAssignment(
        {
          guestId: guestA.id,
          roomTypeId: dobType.id,
          preferredRoomId: testRoom.id,
          checkIn: "2028-05-10",
          checkOut: "2028-05-12",
          channel: "web",
        },
        liveDb
      ),
      createReservationWithAssignment(
        {
          guestId: guestB.id,
          roomTypeId: dobType.id,
          preferredRoomId: testRoom.id,
          checkIn: "2028-05-10",
          checkOut: "2028-05-12",
          channel: "whatsapp",
        },
        liveDb
      ),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    for (const item of fulfilled) {
      if (item.status === "fulfilled") {
        createdIds.reservationIds.push(item.value.reservation.id);
      }
    }

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    if (rejected[0]?.status === "rejected") {
      expect(rejected[0].reason).toBeInstanceOf(AvailabilityError);
    }
  });
});

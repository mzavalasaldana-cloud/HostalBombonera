import { sql } from "drizzle-orm";
import {
  pgTable,
  pgEnum,
  uuid,
  text,
  integer,
  boolean,
  numeric,
  date,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";

// =============================================================================
// Enums (SPEC §5)
// =============================================================================

export const userRoleEnum = pgEnum("user_role", ["propietario", "recepcion"]);

export const roomTypeCodeEnum = pgEnum("room_type_code", ["MAT", "DOB"]);

export const roomStatusEnum = pgEnum("room_status", [
  "disponible",
  "ocupada",
  "limpieza",
  "mantenimiento",
]);

export const docTypeEnum = pgEnum("doc_type", ["DNI", "CE", "PAS"]);

export const guestSegmentEnum = pgEnum("guest_segment", [
  "pareja",
  "trabajo",
  "familia",
  "turismo",
  "otro",
]);

export const channelEnum = pgEnum("channel", [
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
]);

export const consentPurposeEnum = pgEnum("consent_purpose", [
  "reserva",
  "promociones",
]);

export const consentMediumEnum = pgEnum("consent_medium", [
  "web",
  "whatsapp",
  "recepcion",
]);

export const reservationStatusEnum = pgEnum("reservation_status", [
  "pendiente_pago",
  "confirmada",
  "en_casa",
  "finalizada",
  "cancelada",
  "no_show",
]);

export const invoiceTypeEnum = pgEnum("invoice_type", ["boleta", "factura"]);

export const paymentMethodEnum = pgEnum("payment_method", [
  "yape",
  "plin",
  "tarjeta",
  "efectivo",
  "transferencia",
]);

export const benefitTypeEnum = pgEnum("benefit_type", ["noche_descuento"]);

export const waDirectionEnum = pgEnum("wa_direction", ["in", "out"]);

export const waSenderEnum = pgEnum("wa_sender", [
  "cliente",
  "bot",
  "recepcion",
]);

export const complaintTypeEnum = pgEnum("complaint_type", [
  "reclamo",
  "queja",
]);

// =============================================================================
// Tablas (SPEC §5)
// =============================================================================

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
});

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: userRoleEnum("role").notNull(),
  active: boolean("active").notNull().default(true),
  totpSecret: text("totp_secret"),
  totpEnabled: boolean("totp_enabled").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const roomTypes = pgTable(
  "room_types",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: roomTypeCodeEnum("code").notNull().unique(),
    name: text("name").notNull(),
    capacity: integer("capacity").notNull(),
    basePrice: numeric("base_price", { precision: 10, scale: 2 }).notNull(),
    description: text("description").notNull().default(""),
    amenities: text("amenities")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    photos: text("photos")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
  },
  (table) => [
    check("room_types_capacity_positive", sql`${table.capacity} > 0`),
    check("room_types_base_price_non_negative", sql`${table.basePrice} >= 0`),
  ]
);

export const rooms = pgTable(
  "rooms",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    number: text("number").notNull().unique(),
    floor: integer("floor").notNull(),
    roomTypeId: uuid("room_type_id")
      .notNull()
      .references(() => roomTypes.id, { onDelete: "restrict" }),
    status: roomStatusEnum("status").notNull().default("disponible"),
    notes: text("notes"),
  },
  (table) => [
    index("rooms_room_type_idx").on(table.roomTypeId),
    index("rooms_status_idx").on(table.status),
    check("rooms_floor_positive", sql`${table.floor} >= 1`),
  ]
);

export const guests = pgTable(
  "guests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    phone: text("phone"),
    email: text("email"),
    docType: docTypeEnum("doc_type"),
    docNumber: text("doc_number"),
    segment: guestSegmentEnum("segment").notNull().default("otro"),
    sourceChannel: channelEnum("source_channel").notNull().default("web"),
    staysCount: integer("stays_count").notNull().default(0),
    isFrequent: boolean("is_frequent").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("guests_phone_unique_idx")
      .on(table.phone)
      .where(sql`${table.phone} IS NOT NULL`),
    index("guests_segment_idx").on(table.segment),
    index("guests_frequent_idx").on(table.isFrequent),
    check("guests_stays_count_non_negative", sql`${table.staysCount} >= 0`),
  ]
);

export const consents = pgTable(
  "consents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    guestId: uuid("guest_id")
      .notNull()
      .references(() => guests.id, { onDelete: "cascade" }),
    purpose: consentPurposeEnum("purpose").notNull(),
    granted: boolean("granted").notNull(),
    medium: consentMediumEnum("medium").notNull(),
    grantedAt: timestamp("granted_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (table) => [
    index("consents_guest_purpose_idx").on(table.guestId, table.purpose),
  ]
);

export const reservations = pgTable(
  "reservations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull().unique(),
    guestId: uuid("guest_id")
      .notNull()
      .references(() => guests.id, { onDelete: "restrict" }),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "restrict" }),
    roomTypeId: uuid("room_type_id")
      .notNull()
      .references(() => roomTypes.id, { onDelete: "restrict" }),
    checkIn: date("check_in", { mode: "string" }).notNull(),
    checkOut: date("check_out", { mode: "string" }).notNull(),
    nights: integer("nights")
      .generatedAlwaysAs(sql`("check_out" - "check_in")`)
      .notNull(),
    adults: integer("adults").notNull().default(1),
    children: integer("children").notNull().default(0),
    total: numeric("total", { precision: 10, scale: 2 }).notNull(),
    deposit: numeric("deposit", { precision: 10, scale: 2 })
      .notNull()
      .default("0.00"),
    paid: numeric("paid", { precision: 10, scale: 2 })
      .notNull()
      .default("0.00"),
    status: reservationStatusEnum("status").notNull().default("pendiente_pago"),
    paymentReported: boolean("payment_reported").notNull().default(false),
    channel: channelEnum("channel").notNull().default("web"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    invoiceType: invoiceTypeEnum("invoice_type").notNull().default("boleta"),
    ruc: text("ruc"),
    arrivalTime: text("arrival_time"),
    notes: text("notes"),
    holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
    checkedOutAt: timestamp("checked_out_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  },
  (table) => [
    index("reservations_dates_idx").on(table.checkIn, table.checkOut),
    index("reservations_status_idx").on(table.status),
    index("reservations_room_idx").on(table.roomId),
    index("reservations_guest_idx").on(table.guestId),
    index("reservations_channel_idx").on(table.channel),
    index("reservations_hold_expires_idx").on(table.holdExpiresAt),
    check(
      "reservations_check_out_after_check_in",
      sql`${table.checkOut} > ${table.checkIn}`
    ),
    check("reservations_adults_positive", sql`${table.adults} >= 1`),
    check("reservations_children_non_negative", sql`${table.children} >= 0`),
    check(
      "reservations_amounts_non_negative",
      sql`${table.total} >= 0 AND ${table.deposit} >= 0 AND ${table.paid} >= 0`
    ),
  ]
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reservationId: uuid("reservation_id")
      .notNull()
      .references(() => reservations.id, { onDelete: "restrict" }),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    method: paymentMethodEnum("method").notNull(),
    reference: text("reference"),
    verifiedBy: uuid("verified_by").references(() => users.id, {
      onDelete: "set null",
    }),
    paidAt: timestamp("paid_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("payments_reservation_idx").on(table.reservationId),
    index("payments_paid_at_idx").on(table.paidAt),
    check("payments_amount_positive", sql`${table.amount} > 0`),
  ]
);

export const benefits = pgTable(
  "benefits",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    guestId: uuid("guest_id")
      .notNull()
      .references(() => guests.id, { onDelete: "cascade" }),
    type: benefitTypeEnum("type").notNull().default("noche_descuento"),
    grantedAt: timestamp("granted_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    reservationId: uuid("reservation_id").references(() => reservations.id, {
      onDelete: "set null",
    }),
  },
  (table) => [index("benefits_guest_idx").on(table.guestId)]
);

export const waConversations = pgTable(
  "wa_conversations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    phone: text("phone").notNull().unique(),
    guestId: uuid("guest_id").references(() => guests.id, {
      onDelete: "set null",
    }),
    state: text("state").notNull().default("MENU"),
    data: jsonb("data")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    handoff: boolean("handoff").notNull().default(false),
    unknownCount: integer("unknown_count").notNull().default(0),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("wa_conversations_handoff_idx").on(table.handoff, table.lastMessageAt),
  ]
);

export const waMessages = pgTable(
  "wa_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => waConversations.id, { onDelete: "cascade" }),
    waMessageId: text("wa_message_id").unique(),
    direction: waDirectionEnum("direction").notNull(),
    body: text("body").notNull(),
    sender: waSenderEnum("sender").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("wa_messages_conversation_created_idx").on(
      table.conversationId,
      table.createdAt
    ),
  ]
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    detail: jsonb("detail")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("audit_log_entity_idx").on(table.entity, table.entityId),
    index("audit_log_created_at_idx").on(table.createdAt),
  ]
);

export const complaints = pgTable(
  "complaints",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull().unique(),
    type: complaintTypeEnum("type").notNull(),
    consumerName: text("consumer_name").notNull(),
    docType: docTypeEnum("doc_type").notNull(),
    docNumber: text("doc_number").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    address: text("address"),
    incidentDate: date("incident_date", { mode: "string" }).notNull(),
    serviceDetail: text("service_detail").notNull(),
    description: text("description").notNull(),
    request: text("request").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("complaints_created_at_idx").on(table.createdAt)]
);

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    summary: text("summary").notNull(),
    content: text("content").notNull(),
    image: text("image").notNull().default("/fotos/hero-hostal.jpg"),
    published: boolean("published").notNull().default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("posts_published_idx").on(table.published, table.publishedAt),
  ]
);

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    rating: integer("rating").notNull(),
    comment: text("comment").notNull(),
    approved: boolean("approved").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("reviews_approved_idx").on(table.approved, table.createdAt),
    check("reviews_rating_range", sql`${table.rating} >= 1 AND ${table.rating} <= 5`),
  ]
);

export type UserRole = (typeof userRoleEnum.enumValues)[number];
export type RoomTypeCode = (typeof roomTypeCodeEnum.enumValues)[number];
export type RoomStatus = (typeof roomStatusEnum.enumValues)[number];
export type DocType = (typeof docTypeEnum.enumValues)[number];
export type GuestSegment = (typeof guestSegmentEnum.enumValues)[number];
export type Channel = (typeof channelEnum.enumValues)[number];
export type ReservationStatus = (typeof reservationStatusEnum.enumValues)[number];
export type PaymentMethod = (typeof paymentMethodEnum.enumValues)[number];
export type ConsentMedium = (typeof consentMediumEnum.enumValues)[number];
export type ComplaintType = (typeof complaintTypeEnum.enumValues)[number];

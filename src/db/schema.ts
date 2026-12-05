import { sql } from "drizzle-orm";
import {
  pgTable,
  pgEnum,
  customType,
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

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

// =============================================================================
// Enums (SPEC §5)
// =============================================================================

export const userRoleEnum = pgEnum("user_role", [
  "propietario",
  "recepcion",
  "marketing",
]);

export const editorialStatusEnum = pgEnum("editorial_status", [
  "borrador",
  "en_revision",
  "publicado",
]);

export const discountTypeEnum = pgEnum("discount_type", ["percent", "fixed"]);

export const voucherStatusEnum = pgEnum("voucher_status", [
  "pendiente_pago",
  "activo",
  "canjeado",
  "anulado",
  "vencido",
]);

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
  "pago_observado",
  "confirmada",
  "en_casa",
  "finalizada",
  "cancelada",
  "no_show",
]);

export const paymentProofStatusEnum = pgEnum("payment_proof_status", [
  "pendiente",
  "confirmado",
  "observado",
]);

export const invoiceStatusEnum = pgEnum("invoice_status", [
  "emitido",
  "anulado",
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

export const complaintStatusEnum = pgEnum("complaint_status", [
  "nuevo",
  "en_atencion",
  "respondido",
]);

export const complaintResponseMediumEnum = pgEnum(
  "complaint_response_medium",
  ["correo", "carta"]
);

export const orderChannelEnum = pgEnum("order_channel", [
  "web",
  "mostrador",
  "whatsapp",
]);

export const orderStatusEnum = pgEnum("order_status", [
  "pendiente",
  "preparando",
  "entregado",
  "cancelado",
]);

export const bookingFunnelStepEnum = pgEnum("booking_funnel_step", [
  "busqueda",
  "habitacion",
  "datos",
  "pago",
  "confirmada",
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
    paymentObservation: text("payment_observation"),
    channel: channelEnum("channel").notNull().default("web"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    firstUtmJson: jsonb("first_utm_json").$type<{
      source?: string | null;
      medium?: string | null;
      campaign?: string | null;
    }>(),
    abVariant: text("ab_variant"),
    promoCodeId: uuid("promo_code_id"),
    promoCode: text("promo_code"),
    discountAmount: numeric("discount_amount", { precision: 10, scale: 2 })
      .notNull()
      .default("0.00"),
    packageId: uuid("package_id"),
    giftVoucherId: uuid("gift_voucher_id"),
    recoveredFromHold: boolean("recovered_from_hold").notNull().default(false),
    cesScore: integer("ces_score"),
    cesComment: text("ces_comment"),
    cesSubmittedAt: timestamp("ces_submitted_at", { withTimezone: true }),
    preArrivalSentAt: timestamp("pre_arrival_sent_at", { withTimezone: true }),
    welcomeSentAt: timestamp("welcome_sent_at", { withTimezone: true }),
    postStaySentAt: timestamp("post_stay_sent_at", { withTimezone: true }),
    invoiceType: invoiceTypeEnum("invoice_type").notNull().default("boleta"),
    invoiceDni: text("invoice_dni"),
    ruc: text("ruc"),
    invoiceBusinessName: text("invoice_business_name"),
    invoiceAddress: text("invoice_address"),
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
    confirmedByOwner: boolean("confirmed_by_owner").notNull().default(false),
    posBrand: text("pos_brand"),
    posLast4: text("pos_last4"),
    posVoucher: text("pos_voucher"),
    cashReceived: numeric("cash_received", { precision: 10, scale: 2 }),
    cashChange: numeric("cash_change", { precision: 10, scale: 2 }),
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

export const paymentProofs = pgTable(
  "payment_proofs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reservationId: uuid("reservation_id")
      .notNull()
      .references(() => reservations.id, { onDelete: "cascade" }),
    declaredAmount: numeric("declared_amount", {
      precision: 10,
      scale: 2,
    }).notNull(),
    method: paymentMethodEnum("method").notNull(),
    payerName: text("payer_name").notNull(),
    operationNumber: text("operation_number"),
    paymentTime: text("payment_time").notNull(),
    fileData: bytea("file_data"),
    fileMimeType: text("file_mime_type").notNull(),
    fileSizeBytes: integer("file_size_bytes").notNull(),
    status: paymentProofStatusEnum("status").notNull().default("pendiente"),
    observationReason: text("observation_reason"),
    reviewedBy: uuid("reviewed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("payment_proofs_reservation_idx").on(table.reservationId),
    index("payment_proofs_status_created_idx").on(
      table.status,
      table.createdAt
    ),
    check("payment_proofs_amount_positive", sql`${table.declaredAmount} > 0`),
  ]
);

export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reservationId: uuid("reservation_id")
      .notNull()
      .references(() => reservations.id, { onDelete: "restrict" }),
    paymentId: uuid("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "restrict" }),
    type: invoiceTypeEnum("type").notNull(),
    series: text("series").notNull(),
    correlative: integer("correlative").notNull(),
    fullNumber: text("full_number").notNull().unique(),
    issuedAt: timestamp("issued_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    customerName: text("customer_name").notNull(),
    customerDocType: text("customer_doc_type").notNull(),
    customerDocNumber: text("customer_doc_number").notNull(),
    customerAddress: text("customer_address"),
    items: jsonb("items")
      .$type<
        Array<{
          description: string;
          quantity: number;
          unitPrice: number;
          total: number;
        }>
      >()
      .notNull(),
    subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
    igv: numeric("igv", { precision: 10, scale: 2 }).notNull(),
    total: numeric("total", { precision: 10, scale: 2 }).notNull(),
    totalInWords: text("total_in_words").notNull(),
    paymentMethod: paymentMethodEnum("payment_method").notNull(),
    status: invoiceStatusEnum("status").notNull().default("emitido"),
    voidReason: text("void_reason"),
    voidedBy: uuid("voided_by").references(() => users.id, {
      onDelete: "set null",
    }),
    voidedAt: timestamp("voided_at", { withTimezone: true }),
  },
  (table) => [
    index("invoices_reservation_idx").on(table.reservationId),
    index("invoices_payment_idx").on(table.paymentId),
    uniqueIndex("invoices_series_correlative_uidx").on(
      table.series,
      table.correlative
    ),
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
    status: complaintStatusEnum("status").notNull().default("nuevo"),
    responseText: text("response_text"),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    responseMedium: complaintResponseMediumEnum("response_medium"),
    respondedBy: uuid("responded_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("complaints_created_at_idx").on(table.createdAt),
    index("complaints_status_idx").on(table.status),
  ]
);

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    titleEn: text("title_en"),
    slug: text("slug").notNull().unique(),
    summary: text("summary").notNull(),
    summaryEn: text("summary_en"),
    content: text("content").notNull(),
    contentEn: text("content_en"),
    image: text("image").notNull().default("/fotos/hero-hostal.jpg"),
    metaTitle: text("meta_title"),
    metaDescription: text("meta_description"),
    editorialStatus: editorialStatusEnum("editorial_status")
      .notNull()
      .default("borrador"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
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
    ownerReply: text("owner_reply"),
    ownerRepliedAt: timestamp("owner_replied_at", { withTimezone: true }),
    firstRespondedAt: timestamp("first_responded_at", { withTimezone: true }),
    tags: jsonb("tags").$type<string[]>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("reviews_approved_idx").on(table.approved, table.createdAt),
    check("reviews_rating_range", sql`${table.rating} >= 1 AND ${table.rating} <= 5`),
  ]
);

export const productCategories = pgTable("product_categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => productCategories.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    nameEn: text("name_en"),
    slug: text("slug").notNull().unique(),
    description: text("description").notNull().default(""),
    descriptionEn: text("description_en"),
    priceCents: integer("price_cents").notNull(),
    stock: integer("stock").notNull().default(0),
    minStock: integer("min_stock").notNull().default(3),
    photo: text("photo").notNull().default(""),
    photoData: bytea("photo_data"),
    photoMimeType: text("photo_mime_type"),
    isAlcohol: boolean("is_alcohol").notNull().default(false),
    isReservationExtra: boolean("is_reservation_extra").notNull().default(false),
    isReferentialPrice: boolean("is_referential_price").notNull().default(true),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("products_category_idx").on(table.categoryId),
    index("products_active_idx").on(table.active),
    check("products_price_cents_non_negative", sql`${table.priceCents} >= 0`),
    check("products_stock_non_negative", sql`${table.stock} >= 0`),
    check("products_min_stock_non_negative", sql`${table.minStock} >= 0`),
  ]
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull().unique(),
    reservationId: uuid("reservation_id").references(() => reservations.id, {
      onDelete: "set null",
    }),
    channel: orderChannelEnum("channel").notNull(),
    status: orderStatusEnum("status").notNull().default("pendiente"),
    paymentMethod: paymentMethodEnum("payment_method"),
    chargedToRoom: boolean("charged_to_room").notNull().default(false),
    totalCents: integer("total_cents").notNull(),
    notes: text("notes"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("orders_status_idx").on(table.status, table.createdAt),
    index("orders_reservation_idx").on(table.reservationId),
    check("orders_total_cents_non_negative", sql`${table.totalCents} >= 0`),
  ]
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    productName: text("product_name").notNull(),
    quantity: integer("quantity").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    subtotalCents: integer("subtotal_cents").notNull(),
  },
  (table) => [
    index("order_items_order_idx").on(table.orderId),
    check("order_items_qty_positive", sql`${table.quantity} > 0`),
    check("order_items_price_non_negative", sql`${table.unitPriceCents} >= 0`),
  ]
);

export const stockMovements = pgTable(
  "stock_movements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    delta: integer("delta").notNull(),
    reason: text("reason").notNull(),
    orderId: uuid("order_id").references(() => orders.id, {
      onDelete: "set null",
    }),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("stock_movements_product_idx").on(table.productId, table.createdAt),
  ]
);

export const promotions = pgTable(
  "promotions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    titleEn: text("title_en"),
    text: text("text").notNull(),
    textEn: text("text_en"),
    image: text("image").notNull().default("/fotos/hero-hostal.jpg"),
    link: text("link").notNull().default("/reservar"),
    startsAt: date("starts_at", { mode: "string" }).notNull(),
    endsAt: date("ends_at", { mode: "string" }).notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("promotions_active_dates_idx").on(
      table.active,
      table.startsAt,
      table.endsAt
    ),
    check(
      "promotions_ends_after_starts",
      sql`${table.endsAt} >= ${table.startsAt}`
    ),
  ]
);

export const bookingFunnelEvents = pgTable(
  "booking_funnel_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: text("session_id").notNull(),
    step: bookingFunnelStepEnum("step").notNull(),
    channel: channelEnum("channel").notNull().default("web"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    firstSource: text("first_source"),
    firstMedium: text("first_medium"),
    firstCampaign: text("first_campaign"),
    abVariant: text("ab_variant"),
    abSlug: text("ab_slug"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("booking_funnel_step_created_idx").on(table.step, table.createdAt),
    index("booking_funnel_session_idx").on(table.sessionId),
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
export type ComplaintStatus = (typeof complaintStatusEnum.enumValues)[number];
export type ComplaintResponseMedium =
  (typeof complaintResponseMediumEnum.enumValues)[number];
export type OrderChannel = (typeof orderChannelEnum.enumValues)[number];
export type OrderStatus = (typeof orderStatusEnum.enumValues)[number];
export type BookingFunnelStep =
  (typeof bookingFunnelStepEnum.enumValues)[number];
export type EditorialStatus =
  (typeof editorialStatusEnum.enumValues)[number];
export type DiscountType = (typeof discountTypeEnum.enumValues)[number];
export type VoucherStatus = (typeof voucherStatusEnum.enumValues)[number];

// =============================================================================
// Marketing Expansion: Landings, Promo Codes, UTM, NPS, Templates, Packages, Vouchers
// =============================================================================

export const landingPages = pgTable(
  "landing_pages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    titleEn: text("title_en"),
    h1: text("h1").notNull(),
    h1En: text("h1_en"),
    intro: text("intro").notNull().default(""),
    introEn: text("intro_en"),
    content: text("content").notNull().default(""),
    contentEn: text("content_en"),
    image: text("image").notNull().default("/fotos/hero-hostal.jpg"),
    metaTitle: text("meta_title"),
    metaDescription: text("meta_description"),
    editorialStatus: editorialStatusEnum("editorial_status")
      .notNull()
      .default("publicado"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    published: boolean("published").notNull().default(true),
    abHeadlineA: text("ab_headline_a"),
    abHeadlineB: text("ab_headline_b"),
    isOfferLanding: boolean("is_offer_landing").notNull().default(false),
    campaignSlug: text("campaign_slug"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("landing_pages_published_idx").on(table.published, table.isOfferLanding),
  ]
);

export const promoCodes = pgTable(
  "promo_codes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull().unique(),
    discountType: discountTypeEnum("discount_type").notNull(),
    discountValue: numeric("discount_value", { precision: 10, scale: 2 }).notNull(),
    startsAt: date("starts_at", { mode: "string" }).notNull(),
    endsAt: date("ends_at", { mode: "string" }).notNull(),
    maxUses: integer("max_uses"),
    usesCount: integer("uses_count").notNull().default(0),
    campaign: text("campaign"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("promo_codes_active_idx").on(table.active, table.startsAt, table.endsAt),
  ]
);

export const utmLinks = pgTable("utm_links", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  basePath: text("base_path").notNull().default("/"),
  source: text("source").notNull(),
  medium: text("medium").notNull(),
  campaign: text("campaign").notNull(),
  content: text("content"),
  fullUrl: text("full_url").notNull(),
  createdBy: uuid("created_by").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const npsResponses = pgTable(
  "nps_responses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reservationId: uuid("reservation_id")
      .notNull()
      .references(() => reservations.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    score: integer("score"),
    improvement: text("improvement"),
    isDetractorCase: boolean("is_detractor_case").notNull().default(false),
    caseStatus: text("case_status").notNull().default("abierto"),
    caseNotes: text("case_notes"),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("nps_responses_res_idx").on(table.reservationId),
    index("nps_responses_detractor_idx").on(table.isDetractorCase, table.caseStatus),
  ]
);

export const replyTemplates = pgTable("reply_templates", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull().default("resena"),
  body: text("body").notNull(),
  approvedByOwner: boolean("approved_by_owner").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const packages = pgTable("packages", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  nameEn: text("name_en"),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  descriptionEn: text("description_en"),
  roomTypeId: uuid("room_type_id")
    .notNull()
    .references(() => roomTypes.id, { onDelete: "restrict" }),
  nights: integer("nights").notNull().default(2),
  includedProducts: jsonb("included_products")
    .$type<Array<{ productId: string; name: string; quantity: number }>>()
    .notNull()
    .default([]),
  packagePrice: numeric("package_price", { precision: 10, scale: 2 }).notNull(),
  startsAt: date("starts_at", { mode: "string" }).notNull(),
  endsAt: date("ends_at", { mode: "string" }).notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const giftVouchers = pgTable(
  "gift_vouchers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull().unique(),
    purchaserName: text("purchaser_name").notNull(),
    purchaserPhone: text("purchaser_phone").notNull(),
    recipientName: text("recipient_name").notNull(),
    recipientEmail: text("recipient_email"),
    roomTypeId: uuid("room_type_id")
      .notNull()
      .references(() => roomTypes.id, { onDelete: "restrict" }),
    nights: integer("nights").notNull().default(1),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    status: voucherStatusEnum("status").notNull().default("pendiente_pago"),
    expiresAt: date("expires_at", { mode: "string" }).notNull(),
    proofMimeType: text("proof_mime_type"),
    proofFileData: bytea("proof_file_data"),
    payerName: text("payer_name"),
    paymentMethod: paymentMethodEnum("payment_method"),
    redeemedReservationId: uuid("redeemed_reservation_id").references(
      () => reservations.id,
      { onDelete: "set null" }
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    redeemedAt: timestamp("redeemed_at", { withTimezone: true }),
  },
  (table) => [
    index("gift_vouchers_status_idx").on(table.status, table.expiresAt),
  ]
);
export type PaymentProofStatus =
  (typeof paymentProofStatusEnum.enumValues)[number];
export type InvoiceStatus = (typeof invoiceStatusEnum.enumValues)[number];

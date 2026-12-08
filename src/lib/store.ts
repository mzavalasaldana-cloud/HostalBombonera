import { randomInt } from "node:crypto";
import { cacheLife, cacheTag } from "next/cache";
import { and, asc, desc, eq, gt, gte, inArray, sql } from "drizzle-orm";
import { db, type Database } from "@/lib/db";
import {
  guests,
  orderItems,
  orders,
  productCategories,
  products,
  reservations,
  settings,
  stockMovements,
  type OrderChannel,
  type OrderStatus,
  type PaymentMethod,
} from "@/db/schema";
import { roundMoney, toNumber } from "@/lib/money";
import {
  SAMPLE_PRODUCT_CATEGORIES,
  SAMPLE_PRODUCTS,
} from "@/lib/store-data";
import { resolveProductPhoto } from "@/lib/product-photos";

export const PUBLIC_STORE_CACHE_TAG = "public-store";

export class StoreError extends Error {
  readonly code:
    | "EMPTY_CART"
    | "OUT_OF_STOCK"
    | "PRODUCT_NOT_FOUND"
    | "RESERVATION_NOT_FOUND"
    | "RESERVATION_NOT_IN_HOUSE"
    | "PHONE_MISMATCH"
    | "INVALID_STATUS";

  constructor(code: StoreError["code"], message: string) {
    super(message);
    this.name = "StoreError";
    this.code = code;
  }
}

export interface BarSchedule {
  openTime: string;
  closeTime: string;
  enabled: boolean;
}

export const DEFAULT_BAR_SCHEDULE: BarSchedule = {
  openTime: "08:00",
  closeTime: "23:00",
  enabled: true,
};

export interface PublicProductItem {
  id: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  name: string;
  nameEn?: string | null;
  slug: string;
  description: string;
  descriptionEn?: string | null;
  priceCents: number;
  stock: number;
  minStock: number;
  photo: string;
  isAlcohol: boolean;
  isReservationExtra: boolean;
  isReferentialPrice: boolean;
  active: boolean;
}

export interface PublicCategoryItem {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface CartRequestItem {
  productId: string;
  quantity: number;
}

/**
 * Calcula la resta de stock asegurando que nunca baje de 0.
 */
export function computeNextStock(currentStock: number, delta: number): number {
  const next = currentStock + delta;
  if (next < 0) {
    throw new StoreError(
      "OUT_OF_STOCK",
      "El stock disponible es insuficiente para completar la operación."
    );
  }
  return next;
}

/**
 * Calcula el nuevo total de una reserva al cargar un pedido en céntimos.
 */
export function computeReservationTotalWithOrder(
  currentTotal: number | string,
  orderTotalCents: number
): number {
  return roundMoney(toNumber(currentTotal) + orderTotalCents / 100);
}

export function generateOrderCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars[randomInt(0, chars.length)];
  }
  return `PED-${suffix}`;
}

export function slugifyProductName(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function buildFallbackStore(): {
  categories: PublicCategoryItem[];
  products: PublicProductItem[];
  schedule: BarSchedule;
} {
  const categories: PublicCategoryItem[] = SAMPLE_PRODUCT_CATEGORIES.map(
    (c, idx) => ({
      id: `cat-${idx + 1}`,
      name: c.name,
      slug: c.slug,
      sortOrder: c.sortOrder,
    })
  );
  const catMap = new Map(categories.map((c) => [c.slug, c]));
  const items: PublicProductItem[] = SAMPLE_PRODUCTS.map((p, idx) => {
    const cat = catMap.get(p.categorySlug)!;
    return {
      id: `prod-${idx + 1}`,
      categoryId: cat.id,
      categoryName: cat.name,
      categorySlug: cat.slug,
      name: p.name,
      slug: p.slug,
      description: p.description,
      priceCents: p.priceCents,
      stock: p.stock,
      minStock: p.minStock,
      photo: resolveProductPhoto(p.photo, p.slug),
      isAlcohol: p.isAlcohol,
      isReservationExtra: p.isReservationExtra,
      isReferentialPrice: p.isReferentialPrice,
      active: true,
    };
  });
  return {
    categories,
    products: items,
    schedule: { ...DEFAULT_BAR_SCHEDULE },
  };
}

export async function getPublicStoreData(): Promise<{
  categories: PublicCategoryItem[];
  products: PublicProductItem[];
  schedule: BarSchedule;
  scheduleConfigured?: boolean;
}> {
  "use cache";
  cacheTag(PUBLIC_STORE_CACHE_TAG);
  cacheLife("minutes");

  if (!process.env.DATABASE_URL) {
    return { ...buildFallbackStore(), scheduleConfigured: false };
  }

  try {
    const [catRows, prodRows, schedRows] = await Promise.all([
      db
        .select()
        .from(productCategories)
        .orderBy(asc(productCategories.sortOrder)),
      db
        .select({
          id: products.id,
          categoryId: products.categoryId,
          categoryName: productCategories.name,
          categorySlug: productCategories.slug,
          name: products.name,
          nameEn: products.nameEn,
          slug: products.slug,
          description: products.description,
          descriptionEn: products.descriptionEn,
          priceCents: products.priceCents,
          stock: products.stock,
          minStock: products.minStock,
          photo: products.photo,
          isAlcohol: products.isAlcohol,
          isReservationExtra: products.isReservationExtra,
          isReferentialPrice: products.isReferentialPrice,
          active: products.active,
        })
        .from(products)
        .innerJoin(
          productCategories,
          eq(products.categoryId, productCategories.id)
        )
        .where(eq(products.active, true))
        .orderBy(asc(productCategories.sortOrder), asc(products.name)),
      db
        .select()
        .from(settings)
        .where(eq(settings.key, "bar_schedule"))
        .limit(1),
    ]);

    const rawSched = (schedRows[0]?.value ?? {}) as Partial<BarSchedule>;
    const scheduleConfigured = Boolean(
      schedRows.length > 0 && rawSched.openTime && rawSched.closeTime
    );
    const schedule: BarSchedule = {
      openTime: rawSched.openTime || DEFAULT_BAR_SCHEDULE.openTime,
      closeTime: rawSched.closeTime || DEFAULT_BAR_SCHEDULE.closeTime,
      enabled:
        typeof rawSched.enabled === "boolean"
          ? rawSched.enabled
          : DEFAULT_BAR_SCHEDULE.enabled,
    };

    if (catRows.length === 0 && prodRows.length === 0) {
      return { ...buildFallbackStore(), schedule, scheduleConfigured };
    }

    return {
      categories: catRows,
      products: prodRows.map((p) => ({
        ...p,
        photo: resolveProductPhoto(p.photo, p.slug),
      })),
      schedule,
      scheduleConfigured,
    };
  } catch {
    return buildFallbackStore();
  }
}

export async function getReservationExtras(): Promise<PublicProductItem[]> {
  if (!process.env.DATABASE_URL) {
    return [];
  }
  const rows = await db
    .select({
      id: products.id,
      categoryId: products.categoryId,
      categorySlug: productCategories.slug,
      categoryName: productCategories.name,
      categorySortOrder: productCategories.sortOrder,
      name: products.name,
      nameEn: products.nameEn,
      slug: products.slug,
      description: products.description,
      descriptionEn: products.descriptionEn,
      priceCents: products.priceCents,
      stock: products.stock,
      minStock: products.minStock,
      photo: products.photo,
      photoMimeType: products.photoMimeType,
      isAlcohol: products.isAlcohol,
      isReservationExtra: products.isReservationExtra,
      isReferentialPrice: products.isReferentialPrice,
      active: products.active,
    })
    .from(products)
    .innerJoin(productCategories, eq(products.categoryId, productCategories.id))
    .where(
      and(
        eq(products.isReservationExtra, true),
        eq(products.active, true),
        gt(products.stock, 0)
      )
    )
    .orderBy(asc(productCategories.sortOrder), asc(products.name));

  return rows.map((r) => ({
    ...r,
    photo: resolveProductPhoto(r.photo, r.slug),
    hasUploadedPhoto: Boolean(r.photoMimeType),
    photoMimeType: undefined,
  })) as PublicProductItem[];
}

/**
 * Crea un pedido en BD descontando stock de forma atómica (stock >= qty)
 * y opcionalmente cargándolo al total de la reserva En casa.
 */
export async function createStoreOrder(
  params: {
    items: readonly CartRequestItem[];
    channel: OrderChannel;
    reservationId?: string | null;
    chargedToRoom?: boolean;
    paymentMethod?: PaymentMethod | null;
    status?: OrderStatus;
    notes?: string | null;
    createdBy?: string | null;
  },
  database: Database = db
): Promise<{
  orderId: string;
  code: string;
  totalCents: number;
}> {
  const cleanedItems = params.items.filter((i) => i.quantity > 0);
  if (cleanedItems.length === 0) {
    throw new StoreError("EMPTY_CART", "Agrega al menos un producto.");
  }

  return database.transaction(async (tx) => {
    const productIds = cleanedItems.map((i) => i.productId);
    const dbProducts = await tx
      .select()
      .from(products)
      .where(and(inArray(products.id, productIds), eq(products.active, true)));

    const prodMap = new Map(dbProducts.map((p) => [p.id, p]));

    let totalCents = 0;
    const preparedItems: Array<{
      productId: string;
      productName: string;
      quantity: number;
      unitPriceCents: number;
      subtotalCents: number;
    }> = [];

    for (const item of cleanedItems) {
      const prod = prodMap.get(item.productId);
      if (!prod) {
        throw new StoreError(
          "PRODUCT_NOT_FOUND",
          "Uno de los productos seleccionados ya no está disponible."
        );
      }

      // Descuento atómico que impide que stock baje de 0
      const updated = await tx
        .update(products)
        .set({
          stock: sql`${products.stock} - ${item.quantity}`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(products.id, prod.id),
            gte(products.stock, item.quantity)
          )
        )
        .returning({ id: products.id, stock: products.stock });

      if (updated.length === 0) {
        throw new StoreError(
          "OUT_OF_STOCK",
          `Stock insuficiente para "${prod.name}".`
        );
      }

      const subtotalCents = prod.priceCents * item.quantity;
      totalCents += subtotalCents;
      preparedItems.push({
        productId: prod.id,
        productName: prod.name,
        quantity: item.quantity,
        unitPriceCents: prod.priceCents,
        subtotalCents,
      });
    }

    const code = generateOrderCode();
    const [createdOrder] = await tx
      .insert(orders)
      .values({
        code,
        reservationId: params.reservationId ?? null,
        channel: params.channel,
        status: params.status ?? "pendiente",
        paymentMethod: params.paymentMethod ?? null,
        chargedToRoom: Boolean(params.chargedToRoom),
        totalCents,
        notes: params.notes ?? null,
        createdBy: params.createdBy ?? null,
      })
      .returning();

    await tx.insert(orderItems).values(
      preparedItems.map((i) => ({
        orderId: createdOrder.id,
        productId: i.productId,
        productName: i.productName,
        quantity: i.quantity,
        unitPriceCents: i.unitPriceCents,
        subtotalCents: i.subtotalCents,
      }))
    );

    await tx.insert(stockMovements).values(
      preparedItems.map((i) => ({
        productId: i.productId,
        delta: -i.quantity,
        reason: `Pedido ${code} (${params.channel})`,
        orderId: createdOrder.id,
        userId: params.createdBy ?? null,
      }))
    );

    if (params.chargedToRoom && params.reservationId && totalCents > 0) {
      const [resRow] = await tx
        .select({ id: reservations.id, total: reservations.total, status: reservations.status })
        .from(reservations)
        .where(eq(reservations.id, params.reservationId))
        .limit(1);

      if (!resRow) {
        throw new StoreError(
          "RESERVATION_NOT_FOUND",
          "Reserva no encontrada."
        );
      }

      const nextTotal = computeReservationTotalWithOrder(
        resRow.total,
        totalCents
      );
      await tx
        .update(reservations)
        .set({ total: nextTotal.toFixed(2) })
        .where(eq(reservations.id, resRow.id));
    }

    return {
      orderId: createdOrder.id,
      code: createdOrder.code,
      totalCents,
    };
  });
}

/**
 * Verifica código de reserva En casa + 4 últimos dígitos del celular y crea pedido cargado a la habitación.
 */
export async function createInHouseRoomOrder(params: {
  reservationCode: string;
  phoneLast4: string;
  items: readonly CartRequestItem[];
  notes?: string | null;
}): Promise<{
  orderCode: string;
  totalCents: number;
}> {
  const cleanCode = params.reservationCode.trim().toUpperCase();
  const cleanLast4 = params.phoneLast4.trim();

  const [res] = await db
    .select({
      id: reservations.id,
      status: reservations.status,
      phone: guests.phone,
    })
    .from(reservations)
    .innerJoin(guests, eq(reservations.guestId, guests.id))
    .where(eq(reservations.code, cleanCode))
    .limit(1);

  if (!res) {
    throw new StoreError(
      "RESERVATION_NOT_FOUND",
      "No encontramos una reserva con ese código."
    );
  }

  if (res.status !== "en_casa") {
    throw new StoreError(
      "RESERVATION_NOT_IN_HOUSE",
      "Solo las reservas con check-in activo (En casa) pueden pedir a la habitación."
    );
  }

  const digits = (res.phone ?? "").replace(/\D/g, "");
  if (!digits.endsWith(cleanLast4) || cleanLast4.length !== 4) {
    throw new StoreError(
      "PHONE_MISMATCH",
      "Los 4 últimos dígitos del celular no coinciden con la reserva."
    );
  }

  const result = await createStoreOrder({
    items: params.items,
    channel: "web",
    reservationId: res.id,
    chargedToRoom: true,
    status: "pendiente",
    notes: params.notes ?? null,
  });

  return {
    orderCode: result.code,
    totalCents: result.totalCents,
  };
}

export async function getAllProductsForPanel() {
  const [cats, rows] = await Promise.all([
    db
      .select()
      .from(productCategories)
      .orderBy(asc(productCategories.sortOrder)),
    db
      .select({
        id: products.id,
        categoryId: products.categoryId,
        categoryName: productCategories.name,
        categorySlug: productCategories.slug,
        name: products.name,
        slug: products.slug,
        description: products.description,
        priceCents: products.priceCents,
        stock: products.stock,
        minStock: products.minStock,
        photo: products.photo,
        isAlcohol: products.isAlcohol,
        isReservationExtra: products.isReservationExtra,
        isReferentialPrice: products.isReferentialPrice,
        active: products.active,
      })
      .from(products)
      .innerJoin(
        productCategories,
        eq(products.categoryId, productCategories.id)
      )
      .orderBy(asc(productCategories.sortOrder), asc(products.name)),
  ]);

  return { categories: cats, products: rows };
}

export async function getOrdersForPanel() {
  const orderRows = await db
    .select({
      id: orders.id,
      code: orders.code,
      channel: orders.channel,
      status: orders.status,
      paymentMethod: orders.paymentMethod,
      chargedToRoom: orders.chargedToRoom,
      totalCents: orders.totalCents,
      notes: orders.notes,
      createdAt: orders.createdAt,
      reservationCode: reservations.code,
    })
    .from(orders)
    .leftJoin(reservations, eq(orders.reservationId, reservations.id))
    .orderBy(desc(orders.createdAt))
    .limit(80);

  if (orderRows.length === 0) return [];

  const orderIds = orderRows.map((o) => o.id);
  const items = await db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, orderIds));

  const itemsByOrder = new Map<string, typeof items>();
  for (const item of items) {
    const arr = itemsByOrder.get(item.orderId) ?? [];
    arr.push(item);
    itemsByOrder.set(item.orderId, arr);
  }

  return orderRows.map((o) => ({
    ...o,
    createdAt: o.createdAt.toISOString(),
    items: itemsByOrder.get(o.id) ?? [],
  }));
}

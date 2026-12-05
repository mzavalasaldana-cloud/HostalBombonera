"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useLocale } from "next-intl";
import {
  AlertTriangle,
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { ReferentialPhoto } from "@/components/public/referential-photo";
import { submitRoomOrderAction } from "@/app/bar-y-tienda/actions";
import { trackGaEvent } from "@/lib/analytics";
import { formatMoney } from "@/lib/money";
import { buildPublicWhatsAppUrl } from "@/lib/public-constants";
import type { PublicCategoryItem, PublicProductItem } from "@/lib/store";
import { ALCOHOL_WARNINGS } from "@/lib/store-data";
import { pickLocalizedField } from "@/lib/i18n-shared";

export function StoreCatalog({
  categories,
  products,
  whatsappNumber,
}: {
  categories: PublicCategoryItem[];
  products: PublicProductItem[];
  whatsappNumber: string;
}) {
  const locale = useLocale() === "en" ? "en" : "es";
  const isEn = locale === "en";
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [resCode, setResCode] = useState("");
  const [phoneLast4, setPhoneLast4] = useState("");
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    trackGaEvent("view_item_list", {
      item_list_name: "Bar y tienda",
      items_count: products.length,
    });
  }, [products.length]);

  const filtered = useMemo(() => {
    if (selectedCat === "all") return products;
    return products.filter((p) => p.categorySlug === selectedCat);
  }, [products, selectedCat]);

  const showBarNotice =
    selectedCat === "all" ||
    selectedCat === "bar" ||
    filtered.some((p) => p.isAlcohol);

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const prod = productMap.get(id);
        return prod ? { product: prod, quantity: qty } : null;
      })
      .filter((x): x is { product: PublicProductItem; quantity: number } =>
        Boolean(x)
      );
  }, [cart, productMap]);

  const totalCents = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + item.product.priceCents * item.quantity,
        0
      ),
    [cartItems]
  );

  function addItem(product: PublicProductItem) {
    setFeedback(null);
    setCart((prev) => {
      const curr = prev[product.id] ?? 0;
      if (curr >= product.stock) return prev;
      return { ...prev, [product.id]: curr + 1 };
    });
    trackGaEvent("add_to_cart", {
      currency: "PEN",
      value: product.priceCents / 100,
      items: [{ item_id: product.id, item_name: product.name, quantity: 1 }],
    });
  }

  function updateQty(productId: string, nextQty: number, maxStock: number) {
    setFeedback(null);
    setCart((prev) => {
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: Math.min(nextQty, maxStock) };
    });
  }

  function handleRoomOrder(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await submitRoomOrderAction({
        reservationCode: resCode,
        phoneLast4,
        notes,
        items: cartItems.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
        })),
      });
      if (res.ok) {
        setCart({});
        setNotes("");
        trackGaEvent("purchase", {
          transaction_id: res.orderCode,
          currency: "PEN",
          value: totalCents / 100,
        });
      }
      if (res.message) {
        setFeedback({ ok: res.ok, message: res.message });
      }
    });
  }

  const waOrderText = useMemo(() => {
    if (cartItems.length === 0) {
      return "Hola, quisiera consultar productos del Bar y tienda del Hostal La Bombonera.";
    }
    const lines = cartItems.map(
      (i) =>
        `• ${i.quantity}x ${i.product.name} (${formatMoney((i.product.priceCents * i.quantity) / 100)})`
    );
    return `Hola, quisiera pedir del Bar y tienda:\n${lines.join("\n")}\nTotal referencial: ${formatMoney(totalCents / 100)}${resCode ? `\nReserva: ${resCode}` : ""}`;
  }, [cartItems, totalCents, resCode]);

  const waUrl = buildPublicWhatsAppUrl(waOrderText, whatsappNumber);

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        {/* Filtros por categoría */}
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="Categorías de Bar y tienda"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCat === "all"}
            onClick={() => setSelectedCat("all")}
            className={`min-h-[44px] rounded-full px-4 py-2 text-xs font-semibold transition ${
              selectedCat === "all"
                ? "bg-brand-action text-white"
                : "border border-border-subtle bg-white text-brand-deep hover:bg-surface"
            }`}
          >
            Todos ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selectedCat === cat.slug}
              onClick={() => setSelectedCat(cat.slug)}
              className={`min-h-[44px] rounded-full px-4 py-2 text-xs font-semibold transition ${
                selectedCat === cat.slug
                  ? "bg-brand-action text-white"
                  : "border border-border-subtle bg-white text-brand-deep hover:bg-surface"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Ley N.° 28681 en sección Bar */}
        {showBarNotice ? (
          <div
            role="note"
            className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950"
          >
            <p className="flex items-center gap-2 font-bold">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
              Advertencias sanitarias — Ley N.° 28681 (Sección Bar)
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 font-semibold">
              {ALCOHOL_WARNINGS.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* Catálogo de productos */}
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((product) => {
            const outOfStock = product.stock <= 0;
            const inCart = cart[product.id] ?? 0;
            const namePick = pickLocalizedField(
              product.name,
              product.nameEn,
              locale
            );
            const descPick = pickLocalizedField(
              product.description,
              product.descriptionEn,
              locale
            );
            const spanishOnly = namePick.spanishOnly || descPick.spanishOnly;

            return (
              <article
                key={product.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-xs"
              >
                <ReferentialPhoto
                  src={product.photo}
                  alt={namePick.text}
                  className="h-40 w-full"
                />

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-brand-deep">
                        {product.categoryName}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {spanishOnly ? (
                          <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-brand-deep">
                            Available in Spanish only
                          </span>
                        ) : null}
                        {outOfStock ? (
                          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-800">
                            {isEn ? "Out of stock" : "Agotado"}
                          </span>
                        ) : (
                          <span className="text-[11px] text-text-secondary">
                            Stock: {product.stock}
                          </span>
                        )}
                      </div>
                    </div>

                    <h2 className="mt-2 text-base font-bold text-brand-deep">
                      {namePick.text}
                    </h2>
                    <p className="mt-1 text-xs text-text-secondary">
                      {descPick.text}
                    </p>

                    {product.isAlcohol ? (
                      <div className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50 p-2 text-[10px] font-bold leading-snug text-amber-950">
                        {ALCOHOL_WARNINGS.join(" · ")}
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
                    <div>
                      <p className="text-lg font-bold text-brand-action">
                        {formatMoney(product.priceCents / 100)}
                      </p>
                      {product.isReferentialPrice ? (
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-text-secondary">
                          precio referencial
                        </span>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      disabled={outOfStock || inCart >= product.stock}
                      onClick={() => addItem(product)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-brand-action px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-action-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Plus className="h-4 w-4" />
                      {outOfStock
                        ? "Agotado"
                        : inCart > 0
                          ? `En carrito (${inCart})`
                          : "Agregar"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Carrito: Pedir a mi habitación o por WhatsApp */}
      <aside className="lg:col-span-4">
        <div className="sticky top-24 rounded-2xl border border-border-subtle bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-brand-deep">
              <ShoppingBag className="h-5 w-5 text-brand-action" />
              Pedir a mi habitación
            </h2>
            <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-bold text-brand-deep">
              {cartItems.reduce((s, i) => s + i.quantity, 0)} ítem(s)
            </span>
          </div>

          {cartItems.length === 0 ? (
            <p className="rounded-xl bg-surface p-4 text-xs text-text-secondary">
              Agrega bebidas, snacks o artículos de aseo para cargarlos a tu
              habitación (reservas En casa) o pedirlos por WhatsApp.
            </p>
          ) : (
            <ul className="divide-y divide-border-subtle text-xs">
              {cartItems.map(({ product, quantity }) => (
                <li
                  key={product.id}
                  className="flex items-center justify-between gap-2 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-brand-deep">
                      {product.name}
                    </p>
                    <p className="text-text-secondary">
                      {formatMoney((product.priceCents * quantity) / 100)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Quitar uno de ${product.name}`}
                      onClick={() =>
                        updateQty(product.id, quantity - 1, product.stock)
                      }
                      className="flex h-8 w-8 items-center justify-center rounded border border-border-subtle text-brand-deep hover:bg-surface"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center font-bold">{quantity}</span>
                    <button
                      type="button"
                      aria-label={`Agregar uno más de ${product.name}`}
                      onClick={() =>
                        updateQty(product.id, quantity + 1, product.stock)
                      }
                      className="flex h-8 w-8 items-center justify-center rounded border border-border-subtle text-brand-deep hover:bg-surface"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Eliminar ${product.name}`}
                      onClick={() => updateQty(product.id, 0, product.stock)}
                      className="flex h-8 w-8 items-center justify-center rounded text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center justify-between border-t border-border-subtle pt-3 text-sm font-bold text-brand-deep">
            <span>Total estimado</span>
            <span className="text-brand-action">
              {formatMoney(totalCents / 100)}
            </span>
          </div>

          {feedback ? (
            <div
              role="status"
              className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium ${
                feedback.ok
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {feedback.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              ) : null}
              <span>{feedback.message}</span>
            </div>
          ) : null}

          <form onSubmit={handleRoomOrder} className="space-y-3">
            <div>
              <label
                htmlFor="store-res-code"
                className="mb-1 block text-xs font-semibold text-text-secondary"
              >
                Código de reserva (En casa) *
              </label>
              <input
                id="store-res-code"
                type="text"
                required
                value={resCode}
                onChange={(e) => setResCode(e.target.value)}
                placeholder="LB-7K3Q9M2P"
                className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 font-mono text-xs uppercase outline-none focus:border-brand-action"
              />
            </div>

            <div>
              <label
                htmlFor="store-phone-last4"
                className="mb-1 block text-xs font-semibold text-text-secondary"
              >
                Últimos 4 dígitos de tu celular *
              </label>
              <input
                id="store-phone-last4"
                type="text"
                inputMode="numeric"
                pattern="\d{4}"
                maxLength={4}
                required
                value={phoneLast4}
                onChange={(e) => setPhoneLast4(e.target.value)}
                placeholder="9277"
                className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-center font-mono text-sm tracking-widest outline-none focus:border-brand-action"
              />
            </div>

            <div>
              <label
                htmlFor="store-notes"
                className="mb-1 block text-xs font-semibold text-text-secondary"
              >
                Observación (opcional)
              </label>
              <input
                id="store-notes"
                type="text"
                maxLength={200}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej. Bebidas bien heladas"
                className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-xs outline-none focus:border-brand-action"
              />
            </div>

            <button
              type="submit"
              disabled={isPending || cartItems.length === 0}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-50"
            >
              {isPending ? "Enviando..." : "Cargar a mi habitación"}
            </button>
          </form>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackGaEvent("generate_lead", { source: "bar_y_tienda_whatsapp" })
            }
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#1A7F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14653b]"
          >
            <MessageCircle className="h-4 w-4" />
            Pedir por WhatsApp
          </a>
        </div>
      </aside>
    </div>
  );
}

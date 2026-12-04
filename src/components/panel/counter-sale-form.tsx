"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, ShoppingCart, Trash2 } from "lucide-react";
import type { PaymentMethod } from "@/db/schema";
import { formatMoney } from "@/lib/money";
import { createCounterSaleAction } from "@/app/panel/caja/actions";

export interface CounterProductOption {
  id: string;
  name: string;
  priceCents: number;
  stock: number;
}

export interface InHouseRoomOption {
  reservationId: string;
  code: string;
  roomNumber: string;
  guestName: string;
}

export function CounterSaleForm({
  products,
  inHouseRooms,
}: {
  products: CounterProductOption[];
  inHouseRooms: InHouseRoomOption[];
}) {
  const [selectedProdId, setSelectedProdId] = useState(products[0]?.id ?? "");
  const [qty, setQty] = useState(1);
  const [cart, setCart] = useState<Array<{ productId: string; quantity: number }>>([]);
  const [mode, setMode] = useState<"mostrador_pago" | "cargar_habitacion">("mostrador_pago");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("efectivo");
  const [reservationId, setReservationId] = useState(
    inHouseRooms[0]?.reservationId ?? ""
  );
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const prodMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const totalCents = useMemo(
    () =>
      cart.reduce((sum, item) => {
        const p = prodMap.get(item.productId);
        return sum + (p ? p.priceCents * item.quantity : 0);
      }, 0),
    [cart, prodMap]
  );

  function addToCart() {
    const p = prodMap.get(selectedProdId);
    if (!p || p.stock <= 0 || qty <= 0) return;
    setFeedback(null);
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === p.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === p.id
            ? { ...i, quantity: Math.min(i.quantity + qty, p.stock) }
            : i
        );
      }
      return [...prev, { productId: p.id, quantity: Math.min(qty, p.stock) }];
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createCounterSaleAction({
        mode,
        paymentMethod,
        reservationId: mode === "cargar_habitacion" ? reservationId : undefined,
        items: cart,
      });
      if (res.ok) {
        setCart([]);
      }
      if (res.message) {
        setFeedback({ ok: res.ok, message: res.message });
      }
    });
  }

  return (
    <section className="rounded-2xl border border-border-subtle bg-white p-5 shadow-xs print:hidden">
      <h2 className="flex items-center gap-2 text-base font-bold text-brand-deep">
        <ShoppingCart className="h-5 w-5 text-brand-action" />
        Venta de mostrador (Bar y tienda)
      </h2>

      {feedback ? (
        <div
          role="status"
          className={`mt-3 rounded-lg border px-3 py-2 text-xs font-medium ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-end gap-2">
        <div className="min-w-[220px] flex-1">
          <label className="mb-1 block text-xs font-semibold text-text-secondary">
            Producto disponible
          </label>
          <select
            value={selectedProdId}
            onChange={(e) => setSelectedProdId(e.target.value)}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-xs"
          >
            {products
              .filter((p) => p.stock > 0)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {formatMoney(p.priceCents / 100)} (stock: {p.stock})
                </option>
              ))}
          </select>
        </div>

        <div className="w-20">
          <label className="mb-1 block text-xs font-semibold text-text-secondary">
            Cant.
          </label>
          <input
            type="number"
            min={1}
            value={qty}
            onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle px-2 text-center text-xs"
          />
        </div>

        <button
          type="button"
          onClick={addToCart}
          className="inline-flex min-h-[42px] items-center gap-1 rounded-lg border border-brand-action px-3 py-2 text-xs font-semibold text-brand-action hover:bg-surface"
        >
          <Plus className="h-4 w-4" />
          Agregar
        </button>
      </div>

      {cart.length > 0 ? (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3 border-t border-border-subtle pt-4">
          <ul className="space-y-1.5 text-xs">
            {cart.map((item) => {
              const p = prodMap.get(item.productId);
              if (!p) return null;
              return (
                <li
                  key={item.productId}
                  className="flex items-center justify-between gap-2"
                >
                  <span>
                    {item.quantity}x {p.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">
                      {formatMoney((p.priceCents * item.quantity) / 100)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCart((prev) =>
                          prev.filter((i) => i.productId !== item.productId)
                        )
                      }
                      className="text-red-700 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5 font-medium">
                <input
                  type="radio"
                  name="saleMode"
                  checked={mode === "mostrador_pago"}
                  onChange={() => setMode("mostrador_pago")}
                />
                Pago al paso
              </label>
              <label className="inline-flex items-center gap-1.5 font-medium">
                <input
                  type="radio"
                  name="saleMode"
                  checked={mode === "cargar_habitacion"}
                  onChange={() => setMode("cargar_habitacion")}
                />
                Cargar a habitación
              </label>

              {mode === "mostrador_pago" ? (
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as PaymentMethod)
                  }
                  className="min-h-[38px] rounded-lg border border-border-subtle bg-white px-2 text-xs"
                >
                  <option value="efectivo">Efectivo</option>
                  <option value="yape">Yape</option>
                  <option value="plin">Plin</option>
                  <option value="tarjeta">Tarjeta</option>
                  <option value="transferencia">Transferencia</option>
                </select>
              ) : (
                <select
                  value={reservationId}
                  onChange={(e) => setReservationId(e.target.value)}
                  className="min-h-[38px] rounded-lg border border-border-subtle bg-white px-2 text-xs"
                >
                  {inHouseRooms.length === 0 ? (
                    <option value="">Sin habitaciones En casa</option>
                  ) : (
                    inHouseRooms.map((r) => (
                      <option key={r.reservationId} value={r.reservationId}>
                        Hab. {r.roomNumber} · {r.guestName} ({r.code})
                      </option>
                    ))
                  )}
                </select>
              )}
            </div>

            <button
              type="submit"
              disabled={
                isPending ||
                (mode === "cargar_habitacion" && !reservationId)
              }
              className="min-h-[42px] rounded-lg bg-brand-action px-4 py-2 text-xs font-semibold text-white hover:bg-brand-action-hover disabled:opacity-50"
            >
              {isPending
                ? "Registrando..."
                : `Registrar ${formatMoney(totalCents / 100)}`}
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}

"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import type { OrderStatus } from "@/db/schema";
import { formatMoney } from "@/lib/money";
import { updateOrderStatusAction } from "@/app/panel/pedidos/actions";

interface PanelOrderItem {
  id: string;
  productName: string;
  quantity: number;
  subtotalCents: number;
}

export interface PanelOrderRow {
  id: string;
  code: string;
  channel: string;
  status: OrderStatus;
  paymentMethod: string | null;
  chargedToRoom: boolean;
  totalCents: number;
  notes: string | null;
  createdAt: string;
  reservationCode: string | null;
  items: PanelOrderItem[];
}

const STATUS_BADGE: Record<OrderStatus, string> = {
  pendiente: "bg-amber-100 text-amber-900",
  preparando: "bg-sky-100 text-sky-900",
  entregado: "bg-emerald-100 text-emerald-900",
  cancelado: "bg-red-100 text-red-900",
};

export function OrdersBoard({ initialOrders }: { initialOrders: PanelOrderRow[] }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const id = window.setInterval(() => {
      router.refresh();
    }, 15000);
    return () => window.clearInterval(id);
  }, [router]);

  function changeStatus(orderId: string, nextStatus: OrderStatus) {
    startTransition(async () => {
      const res = await updateOrderStatusAction(orderId, nextStatus);
      setFeedback(res.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border-subtle bg-white px-5 py-3 shadow-xs">
        <p className="text-xs text-text-secondary">
          Actualización automática cada 15 segundos · {initialOrders.length}{" "}
          pedido(s) recientes
        </p>
        <button
          type="button"
          onClick={() => router.refresh()}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-semibold text-brand-deep hover:bg-surface"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Actualizar ahora
        </button>
      </div>

      {feedback ? (
        <div
          role="status"
          className="rounded-lg border border-border-subtle bg-surface px-4 py-2.5 text-xs font-medium text-brand-deep"
        >
          {feedback}
        </div>
      ) : null}

      {initialOrders.length === 0 ? (
        <div className="rounded-2xl border border-border-subtle bg-white p-8 text-center text-sm text-text-secondary">
          Aún no hay pedidos registrados.
        </div>
      ) : (
        <div className="space-y-3">
          {initialOrders.map((order) => (
            <article
              key={order.id}
              className="rounded-2xl border border-border-subtle bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-brand-deep">
                      {order.code}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[order.status]}`}
                    >
                      {order.status}
                    </span>
                    <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-text-secondary">
                      Canal: {order.channel}
                    </span>
                    {order.chargedToRoom && order.reservationCode ? (
                      <span className="rounded-full bg-brand-light/30 px-2.5 py-0.5 text-[11px] font-semibold text-brand-deep">
                        Cargo a reserva {order.reservationCode}
                      </span>
                    ) : order.paymentMethod ? (
                      <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-brand-deep">
                        Pagado: {order.paymentMethod}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-[11px] text-text-secondary">
                    {new Date(order.createdAt).toLocaleString("es-PE", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {order.notes ? ` · Nota: ${order.notes}` : ""}
                  </p>
                </div>

                <p className="text-lg font-bold text-brand-action">
                  {formatMoney(order.totalCents / 100)}
                </p>
              </div>

              <ul className="mt-3 space-y-1 border-t border-border-subtle pt-3 text-xs text-text-primary">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between">
                    <span>
                      {item.quantity}x {item.productName}
                    </span>
                    <span className="font-semibold">
                      {formatMoney(item.subtotalCents / 100)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap gap-2">
                {(["pendiente", "preparando", "entregado", "cancelado"] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={isPending || order.status === st}
                      onClick={() => changeStatus(order.id, st)}
                      className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition ${
                        order.status === st
                          ? "bg-brand-action text-white"
                          : "border border-border-subtle bg-white text-brand-deep hover:bg-surface"
                      }`}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

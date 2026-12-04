import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getOrdersForPanel } from "@/lib/store";
import { OrdersBoard } from "@/components/panel/orders-board";

async function PedidosPanelContent() {
  await requireRole(["propietario", "recepcion"]);
  const orderRows = await getOrdersForPanel();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-deep">
          Pedidos de Bar y Tienda
        </h1>
        <p className="text-sm text-text-secondary">
          Monitorea en tiempo real los pedidos a habitación y ventas de
          mostrador.
        </p>
      </div>

      <OrdersBoard initialOrders={orderRows} />
    </div>
  );
}

export default function PanelPedidosPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando pedidos...
        </div>
      }
    >
      <PedidosPanelContent />
    </Suspense>
  );
}

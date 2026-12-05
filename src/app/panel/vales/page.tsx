import { Suspense } from "react";
import { desc, eq } from "drizzle-orm";
import { FileDown, Gift } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { giftVouchers, roomTypes } from "@/db/schema";
import { formatMoney, toNumber } from "@/lib/money";
import { updateVoucherStatusAction } from "@/app/panel/vales/actions";

async function ValesContent() {
  const session = await requireRole(["propietario", "recepcion", "marketing"]);
  const canVerify =
    session.role === "propietario" || session.role === "recepcion";

  let list: Array<{
    id: string;
    code: string;
    purchaserName: string;
    purchaserPhone: string;
    recipientName: string;
    roomTypeName: string;
    nights: number;
    amount: number;
    status: string;
    expiresAt: string;
    payerName: string | null;
  }> = [];

  if (process.env.DATABASE_URL) {
    try {
      const rows = await db
        .select({
          id: giftVouchers.id,
          code: giftVouchers.code,
          purchaserName: giftVouchers.purchaserName,
          purchaserPhone: giftVouchers.purchaserPhone,
          recipientName: giftVouchers.recipientName,
          nights: giftVouchers.nights,
          amount: giftVouchers.amount,
          status: giftVouchers.status,
          expiresAt: giftVouchers.expiresAt,
          payerName: giftVouchers.payerName,
          roomTypeName: roomTypes.name,
        })
        .from(giftVouchers)
        .innerJoin(roomTypes, eq(giftVouchers.roomTypeId, roomTypes.id))
        .orderBy(desc(giftVouchers.createdAt));

      list = rows.map((r) => ({
        ...r,
        amount: toNumber(r.amount),
      }));
    } catch {
      list = [];
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-brand-deep">
          <Gift className="h-6 w-6 text-brand-action" />
          Vales de Regalo (“Regala una noche”)
        </h1>
        <p className="text-sm text-text-secondary">
          Verifica la captura de pago para activar los vales pendientes y
          descargar su PDF.
        </p>
      </div>

      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        {list.length === 0 ? (
          <p className="text-sm text-text-secondary">
            Aún no hay vales registrados.
          </p>
        ) : (
          <div className="divide-y divide-border-subtle text-xs">
            {list.map((v) => (
              <div
                key={v.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5"
              >
                <div>
                  <p className="font-mono text-sm font-bold text-brand-deep">
                    {v.code}{" "}
                    <span className="ml-2 rounded-full bg-surface px-2 py-0.5 font-sans text-[10px]">
                      {v.status}
                    </span>
                  </p>
                  <p className="text-text-primary">
                    Para: <strong>{v.recipientName}</strong> · Comprador:{" "}
                    {v.purchaserName} ({v.purchaserPhone}) · Pagador:{" "}
                    {v.payerName ?? "—"}
                  </p>
                  <p className="text-text-secondary">
                    {v.nights} noche(s) {v.roomTypeName} ·{" "}
                    <strong>{formatMoney(v.amount)}</strong> · Vence:{" "}
                    {v.expiresAt}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`/api/vouchers/${v.id}/pdf`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-border-subtle px-3 py-1.5 font-semibold text-brand-action hover:bg-surface"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    PDF
                  </a>
                  {canVerify && v.status === "pendiente_pago" ? (
                    <>
                      <form action={updateVoucherStatusAction}>
                        <input type="hidden" name="id" value={v.id} />
                        <input type="hidden" name="status" value="activo" />
                        <button
                          type="submit"
                          className="rounded-lg bg-brand-action px-3 py-1.5 font-semibold text-white hover:bg-brand-action-hover"
                        >
                          Activar vale
                        </button>
                      </form>
                      <form action={updateVoucherStatusAction}>
                        <input type="hidden" name="id" value={v.id} />
                        <input type="hidden" name="status" value="anulado" />
                        <button
                          type="submit"
                          className="rounded-lg border border-red-200 px-3 py-1.5 font-semibold text-red-700"
                        >
                          Anular
                        </button>
                      </form>
                    </>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function PanelValesPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando vales...
        </div>
      }
    >
      <ValesContent />
    </Suspense>
  );
}

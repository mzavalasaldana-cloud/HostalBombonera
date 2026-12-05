import { Suspense } from "react";
import type { Metadata } from "next";
import { PublicShell } from "@/components/public/public-shell";
import { GiftVoucherForm } from "@/components/public/gift-voucher-form";
import { db } from "@/lib/db";
import { roomTypes } from "@/db/schema";
import { getCurrentLocale } from "@/lib/i18n-helpers";
import { toNumber } from "@/lib/money";

export const metadata: Metadata = {
  title: "Regala una noche | Hostal La Bombonera",
  description:
    "Regala una estadía en Chepén con código único, QR descargable y canje directo en línea.",
};

async function RegalaBody() {
  const locale = await getCurrentLocale();
  const isEn = locale === "en";

  let rts: Array<{ id: string; name: string; basePrice: number }> = [];
  if (process.env.DATABASE_URL) {
    try {
      const rows = await db.select().from(roomTypes);
      rts = rows.map((r) => ({
        id: r.id,
        name: r.name,
        basePrice: toNumber(r.basePrice),
      }));
    } catch {
      rts = [];
    }
  }

  const conditionsText = isEn
    ? "Valid for 180 days from purchase. Non-refundable for cash. Subject to room availability on selected dates."
    : "Válido por 180 días desde su emisión. No reembolsable en efectivo. Sujeto a disponibilidad en las fechas elegidas.";

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-10">
      <div>
        <h1 className="text-3xl font-bold text-brand-deep">
          {isEn ? "Gift a Night in Chepén" : "Regala una noche en Chepén"}
        </h1>
        <p className="mt-2 text-sm text-text-secondary">
          {isEn
            ? "Purchase a digital gift voucher with a unique code and downloadable PDF + QR."
            : "Adquiere un vale digital con código único y PDF descargable con QR para canjear en línea."}
        </p>
      </div>

      <GiftVoucherForm roomTypes={rts} conditionsText={conditionsText} />
    </div>
  );
}

export default function RegalaUnaNochePage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-10" />}>
        <RegalaBody />
      </Suspense>
    </PublicShell>
  );
}

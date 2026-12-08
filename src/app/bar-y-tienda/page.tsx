import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Clock, Store } from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { StoreCatalog } from "@/components/public/store-catalog";
import { getPublicSiteUrl } from "@/lib/public-constants";
import { getPublicHostelData } from "@/lib/public-data";
import { getPublicStoreData } from "@/lib/store";
import { isPlaceholderProductPhoto } from "@/lib/product-photos";

export const metadata: Metadata = {
  title: "Bar y tienda | Hostal La Bombonera",
  description:
    "Bebidas, snacks y artículos de aseo disponibles en recepción o con cargo a tu habitación en el Hostal La Bombonera (Chepén).",
  openGraph: {
    title: "Bar y tienda | Hostal La Bombonera",
    description:
      "Pide bebidas, snacks y artículos de aseo a tu habitación o por WhatsApp.",
    images: ["/fotos/hero-hostal.jpg"],
  },
};

async function BarYTiendaContent({
  searchParams,
}: {
  searchParams?: Promise<{ hab?: string }>;
}) {
  const sp = searchParams ? await searchParams : {};
  const rawHab = (sp.hab ?? "").trim().replace(/[^a-zA-Z0-9-]/g, "").slice(0, 10);

  const [{ categories, products, schedule }, hostelData, t] = await Promise.all([
    getPublicStoreData(),
    getPublicHostelData(),
    getTranslations("store"),
  ]);

  const siteUrl = getPublicSiteUrl();
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: products.slice(0, 15).map((p, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      item: {
        "@type": "Product",
        name: p.name,
        description: p.description,
        ...(!isPlaceholderProductPhoto(p.photo)
          ? { image: `${siteUrl}${p.photo.split("?")[0]}` }
          : {}),
        offers: {
          "@type": "Offer",
          priceCurrency: "PEN",
          price: (p.priceCents / 100).toFixed(2),
          availability:
            p.stock > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
        },
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-brand-deep">
              <Store className="h-3.5 w-3.5 text-brand-action" />
              {t("badge")}
            </span>
            <h1 className="mt-3 text-3xl font-bold text-brand-deep">
              {t("title")}
            </h1>
            <p className="mt-2 text-sm text-text-secondary">
              {t("subtitle")}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-xs font-semibold text-brand-deep">
            <Clock className="h-4 w-4 text-brand-action" />
            {schedule.enabled
              ? t("scheduleOpen", {
                  open: schedule.openTime,
                  close: schedule.closeTime,
                })
              : t("scheduleFallback")}
          </div>
        </div>

        <StoreCatalog
          categories={categories}
          products={products}
          whatsappNumber={hostelData.info.whatsappNumber}
          initialRoomNumber={rawHab || undefined}
        />
      </section>
    </>
  );
}

export default function BarYTiendaPage({
  searchParams,
}: {
  searchParams: Promise<{ hab?: string }>;
}) {
  return (
    <PublicShell>
      <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-10" />}>
        <BarYTiendaContent searchParams={searchParams} />
      </Suspense>
    </PublicShell>
  );
}

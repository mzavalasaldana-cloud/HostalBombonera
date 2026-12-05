import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/public/public-shell";
import { getPublicHostelData } from "@/lib/public-data";
import { getCurrentLocale } from "@/lib/i18n-helpers";

export const metadata: Metadata = {
  title: "Preguntas frecuentes | Hostal La Bombonera",
  description:
    "Resuelve dudas sobre check-in, check-out, cochera gratis, pagos Yape/Plin y cancelaciones en Hostal La Bombonera.",
};

async function FaqContent() {
  const [{ faq }, locale] = await Promise.all([
    getPublicHostelData(),
    getCurrentLocale(),
  ]);
  const isEn = locale === "en";

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-3xl font-bold text-brand-deep">
          {isEn ? "Frequently Asked Questions" : "Preguntas frecuentes"}
        </h1>
        <p className="mt-2 text-sm text-text-primary">
          {isEn
            ? "Helpful information about your stay and bookings in Chepén."
            : "Información útil sobre tu estancia y reservas en Chepén."}
        </p>

        <div className="mt-6 space-y-3">
          {faq.map((item) => (
            <details
              key={item.question}
              open
              className="rounded-xl border border-border-subtle bg-white p-5"
            >
              <summary className="cursor-pointer text-base font-bold text-brand-action">
                {item.question}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-text-primary">
                {item.answer}
              </p>
            </details>
          ))}
        </div>

        <div className="mt-8 rounded-2xl border border-border-subtle bg-white p-6 text-center">
          <p className="text-sm font-medium text-text-primary">
            {isEn
              ? "Ready to book your room in downtown Chepén?"
              : "¿Listo para reservar tu habitación en el centro de Chepén?"}
          </p>
          <Link
            href="/reservar"
            className="mt-3 inline-flex min-h-[44px] items-center rounded-lg bg-brand-action px-5 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
          >
            {isEn ? "Check availability" : "Consultar disponibilidad"}
          </Link>
        </div>
      </div>
    </>
  );
}

export default function FaqPage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-10" />}>
        <FaqContent />
      </Suspense>
    </PublicShell>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/public/public-shell";
import { getPublicHostelData } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Preguntas frecuentes | Hostal La Bombonera",
  description:
    "Resuelve dudas sobre check-in, check-out, cochera gratis, pagos Yape/Plin y cancelaciones en Hostal La Bombonera.",
};

export default async function FaqPage() {
  const { faq } = await getPublicHostelData();

  return (
    <PublicShell>
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-3xl font-bold text-[#6B1E2E]">
          Preguntas frecuentes
        </h1>
        <p className="mt-2 text-sm text-[#4B363A]">
          Información útil sobre tu estancia y reservas en Chepén.
        </p>

        <div className="mt-6 space-y-3">
          {faq.map((item) => (
            <details
              key={item.question}
              open
              className="rounded-xl border border-[#E6D9C7] bg-white p-5"
            >
              <summary className="cursor-pointer text-base font-bold text-[#6B1E2E]">
                {item.question}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-[#4B363A]">
                {item.answer}
              </p>
            </details>
          ))}
        </div>

        <div className="mt-8 rounded-2xl border border-[#E6D9C7] bg-white p-6 text-center">
          <p className="text-sm font-medium text-[#2A1B1E]">
            ¿Listo para reservar tu habitación en el centro de Chepén?
          </p>
          <Link
            href="/reservar"
            className="mt-3 inline-flex min-h-[44px] items-center rounded-lg bg-[#6B1E2E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#571724]"
          >
            Consultar disponibilidad
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}

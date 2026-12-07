import type { Metadata } from "next";
import { PublicShell } from "@/components/public/public-shell";
import { ComplaintForm } from "@/components/public/complaint-form";
import { ComplaintsTranslationNotice } from "@/components/public/legal-translation-notice";
import { getPublicHostelData } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Libro de Reclamaciones | Hostal La Bombonera",
  description:
    "Registra tu reclamo o queja en el Libro de Reclamaciones virtual del Hostal La Bombonera (Chepén) y obtén tu código de constancia.",
};

export default async function LibroReclamacionesPage() {
  const { info } = await getPublicHostelData();

  return (
    <PublicShell>
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
        <ComplaintsTranslationNotice />
        <div>
          <h1 className="text-3xl font-bold text-brand-deep">
            Libro de Reclamaciones Virtual
          </h1>
          <p className="mt-2 text-sm text-text-primary">
            {[
              info.legalName || info.name,
              info.ruc ? `RUC ${info.ruc}` : null,
              info.fiscalAddress || info.address || null,
            ]
              .filter(Boolean)
              .join(" · ")}
            . Conforme al Código de Protección y Defensa del Consumidor (Ley N.°
            29571).
          </p>
        </div>

        <ComplaintForm />
      </div>
    </PublicShell>
  );
}

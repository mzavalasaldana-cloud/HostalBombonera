import type { Metadata } from "next";
import { PublicShell } from "@/components/public/public-shell";
import { ComplaintForm } from "@/components/public/complaint-form";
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
        <div>
          <h1 className="text-3xl font-bold text-[#6B1E2E]">
            Libro de Reclamaciones Virtual
          </h1>
          <p className="mt-2 text-sm text-[#4B363A]">
            {info.name} · RUC {info.ruc} (dato de ejemplo) · {info.address}.
            Conforme al Código de Protección y Defensa del Consumidor (Ley N.°
            29571).
          </p>
        </div>

        <ComplaintForm />
      </div>
    </PublicShell>
  );
}

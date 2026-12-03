import Link from "next/link";
import { Construction, ArrowLeft } from "lucide-react";

export function UnderConstruction({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-[#E6D9C7] bg-white p-8 text-center shadow-sm">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#C9A227]/20 text-[#6B1E2E]">
        <Construction className="h-6 w-6" />
      </div>
      <h1 className="text-xl font-bold text-[#6B1E2E]">{title}</h1>
      <p className="mt-2 text-sm text-[#5A4448]">{description}</p>
      <p className="mt-4 inline-block rounded-full bg-[#FBF6EE] px-3 py-1 text-xs font-semibold text-[#6B1E2E] ring-1 ring-[#E6D9C7]">
        En construcción — Disponible en la siguiente etapa
      </p>
      <div className="mt-6">
        <Link
          href="/panel"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#6B1E2E] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#571724]"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a Hoy
        </Link>
      </div>
    </div>
  );
}

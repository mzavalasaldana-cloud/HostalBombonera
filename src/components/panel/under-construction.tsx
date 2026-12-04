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
    <div className="mx-auto max-w-2xl rounded-2xl border border-border-subtle bg-white p-8 text-center shadow-sm">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-light/20 text-brand-action">
        <Construction className="h-6 w-6" />
      </div>
      <h1 className="text-xl font-bold text-brand-deep">{title}</h1>
      <p className="mt-2 text-sm text-text-secondary">{description}</p>
      <p className="mt-4 inline-block rounded-full bg-surface px-3 py-1 text-xs font-semibold text-brand-deep ring-1 ring-border-subtle">
        En construcción — Disponible en la siguiente etapa
      </p>
      <div className="mt-6">
        <Link
          href="/panel"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-action-hover"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a Hoy
        </Link>
      </div>
    </div>
  );
}

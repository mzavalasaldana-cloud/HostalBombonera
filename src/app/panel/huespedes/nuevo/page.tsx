import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { GuestCreateForm } from "@/components/panel/guest-create-form";

export default function NuevoHuespedPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link
          href="/panel/huespedes"
          className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-brand-action hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Volver a huéspedes
        </Link>
        <h1 className="text-2xl font-bold text-brand-deep">Nuevo huésped</h1>
        <p className="text-sm text-text-secondary">
          Al ingresar el celular se verifica si ya existe en el sistema para
          evitar registros duplicados.
        </p>
      </div>

      <GuestCreateForm />
    </div>
  );
}

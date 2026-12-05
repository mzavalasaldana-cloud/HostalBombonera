import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Hotel } from "lucide-react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Iniciar sesión | Hostal La Bombonera",
  description: "Acceso al panel de recepción y gestión del Hostal La Bombonera.",
};

async function LoginCard({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const showDemoAccounts =
    process.env.NODE_ENV !== "production" || process.env.DEMO_MODE === "true";

  return (
    <>
      <LoginForm nextPath={params.next} />
      {showDemoAccounts ? (
        <div className="mt-6 rounded-lg border border-border-subtle bg-surface p-3.5 text-xs text-text-primary">
          <p className="font-semibold text-brand-action">
            Cuentas de demostración
          </p>
          <p className="mt-1">
            Propietario:{" "}
            <code className="rounded bg-white px-1 py-0.5">
              propietario@bombonera.test
            </code>{" "}
            /{" "}
            <code className="rounded bg-white px-1 py-0.5">
              Propietario123!
            </code>
          </p>
          <p className="mt-1">
            Recepción:{" "}
            <code className="rounded bg-white px-1 py-0.5">
              recepcion@bombonera.test
            </code>{" "}
            /{" "}
            <code className="rounded bg-white px-1 py-0.5">Recepcion123!</code>
          </p>
        </div>
      ) : null}
    </>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-lg">
        <div className="bg-brand-deep px-6 py-6 text-center text-white">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-light text-brand-deep">
            <Hotel className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">
            Hostal La Bombonera
          </h1>
          <p className="mt-1 text-xs text-surface/85">
            Panel de Recepción y Gestión — Chepén
          </p>
        </div>

        <div className="p-6 sm:p-8">
          <Suspense
            fallback={
              <div className="py-8 text-center text-sm text-brand-action/70">
                Cargando formulario...
              </div>
            }
          >
            <LoginCard searchParams={searchParams} />
          </Suspense>

          <div className="mt-5 space-y-2 text-center">
            <p className="text-xs text-text-secondary">
              ¿Eres huésped?{" "}
              <Link
                href="/mi-reserva"
                className="font-semibold text-brand-action underline-offset-4 hover:underline"
              >
                Consulta tu reserva
              </Link>
            </p>
            <Link
              href="/"
              className="inline-block text-xs font-medium text-brand-action underline-offset-4 hover:underline"
            >
              Volver a la web pública
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

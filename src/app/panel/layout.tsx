import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { PanelShell } from "@/components/panel/panel-shell";

async function AuthenticatedPanel({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();
  return <PanelShell session={session}>{children}</PanelShell>;
}

export default function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface text-sm text-brand-action">
          Cargando panel...
        </div>
      }
    >
      <AuthenticatedPanel>{children}</AuthenticatedPanel>
    </Suspense>
  );
}

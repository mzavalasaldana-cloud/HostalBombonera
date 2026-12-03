import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { formatDateTimeLima } from "@/lib/dates";
import { escapeCsvField, getBroadcastEligibleGuests } from "@/lib/guests";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";
import { CHANNEL_LABELS, SEGMENT_LABELS } from "@/lib/ui-labels";

export async function GET() {
  try {
    assertAuthorizedSession(await getSession(), ["propietario", "recepcion"]);
  } catch (err) {
    const status =
      err instanceof PermissionError && err.code === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json(
      { error: "No autorizado para exportar la lista de difusión." },
      { status }
    );
  }

  const rows = await getBroadcastEligibleGuests();

  const header = [
    "Nombre",
    "Apellido",
    "Celular",
    "Segmento",
    "CanalOrigen",
    "Frecuente",
    "Estancias",
    "FechaConsentimiento",
    "MedioConsentimiento",
  ].join(",");

  const lines = rows.map((row) =>
    [
      escapeCsvField(row.firstName),
      escapeCsvField(row.lastName),
      escapeCsvField(row.phone ?? ""),
      escapeCsvField(SEGMENT_LABELS[row.segment]),
      escapeCsvField(CHANNEL_LABELS[row.sourceChannel]),
      escapeCsvField(row.isFrequent ? "Sí" : "No"),
      escapeCsvField(row.staysCount),
      escapeCsvField(formatDateTimeLima(row.grantedAt)),
      escapeCsvField(row.medium),
    ].join(",")
  );

  // BOM UTF-8 para compatibilidad directa con Excel en Windows
  const csvBody = "\uFEFF" + [header, ...lines].join("\r\n");

  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition":
        'attachment; filename="lista-difusion-bombonera.csv"',
      "Cache-Control": "no-store",
    },
  });
}

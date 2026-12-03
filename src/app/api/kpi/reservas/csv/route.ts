import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { formatDateLima, parseLimaDateInput } from "@/lib/dates";
import { escapeCsvField } from "@/lib/guests";
import { getDefaultMonthRange, getReservationsForKpiCsv } from "@/lib/kpi";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";
import {
  CHANNEL_LABELS,
  RESERVATION_STATUS_LABELS,
} from "@/lib/ui-labels";

export async function GET(request: NextRequest) {
  try {
    assertAuthorizedSession(await getSession(), ["propietario"]);
  } catch (err) {
    const status =
      err instanceof PermissionError && err.code === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json(
      { error: "Solo el propietario puede exportar el reporte KPI." },
      { status }
    );
  }

  const defaults = getDefaultMonthRange();
  const fromParam = request.nextUrl.searchParams.get("from");
  const toParam = request.nextUrl.searchParams.get("to");

  const from = (fromParam ? parseLimaDateInput(fromParam) : null) ?? defaults.from;
  const to = (toParam ? parseLimaDateInput(toParam) : null) ?? defaults.to;
  const safeTo = to >= from ? to : from;

  const rows = await getReservationsForKpiCsv({ from, to: safeTo });

  const header = [
    "Codigo",
    "Huesped",
    "Ingreso",
    "Salida",
    "Noches",
    "Estado",
    "Canal",
    "UTM_Source",
    "UTM_Medium",
    "UTM_Campaign",
    "Total_Soles",
    "Pagado_Soles",
  ].join(",");

  const lines = rows.map((r) =>
    [
      escapeCsvField(r.code),
      escapeCsvField(`${r.firstName} ${r.lastName}`),
      escapeCsvField(formatDateLima(r.checkIn)),
      escapeCsvField(formatDateLima(r.checkOut)),
      escapeCsvField(r.nights),
      escapeCsvField(RESERVATION_STATUS_LABELS[r.status]),
      escapeCsvField(CHANNEL_LABELS[r.channel]),
      escapeCsvField(r.utmSource ?? ""),
      escapeCsvField(r.utmMedium ?? ""),
      escapeCsvField(r.utmCampaign ?? ""),
      escapeCsvField(r.total),
      escapeCsvField(r.paid),
    ].join(",")
  );

  const csvBody = "\uFEFF" + [header, ...lines].join("\r\n");

  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="kpi-reservas-${from}-a-${safeTo}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

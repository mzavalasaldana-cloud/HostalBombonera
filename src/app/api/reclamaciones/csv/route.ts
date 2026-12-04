import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getComplaintsForPanel } from "@/lib/complaints";

function csvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "").replace(/\r?\n/g, " ");
  if (str.includes(",") || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET() {
  const session = await getSession();
  if (!session || (session.role !== "propietario" && session.role !== "recepcion")) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const rows = await getComplaintsForPanel();
  const headers = [
    "Hoja",
    "Tipo",
    "FechaRegistro",
    "Estado",
    "FechaLimite",
    "DiasHabilesRestantes",
    "Consumidor",
    "DocTipo",
    "DocNumero",
    "Telefono",
    "Correo",
    "DetalleServicio",
    "Descripcion",
    "Pedido",
    "MedioRespuesta",
    "FechaRespuesta",
    "Respuesta",
  ];

  const lines = [
    headers.join(","),
    ...rows.map((r) =>
      [
        r.code,
        r.type,
        r.createdDateLima,
        r.status,
        r.dueDateISO,
        r.remainingBusinessDays,
        r.consumerName,
        r.docType,
        r.docNumber,
        r.phone,
        r.email ?? "",
        r.serviceDetail,
        r.description,
        r.request,
        r.responseMedium ?? "",
        r.respondedAt ?? "",
        r.responseText ?? "",
      ]
        .map(csvCell)
        .join(",")
    ),
  ];

  return new NextResponse("\uFEFF" + lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="libro-reclamaciones.csv"',
    },
  });
}

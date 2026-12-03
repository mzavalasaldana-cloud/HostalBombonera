"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { complaints } from "@/db/schema";
import { formatDateTimeLima, parseLimaDateInput } from "@/lib/dates";
import { validateDocumentNumber } from "@/lib/reservations";

const complaintSchema = z.object({
  type: z.enum(["reclamo", "queja"]),
  consumerName: z
    .string()
    .trim()
    .min(3, "Ingresa tu nombre completo."),
  docType: z.enum(["DNI", "CE", "PAS"]),
  docNumber: z.string().trim().min(6, "Ingresa tu número de documento."),
  phone: z.string().trim().min(7, "Ingresa un teléfono de contacto."),
  email: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      "El correo no es válido."
    )
    .transform((v) => (v && v.length > 0 ? v : null)),
  address: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  incidentDate: z.string().min(1, "Indica la fecha del incidente."),
  serviceDetail: z
    .string()
    .trim()
    .min(5, "Detalla el servicio o habitación contratada."),
  description: z
    .string()
    .trim()
    .min(10, "Describe brevemente lo ocurrido (mínimo 10 caracteres)."),
  request: z
    .string()
    .trim()
    .min(5, "Indica el pedido o solución esperada."),
});

export interface ComplaintActionState {
  ok: boolean;
  error: string | null;
  receipt?: {
    code: string;
    registeredAt: string;
    consumerName: string;
    type: "reclamo" | "queja";
  };
}

function generateComplaintCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 5; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `LR-2026-${suffix}`;
}

export async function submitComplaintAction(
  _prev: ComplaintActionState,
  formData: FormData
): Promise<ComplaintActionState> {
  const parsed = complaintSchema.safeParse({
    type: formData.get("type"),
    consumerName: formData.get("consumerName"),
    docType: formData.get("docType"),
    docNumber: formData.get("docNumber"),
    phone: formData.get("phone"),
    email: formData.get("email") ?? undefined,
    address: formData.get("address") ?? undefined,
    incidentDate: formData.get("incidentDate"),
    serviceDetail: formData.get("serviceDetail"),
    description: formData.get("description"),
    request: formData.get("request"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Revisa los datos ingresados.",
    };
  }

  if (!validateDocumentNumber(parsed.data.docType, parsed.data.docNumber)) {
    return {
      ok: false,
      error:
        parsed.data.docType === "DNI"
          ? "El DNI debe tener 8 dígitos."
          : "El documento debe tener entre 6 y 15 caracteres.",
    };
  }

  const incidentIso = parseLimaDateInput(parsed.data.incidentDate);
  if (!incidentIso) {
    return { ok: false, error: "La fecha del incidente no es válida." };
  }

  try {
    const code = generateComplaintCode();
    const [created] = await db
      .insert(complaints)
      .values({
        code,
        type: parsed.data.type,
        consumerName: parsed.data.consumerName,
        docType: parsed.data.docType,
        docNumber: parsed.data.docNumber.toUpperCase(),
        phone: parsed.data.phone,
        email: parsed.data.email,
        address: parsed.data.address,
        incidentDate: incidentIso,
        serviceDetail: parsed.data.serviceDetail,
        description: parsed.data.description,
        request: parsed.data.request,
      })
      .returning();

    return {
      ok: true,
      error: null,
      receipt: {
        code: created.code,
        registeredAt: formatDateTimeLima(created.createdAt),
        consumerName: created.consumerName,
        type: created.type,
      },
    };
  } catch (err) {
    console.error("Error al guardar reclamo:", err);
    return {
      ok: false,
      error: "No se pudo registrar el reclamo en este momento. Intenta nuevamente.",
    };
  }
}

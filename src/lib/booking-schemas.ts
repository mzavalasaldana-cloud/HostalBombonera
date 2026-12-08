import { z } from "zod";

export const paymentStepSchema = z
  .object({
    code: z.string().trim().min(3, "Código de reserva inválido."),
    mode: z.enum(["yape_plin", "recepcion"]),
    payMethod: z.enum(["yape", "plin", "transferencia"]).default("yape"),
    declaredAmount: z.coerce
      .number()
      .min(0, "El monto declarado no puede ser negativo.")
      .optional()
      .default(0),
    payerName: z.string().trim().optional(),
    paymentTime: z.string().trim().optional(),
    phoneLast4: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v && v.length > 0 ? v : undefined)),
    operationRef: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v && v.length > 0 ? v : null)),
    arrivalTime: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v && v.length > 0 ? v : null)),
  })
  .superRefine((data, ctx) => {
    if (
      data.mode === "yape_plin" &&
      (!Number.isFinite(data.declaredAmount) || data.declaredAmount <= 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["declaredAmount"],
        message: "El monto a pagar debe ser mayor a 0.",
      });
    }
  });

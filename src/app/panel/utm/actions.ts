"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLog, utmLinks } from "@/db/schema";
import { getSession } from "@/lib/auth";
import {
  ALLOWED_UTM_MEDIUMS,
  ALLOWED_UTM_SOURCES,
  buildUtmUrl,
  sanitizeUtmToken,
} from "@/lib/marketing";
import { assertAuthorizedSession, PermissionError } from "@/lib/permissions";
import { getPublicSiteUrl } from "@/lib/public-constants";

export interface UtmActionResult {
  ok: boolean;
  message: string | null;
}

const schema = z.object({
  name: z.string().trim().min(2, "Ingresa un nombre para el enlace.").max(80),
  basePath: z.string().trim().default("/"),
  source: z.enum(ALLOWED_UTM_SOURCES),
  medium: z.enum(ALLOWED_UTM_MEDIUMS),
  campaign: z.string().trim().min(2, "Ingresa el nombre de campaña.").max(60),
  content: z.string().trim().max(60).optional(),
});

export async function saveUtmLinkAction(
  _prev: UtmActionResult,
  formData: FormData
): Promise<UtmActionResult> {
  try {
    const session = assertAuthorizedSession(await getSession(), [
      "propietario",
      "marketing",
    ]);

    const parsed = schema.safeParse({
      name: formData.get("name"),
      basePath: formData.get("basePath") || "/",
      source: formData.get("source"),
      medium: formData.get("medium"),
      campaign: formData.get("campaign"),
      content: formData.get("content") || undefined,
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Revisa los campos UTM.",
      };
    }

    const campaign = sanitizeUtmToken(parsed.data.campaign);
    const content = parsed.data.content
      ? sanitizeUtmToken(parsed.data.content)
      : null;

    const fullUrl = buildUtmUrl({
      baseUrl: getPublicSiteUrl(),
      basePath: parsed.data.basePath,
      source: parsed.data.source,
      medium: parsed.data.medium,
      campaign,
      content,
    });

    const [created] = await db
      .insert(utmLinks)
      .values({
        name: parsed.data.name,
        basePath: parsed.data.basePath,
        source: parsed.data.source,
        medium: parsed.data.medium,
        campaign,
        content,
        fullUrl,
        createdBy: session.userId,
      })
      .returning();

    await db.insert(auditLog).values({
      userId: session.userId,
      action: "crear_enlace_utm",
      entity: "utm_links",
      entityId: created.id,
      detail: { fullUrl },
    });

    revalidatePath("/panel/utm");
    return { ok: true, message: "Enlace UTM generado y guardado." };
  } catch (err) {
    if (err instanceof PermissionError) {
      return { ok: false, message: err.message };
    }
    return { ok: false, message: "No se pudo guardar el enlace UTM." };
  }
}

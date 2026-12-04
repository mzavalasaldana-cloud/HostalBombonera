import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { bookingFunnelEvents, type Channel } from "@/db/schema";

const funnelEventSchema = z.object({
  sessionId: z.string().trim().min(6).max(80),
  step: z.enum(["busqueda", "habitacion", "datos", "pago", "confirmada"]),
});

const VALID_CHANNELS = new Set<Channel>([
  "web",
  "whatsapp",
  "recepcion",
  "telefono",
  "facebook",
  "instagram",
  "tiktok",
  "google",
  "booking",
  "otro",
]);

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = funnelEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const cookieStore = await cookies();
    const rawUtm = cookieStore.get("hb_utm")?.value;
    let utmSource: string | null = null;
    let utmMedium: string | null = null;
    let utmCampaign: string | null = null;
    let channel: Channel = "web";

    if (rawUtm) {
      try {
        const u = JSON.parse(rawUtm) as Record<string, string | undefined>;
        utmSource = u.utm_source ?? null;
        utmMedium = u.utm_medium ?? null;
        utmCampaign = u.utm_campaign ?? null;
        if (utmSource && VALID_CHANNELS.has(utmSource.toLowerCase() as Channel)) {
          channel = utmSource.toLowerCase() as Channel;
        }
      } catch {
        // Ignora cookie malformada
      }
    }

    if (process.env.DATABASE_URL) {
      await db.insert(bookingFunnelEvents).values({
        sessionId: parsed.data.sessionId,
        step: parsed.data.step,
        channel,
        utmSource,
        utmMedium,
        utmCampaign,
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

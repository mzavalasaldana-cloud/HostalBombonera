import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { paymentProofs } from "@/db/schema";
import { getSession } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (
    !session ||
    (session.role !== "propietario" && session.role !== "recepcion")
  ) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const [proof] = await db
    .select({
      fileData: paymentProofs.fileData,
      fileMimeType: paymentProofs.fileMimeType,
    })
    .from(paymentProofs)
    .where(eq(paymentProofs.id, id))
    .limit(1);

  if (!proof || !proof.fileData) {
    return NextResponse.json(
      { error: "Comprobante no disponible o purgado." },
      { status: 404 }
    );
  }

  return new NextResponse(new Uint8Array(proof.fileData), {
    headers: {
      "Content-Type": proof.fileMimeType,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

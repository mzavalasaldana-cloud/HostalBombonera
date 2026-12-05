import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { products } from "@/db/schema";

const uuidSchema = z.string().uuid();

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const [row] = await db
    .select({
      photoData: products.photoData,
      photoMimeType: products.photoMimeType,
    })
    .from(products)
    .where(eq(products.id, id))
    .limit(1);

  if (!row || !row.photoData || !row.photoMimeType) {
    return NextResponse.json({ error: "Foto no encontrada" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(row.photoData), {
    status: 200,
    headers: {
      "Content-Type": row.photoMimeType,
      "Content-Length": String(row.photoData.length),
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}

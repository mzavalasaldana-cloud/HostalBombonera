import React from "react";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import QRCode from "qrcode";
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { z } from "zod";
import { db } from "@/lib/db";
import { giftVouchers, roomTypes } from "@/db/schema";
import { getPublicSiteUrl } from "@/lib/public-constants";
import { formatMoney, toNumber } from "@/lib/money";

const uuidSchema = z.string().uuid();

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 11, fontFamily: "Helvetica", color: "#1F2A37" },
  banner: {
    backgroundColor: "#0F3D5E",
    color: "#FFFFFF",
    padding: 16,
    borderRadius: 6,
    marginBottom: 16,
  },
  title: { fontSize: 18, fontWeight: "bold" },
  sub: { fontSize: 10, marginTop: 4, color: "#D6E6F2" },
  box: {
    border: "1 solid #D6E6F2",
    backgroundColor: "#F0F7FC",
    padding: 14,
    borderRadius: 6,
    marginBottom: 14,
  },
  code: { fontSize: 20, fontWeight: "bold", color: "#1E6FA8", marginTop: 4 },
  row: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  qrWrap: { alignItems: "center", marginTop: 14 },
  qrImg: { width: 120, height: 120 },
  footer: { marginTop: 18, fontSize: 9, color: "#5B6B7B" },
});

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
      id: giftVouchers.id,
      code: giftVouchers.code,
      purchaserName: giftVouchers.purchaserName,
      recipientName: giftVouchers.recipientName,
      nights: giftVouchers.nights,
      amount: giftVouchers.amount,
      status: giftVouchers.status,
      expiresAt: giftVouchers.expiresAt,
      roomTypeName: roomTypes.name,
    })
    .from(giftVouchers)
    .innerJoin(roomTypes, eq(giftVouchers.roomTypeId, roomTypes.id))
    .where(eq(giftVouchers.id, id))
    .limit(1);

  if (!row) {
    return NextResponse.json({ error: "Vale no encontrado" }, { status: 404 });
  }

  const redeemUrl = `${getPublicSiteUrl()}/reservar?vale=${encodeURIComponent(row.code)}`;
  const qrDataUrl = await QRCode.toDataURL(redeemUrl, { width: 240, margin: 1 });

  const doc = React.createElement(
    Document,
    null,
    React.createElement(
      Page,
      { size: "A4", style: styles.page },
      React.createElement(
        View,
        { style: styles.banner },
        React.createElement(Text, { style: styles.title }, "HOSTAL LA BOMBONERA — VALE DE REGALO"),
        React.createElement(
          Text,
          { style: styles.sub },
          "Calle Arequipa 712, Chepén · Regala una noche de descanso"
        )
      ),
      React.createElement(
        View,
        { style: styles.box },
        React.createElement(Text, null, "CÓDIGO DE CANJE:"),
        React.createElement(Text, { style: styles.code }, row.code),
        React.createElement(
          View,
          { style: styles.row },
          React.createElement(Text, null, `Para: ${row.recipientName}`),
          React.createElement(Text, null, `De: ${row.purchaserName}`)
        ),
        React.createElement(
          View,
          { style: styles.row },
          React.createElement(
            Text,
            null,
            `Incluye: ${row.nights} noche(s) — ${row.roomTypeName}`
          ),
          React.createElement(Text, null, `Valor: ${formatMoney(toNumber(row.amount))}`)
        ),
        React.createElement(
          View,
          { style: styles.row },
          React.createElement(Text, null, `Válido hasta: ${row.expiresAt}`),
          React.createElement(Text, null, `Estado: ${row.status.toUpperCase()}`)
        )
      ),
      React.createElement(
        View,
        { style: styles.qrWrap },
        React.createElement(Image, { src: qrDataUrl, style: styles.qrImg }),
        React.createElement(
          Text,
          { style: { fontSize: 9, marginTop: 6, color: "#5B6B7B" } },
          "Escanea para canjear en /reservar ingresando tu código en el paso 2."
        )
      ),
      React.createElement(
        Text,
        { style: styles.footer },
        "Condiciones: Válido por 180 días desde su emisión. No reembolsable en efectivo. Sujeto a disponibilidad. Proyecto académico UNT."
      )
    )
  );

  const buffer = await renderToBuffer(doc);
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${row.code}.pdf"`,
    },
  });
}

import React from "react";
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import QRCode from "qrcode";
import { formatMoney } from "@/lib/money";
import { PAYMENT_METHOD_LABELS } from "@/lib/ui-labels";
import type { PaymentMethod } from "@/db/schema";

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#1F2A37",
    position: "relative",
  },
  watermark: {
    position: "absolute",
    top: "42%",
    left: "8%",
    right: "8%",
    textAlign: "center",
    fontSize: 24,
    fontWeight: "bold",
    color: "#DC2626",
    opacity: 0.16,
    transform: "rotate(-28deg)",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1.5,
    borderBottomColor: "#1E6FA8",
    paddingBottom: 12,
    marginBottom: 14,
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#0F3D5E",
  },
  brandSub: {
    fontSize: 9,
    color: "#5B6B7B",
    marginTop: 2,
  },
  box: {
    borderWidth: 1.5,
    borderColor: "#1E6FA8",
    padding: 10,
    borderRadius: 4,
    minWidth: 175,
    alignItems: "center",
  },
  boxTitle: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#0F3D5E",
    textTransform: "uppercase",
  },
  boxNumber: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#1E6FA8",
    marginTop: 4,
  },
  section: {
    marginBottom: 12,
    padding: 10,
    backgroundColor: "#F0F7FC",
    borderRadius: 4,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 3,
  },
  label: {
    color: "#5B6B7B",
    fontSize: 9,
  },
  val: {
    fontWeight: "bold",
    fontSize: 9,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#0F3D5E",
    color: "#FFFFFF",
    padding: 6,
    fontWeight: "bold",
    fontSize: 9,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#D6E6F2",
    padding: 6,
    fontSize: 9,
  },
  totalsBox: {
    marginTop: 12,
    alignItems: "flex-end",
  },
  totalLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: 220,
    marginBottom: 3,
  },
  grandTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: 220,
    borderTopWidth: 1,
    borderTopColor: "#0F3D5E",
    paddingTop: 4,
    marginTop: 4,
    fontSize: 11,
    fontWeight: "bold",
    color: "#0F3D5E",
  },
  words: {
    marginTop: 10,
    fontSize: 9,
    fontWeight: "bold",
    color: "#0F3D5E",
  },
  footer: {
    marginTop: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#D6E6F2",
    paddingTop: 10,
  },
  note: {
    fontSize: 8,
    color: "#5B6B7B",
    maxWidth: 360,
  },
});

export interface InvoicePdfInput {
  fullNumber: string;
  type: "boleta" | "factura";
  status: "emitido" | "anulado";
  voidReason: string | null;
  issuedAt: Date;
  customerName: string;
  customerDocType: string;
  customerDocNumber: string;
  customerAddress: string | null;
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }>;
  subtotal: number;
  igv: number;
  total: number;
  totalInWords: string;
  paymentMethod: PaymentMethod;
  reservationCode: string;
  reservationUrl: string;
  hostelName: string;
  hostelAddress: string;
  hostelRuc: string;
}

export async function renderInvoicePdfBuffer(
  data: InvoicePdfInput
): Promise<Buffer> {
  const qrDataUrl = await QRCode.toDataURL(data.reservationUrl, {
    width: 110,
    margin: 1,
  });

  const docTitle =
    data.type === "factura"
      ? "FACTURA ELECTRÓNICA (SIMULADA)"
      : "BOLETA DE VENTA (SIMULADA)";

  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.watermark} fixed>
          {data.status === "anulado"
            ? "ANULADO — SIMULADO – SIN VALOR TRIBUTARIO"
            : "SIMULADO – SIN VALOR TRIBUTARIO"}
        </Text>

        <View style={styles.headerRow}>
          <View>
            <Text style={styles.brandTitle}>{data.hostelName}</Text>
            {data.hostelRuc.trim() ? (
              <Text style={styles.brandSub}>RUC: {data.hostelRuc}</Text>
            ) : null}
            {data.hostelAddress.trim() ? (
              <Text style={styles.brandSub}>{data.hostelAddress}</Text>
            ) : null}
            <Text style={styles.brandSub}>Chepén, La Libertad — Perú</Text>
          </View>
          <View style={styles.box}>
            <Text style={styles.boxTitle}>{docTitle}</Text>
            <Text style={styles.boxNumber}>{data.fullNumber}</Text>
            {data.status === "anulado" ? (
              <Text style={{ fontSize: 8, color: "#DC2626", marginTop: 3 }}>
                ANULADO: {data.voidReason ?? "Sin motivo"}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.label}>Cliente / Razón Social:</Text>
            <Text style={styles.val}>{data.customerName}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{data.customerDocType}:</Text>
            <Text style={styles.val}>{data.customerDocNumber}</Text>
          </View>
          {data.customerAddress ? (
            <View style={styles.row}>
              <Text style={styles.label}>Dirección fiscal:</Text>
              <Text style={styles.val}>{data.customerAddress}</Text>
            </View>
          ) : null}
          <View style={styles.row}>
            <Text style={styles.label}>Fecha de emisión:</Text>
            <Text style={styles.val}>
              {data.issuedAt.toLocaleString("es-PE", {
                timeZone: "America/Lima",
              })}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Reserva / Método:</Text>
            <Text style={styles.val}>
              {data.reservationCode} ·{" "}
              {PAYMENT_METHOD_LABELS[data.paymentMethod]}
            </Text>
          </View>
        </View>

        <View>
          <View style={styles.tableHeader}>
            <Text style={{ width: "58%" }}>Descripción</Text>
            <Text style={{ width: "12%", textAlign: "right" }}>Cant.</Text>
            <Text style={{ width: "15%", textAlign: "right" }}>P. Unit.</Text>
            <Text style={{ width: "15%", textAlign: "right" }}>Importe</Text>
          </View>
          {data.items.map((item, idx) => (
            <View key={idx} style={styles.tableRow}>
              <Text style={{ width: "58%" }}>{item.description}</Text>
              <Text style={{ width: "12%", textAlign: "right" }}>
                {item.quantity}
              </Text>
              <Text style={{ width: "15%", textAlign: "right" }}>
                {formatMoney(item.unitPrice)}
              </Text>
              <Text style={{ width: "15%", textAlign: "right" }}>
                {formatMoney(item.total)}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.totalsBox}>
          <View style={styles.totalLine}>
            <Text style={styles.label}>Op. Gravada (Valor de venta):</Text>
            <Text style={styles.val}>{formatMoney(data.subtotal)}</Text>
          </View>
          <View style={styles.totalLine}>
            <Text style={styles.label}>IGV (18 %):</Text>
            <Text style={styles.val}>{formatMoney(data.igv)}</Text>
          </View>
          <View style={styles.grandTotal}>
            <Text>TOTAL:</Text>
            <Text>{formatMoney(data.total)}</Text>
          </View>
        </View>

        <Text style={styles.words}>SON: {data.totalInWords}</Text>

        <View style={styles.footer}>
          <View>
            <Text style={styles.note}>
              Proyecto académico — no es un comprobante electrónico emitido ante
              SUNAT.
            </Text>
            <Text style={styles.note}>
              Código de reserva: {data.reservationCode} · Consulta tu reserva en
              Mi reserva: {data.reservationUrl}
            </Text>
          </View>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={qrDataUrl} style={{ width: 72, height: 72 }} />
        </View>
      </Page>
    </Document>
  );

  const out = await renderToBuffer(doc);
  return Buffer.from(out);
}

import { generateSecret, generateURI, verifySync } from "otplib";
import QRCode from "qrcode";

const ISSUER = "Hostal La Bombonera";

export function generateTotpSecret(): string {
  return generateSecret();
}

export function buildTotpUri(email: string, secret: string): string {
  return generateURI({
    issuer: ISSUER,
    label: email,
    secret,
  });
}

export function verifyTotpCode(token: string, secret: string): boolean {
  const cleaned = token.replace(/\s+/g, "").trim();
  if (!/^\d{6}$/.test(cleaned)) {
    return false;
  }
  try {
    const result = verifySync({ token: cleaned, secret });
    return Boolean(result.valid);
  } catch {
    return false;
  }
}

export async function generateTotpQrDataUrl(uri: string): Promise<string> {
  return QRCode.toDataURL(uri, {
    width: 220,
    margin: 2,
    color: {
      dark: "#0F3D5E",
      light: "#FFFFFF",
    },
  });
}

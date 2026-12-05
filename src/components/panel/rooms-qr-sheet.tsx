"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Printer } from "lucide-react";

export function RoomsQrSheet({
  rooms,
  baseUrl,
}: {
  rooms: Array<{ number: string; floor: number; typeName: string }>;
  baseUrl: string;
}) {
  const [qrMap, setQrMap] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    Promise.all(
      rooms.map(async (r) => {
        const url = `${baseUrl}/bar-y-tienda?hab=${encodeURIComponent(r.number)}`;
        const dataUrl = await QRCode.toDataURL(url, { width: 220, margin: 1 });
        return [r.number, dataUrl] as const;
      })
    )
      .then((entries) => {
        if (active) setQrMap(Object.fromEntries(entries));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [rooms, baseUrl]);

  return (
    <div className="space-y-4">
      <div className="flex justify-end print:hidden">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
        >
          <Printer className="h-4 w-4" />
          Imprimir hoja de QRs
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3">
        {rooms.map((r) => (
          <div
            key={r.number}
            className="flex flex-col items-center rounded-2xl border border-border-subtle bg-white p-5 text-center shadow-xs"
          >
            <p className="text-xs font-bold uppercase tracking-wide text-brand-action">
              Hostal La Bombonera · Bar y Tienda
            </p>
            <p className="mt-1 text-lg font-bold text-brand-deep">
              Habitación {r.number}
            </p>
            <p className="text-[11px] text-text-secondary">
              {r.typeName} · Piso {r.floor}
            </p>
            {qrMap[r.number] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrMap[r.number]}
                alt={`QR Habitación ${r.number}`}
                className="qr-always-white mt-3 h-36 w-36 rounded-lg border border-border-subtle bg-white p-1.5"
              />
            ) : (
              <div className="mt-3 h-36 w-36 rounded-lg bg-surface" />
            )}
            <p className="mt-2 font-mono text-[10px] text-text-secondary">
              /bar-y-tienda?hab={r.number}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

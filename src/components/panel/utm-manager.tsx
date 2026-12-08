"use client";

import { useActionState, useEffect, useState } from "react";
import QRCode from "qrcode";
import { CheckCircle2, Copy, Download, Link2 } from "lucide-react";
import {
  ALLOWED_UTM_MEDIUMS,
  ALLOWED_UTM_SOURCES,
  buildUtmUrl,
} from "@/lib/utm-shared";
import {
  saveUtmLinkAction,
  type UtmActionResult,
} from "@/app/panel/utm/actions";

export interface UtmLinkRow {
  id: string;
  name: string;
  basePath: string;
  source: string;
  medium: string;
  campaign: string;
  content: string | null;
  fullUrl: string;
  createdAt: string;
}

const initialState: UtmActionResult = { ok: false, message: null };

export function UtmManager({
  baseUrl,
  history,
}: {
  baseUrl: string;
  history: UtmLinkRow[];
}) {
  const [basePath, setBasePath] = useState("/");
  const [source, setSource] = useState<string>("facebook");
  const [medium, setMedium] = useState<string>("social");
  const [campaign, setCampaign] = useState("chepen_2026");
  const [content, setContent] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [state, action, isPending] = useActionState(
    saveUtmLinkAction,
    initialState
  );

  const previewUrl = buildUtmUrl({
    baseUrl,
    basePath,
    source,
    medium,
    campaign: campaign || "campana",
    content: content || undefined,
  });

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(previewUrl, { width: 320, margin: 2 })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [previewUrl]);

  async function downloadQrForUrl(url: string, filename: string) {
    const dataUrl = await QRCode.toDataURL(url, { width: 600, margin: 2 });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${filename}.png`;
    a.click();
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="flex items-center gap-2 text-lg font-bold text-brand-deep">
          <Link2 className="h-5 w-5 text-brand-action" />
          Generador de enlaces UTM + QR (PNG)
        </h2>

        <form action={action} className="mt-4 grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {state.message ? (
              <div
                role="status"
                className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                  state.ok
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-red-200 bg-red-50 text-red-800"
                }`}
              >
                {state.message}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="utm-name" className="mb-1 block text-xs font-semibold">
                  Nombre descriptivo *
                </label>
                <input
                  id="utm-name"
                  name="name"
                  required
                  placeholder="Reel cochera Facebook"
                  className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="utm-base-path" className="mb-1 block text-xs font-semibold">
                  Página destino
                </label>
                <select
                  id="utm-base-path"
                  name="basePath"
                  value={basePath}
                  onChange={(e) => setBasePath(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
                >
                  <option value="/">Portada (/)</option>
                  <option value="/reservar">Reservar (/reservar)</option>
                  <option value="/hospedaje-en-chepen">/hospedaje-en-chepen</option>
                  <option value="/hostal-con-cochera-en-chepen">
                    /hostal-con-cochera-en-chepen
                  </option>
                  <option value="/hospedaje-por-trabajo-en-chepen">
                    /hospedaje-por-trabajo-en-chepen
                  </option>
                  <option value="/hospedaje-cerca-de-san-jose-de-moro">
                    /hospedaje-cerca-de-san-jose-de-moro
                  </option>
                  <option value="/bar-y-tienda">/bar-y-tienda</option>
                  <option value="/regala-una-noche">/regala-una-noche</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="utm-source" className="mb-1 block text-xs font-semibold">
                  utm_source *
                </label>
                <select
                  id="utm-source"
                  name="source"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
                >
                  {ALLOWED_UTM_SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="utm-medium" className="mb-1 block text-xs font-semibold">
                  utm_medium *
                </label>
                <select
                  id="utm-medium"
                  name="medium"
                  value={medium}
                  onChange={(e) => setMedium(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
                >
                  {ALLOWED_UTM_MEDIUMS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="utm-campaign" className="mb-1 block text-xs font-semibold">
                  Campaña (utm_campaign, minúsculas, sin espacios) *
                </label>
                <input
                  id="utm-campaign"
                  name="campaign"
                  required
                  value={campaign}
                  onChange={(e) => setCampaign(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label htmlFor="utm-content" className="mb-1 block text-xs font-semibold">
                  utm_content (opcional)
                </label>
                <input
                  id="utm-content"
                  name="content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="video_cochera"
                  className="min-h-[42px] w-full rounded-lg border border-border-subtle px-3 font-mono text-sm"
                />
              </div>
            </div>

            <div className="rounded-xl border border-border-subtle bg-surface p-3 text-xs">
              <p className="font-semibold text-text-secondary">URL generada:</p>
              <p className="mt-1 break-all font-mono text-brand-deep">
                {previewUrl}
              </p>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-5 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isPending ? "Guardando..." : "Guardar enlace en historial"}
            </button>
          </div>

          <div className="flex flex-col items-center justify-center rounded-xl border border-border-subtle bg-surface p-4 lg:col-span-4">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt="QR UTM"
                className="qr-always-white h-44 w-44 rounded-lg border border-border-subtle bg-white p-2"
              />
            ) : null}
            <button
              type="button"
              onClick={() => downloadQrForUrl(previewUrl, `qr-${source}-${medium}`)}
              className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-brand-action bg-white px-4 py-2 text-xs font-semibold text-brand-action hover:bg-brand-action hover:text-white"
            >
              <Download className="h-4 w-4" />
              Descargar QR (PNG)
            </button>
          </div>
        </form>
      </section>

      {/* Historial */}
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-brand-deep">
          Historial de enlaces UTM ({history.length})
        </h2>
        {history.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">
            Aún no hay enlaces guardados.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-border-subtle text-xs">
            {history.map((h) => (
              <div
                key={h.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-brand-deep">{h.name}</p>
                  <p className="truncate font-mono text-text-secondary">
                    {h.fullUrl}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(h.fullUrl);
                      setCopiedId(h.id);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-border-subtle px-3 py-1.5 font-semibold text-brand-deep hover:bg-surface"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedId === h.id ? "Copiado" : "Copiar"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadQrForUrl(h.fullUrl, `qr-${h.source}-${h.campaign}`)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-brand-action px-3 py-1.5 font-semibold text-brand-action hover:bg-surface"
                  >
                    <Download className="h-3.5 w-3.5" />
                    QR PNG
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

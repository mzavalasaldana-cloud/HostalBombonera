"use client";

import { useState } from "react";
import type { EditorialStatus } from "@/db/schema";

export function SeoPreviewFields({
  defaultMetaTitle = "",
  defaultMetaDescription = "",
  defaultStatus = "publicado",
  defaultScheduledAt = "",
  previewSlug = "ejemplo",
  fallbackTitle = "Hostal La Bombonera | Chepén",
}: {
  defaultMetaTitle?: string | null;
  defaultMetaDescription?: string | null;
  defaultStatus?: EditorialStatus;
  defaultScheduledAt?: string | null;
  previewSlug?: string;
  fallbackTitle?: string;
}) {
  const [metaTitle, setMetaTitle] = useState(defaultMetaTitle ?? "");
  const [metaDesc, setMetaDesc] = useState(defaultMetaDescription ?? "");
  const [status, setStatus] = useState<EditorialStatus>(defaultStatus);

  const displayTitle = metaTitle.trim() || fallbackTitle;
  const displayDesc =
    metaDesc.trim() ||
    "Hospedaje céntrico en Chepén con cochera gratis, Wi-Fi y recepción 24 h.";

  return (
    <div className="space-y-4 rounded-xl border border-border-subtle bg-surface p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-brand-deep">
        SEO y flujo editorial
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <label htmlFor="metaTitle" className="font-semibold text-text-primary">
              Meta title (≤ 60)
            </label>
            <span
              className={
                metaTitle.length > 60
                  ? "font-bold text-red-700"
                  : "text-text-secondary"
              }
            >
              {metaTitle.length}/60
            </span>
          </div>
          <input
            id="metaTitle"
            name="metaTitle"
            maxLength={80}
            value={metaTitle}
            onChange={(e) => setMetaTitle(e.target.value)}
            placeholder={fallbackTitle.slice(0, 60)}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <label
              htmlFor="metaDescription"
              className="font-semibold text-text-primary"
            >
              Meta description (≤ 155)
            </label>
            <span
              className={
                metaDesc.length > 155
                  ? "font-bold text-red-700"
                  : "text-text-secondary"
              }
            >
              {metaDesc.length}/155
            </span>
          </div>
          <input
            id="metaDescription"
            name="metaDescription"
            maxLength={200}
            value={metaDesc}
            onChange={(e) => setMetaDesc(e.target.value)}
            placeholder="Descripción breve para Google..."
            className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="editorialStatus"
            className="mb-1 block text-xs font-semibold text-text-primary"
          >
            Estado editorial
          </label>
          <select
            id="editorialStatus"
            name="editorialStatus"
            value={status}
            onChange={(e) => setStatus(e.target.value as EditorialStatus)}
            className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
          >
            <option value="borrador">Borrador</option>
            <option value="en_revision">En revisión</option>
            <option value="publicado">Publicado</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="scheduledAt"
            className="mb-1 block text-xs font-semibold text-text-primary"
          >
            Publicación programada (hora Lima, opcional)
          </label>
          <input
            id="scheduledAt"
            name="scheduledAt"
            type="datetime-local"
            defaultValue={
              defaultScheduledAt ? defaultScheduledAt.slice(0, 16) : ""
            }
            className="min-h-[42px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
          />
        </div>
      </div>

      {/* Vista previa tipo Google */}
      <div className="rounded-lg border border-border-subtle bg-white p-3.5">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-text-secondary">
          Vista previa en Google
        </p>
        <p className="mt-1 truncate text-xs text-emerald-700 dark:text-emerald-400">
          https://hostallabombonera.pe/{previewSlug}
        </p>
        <p className="truncate text-base font-medium text-[#1a0dab] dark:text-brand-light">
          {displayTitle.slice(0, 60)}
        </p>
        <p className="mt-0.5 line-clamp-2 text-xs text-text-secondary">
          {displayDesc.slice(0, 155)}
        </p>
      </div>
    </div>
  );
}

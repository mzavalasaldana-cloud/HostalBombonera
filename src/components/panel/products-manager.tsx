"use client";

import { useActionState, useRef, useState } from "react";
import { AlertTriangle, PackagePlus, Pencil, Plus, Upload } from "lucide-react";
import { formatMoney } from "@/lib/money";
import { prepareProofFileForUpload } from "@/lib/client-image-resize";
import type { PublicCategoryItem, PublicProductItem } from "@/lib/store";
import {
  adjustProductStockAction,
  saveProductAction,
  type ProductActionResult,
} from "@/app/panel/productos/actions";

const initialState: ProductActionResult = { ok: false, message: null };

export function ProductsManager({
  categories,
  initialProducts,
  canEditCatalog,
}: {
  categories: PublicCategoryItem[];
  initialProducts: PublicProductItem[];
  canEditCatalog: boolean;
}) {
  const [editing, setEditing] = useState<PublicProductItem | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saveState, saveAction, isSaving] = useActionState(
    saveProductAction,
    initialState
  );
  const [stockState, stockAction, isAdjusting] = useActionState(
    adjustProductStockAction,
    initialState
  );

  const lowStockProducts = initialProducts.filter(
    (p) => p.active && p.stock <= p.minStock
  );

  function startEdit(p: PublicProductItem) {
    setEditing(p);
    setPhotoPreview(null);
    setPhotoError(null);
    setFormKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handlePhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    setPhotoError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setPhotoPreview(null);
      return;
    }
    try {
      const prepared = await prepareProofFileForUpload(file, 800);
      if (prepared.isPdf) {
        setPhotoError("Solo se permiten imágenes JPG, PNG o WEBP.");
        e.target.value = "";
        return;
      }
      const dt = new DataTransfer();
      dt.items.add(prepared.file);
      if (fileInputRef.current) {
        fileInputRef.current.files = dt.files;
      }
      setPhotoPreview(prepared.previewUrl);
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : "No se pudo procesar la foto."
      );
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-6">
      {lowStockProducts.length > 0 ? (
        <div
          role="alert"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950"
        >
          <p className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4 text-amber-700" />
            Alerta de stock bajo ({lowStockProducts.length} producto(s))
          </p>
          <p className="mt-1">
            {lowStockProducts
              .map((p) => `${p.name} (${p.stock}/${p.minStock})`)
              .join(" · ")}
          </p>
        </div>
      ) : null}

      {canEditCatalog ? (
        <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-brand-deep">
              {editing ? `Editar: ${editing.name}` : "Nuevo producto"}
            </h2>
            {editing ? (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setFormKey((k) => k + 1);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-semibold text-brand-deep hover:bg-surface"
              >
                <Plus className="h-4 w-4" />
                Nuevo producto
              </button>
            ) : null}
          </div>

          <form key={formKey} action={saveAction} className="mt-4 space-y-4">
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}

            {saveState.message ? (
              <div
                role="status"
                className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                  saveState.ok
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-red-200 bg-red-50 text-red-800"
                }`}
              >
                {saveState.message}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-text-primary">
                  Categoría *
                </label>
                <select
                  name="categoryId"
                  defaultValue={editing?.categoryId ?? categories[0]?.id ?? ""}
                  className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-text-primary">
                  Nombre *
                </label>
                <input
                  name="name"
                  required
                  defaultValue={editing?.name ?? ""}
                  className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-text-primary">
                  Precio (S/) *
                </label>
                <input
                  name="priceSoles"
                  type="number"
                  step="0.10"
                  min="0"
                  required
                  defaultValue={
                    editing ? (editing.priceCents / 100).toFixed(2) : "5.00"
                  }
                  className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-text-primary">
                  Stock actual *
                </label>
                <input
                  name="stock"
                  type="number"
                  min="0"
                  required
                  defaultValue={editing?.stock ?? 10}
                  className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-text-primary">
                  Stock mínimo alerta
                </label>
                <input
                  name="minStock"
                  type="number"
                  min="0"
                  defaultValue={editing?.minStock ?? 3}
                  className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-text-primary">
                  Foto del producto (opcional, máx. 800 px)
                </label>
                <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-brand-action bg-surface px-3 text-xs font-semibold text-brand-action hover:bg-brand-light/20">
                  <Upload className="h-4 w-4 shrink-0" />
                  <span>{photoPreview ? "Foto lista para subir" : "Subir JPG / PNG / WEBP"}</span>
                  <input
                    ref={fileInputRef}
                    name="photoFile"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoSelected}
                    className="sr-only"
                  />
                </label>
                {photoError ? (
                  <p className="mt-1 text-[11px] font-medium text-red-700">
                    {photoError}
                  </p>
                ) : null}
                {photoPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photoPreview}
                    alt="Vista previa"
                    className="mt-2 h-16 w-24 rounded-lg border border-border-subtle object-cover"
                  />
                ) : editing?.photo && !editing.photo.startsWith("/fotos/") ? (
                  <label className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-text-secondary">
                    <input
                      type="checkbox"
                      name="removePhoto"
                      className="h-3.5 w-3.5 accent-brand-action"
                    />
                    Quitar foto actual (usar ícono de categoría)
                  </label>
                ) : (
                  <p className="mt-1 text-[11px] text-text-secondary">
                    Sin foto subida: se mostrará ícono y color de su categoría.
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-text-primary">
                Descripción
              </label>
              <input
                name="description"
                defaultValue={editing?.description ?? ""}
                className="min-h-[44px] w-full rounded-lg border border-border-subtle px-3 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-5 text-xs font-medium text-text-primary">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  name="isAlcohol"
                  defaultChecked={editing?.isAlcohol ?? false}
                  className="h-4 w-4 accent-brand-action"
                />
                Bebida alcohólica (Ley 28681)
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  name="isReservationExtra"
                  defaultChecked={editing?.isReservationExtra ?? false}
                  className="h-4 w-4 accent-brand-action"
                />
                Ofrecer como extra al reservar
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  name="isReferentialPrice"
                  defaultChecked={editing?.isReferentialPrice ?? false}
                  className="h-4 w-4 accent-brand-action"
                />
                Etiqueta &quot;precio referencial&quot;
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={editing ? editing.active : true}
                  className="h-4 w-4 accent-brand-action"
                />
                Activo en tienda
              </label>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] rounded-lg bg-brand-action px-5 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
            >
              {isSaving
                ? "Guardando..."
                : editing
                  ? "Guardar cambios"
                  : "Crear producto"}
            </button>
          </form>
        </section>
      ) : null}

      {/* Ajuste rápido de stock con motivo */}
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <h2 className="flex items-center gap-2 text-base font-bold text-brand-deep">
          <PackagePlus className="h-5 w-5 text-brand-action" />
          Ajuste rápido de stock (con motivo)
        </h2>

        {stockState.message ? (
          <div
            role="status"
            className={`mt-3 rounded-lg border px-3 py-2 text-xs font-medium ${
              stockState.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {stockState.message}
          </div>
        ) : null}

        <form action={stockAction} className="mt-4 grid gap-3 sm:grid-cols-4">
          <select
            name="productId"
            required
            className="min-h-[44px] rounded-lg border border-border-subtle bg-white px-3 text-sm sm:col-span-2"
          >
            {initialProducts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (stock: {p.stock})
              </option>
            ))}
          </select>
          <input
            name="delta"
            type="number"
            required
            placeholder="+10 o -2"
            className="min-h-[44px] rounded-lg border border-border-subtle px-3 text-sm"
          />
          <input
            name="reason"
            required
            placeholder="Motivo (ej. Reposición, merma)"
            className="min-h-[44px] rounded-lg border border-border-subtle px-3 text-sm sm:col-span-3"
          />
          <button
            type="submit"
            disabled={isAdjusting}
            className="min-h-[44px] rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
          >
            {isAdjusting ? "Aplicando..." : "Aplicar ajuste"}
          </button>
        </form>
      </section>

      {/* Tabla de productos */}
      <section className="overflow-x-auto rounded-2xl border border-border-subtle bg-white p-5 shadow-xs">
        <h2 className="mb-4 text-base font-bold text-brand-deep">
          Inventario ({initialProducts.length} productos)
        </h2>
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead>
            <tr className="border-b border-border-subtle text-text-secondary">
              <th className="py-2 pr-3">Producto</th>
              <th className="py-2 pr-3">Categoría</th>
              <th className="py-2 pr-3">Precio</th>
              <th className="py-2 pr-3">Stock</th>
              <th className="py-2 pr-3">Etiquetas</th>
              {canEditCatalog ? <th className="py-2">Acción</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {initialProducts.map((p) => (
              <tr key={p.id}>
                <td className="py-2.5 pr-3 font-semibold text-brand-deep">
                  {p.name}
                </td>
                <td className="py-2.5 pr-3">{p.categoryName}</td>
                <td className="py-2.5 pr-3 font-semibold">
                  {formatMoney(p.priceCents / 100)}
                </td>
                <td className="py-2.5 pr-3">
                  <span
                    className={`rounded-full px-2 py-0.5 font-bold ${
                      p.stock === 0
                        ? "bg-red-100 text-red-800"
                        : p.stock <= p.minStock
                          ? "bg-amber-100 text-amber-900"
                          : "bg-surface text-brand-deep"
                    }`}
                  >
                    {p.stock} (mín {p.minStock})
                  </span>
                </td>
                <td className="py-2.5 pr-3 text-[11px] text-text-secondary">
                  {[
                    p.isAlcohol ? "Alcohol" : null,
                    p.isReservationExtra ? "Extra reserva" : null,
                    p.isReferentialPrice ? "Referencial" : null,
                    !p.active ? "Inactivo" : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "Estándar"}
                </td>
                {canEditCatalog ? (
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => startEdit(p)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border-subtle px-2.5 py-1 font-semibold text-brand-deep hover:bg-surface"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

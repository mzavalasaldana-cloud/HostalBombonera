"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  ExternalLink,
} from "lucide-react";
import type { PublicBlogPost } from "@/lib/blog";
import { SeoPreviewFields } from "@/components/panel/seo-preview-fields";
import {
  deleteBlogPostAction,
  saveBlogPostAction,
  toggleBlogPostPublishAction,
  type BlogActionResult,
} from "@/app/panel/blog/actions";

const IMAGE_OPTIONS = [
  { value: "/fotos/hero-hostal.jpg", label: "Foto principal del hostal" },
  { value: "/fotos/recepcion.jpg", label: "Fachada del Hostal La Bombonera" },
  { value: "/fotos/cochera.jpg", label: "Cochera gratuita" },
  { value: "/fotos/matrimonial-1.jpg", label: "Habitación Matrimonial 1" },
  { value: "/fotos/matrimonial-2.jpg", label: "Habitación Matrimonial 2" },
  { value: "/fotos/doble-1.jpg", label: "Habitación Doble 1" },
  { value: "/fotos/doble-2.jpg", label: "Habitación Doble 2" },
];

const initialFeedback: BlogActionResult = { ok: false, message: null };

export function BlogManager({ initialPosts }: { initialPosts: PublicBlogPost[] }) {
  const [editing, setEditing] = useState<PublicBlogPost | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [actionMsg, setActionMsg] = useState<BlogActionResult | null>(null);
  const [isPendingTransition, startTransition] = useTransition();

  const [state, formAction, isSaving] = useActionState(
    saveBlogPostAction,
    initialFeedback
  );

  function startNew() {
    setEditing(null);
    setFormKey((k) => k + 1);
  }

  function startEdit(post: PublicBlogPost) {
    setEditing(post);
    setFormKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleToggle(post: PublicBlogPost) {
    startTransition(async () => {
      const res = await toggleBlogPostPublishAction(post.id, !post.published);
      setActionMsg(res);
    });
  }

  function handleDelete(post: PublicBlogPost) {
    if (!window.confirm(`¿Eliminar el artículo "${post.title}"?`)) return;
    startTransition(async () => {
      const res = await deleteBlogPostAction(post.id);
      setActionMsg(res);
      if (editing?.id === post.id) {
        startNew();
      }
    });
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-brand-deep">
              {editing ? "Editar artículo" : "Nuevo artículo del blog"}
            </h2>
            <p className="text-xs text-text-secondary">
              CMS integrado en el panel (sin servicios externos). Los cambios
              publicados se reflejan en /blog.
            </p>
          </div>
          {editing ? (
            <button
              type="button"
              onClick={startNew}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-semibold text-brand-deep hover:bg-surface"
            >
              <Plus className="h-4 w-4" />
              Crear nuevo artículo
            </button>
          ) : null}
        </div>

        <form key={formKey} action={formAction} className="mt-5 space-y-4">
          {editing ? <input type="hidden" name="id" value={editing.id} /> : null}

          {state.message ? (
            <div
              role="status"
              className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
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
              <label
                htmlFor="blog-title"
                className="mb-1 block text-xs font-semibold text-text-primary"
              >
                Título *
              </label>
              <input
                id="blog-title"
                name="title"
                required
                defaultValue={editing?.title ?? ""}
                placeholder="Ej. Qué hacer un fin de semana en Chepén"
                className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm text-text-primary outline-none focus:border-brand-action"
              />
            </div>

            <div>
              <label
                htmlFor="blog-slug"
                className="mb-1 block text-xs font-semibold text-text-primary"
              >
                Slug URL (opcional, se genera automático)
              </label>
              <input
                id="blog-slug"
                name="slug"
                defaultValue={editing?.slug ?? ""}
                placeholder="que-hacer-en-chepen"
                className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm text-text-primary outline-none focus:border-brand-action"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="blog-image"
                className="mb-1 block text-xs font-semibold text-text-primary"
              >
                Imagen
              </label>
              <select
                id="blog-image"
                name="image"
                defaultValue={editing?.image ?? "/fotos/hero-hostal.jpg"}
                className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-white px-3 text-sm text-text-primary outline-none focus:border-brand-action"
              >
                {IMAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-text-primary">
                <input
                  type="checkbox"
                  name="published"
                  defaultChecked={editing ? editing.published : true}
                  className="h-4 w-4 rounded border-border-subtle accent-brand-action"
                />
                Publicar inmediatamente en la web pública
              </label>
            </div>
          </div>

          <div>
            <label
              htmlFor="blog-summary"
              className="mb-1 block text-xs font-semibold text-text-primary"
            >
              Resumen breve (para tarjetas y SEO) *
            </label>
            <textarea
              id="blog-summary"
              name="summary"
              required
              rows={2}
              defaultValue={editing?.summary ?? ""}
              placeholder="Resumen corto de 1 o 2 líneas..."
              className="w-full rounded-lg border border-border-subtle bg-white p-3 text-sm text-text-primary outline-none focus:border-brand-action"
            />
          </div>

          <div>
            <label
              htmlFor="blog-content"
              className="mb-1 block text-xs font-semibold text-text-primary"
            >
              Contenido del artículo (separa párrafos con una línea en blanco) *
            </label>
            <textarea
              id="blog-content"
              name="content"
              required
              rows={6}
              defaultValue={editing?.content ?? ""}
              placeholder="Escribe el contenido completo del artículo..."
              className="w-full rounded-lg border border-border-subtle bg-white p-3 text-sm text-text-primary outline-none focus:border-brand-action"
            />
          </div>

          <SeoPreviewFields
            defaultMetaTitle={editing?.metaTitle}
            defaultMetaDescription={editing?.metaDescription}
            defaultStatus={editing?.editorialStatus ?? (editing?.published ? "publicado" : "borrador")}
            defaultScheduledAt={editing?.scheduledAt}
            previewSlug={`blog/${editing?.slug ?? "mi-articulo"}`}
            fallbackTitle={editing?.title ?? "Guía de Chepén | Hostal La Bombonera"}
          />

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-5 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {isSaving
              ? "Guardando..."
              : editing
                ? "Guardar cambios"
                : "Guardar artículo"}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-brand-deep">
            Artículos registrados ({initialPosts.length})
          </h2>
          <Link
            href="/blog"
            target="_blank"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-action hover:underline"
          >
            Ver blog público
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>

        {actionMsg?.message ? (
          <div
            role="status"
            className={`mt-4 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
              actionMsg.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {actionMsg.message}
          </div>
        ) : null}

        {initialPosts.length === 0 ? (
          <p className="mt-4 rounded-xl bg-surface p-6 text-center text-sm text-text-secondary">
            Aún no hay artículos en el blog. Crea el primero arriba.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-border-subtle">
            {initialPosts.map((post) => (
              <div
                key={post.id}
                className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        post.published
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-surface text-text-secondary"
                      }`}
                    >
                      {post.published ? "Publicado" : "Borrador"}
                    </span>
                    <span className="text-xs text-text-secondary">
                      /blog/{post.slug}
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-brand-deep">
                    {post.title}
                  </h3>
                  <p className="mt-0.5 line-clamp-2 text-xs text-text-secondary">
                    {post.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isPendingTransition}
                    onClick={() => startEdit(post)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-semibold text-brand-deep hover:bg-surface"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    disabled={isPendingTransition}
                    onClick={() => handleToggle(post)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-brand-action px-3 py-1.5 text-xs font-semibold text-brand-action hover:bg-surface"
                  >
                    {post.published ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Despublicar
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Publicar
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isPendingTransition}
                    onClick={() => handleDelete(post)}
                    aria-label={`Eliminar ${post.title}`}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar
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

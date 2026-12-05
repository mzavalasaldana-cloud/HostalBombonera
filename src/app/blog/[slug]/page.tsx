import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar } from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { ReferentialPhoto } from "@/components/public/referential-photo";
import { getPublishedPostBySlug, getPublishedPosts } from "@/lib/blog";
import { getCurrentLocale, pickLocalizedField } from "@/lib/i18n-helpers";

export async function generateStaticParams() {
  const list = await getPublishedPosts();
  return list.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  if (!post) {
    return {
      title: "Artículo no encontrado | Hostal La Bombonera",
    };
  }
  return {
    title: `${post.title.slice(0, 42)} | Hostal La Bombonera`,
    description: post.summary.slice(0, 155),
  };
}

function renderParagraphWithLinks(text: string) {
  const parts = text.split(/(\[[^\]]+\]\(\/[a-z0-9\-/]+\))/gi);
  return parts.map((part, idx) => {
    const match = /^\[([^\]]+)\]\((\/[a-z0-9\-/]+)\)$/i.exec(part);
    if (match) {
      return (
        <Link
          key={idx}
          href={match[2]}
          className="font-semibold text-brand-action underline underline-offset-4 hover:text-brand-action-hover"
        >
          {match[1]}
        </Link>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

async function BlogPostBody({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, locale] = await Promise.all([params, getCurrentLocale()]);
  const post = await getPublishedPostBySlug(slug);
  if (!post) notFound();

  const isEn = locale === "en";
  const titlePick = pickLocalizedField(post.title, post.titleEn, locale);
  const summaryPick = pickLocalizedField(post.summary, post.summaryEn, locale);
  const contentPick = pickLocalizedField(post.content, post.contentEn, locale);
  const spanishOnly =
    titlePick.spanishOnly || summaryPick.spanishOnly || contentPick.spanishOnly;

  const paragraphs = contentPick.text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
      <Link
        href="/blog"
        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand-action hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        {isEn ? "Back to Chepén Guide" : "Volver a Guía de Chepén"}
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {post.publishedAt ? (
          <p className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
            <Calendar className="h-3.5 w-3.5 text-brand-action" />
            {isEn ? "Published on " : "Publicado el "}
            {new Date(post.publishedAt).toLocaleDateString(
              isEn ? "en-US" : "es-PE",
              {
                day: "2-digit",
                month: "long",
                year: "numeric",
              }
            )}
          </p>
        ) : null}
        {spanishOnly ? (
          <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-brand-deep">
            Available in Spanish only
          </span>
        ) : null}
      </div>

      <h1 className="mt-2 text-3xl font-bold leading-tight text-brand-deep">
        {titlePick.text}
      </h1>
      <p className="mt-3 text-base text-text-secondary">{summaryPick.text}</p>

      <div className="mt-6 overflow-hidden rounded-2xl border border-border-subtle">
        <ReferentialPhoto
          src={post.image}
          alt={titlePick.text}
          className="h-64 w-full sm:h-80"
        />
      </div>

      <div className="mt-8 space-y-4 text-sm leading-relaxed text-text-primary sm:text-base">
        {paragraphs.map((p, idx) => (
          <p key={idx}>{renderParagraphWithLinks(p)}</p>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border-subtle bg-surface p-6">
        <div>
          <h2 className="text-base font-bold text-brand-deep">
            {isEn ? "Planning to visit Chepén?" : "¿Planeas visitar Chepén?"}
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            {isEn
              ? "Check available dates and book directly with no commissions."
              : "Consulta fechas disponibles y reserva directo sin comisiones."}
          </p>
        </div>
        <Link
          href="/reservar"
          className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-action px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-action-hover"
        >
          {isEn ? "Check availability" : "Consultar disponibilidad"}
        </Link>
      </div>
    </article>
  );
}

export default function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <PublicShell>
      <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-10" />}>
        <BlogPostBody params={params} />
      </Suspense>
    </PublicShell>
  );
}

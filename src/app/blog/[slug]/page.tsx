import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar } from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { ReferentialPhoto } from "@/components/public/referential-photo";
import { getPublishedPostBySlug, getPublishedPosts } from "@/lib/blog";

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

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  if (!post) notFound();

  const paragraphs = post.content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <PublicShell>
      <article className="mx-auto max-w-3xl px-4 py-10">
        <Link
          href="/blog"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand-action hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a Guía de Chepén
        </Link>

        {post.publishedAt ? (
          <p className="mt-4 flex items-center gap-1.5 text-xs font-medium text-text-secondary">
            <Calendar className="h-3.5 w-3.5 text-brand-action" />
            Publicado el{" "}
            {new Date(post.publishedAt).toLocaleDateString("es-PE", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </p>
        ) : null}

        <h1 className="mt-2 text-3xl font-bold leading-tight text-brand-deep">
          {post.title}
        </h1>
        <p className="mt-3 text-base text-text-secondary">{post.summary}</p>

        <div className="mt-6 overflow-hidden rounded-2xl border border-border-subtle">
          <ReferentialPhoto
            src={post.image}
            alt={post.title}
            className="h-64 w-full sm:h-80"
          />
        </div>

        <div className="mt-8 space-y-4 text-base leading-relaxed text-text-primary">
          {paragraphs.map((p, idx) => (
            <p key={idx}>{renderParagraphWithLinks(p)}</p>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border-subtle bg-surface p-6">
          <div>
            <h2 className="text-base font-bold text-brand-deep">
              ¿Planeas visitar Chepén?
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              Consulta fechas disponibles y reserva directo sin comisiones.
            </p>
          </div>
          <Link
            href="/reservar"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-action px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-action-hover"
          >
            Consultar disponibilidad
          </Link>
        </div>
      </article>
    </PublicShell>
  );
}

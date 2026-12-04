import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Calendar } from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { ReferentialPhoto } from "@/components/public/referential-photo";
import { getPublishedPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog de Chepén y del hostal | Hostal La Bombonera",
  description:
    "Guías prácticas sobre qué visitar en Chepén, cómo llegar y consejos para tu estadía en el Hostal La Bombonera.",
};

function formatPostDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function BlogPage() {
  const publishedPosts = await getPublishedPosts();

  return (
    <PublicShell>
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-brand-deep">
            <BookOpen className="h-3.5 w-3.5 text-brand-action" />
            Blog informativo
          </span>
          <h1 className="mt-3 text-3xl font-bold text-brand-deep">
            Guías de Chepén y del hostal
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Información útil para planificar tu viaje de trabajo, turismo o
            descanso en el centro de Chepén.
          </p>
        </div>

        {publishedPosts.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-border-subtle bg-surface p-8 text-center">
            <p className="text-base font-semibold text-brand-deep">
              Aún no hay artículos publicados.
            </p>
            <p className="mt-1 text-sm text-text-secondary">
              Pronto compartiremos guías y recomendaciones sobre Chepén.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {publishedPosts.map((post) => (
              <article
                key={post.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-xs transition hover:border-brand-light"
              >
                <ReferentialPhoto
                  src={post.image}
                  alt={post.title}
                  className="h-48 w-full"
                />
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    {post.publishedAt ? (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                        <Calendar className="h-3.5 w-3.5 text-brand-action" />
                        {formatPostDate(post.publishedAt)}
                      </p>
                    ) : null}
                    <h2 className="mt-2 text-lg font-bold leading-snug text-brand-deep">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="hover:text-brand-action"
                      >
                        {post.title}
                      </Link>
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-text-primary">
                      {post.summary}
                    </p>
                  </div>

                  <div className="mt-5">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand-action hover:text-brand-action-hover hover:underline"
                    >
                      Leer artículo
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </PublicShell>
  );
}

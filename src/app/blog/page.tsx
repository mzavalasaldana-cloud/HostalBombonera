import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Calendar } from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { ReferentialPhoto } from "@/components/public/referential-photo";
import { GuidePlaceCards } from "@/components/public/guide-place-cards";
import { getPublishedPosts } from "@/lib/blog";
import { getCurrentLocale, pickLocalizedField } from "@/lib/i18n-helpers";

export const metadata: Metadata = {
  title: "Guía de Chepén | Hostal La Bombonera",
  description:
    "Guía de Chepén: qué visitar (cerro Chepén, San José de Moro, Guadalupe, Pacatnamú, Pacasmayo), fiestas locales y consejos para tu estadía en el Hostal La Bombonera.",
};

function formatPostDate(iso: string | null, locale: "es" | "en"): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(locale === "en" ? "en-US" : "es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

async function BlogListContent() {
  const [publishedPosts, locale] = await Promise.all([
    getPublishedPosts(),
    getCurrentLocale(),
  ]);
  const isEn = locale === "en";

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-brand-deep">
          <BookOpen className="h-3.5 w-3.5 text-brand-action" />
          {isEn ? "Chepén Guide" : "Guía de Chepén"}
        </span>
        <h1 className="mt-3 text-3xl font-bold text-brand-deep">
          {isEn ? "Chepén Guide" : "Guía de Chepén"}
        </h1>
        <p className="mt-2 text-sm text-text-secondary">
          {isEn
            ? "Useful information to plan your business trip, tourism, or rest in downtown Chepén."
            : "Información útil para planificar tu viaje de trabajo, turismo o descanso en el centro de Chepén."}
        </p>
      </div>

      <GuidePlaceCards isEn={isEn} />

      <h2 className="mt-12 text-2xl font-bold text-brand-deep">
        {isEn ? "Articles & tips" : "Artículos y consejos"}
      </h2>

      {publishedPosts.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-border-subtle bg-surface p-8 text-center">
          <p className="text-base font-semibold text-brand-deep">
            {isEn ? "No articles published yet." : "Aún no hay artículos publicados."}
          </p>
          <p className="mt-1 text-sm text-text-secondary">
            {isEn
              ? "Soon we will share guides and tips about Chepén."
              : "Pronto compartiremos guías y recomendaciones sobre Chepén."}
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {publishedPosts.map((post) => {
            const titlePick = pickLocalizedField(post.title, post.titleEn, locale);
            const summaryPick = pickLocalizedField(post.summary, post.summaryEn, locale);
            const spanishOnly = titlePick.spanishOnly || summaryPick.spanishOnly;
            return (
              <article
                key={post.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-xs transition hover:border-brand-light"
              >
                <ReferentialPhoto
                  src={post.image}
                  alt={titlePick.text}
                  className="h-48 w-full"
                />
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {post.publishedAt ? (
                        <p className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                          <Calendar className="h-3.5 w-3.5 text-brand-action" />
                          {formatPostDate(post.publishedAt, locale)}
                        </p>
                      ) : null}
                      {spanishOnly ? (
                        <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-brand-deep">
                          Available in Spanish only
                        </span>
                      ) : null}
                    </div>
                    <h2 className="mt-2 text-lg font-bold leading-snug text-brand-deep">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="hover:text-brand-action"
                      >
                        {titlePick.text}
                      </Link>
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-text-primary">
                      {summaryPick.text}
                    </p>
                  </div>

                  <div className="mt-5">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand-action hover:text-brand-action-hover hover:underline"
                    >
                      {isEn ? "Read article" : "Leer artículo"}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function BlogPage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-10" />}>
        <BlogListContent />
      </Suspense>
    </PublicShell>
  );
}

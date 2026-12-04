import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getAllPostsForPanel } from "@/lib/blog";
import { BlogManager } from "@/components/panel/blog-manager";

async function BlogPanelContent() {
  await requireRole(["propietario"]);
  const allPosts = await getAllPostsForPanel();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-deep">
          Blog del Hostal (Solo propietario)
        </h1>
        <p className="text-sm text-text-secondary">
          Crea, edita, publica o despublica artículos informativos sobre Chepén
          y el hostal.
        </p>
      </div>

      <BlogManager initialPosts={allPosts} />
    </div>
  );
}

export default function PanelBlogPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando módulo de blog...
        </div>
      }
    >
      <BlogPanelContent />
    </Suspense>
  );
}

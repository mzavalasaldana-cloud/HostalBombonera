import type { MetadataRoute } from "next";
import { getPublishedPosts } from "@/lib/blog";
import { getPublicSiteUrl } from "@/lib/public-constants";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getPublicSiteUrl();
  const posts = await getPublishedPosts();

  const staticRoutes = [
    "",
    "/habitaciones",
    "/habitaciones/matrimonial",
    "/habitaciones/doble",
    "/servicios",
    "/bar-y-tienda",
    "/ubicacion",
    "/hospedaje-en-chepen",
    "/hostal-con-cochera-en-chepen",
    "/hospedaje-por-trabajo-en-chepen",
    "/hospedaje-cerca-de-san-jose-de-moro",
    "/blog",
    "/resenas",
    "/preguntas-frecuentes",
    "/reservar",
    "/regala-una-noche",
    "/legal/privacidad",
    "/legal/terminos",
    "/legal/cookies",
    "/legal/cancelacion-y-reembolsos",
    "/libro-de-reclamaciones",
  ];

  const postRoutes = posts.map((p) => `/blog/${p.slug}`);
  const allRoutes = [...staticRoutes, ...postRoutes];

  const entries: MetadataRoute.Sitemap = [];
  for (const route of allRoutes) {
    const alternates = {
      languages: {
        es: `${base}/es${route}`,
        en: `${base}/en${route}`,
      },
    };
    const priority = route === "" ? 1 : route === "/reservar" ? 0.9 : 0.7;
    const changeFrequency =
      route === "" || route === "/reservar" ? "daily" : "monthly";

    entries.push({
      url: `${base}/es${route}`,
      changeFrequency,
      priority,
      alternates,
    });
    entries.push({
      url: `${base}/en${route}`,
      changeFrequency,
      priority,
      alternates,
    });
  }

  return entries;
}

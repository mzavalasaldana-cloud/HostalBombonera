import type { MetadataRoute } from "next";
import { getPublicSiteUrl } from "@/lib/public-constants";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getPublicSiteUrl();
  const routes = [
    "",
    "/habitaciones",
    "/habitaciones/matrimonial",
    "/habitaciones/doble",
    "/servicios",
    "/ubicacion",
    "/blog",
    "/resenas",
    "/preguntas-frecuentes",
    "/reservar",
    "/legal/privacidad",
    "/legal/terminos",
    "/libro-de-reclamaciones",
  ];

  return routes.map((route) => ({
    url: `${base}${route}`,
    changeFrequency: route === "" || route === "/reservar" ? "daily" : "monthly",
    priority: route === "" ? 1 : route === "/reservar" ? 0.9 : 0.7,
  }));
}

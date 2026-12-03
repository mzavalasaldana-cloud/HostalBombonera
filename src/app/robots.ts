import type { MetadataRoute } from "next";
import { getPublicSiteUrl } from "@/lib/public-data";

export default function robots(): MetadataRoute.Robots {
  const base = getPublicSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/panel/", "/api/", "/reservar/confirmacion/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}

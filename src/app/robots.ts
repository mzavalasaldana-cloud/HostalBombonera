import type { MetadataRoute } from "next";
import { getPublicSiteUrl, isIndexingAllowed } from "@/lib/public-constants";

export default function robots(): MetadataRoute.Robots {
  if (!isIndexingAllowed()) {
    return {
      rules: [
        {
          userAgent: "*",
          disallow: "/",
        },
      ],
    };
  }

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

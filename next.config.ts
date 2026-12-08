import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const gaId = process.env.NEXT_PUBLIC_GA_ID?.trim();
const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim();

const scriptSrc = [
  "'self'",
  "'unsafe-inline'",
  ...(gaId ? ["https://www.googletagmanager.com"] : []),
  ...(pixelId ? ["https://connect.facebook.net"] : []),
].join(" ");

const connectSrc = [
  "'self'",
  "https://router.project-osrm.org",
  ...(gaId
    ? ["https://www.google-analytics.com", "https://analytics.google.com"]
    : []),
  ...(pixelId ? ["https://www.facebook.com"] : []),
].join(" ");

const imgSrc = [
  "'self'",
  "data:",
  "blob:",
  "https://tile.openstreetmap.org",
  ...(gaId ? ["https://www.google-analytics.com"] : []),
  ...(pixelId ? ["https://www.facebook.com"] : []),
].join(" ");

const cspHeader = [
  "default-src 'self'",
  `script-src ${scriptSrc}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src ${imgSrc}`,
  "font-src 'self' data:",
  `connect-src ${connectSrc}`,
  "frame-src 'self' https://www.google.com",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: cspHeader },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "geolocation=(self)",
          },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);

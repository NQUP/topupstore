import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  const origin = process.env.APP_URL;
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/orders", "/checkout"] }, ...(origin ? { sitemap: new URL("/sitemap.xml", origin).toString() } : {}) };
}

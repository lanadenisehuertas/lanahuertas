/*
 * The site's public address. Absolute URLs are required for share previews,
 * the canonical link and the sitemap. The old address,
 * portfolio-lanahuertas.vercel.app, still opens the same site, so the new one
 * is written out here: search engines are told of one address only.
 */
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL ? "https://lanahuertas.vercel.app" : "http://localhost:3000");

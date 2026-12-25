/** Dirección pública de la tienda, para compartir enlaces y para Google. */
export function siteUrl(): URL {
  const configured = process.env.NEXT_PUBLIC_BASE_URL;
  if (configured && URL.canParse(configured)) return new URL(configured);
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return new URL(vercel ? `https://${vercel}` : "http://localhost:3000");
}

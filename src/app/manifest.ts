import type { MetadataRoute } from "next";
import { storeInfo } from "@/data/store-info";

/** La tienda instalada en el celular. El panel tiene su propio manifest. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${storeInfo.name} · ${storeInfo.tagline}`,
    short_name: storeInfo.name,
    lang: "es-AR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0d0d0d",
    theme_color: "#0d0d0d",
    icons: [192, 512].map((size) => ({
      src: `/icons/tienda-${size}.png`,
      sizes: `${size}x${size}`,
      type: "image/png",
    })),
  };
}

import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Electro Lamyae, électroménager au Maroc",
    short_name: "Electro Lamyae",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#bfdcf5",
    lang: "fr-MA",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}

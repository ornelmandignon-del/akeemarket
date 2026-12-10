import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Akeemarket — Achetez malin, vendez librement",
    short_name: "Akeemarket",
    description: "Marketplace multi-vendeurs : mode, électronique, maison, beauté et artisanat.",
    start_url: "/",
    display: "standalone",
    background_color: "#F5F7FA",
    theme_color: "#0F4C81",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}

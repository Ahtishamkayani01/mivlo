import type { MetadataRoute } from "next";

// makes Mivlo installable ("Add to Home Screen") with the app icon
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mivlo",
    short_name: "Mivlo",
    description: "Share moments with the people you follow.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#e11d74",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

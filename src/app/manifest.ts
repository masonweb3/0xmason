import type { MetadataRoute } from "next";
import { assetUrl } from '@/lib/cdn';
import { site } from '@/lib/site';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: site.siteName, short_name: site.name,
    description: site.description,
    lang: "zh-CN", start_url: "/", scope: "/", display: "browser",
    background_color: "#fcfcfe", theme_color: "#16171a",
    icons: [
      { src: assetUrl('icons/icon-192.png'), sizes: "192x192", type: "image/webp", purpose: "any" },
      { src: assetUrl('icons/icon-512.png'), sizes: "512x512", type: "image/webp", purpose: "any" },
    ],
  };
}

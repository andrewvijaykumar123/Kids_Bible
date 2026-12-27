import type { MetadataRoute } from "next";
import { COMPANY_NAME, PRODUCT_NAME, PRODUCT_TAGLINE } from "@/lib/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${PRODUCT_NAME}: ${PRODUCT_TAGLINE}`,
    short_name: PRODUCT_NAME,
    description:
      `Read the Bible in your family's tradition (Protestant, Catholic, Orthodox or Anglican) with age shaped helps, stories, honest life questions and Scripture for ages 3-18. ${PRODUCT_NAME} is a product of ${COMPANY_NAME}.`,
    start_url: "/home",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#f7f1e5",
    theme_color: "#184653",
    categories: ["education", "books", "lifestyle"],
    lang: "en",
    dir: "ltr",
    icons: [
      {
        src: "/icons/icon-192-v3.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512-v3.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512-v3.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Read the Bible", short_name: "Bible", url: "/bible" },
      { name: "Today with Jesus", short_name: "Today", url: "/home" },
      { name: "Bible stories", short_name: "Stories", url: "/stories" },
      { name: "Bible games", short_name: "Games", url: "/games" },
      { name: "I need to talk", short_name: "Talk", url: "/companion" },
    ],
  };
}

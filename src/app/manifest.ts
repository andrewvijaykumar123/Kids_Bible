import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kids Bible — With you, always",
    short_name: "Kids Bible",
    description:
      "Read the complete 66-book Bible with age-shaped helps, stories, honest life questions, and Scripture for ages 3–18.",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#f7f1e5",
    theme_color: "#142b35",
    categories: ["education", "books", "lifestyle"],
    lang: "en",
    dir: "ltr",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Read the Bible", short_name: "Bible", url: "/bible" },
      { name: "Today with Jesus", short_name: "Today", url: "/home" },
      { name: "Bible stories", short_name: "Stories", url: "/stories" },
      { name: "I need to talk", short_name: "Talk", url: "/companion" },
    ],
  };
}

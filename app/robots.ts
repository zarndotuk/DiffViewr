import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/"
    },
    sitemap: "https://www.diffviewr.com/sitemap.xml",
    host: "https://www.diffviewr.com"
  };
}

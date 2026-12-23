import type { MetadataRoute } from "next";

const siteUrl = "https://www.diffviewr.com";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${siteUrl}/`,
      changeFrequency: "weekly",
      priority: 1
    },
    {
      url: `${siteUrl}/json-diff/`,
      changeFrequency: "monthly",
      priority: 0.8
    },
    {
      url: `${siteUrl}/yaml-diff/`,
      changeFrequency: "monthly",
      priority: 0.8
    },
    {
      url: `${siteUrl}/env-diff/`,
      changeFrequency: "monthly",
      priority: 0.8
    }
  ];
}

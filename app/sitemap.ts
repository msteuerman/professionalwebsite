import type { MetadataRoute } from "next";
import { builds } from "@/data/builds";
import { site } from "@/data/site";

// Required for `output: "export"` — generates sitemap.xml once at build time.
export const dynamic = "force-static";

const siteUrl = site.url;

// Static export still runs this at build time, emitting a plain sitemap.xml.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${siteUrl}/photography`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/builds`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    ...builds.map((b) => ({
      url: `${siteUrl}/builds/${b.slug}`,
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.5,
    })),
  ];
}

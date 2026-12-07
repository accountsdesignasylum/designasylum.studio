import { cache } from "react";
import { getBlueprintPageBySlug } from "@/cms/blueprintPages";
import {
  brandingStrategyFallback,
  type BrandingStrategyContent,
} from "@/cms/brandingStrategy";

export const SERVICE_FALLBACK_SLUGS = [
  "brand-systems",
  "branding-agency",
  "branding-agency-in-pune",
  "branding-strategy",
] as const;

export function isDesignedServiceSlug(slug: string) {
  const clean = slug.replace(/^\/+|\/+$/g, "").trim().toLowerCase();
  return (SERVICE_FALLBACK_SLUGS as readonly string[]).includes(clean);
}

export const getServicePageBySlug = cache(
  async (slug: string): Promise<BrandingStrategyContent | null> =>
    getBlueprintPageBySlug("service-pages", slug, {
      keyPrefix: "service",
      faqFallbackSlugs: ["brand-systems", "branding-agency"],
      designedSlugs: SERVICE_FALLBACK_SLUGS,
      staticFallbackSlugs: SERVICE_FALLBACK_SLUGS,
      slugFallback: brandingStrategyFallback,
    }),
);

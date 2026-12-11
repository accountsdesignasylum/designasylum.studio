import { revalidatePath, revalidateTag } from "next/cache";

export const CMS_CACHE_TAGS = {
  home: "cms:home",
  footer: "cms:footer",
  clients: "cms:clients",
  work: "cms:work",
  blogs: "cms:blogs",
  studio: "cms:studio",
  team: "cms:team",
  faq: "cms:faq",
  careers: "cms:careers",
  openRoles: "cms:open-roles",
  contact: "cms:contact",
  locations: "cms:locations",
  services: "cms:services",
  industries: "cms:industries",
  solutions: "cms:solutions",
} as const;

function invalidateTag(tag: string) {
  revalidateTag(tag, { expire: 0 });
}

/**
 * Targeted on-demand cache revalidation.
 * Only revalidates the exact tags and routes that depend on the updated collection or document.
 * Avoids full-site `revalidatePath("/", "layout")` wipes on normal collection edits.
 */
export function revalidateForCollection(collectionSlug: string, docSlug?: string) {
  try {
    const cleanSlug = docSlug?.replace(/^\/+|\/+$/g, "").trim();

    switch (collectionSlug) {
      case "case-studies":
      case "clients":
        invalidateTag(CMS_CACHE_TAGS.home);
        invalidateTag(CMS_CACHE_TAGS.clients);
        invalidateTag(CMS_CACHE_TAGS.work);
        revalidatePath("/");
        revalidatePath("/work");
        revalidatePath("/clients");
        if (cleanSlug) {
          revalidatePath(`/clients/${cleanSlug}`);
          revalidatePath(`/work/${cleanSlug}`);
        }
        break;

      case "blog-posts":
        invalidateTag(CMS_CACHE_TAGS.blogs);
        revalidatePath("/blogs");
        if (cleanSlug) {
          revalidatePath(`/blogs/${cleanSlug}`);
        }
        break;

      case "team-members":
        invalidateTag(CMS_CACHE_TAGS.team);
        invalidateTag(CMS_CACHE_TAGS.studio);
        revalidatePath("/team");
        revalidatePath("/studio");
        if (cleanSlug) {
          revalidatePath(`/team/${cleanSlug}`);
        }
        break;

      case "faq-items":
        invalidateTag(CMS_CACHE_TAGS.home);
        invalidateTag(CMS_CACHE_TAGS.faq);
        revalidatePath("/");
        revalidatePath("/faq");
        break;

      case "faq-details":
        invalidateTag(CMS_CACHE_TAGS.faq);
        revalidatePath("/faq");
        if (cleanSlug) {
          revalidatePath(`/faq/${cleanSlug}`);
        }
        break;

      case "services":
      case "service-pages":
        invalidateTag(CMS_CACHE_TAGS.services);
        invalidateTag(CMS_CACHE_TAGS.footer);
        if (cleanSlug) {
          revalidatePath(`/services/${cleanSlug}`);
        }
        break;

      case "industry-pages":
        invalidateTag(CMS_CACHE_TAGS.industries);
        invalidateTag(CMS_CACHE_TAGS.footer);
        if (cleanSlug) {
          revalidatePath(`/industries/${cleanSlug}`);
        }
        break;

      case "solution-pages":
        invalidateTag(CMS_CACHE_TAGS.solutions);
        invalidateTag(CMS_CACHE_TAGS.footer);
        if (cleanSlug) {
          revalidatePath(`/solutions/${cleanSlug}`);
        }
        break;

      case "work-service-pages":
        invalidateTag(CMS_CACHE_TAGS.work);
        invalidateTag(CMS_CACHE_TAGS.footer);
        revalidatePath("/work");
        if (cleanSlug) {
          revalidatePath(`/work/${cleanSlug}`);
        }
        break;

      case "location-pages":
        invalidateTag(CMS_CACHE_TAGS.locations);
        if (cleanSlug) {
          revalidatePath(`/locations/${cleanSlug}`);
        }
        break;

      case "testimonials":
      case "client-logos":
      case "featured-projects":
      case "portfolio-items":
      case "pain-points":
      case "homepage-case-studies":
        invalidateTag(CMS_CACHE_TAGS.home);
        revalidatePath("/");
        break;

      case "media":
        // Media files are served via Blob CDN with random suffixes; no page re-renders needed
        break;

      default:
        invalidateTag(CMS_CACHE_TAGS.home);
        revalidatePath("/");
        break;
    }
  } catch (error) {
    console.warn("[revalidate] Skipping on-demand collection revalidation:", error);
  }
}

export function revalidateForGlobal(globalSlug: string) {
  try {
    switch (globalSlug) {
      case "work-page":
        invalidateTag(CMS_CACHE_TAGS.work);
        revalidatePath("/work");
        break;
      case "clients-index":
        invalidateTag(CMS_CACHE_TAGS.clients);
        revalidatePath("/clients");
        break;
      case "clients-grid":
      case "clients-grid-global":
        invalidateTag(CMS_CACHE_TAGS.home);
        invalidateTag(CMS_CACHE_TAGS.clients);
        revalidatePath("/");
        revalidatePath("/clients");
        break;
      case "homepage-industries":
        invalidateTag(CMS_CACHE_TAGS.home);
        revalidatePath("/");
        break;
      case "team-page":
        invalidateTag(CMS_CACHE_TAGS.team);
        revalidatePath("/team");
        break;
      case "studio-page":
        invalidateTag(CMS_CACHE_TAGS.studio);
        revalidatePath("/studio");
        break;
      case "faq-page":
        invalidateTag(CMS_CACHE_TAGS.faq);
        revalidatePath("/faq");
        break;
      case "faq-detail":
        invalidateTag(CMS_CACHE_TAGS.faq);
        revalidatePath("/faq");
        revalidatePath("/faq/[slug]", "page");
        break;
      case "careers-page":
        invalidateTag(CMS_CACHE_TAGS.careers);
        revalidatePath("/why-design-asylum");
        break;
      case "open-roles-page":
        invalidateTag(CMS_CACHE_TAGS.openRoles);
        revalidatePath("/open-roles");
        revalidatePath("/open-roles/[slug]", "page");
        break;
      case "contact-page":
        invalidateTag(CMS_CACHE_TAGS.contact);
        revalidatePath("/contact");
        break;
      case "blog-index":
        invalidateTag(CMS_CACHE_TAGS.blogs);
        revalidatePath("/blogs");
        break;
      case "site-footer":
        invalidateTag(CMS_CACHE_TAGS.footer);
        revalidatePath("/", "layout");
        break;
      default:
        invalidateTag(CMS_CACHE_TAGS.home);
        revalidatePath("/");
        break;
    }
  } catch (error) {
    console.warn("[revalidate] Skipping on-demand global revalidation:", error);
  }
}

/**
 * Backward compatibility alias.
 */
export function revalidateMarketingPages(slug?: string) {
  revalidateForCollection("case-studies", slug);
}

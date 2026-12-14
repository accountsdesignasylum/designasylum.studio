import { cache } from "react";
import { cmsCache } from "@/cms/cache";
import { CMS_CACHE_TAGS } from "@/cms/revalidate";
import { getPayloadClient } from "@/cms/getPayload";
import {
  preloadClientCardData,
  resolveClientCardMedia,
  type ClientRelationInput,
} from "@/cms/clientCardMedia";
import { workFilters, workProjects, type WorkFilterId } from "@/data/workPage";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export type WorkContent = {
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImage?: unknown;
  noIndex?: boolean | null;
  breadcrumbCurrent: string;
  heading: string;
  filters: { id: WorkFilterId; label: string }[];
  projects: {
    id: string;
    name: string;
    service: string;
    image: string;
    category: string;
    href: string;
  }[];
};

function text(value: string | null | undefined, fallback: string) {
  const trimmed = value?.trim();
  return trimmed || fallback;
}

const fallback: WorkContent = {
  breadcrumbCurrent: "Work",
  heading: "Worked with companies from a diverse set of industries",
  filters: workFilters.map((filter) => ({ id: filter.id, label: filter.label })),
  projects: workProjects.map((project) => ({ ...project, href: "#" })),
};

const fetchWorkPage = cmsCache(
  async (): Promise<WorkContent> => {
    const payload = await getPayloadClient();
    if (!payload) return fallback;

    try {
      const doc = (await payload.findGlobal({
        slug: "work-page" as "site-footer",
        depth: 1,
      })) as unknown as {
        breadcrumbCurrent?: string | null;
        heading?: string | null;
        filters?: Array<{ filterId?: string | null; label?: string | null } | null> | null;
        projects?: Array<{
          client?: ClientRelationInput;
          image?: unknown;
          name?: string | null;
          service?: string | null;
          category?: string | null;
          href?: string | null;
          order?: number | string | null;
        } | null> | null;
      };

      const filters = (doc.filters || [])
        .map((row) => {
          const label = row?.label?.trim() || "";
          const id = (row?.filterId?.trim() || slugify(label)).toLowerCase();
          if (!label || !id) return null;
          return { id: id as WorkFilterId, label };
        })
        .filter((row): row is { id: WorkFilterId; label: string } => Boolean(row));

      const rawProjects = doc.projects || [];
      const preloaded = await preloadClientCardData(payload, rawProjects);

      const resolved = await Promise.all(
        rawProjects.map(async (row, index) => {
          const linkedClient =
            row?.client && typeof row.client === "object" ? row.client : null;
          const name = row?.name?.trim() || linkedClient?.name?.trim() || "";
          const category = row?.category?.trim() || "";
          if (!name || !category) return null;

          const designed = fallback.projects[index];
          const designedImage =
            designed?.image && designed.name.toLowerCase() === name.toLowerCase()
              ? designed.image
              : null;

          const { image, href } = await resolveClientCardMedia({
            payload,
            client: row?.client,
            rowImage: row?.image,
            rowHref: row?.href,
            name,
            designedImage,
            defaultImage: "/assets/images/work/01.png",
            preloaded,
          });

          const rawOrder = row?.order;
          const order =
            typeof rawOrder === "number" && !Number.isNaN(rawOrder)
              ? rawOrder
              : typeof rawOrder === "string" && /^\d+/.test(rawOrder)
                ? parseInt(rawOrder, 10)
                : index + 1;

          return {
            order,
            project: {
              id: `work-${index}`,
              name,
              service: row?.service?.trim() || designed?.service || "",
              image,
              category,
              href,
            },
          };
        }),
      );

      const projects = resolved
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
        .sort((a, b) => a.order - b.order)
        .map((item) => item.project);

      return {
        metaTitle: (doc as Record<string, unknown>).metaTitle ? String((doc as Record<string, unknown>).metaTitle) : null,
        metaDescription: (doc as Record<string, unknown>).metaDescription ? String((doc as Record<string, unknown>).metaDescription) : null,
        ogImage: (doc as Record<string, unknown>).ogImage ?? null,
        noIndex: Boolean((doc as Record<string, unknown>).noIndex),
        breadcrumbCurrent: text(doc.breadcrumbCurrent, fallback.breadcrumbCurrent),
        heading: text(doc.heading, fallback.heading),
        filters: filters.length ? filters : fallback.filters,
        projects: projects.length ? projects : fallback.projects,
      };

    } catch (error) {
      console.warn("[cms] work page fallback", error);
      return fallback;
    }
  },
  ["work-page"],
  [CMS_CACHE_TAGS.work],
);

export const getWorkPage = cache(async () => fetchWorkPage());

/** Cover already shown for this client on the Work page, if that card resolved one. */
export async function workCoverForName(name: string): Promise<string> {
  const trimmed = name.trim().toLowerCase();
  if (!trimmed) return "";
  const page = await getWorkPage();
  return (
    page.projects.find((project) => project.name.trim().toLowerCase() === trimmed)?.image ||
    ""
  );
}

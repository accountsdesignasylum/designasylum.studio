import { existsSync } from "node:fs";
import path from "node:path";
import { cache } from "react";
import type { Where } from "payload";
import { cmsCache } from "@/cms/cache";
import { CMS_CACHE_TAGS } from "@/cms/revalidate";
import { getPayloadClient } from "@/cms/getPayload";
import { isVideoMedia, isVideoSrc, publicBlobUrl, resolveMediaAlt, resolveMediaUrl } from "@/cms/media";
import { storedImage } from "@/cms/storedImage";
import type { ClientHubNavItem } from "@/cms/types";
import {
  featuredProjects as fallbackProjects,
  type FeaturedProject,
} from "@/data/projects";
import {
  portfolioItems as fallbackPortfolio,
  type PortfolioItem,
} from "@/data/portfolio";
import { painPoints as fallbackPainPoints, type PainPoint } from "@/data/painPoints";
import {
  clientLogos as fallbackLogos,
  clientsGridRows as fallbackGridRows,
  marqueeRow1 as fallbackMarquee1,
  marqueeRow2 as fallbackMarquee2,
  type ClientLogo,
} from "@/data/clients";
import { caseStudies as fallbackCaseStudies, type CaseStudy } from "@/data/caseStudies";
import {
  testimonials as fallbackTestimonials,
  type Testimonial,
} from "@/data/testimonials";
import { faqItems as fallbackFaq, type FaqItem } from "@/data/faq";
import { workCoverForName } from "@/cms/workPage";
import {
  FOOTER_COLUMNS as fallbackFooterColumns,
  AI_LINKS as fallbackAiLinks,
  footerLinkHref,
  type FooterColumn,
  type FooterLink,
} from "@/data/footer";
import {
  clientHubNavItems as fallbackNavItems,
  sevenloopAbout,
  sevenloopLogoDesign,
  sevenloopWebsiteDesign,
  sevenloopProjectBrochure,
  sevenloopBrandVideo,
  sevenloopBehindTheScenes,
  sevenloopCaseStudy,
  sevenloopPartnership,
  sevenloopTransformation,
  sevenloopProjectTeam,
} from "@/data/clientHub";
import {
  sevenloopCaseStudyHero,
  sevenloopCaseStudyDetails,
  sevenloopCaseStudyGallery,
  sevenloopCaseStudyViewAllClients,
  type CaseStudyMediaFrame,
} from "@/data/caseStudyPage";
import {
  caseStudyPath,
  clientHubPath,
  relatedId,
  relatedSlug,
  resolvedClientHref,
} from "@/cms/urls";

type LabelRow = { label?: string | null } | string | null | undefined;

function labels(rows: LabelRow[] | null | undefined): string[] {
  if (!rows?.length) return [];
  return rows
    .map((row) => (typeof row === "string" ? row : row?.label?.trim() || ""))
    .filter(Boolean);
}

function texts(
  rows: Array<{ text?: string | null } | string | null | undefined> | null | undefined,
): string[] {
  if (!rows?.length) return [];
  return rows
    .map((row) => (typeof row === "string" ? row : row?.text?.trim() || ""))
    .filter(Boolean);
}

const mediaDir = path.join(process.cwd(), "media");

/**
 * `resolveMediaUrl` returns a public Blob URL for editor uploads when Blob is
 * configured. If it is still `/api/media/file/...`, the bytes are only usable
 * when they exist on disk. Otherwise keep the seeded public asset so
 * next/image does not 500 on an empty serverless disk.
 */
function safeMediaUrl(value: unknown): string | null {
  const src = resolveMediaUrl(value);
  if (!src?.startsWith("/api/media/file/")) return src;

  const filename = decodeURIComponent(src.slice("/api/media/file/".length).split("?")[0]);
  const onDisk = path.basename(filename);
  if (onDisk && existsSync(path.join(mediaDir, onDisk))) return src;

  // If Blob storage is configured, attempt resolution to public Blob CDN
  const blobUrl = publicBlobUrl(filename);
  if (blobUrl) return blobUrl;

  if (value && typeof value === "object" && "sourcePath" in value) {
    const sourcePath = (value as { sourcePath?: string | null }).sourcePath?.trim();
    if (sourcePath?.startsWith("/")) return sourcePath;
  }

  return null;
}

type CmsImageRow = {
  image?: unknown;
  src?: string | null;
  alt?: string | null;
} | null | undefined;

function image(value: CmsImageRow, fallback: { src: string; alt: string }) {
  const src = safeMediaUrl(value?.image) || value?.src?.trim() || null;
  if (!src) return fallback;
  return {
    src,
    alt: value?.alt?.trim() || resolveMediaAlt(value?.image) || fallback.alt,
  };
}

type CmsSide = {
  image?: unknown;
  alt?: string | null;
} | null | undefined;

function positivePixelSize(value: unknown): { width: number; height: number } | null {
  if (!value || typeof value !== "object") return null;
  const width = "width" in value ? (value as { width?: unknown }).width : undefined;
  const height = "height" in value ? (value as { height?: unknown }).height : undefined;
  if (typeof width === "number" && width > 0 && typeof height === "number" && height > 0) {
    return { width, height };
  }
  return null;
}

function still(
  value: CmsSide | unknown,
  fallback: { src: string; alt: string } | null,
): { src: string; alt: string; width?: number; height?: number } | null {
  if (!value) return fallback;
  const directImage =
    typeof value === "object" && value !== null && "image" in value
      ? (value as { image?: unknown }).image
      : undefined;
  // When value is a wrapper {image: <MediaDoc>, alt: '...'}, only resolve via
  // directImage. The wrapper has no url/filename/sourcePath, so safeMediaUrl(value)
  // would always return null and is a wasted call.
  const src =
    safeMediaUrl(directImage !== undefined ? directImage : value) ||
    null;
  if (!src) {
    console.warn("[cms] still(): could not resolve src for media", {
      hasDirectImage: directImage !== undefined,
      directImageType: typeof directImage,
      directImageKeys:
        directImage && typeof directImage === "object"
          ? Object.keys(directImage as object).join(",")
          : null,
    });
    return fallback;
  }
  const alt =
    (typeof value === "object" && value !== null && "alt" in value
      ? (value as { alt?: string | null }).alt?.trim()
      : null) ||
    resolveMediaAlt(directImage) ||
    resolveMediaAlt(value) ||
    fallback?.alt ||
    "";
  const size = positivePixelSize(
    directImage !== undefined && directImage !== null ? directImage : value,
  );
  return size ? { src, alt, width: size.width, height: size.height } : { src, alt };
}

function mapGallery(
  rows:
    | {
        layout?: "full" | "split" | null;
        image?: unknown;
        alt?: string | null;
        left?: CmsSide;
        right?: CmsSide;
      }[]
    | null
    | undefined,
  fallback: CaseStudyMediaFrame[],
): CaseStudyMediaFrame[] {
  if (!rows?.length) return fallback;
  const mapped = rows.flatMap((row, i) => {
    const layout = row.layout === "split" ? "split" : "full";
    const fallbackFrame = fallback.length ? fallback[i % fallback.length] : undefined;
    const fallbackStill = fallbackFrame?.image || fallback[0]?.image || { src: "", alt: "" };
    const image = still(
      { image: row.image, alt: row.alt },
      layout === "full" ? fallbackStill : null,
    );
    const left = still(
      row.left,
      layout === "split" ? fallbackFrame?.left || fallbackStill : null,
    );
    const right = still(
      row.right,
      layout === "split" ? fallbackFrame?.right || fallbackStill : null,
    );
    if (layout === "split" && !left && !right) return [];
    if (layout === "full" && !image) return [];
    return [
      {
        layout,
        image: image || fallbackStill,
        left,
        right,
      } satisfies CaseStudyMediaFrame,
    ];
  });
  return mapped.length ? mapped : fallback;
}

function images(
  rows: CmsImageRow[] | null | undefined,
  fallback: { src: string; alt: string }[],
) {
  const mapped = (rows || [])
    .map((row, i) => {
      const resolved = safeMediaUrl(row?.image) || row?.src?.trim();
      if (!resolved) return null;
      return image(row, fallback[i] || { src: resolved, alt: "" });
    })
    .filter((row): row is { src: string; alt: string } => Boolean(row));
  return mapped.length ? mapped : fallback;
}

function asClientDoc(value: unknown): {
  slug?: string | null;
  projectType?: "hub" | "direct" | null;
  featuredStudy?: unknown;
} | null {
  if (!value || typeof value !== "object") return null;
  return value as {
    slug?: string | null;
    projectType?: "hub" | "direct" | null;
    featuredStudy?: unknown;
  };
}

type PayloadApi = NonNullable<Awaited<ReturnType<typeof getPayloadClient>>>;

type LoadedClient = {
  id?: string | number;
  slug?: string | null;
  projectType?: "hub" | "direct" | null;
  featuredStudy?: unknown;
};

type HrefLookups = {
  clientsById: Map<string, LoadedClient>;
  studySlugByClientId: Map<string, string>;
  studiesById: Map<string, { slug?: string | null; client?: unknown }>;
  clientSlugById: Map<string, string>;
};

function emptyHrefLookups(): HrefLookups {
  return {
    clientsById: new Map(),
    studySlugByClientId: new Map(),
    studiesById: new Map(),
    clientSlugById: new Map(),
  };
}

function rememberStudySlug(
  map: Map<string, string>,
  clientId: string | number | null | undefined,
  slug: string | null | undefined,
) {
  const clean = slug?.trim();
  if (clientId == null || !clean || map.has(String(clientId))) return;
  map.set(String(clientId), clean);
}

function fieldId(value: unknown): string | number | null {
  if (!value || typeof value !== "object" || !("id" in value)) return null;
  const id = (value as { id?: string | number }).id;
  return id ?? null;
}

/**
 * One clients query plus one case-study query for a whole card list.
 * Href rules match the previous per-row lookups.
 */
async function preloadHrefLookups(
  payload: PayloadApi,
  clientFields: unknown[],
  studyFields: unknown[] = [],
): Promise<HrefLookups> {
  const lookups = emptyHrefLookups();
  const clientIds = new Set<string>();
  const directIds = new Set<string>();
  const studyIds = new Set<string>();

  for (const field of clientFields) {
    const embedded = asClientDoc(field);
    if (embedded?.slug) {
      if (embedded.projectType === "direct" && !relatedSlug(embedded.featuredStudy as never)) {
        const id = fieldId(field);
        if (id != null) directIds.add(String(id));
      }
      continue;
    }
    if (typeof field === "number" || (typeof field === "string" && field.trim())) {
      clientIds.add(String(field));
    }
  }

  for (const field of studyFields) {
    const embedded = asStudyDoc(field);
    const studySlug = embedded?.slug?.trim();
    if (studySlug) {
      if (!asClientDoc(embedded?.client)?.slug?.trim()) {
        const clientId = relatedId(embedded?.client as never);
        if (clientId != null) clientIds.add(String(clientId));
      }
      continue;
    }
    if (typeof field === "number" || (typeof field === "string" && field.trim())) {
      studyIds.add(String(field));
    }
  }

  const [clientResult, studyResult] = await Promise.all([
    clientIds.size
      ? payload
          .find({
            collection: "clients",
            where: { id: { in: Array.from(clientIds) } },
            limit: clientIds.size,
            depth: 1,
          })
          .catch(() => null)
      : Promise.resolve(null),
    studyIds.size
      ? payload
          .find({
            collection: "case-studies",
            where: { id: { in: Array.from(studyIds) } },
            limit: studyIds.size,
            depth: 1,
          })
          .catch(() => null)
      : Promise.resolve(null),
  ]);

  if (clientResult) {
    for (const doc of clientResult.docs) {
      lookups.clientsById.set(String(doc.id), doc);
      if (doc.slug) lookups.clientSlugById.set(String(doc.id), doc.slug);
      if (!resolvedClientHref(doc) && doc.projectType === "direct" && doc.id != null) {
        directIds.add(String(doc.id));
      }
    }
  }

  if (studyResult) {
    for (const doc of studyResult.docs) {
      lookups.studiesById.set(String(doc.id), { slug: doc.slug, client: doc.client });
    }
  }

  if (directIds.size) {
    try {
      const studies = await payload.find({
        collection: "case-studies",
        where: { client: { in: Array.from(directIds) } },
        limit: Math.min(500, directIds.size * 5),
        depth: 0,
      });
      for (const study of studies.docs) {
        const clientId =
          typeof study.client === "object" && study.client !== null && "id" in study.client
            ? (study.client as { id?: string | number }).id
            : study.client;
        rememberStudySlug(
          lookups.studySlugByClientId,
          clientId as string | number | null,
          study.slug,
        );
      }
    } catch {
      /* fall through — unresolved rows keep their fallback href */
    }
  }

  return lookups;
}

function hrefFromClientField(
  lookups: HrefLookups,
  clientField: unknown,
  fallback: string,
): string {
  const embedded = asClientDoc(clientField);
  if (embedded?.slug) {
    const href = resolvedClientHref({
      slug: embedded.slug,
      projectType: embedded.projectType,
      featuredStudy: embedded.featuredStudy as never,
    });
    if (href) return href;

    if (embedded.projectType === "direct") {
      const clientId = fieldId(clientField);
      if (clientId != null) {
        const studySlug = lookups.studySlugByClientId.get(String(clientId));
        if (studySlug) return caseStudyPath(embedded.slug, studySlug);
      }
    }
  }

  if (typeof clientField === "number" || typeof clientField === "string") {
    const client = lookups.clientsById.get(String(clientField));
    if (client) {
      const href = resolvedClientHref({
        slug: client.slug,
        projectType: client.projectType,
        featuredStudy: client.featuredStudy as never,
      });
      if (href) return href;
      if (client.projectType === "direct") {
        const studySlug =
          client.id != null ? lookups.studySlugByClientId.get(String(client.id)) : undefined;
        if (studySlug && client.slug) {
          return caseStudyPath(client.slug, studySlug);
        }
      }
    }
  }

  return fallback;
}

function asStudyDoc(value: unknown): {
  slug?: string | null;
  client?: unknown;
} | null {
  if (!value || typeof value !== "object") return null;
  return value as { slug?: string | null; client?: unknown };
}

/**
 * Homepage row → a specific case study. Unlike hrefFromClientField this
 * targets one project directly, so it works for hub and direct clients alike.
 */
function hrefFromStudyField(
  lookups: HrefLookups,
  studyField: unknown,
  fallback: string,
): string {
  const embedded = asStudyDoc(studyField);
  const studySlug = embedded?.slug?.trim();

  if (studySlug) {
    const clientSlug = asClientDoc(embedded?.client)?.slug?.trim();
    if (clientSlug) return caseStudyPath(clientSlug, studySlug);

    const clientId = relatedId(embedded?.client as never);
    if (clientId != null) {
      const slug =
        lookups.clientSlugById.get(String(clientId)) ||
        lookups.clientsById.get(String(clientId))?.slug?.trim();
      if (slug) return caseStudyPath(slug, studySlug);
    }
  }

  if (typeof studyField === "number" || typeof studyField === "string") {
    const study = lookups.studiesById.get(String(studyField));
    const slug = study?.slug?.trim();
    const clientSlug = asClientDoc(study?.client)?.slug?.trim();
    if (slug && clientSlug) return caseStudyPath(clientSlug, slug);
  }

  return fallback;
}

function studyHrefFromRelation(
  clientSlug: string,
  relation: unknown,
  fallback: string,
): string {
  const studySlug = relatedSlug(relation as never);
  if (studySlug) return caseStudyPath(clientSlug, studySlug);
  return fallback;
}

/**
 * Per-section hub link. Unlike the main Case Study CTA there is no fallback —
 * a section with no study picked stays a plain, non-clickable visual.
 */
function optionalStudyHref(clientSlug: string, relation: unknown): string | null {
  const studySlug = relatedSlug(relation as never);
  return studySlug ? caseStudyPath(clientSlug, studySlug) : null;
}

function logoCell(logo: ClientLogo): ClientLogo {
  return {
    name: logo.name,
    image: logo.image,
    width: logo.width,
    height: logo.height,
  };
}

const HERO_ROW1 = 4;
const HERO_ROW2 = 5;
const GRID_ROW = 4;

export function distributeLogosTriangle<T>(items: T[]): { row1: T[]; row2: T[] } {
  const n = items.length;
  if (n <= 0) return { row1: [], row2: [] };
  if (n === 1) return { row1: items, row2: [] };
  if (n === 2) return { row1: items, row2: [] };
  const topCount = Math.floor(n / 2);
  return {
    row1: items.slice(0, topCount),
    row2: items.slice(topCount),
  };
}

/**
 * Designed cells stay in place. When saved logos are present, the hero marquee
 * arranges them dynamically in a centered triangle / pyramid layout (fewer than 9
 * logos auto-align cleanly). Clients grid rows replace cells in order.
 */
export function logosToLayouts(logos: ClientLogo[]) {
  const slots = [...fallbackMarquee1, ...fallbackMarquee2, ...fallbackGridRows.flat()].map(
    logoCell,
  );

  logos.forEach((logo, index) => {
    if (index < slots.length) slots[index] = logoCell(logo);
  });

  const gridStart = HERO_ROW1 + HERO_ROW2;
  const marquee = logos.length
    ? distributeLogosTriangle(logos.map(logoCell))
    : {
        row1: slots.slice(0, HERO_ROW1),
        row2: slots.slice(HERO_ROW1, gridStart),
      };

  return {
    logos: logos.map(logoCell),
    marqueeRow1: marquee.row1,
    marqueeRow2: marquee.row2,
    clientsGridRows: [
      slots.slice(gridStart, gridStart + GRID_ROW),
      slots.slice(gridStart + GRID_ROW, gridStart + GRID_ROW * 2),
    ],
  };
}

const fetchFeaturedProjects = cmsCache(
  async (): Promise<FeaturedProject[]> => {
    const payload = await getPayloadClient();
    if (!payload) return fallbackProjects;

    try {
      const result = await payload.find({
        collection: "featured-projects",
        sort: "order",
        limit: 100,
        depth: 1,
      });
      if (!result.docs.length) return fallbackProjects;
      const lookups = await preloadHrefLookups(
        payload,
        result.docs.map((doc) => doc.client),
      );
      const mapped = (
        await Promise.all(
          result.docs.map(async (doc, index) => {
            const own = safeMediaUrl(doc.image);
            let fromWork = "";
            if (!own) {
              fromWork = await workCoverForName(String(doc.name || ""));
              const clientName =
                doc.client && typeof doc.client === "object" && "name" in doc.client
                  ? String((doc.client as { name?: string | null }).name || "")
                  : "";
              if (!fromWork && clientName) fromWork = await workCoverForName(clientName);
            }
            const src =
              own ||
              fromWork ||
              fallbackProjects[index % fallbackProjects.length]?.image ||
              fallbackProjects[0].image;
            return {
              name: String(doc.name),
              description: String(doc.description),
              metric: String(doc.metric || ""),
              metricLabel: String(doc.metricLabel || ""),
              image: src,
              alt: String(doc.alt || resolveMediaAlt(doc.image) || `${doc.name} preview`),
              href: hrefFromClientField(lookups, doc.client, "#"),
            };
          }),
        )
      ).filter((row): row is FeaturedProject => Boolean(row));
      return mapped.length ? mapped : fallbackProjects;
    } catch (error) {
      console.warn("[cms] featured projects fallback", error);
      return fallbackProjects;
    }
  },
  ["featured-projects"],
  [CMS_CACHE_TAGS.home],
);

export const getFeaturedProjects = cache(async () => fetchFeaturedProjects());

type OwnedPortfolioStudy = { id: string; slug: string };

function portfolioClientOf(field: unknown, lookups: HrefLookups): LoadedClient | null {
  const embedded = asClientDoc(field);
  if (embedded?.slug) {
    const id = fieldId(field);
    return {
      id: id ?? undefined,
      slug: embedded.slug,
      projectType: embedded.projectType,
      featuredStudy: embedded.featuredStudy,
    };
  }
  if (typeof field === "number" || typeof field === "string") {
    return lookups.clientsById.get(String(field)) ?? null;
  }
  return null;
}

function featuredStudyParts(value: unknown): {
  id: string | number | null;
  slug: string | null;
  client: unknown;
} {
  if (typeof value === "number" || (typeof value === "string" && value.trim())) {
    return { id: value, slug: null, client: null };
  }
  const study = asStudyDoc(value);
  if (!study) return { id: null, slug: null, client: null };
  return {
    id: relatedId(value as never),
    slug: study.slug?.trim() || null,
    client: study.client ?? null,
  };
}

function featuredOwnerKind(
  owner: unknown,
  client: LoadedClient,
): "own" | "other" | "unknown" {
  const ownerSlug = asClientDoc(owner)?.slug?.trim();
  const clientSlug = client.slug?.trim();
  if (ownerSlug && clientSlug) return ownerSlug === clientSlug ? "own" : "other";
  const ownerId = relatedId(owner as never);
  if (ownerId != null && client.id != null) {
    return String(ownerId) === String(client.id) ? "own" : "other";
  }
  return "unknown";
}

function studyOwnerId(clientField: unknown): string | number | null {
  if (typeof clientField === "object" && clientField !== null && "id" in clientField) {
    return (clientField as { id?: string | number }).id ?? null;
  }
  if (typeof clientField === "number" || typeof clientField === "string") return clientField;
  return null;
}

/**
 * Portfolio cards only. A direct client links to a case study it owns.
 * A featured study owned by another client does not become the card URL.
 */
async function portfolioStudyIndex(
  payload: PayloadApi,
  clients: LoadedClient[],
): Promise<{ owned: Map<string, OwnedPortfolioStudy[]>; foreignFeaturedIds: Set<string> }> {
  const owned = new Map<string, OwnedPortfolioStudy[]>();
  const foreignFeaturedIds = new Set<string>();
  const directIds = new Set<string>();
  for (const client of clients) {
    if (client.projectType === "hub" || client.id == null) continue;
    directIds.add(String(client.id));
  }
  if (!directIds.size) return { owned, foreignFeaturedIds };

  try {
    const studies = await payload.find({
      collection: "case-studies",
      where: { client: { in: Array.from(directIds) } },
      limit: Math.min(500, directIds.size * 5),
      depth: 0,
    });
    for (const study of studies.docs) {
      const ownerId = studyOwnerId(study.client);
      const slug = study.slug?.trim();
      if (ownerId == null || !slug || study.id == null) continue;
      const key = String(ownerId);
      const list = owned.get(key) ?? [];
      list.push({ id: String(study.id), slug });
      owned.set(key, list);
    }
  } catch {
    return { owned, foreignFeaturedIds };
  }

  const unresolved = new Set<string>();
  for (const client of clients) {
    if (client.projectType === "hub" || client.id == null) continue;
    const featured = featuredStudyParts(client.featuredStudy);
    if (featured.id == null) continue;
    const ownedStudies = owned.get(String(client.id)) ?? [];
    if (ownedStudies.some((study) => study.id === String(featured.id))) continue;
    if (featuredOwnerKind(featured.client, client) !== "unknown") continue;
    unresolved.add(String(featured.id));
  }

  if (!unresolved.size) return { owned, foreignFeaturedIds };

  try {
    const extra = await payload.find({
      collection: "case-studies",
      where: { id: { in: Array.from(unresolved) } },
      limit: unresolved.size,
      depth: 0,
    });
    const found = new Set<string>();
    for (const study of extra.docs) {
      if (study.id == null) continue;
      const studyId = String(study.id);
      found.add(studyId);
      const ownerId = studyOwnerId(study.client);
      const slug = study.slug?.trim();
      const key = ownerId == null ? null : String(ownerId);
      if (key && slug && directIds.has(key)) {
        const list = owned.get(key) ?? [];
        if (!list.some((row) => row.id === studyId)) {
          list.unshift({ id: studyId, slug });
          owned.set(key, list);
        }
      } else {
        foreignFeaturedIds.add(studyId);
      }
    }
    for (const id of unresolved) {
      if (!found.has(id)) foreignFeaturedIds.add(id);
    }
  } catch {
    for (const id of unresolved) foreignFeaturedIds.add(id);
  }

  return { owned, foreignFeaturedIds };
}

function portfolioCardHref(
  client: LoadedClient | null,
  owned: Map<string, OwnedPortfolioStudy[]>,
  foreignFeaturedIds: Set<string>,
): string {
  if (!client) return "#";
  const slug = client.slug?.trim();
  if (!slug) return "#";
  if (client.projectType === "hub") return clientHubPath(slug);

  const ownedStudies = client.id != null ? (owned.get(String(client.id)) ?? []) : [];
  const featured = featuredStudyParts(client.featuredStudy);
  const hasFeatured = featured.id != null || Boolean(featured.slug);
  const ownerKind = hasFeatured ? featuredOwnerKind(featured.client, client) : "unknown";
  const featuredId = featured.id != null ? String(featured.id) : null;
  const listed = featuredId != null && ownedStudies.some((study) => study.id === featuredId);
  const markedForeign = featuredId != null && foreignFeaturedIds.has(featuredId);
  const featuredIsOwn = hasFeatured && ownerKind !== "other" && !markedForeign && (ownerKind === "own" || listed);

  if (featuredIsOwn) {
    const studySlug =
      featured.slug || ownedStudies.find((study) => study.id === featuredId)?.slug;
    if (studySlug) return caseStudyPath(slug, studySlug);
    return clientHubPath(slug);
  }

  if (ownedStudies[0]?.slug) return caseStudyPath(slug, ownedStudies[0].slug);
  if (hasFeatured) return "#";
  return clientHubPath(slug);
}

const fetchPortfolioItems = cmsCache(
  async (): Promise<PortfolioItem[]> => {
    const payload = await getPayloadClient();
    if (!payload) return fallbackPortfolio;

    try {
      const result = await payload.find({
        collection: "portfolio-items",
        sort: "order",
        limit: 100,
        depth: 1,
      });
      if (!result.docs.length) return fallbackPortfolio;
      const lookups = await preloadHrefLookups(
        payload,
        result.docs.map((doc) => doc.client),
      );
      const clients = result.docs.map((doc) => portfolioClientOf(doc.client, lookups));
      const { owned, foreignFeaturedIds } = await portfolioStudyIndex(
        payload,
        clients.filter((client): client is LoadedClient => client != null),
      );
      const mapped = result.docs
        .map((doc, index) => {
          const src =
            safeMediaUrl(doc.image) ||
            fallbackPortfolio[index % fallbackPortfolio.length]?.image ||
            fallbackPortfolio[0].image;
          return {
            name: String(doc.name),
            category: String(doc.category || "Brand Strategy"),
            image: src,
            alt: String(doc.alt || resolveMediaAlt(doc.image) || `${doc.name} visual`),
            href: portfolioCardHref(clients[index] ?? null, owned, foreignFeaturedIds),
          };
        })
        .filter((row): row is PortfolioItem => Boolean(row));

      return mapped.length ? mapped : fallbackPortfolio;
    } catch (error) {
      console.warn("[cms] portfolio fallback", error);
      return fallbackPortfolio;
    }
  },
  ["portfolio-items"],
  [CMS_CACHE_TAGS.home],
);

export const getPortfolioItems = cache(async () => fetchPortfolioItems());

const fetchPainPoints = cmsCache(
  async (): Promise<PainPoint[]> => {
    const payload = await getPayloadClient();
    if (!payload) return fallbackPainPoints;

    try {
      const result = await payload.find({
        collection: "pain-points",
        sort: "order",
        limit: 100,
        depth: 1,
      });
      if (!result.docs.length) return fallbackPainPoints;
      const lookups = await preloadHrefLookups(
        payload,
        result.docs.map((doc) => doc.client),
      );
      return result.docs.map((doc) => ({
        tag: String(doc.tag),
        quote: String(doc.quote),
        resolution: String(doc.resolution),
        href: hrefFromClientField(lookups, doc.client, "#"),
      }));
    } catch (error) {
      console.warn("[cms] pain points fallback", error);
      return fallbackPainPoints;
    }
  },
  ["pain-points"],
  [CMS_CACHE_TAGS.home],
);

export const getPainPoints = cache(async () => fetchPainPoints());

const fetchClientLogoLayouts = cmsCache(
  async () => {
    const payload = await getPayloadClient();
    if (!payload) {
      return {
        logos: fallbackLogos,
        marqueeRow1: fallbackMarquee1,
        marqueeRow2: fallbackMarquee2,
        clientsGridRows: fallbackGridRows,
      };
    }

    try {
      const result = await payload.find({
        collection: "client-logos",
        sort: "order",
        limit: 100,
        depth: 1,
      });
      if (!result.docs.length) {
        return {
          logos: fallbackLogos,
          marqueeRow1: fallbackMarquee1,
          marqueeRow2: fallbackMarquee2,
          clientsGridRows: fallbackGridRows,
        };
      }
      const logos = result.docs
        .map((doc) => {
          const src = safeMediaUrl(doc.image);
          if (!src) return null;
          return {
            name: String(doc.name),
            image: src,
            width: Number((doc as unknown as { width?: unknown }).width) || 192,
            height: Number((doc as unknown as { height?: unknown }).height) || 49,
          };
        })
        .filter((row): row is ClientLogo => Boolean(row));
      if (!logos.length) {
        return {
          logos: fallbackLogos,
          marqueeRow1: fallbackMarquee1,
          marqueeRow2: fallbackMarquee2,
          clientsGridRows: fallbackGridRows,
        };
      }
      return logosToLayouts(logos);
    } catch (error) {
      console.warn("[cms] logos fallback", error);
      return {
        logos: fallbackLogos,
        marqueeRow1: fallbackMarquee1,
        marqueeRow2: fallbackMarquee2,
        clientsGridRows: fallbackGridRows,
      };
    }
  },
  ["client-logos"],
  [CMS_CACHE_TAGS.home],
);

export const getClientLogoLayouts = cache(async () => fetchClientLogoLayouts());

export interface ReturningClientCard {
  name: string;
  image: string;
  width: number;
  height: number;
  count: number;
  description: string;
}

export interface ClientsGridData {
  heading: string;
  subheading: string;
  rows: ReturningClientCard[][];
}

const fallbackReturningGridRows: ReturningClientCard[][] = fallbackGridRows.map(
  (row) =>
    row.map((logo) => ({
      name: logo.name,
      image: logo.image,
      width: logo.width,
      height: logo.height,
      count: 4,
      description: "4 & Counting",
    })),
);

const fetchClientsGridData = cmsCache(
  async (): Promise<ClientsGridData> => {
    const defaultData: ClientsGridData = {
      heading: "8 in 10 clients come back for more.",
      subheading:
        "Once people work with us, they tend to keep working with us. The number we’re quietly proud of.",
      rows: fallbackReturningGridRows,
    };

    const payload = await getPayloadClient();
    if (!payload) return defaultData;

    try {
      const doc = (await payload.findGlobal({
        slug: "clients-grid" as never,
        depth: 2,
      })) as unknown as {
        heading?: string;
        subheading?: string;
        cards?: Array<{
          logo?: unknown;
          count?: number;
          customDescription?: string;
        }>;
      };

      if (!doc) return defaultData;

      const heading = doc.heading?.trim() || defaultData.heading;
      const subheading = doc.subheading?.trim() || defaultData.subheading;

      const rawCards = Array.isArray(doc.cards) ? doc.cards : [];
      const validCards: ReturningClientCard[] = [];

      for (const card of rawCards) {
        if (!card || !card.logo) continue;
        const logoDoc = (
          typeof card.logo === "object" ? card.logo : null
        ) as {
          name?: string;
          image?: unknown;
          width?: number;
          height?: number;
        } | null;

        if (!logoDoc) continue;
        const imageSrc = safeMediaUrl(logoDoc.image);
        if (!imageSrc) continue;

        const count =
          typeof card.count === "number" && !isNaN(card.count) ? card.count : 4;
        const description =
          typeof card.customDescription === "string" && card.customDescription.trim()
            ? card.customDescription.trim()
            : `${count} & Counting`;

        validCards.push({
          name: String(logoDoc.name || "Client"),
          image: imageSrc,
          width: Number(logoDoc.width) || 192,
          height: Number(logoDoc.height) || 49,
          count,
          description,
        });
      }

      if (!validCards.length) {
        return { heading, subheading, rows: fallbackReturningGridRows };
      }

      const rows: ReturningClientCard[][] = [];
      for (let i = 0; i < validCards.length; i += 4) {
        rows.push(validCards.slice(i, i + 4));
      }

      return {
        heading,
        subheading,
        rows,
      };
    } catch (error) {
      console.warn("[cms] clients-grid fallback", error);
      return defaultData;
    }
  },
  ["clients-grid"],
  [CMS_CACHE_TAGS.home],
);

export const getClientsGridData = cache(async () => fetchClientsGridData());

const fetchHomepageCaseStudies = cmsCache(
  async (): Promise<CaseStudy[]> => {
    const payload = await getPayloadClient();
    if (!payload) return fallbackCaseStudies;

    try {
      const result = await payload.find({
        collection: "homepage-case-studies",
        sort: "order",
        limit: 100,
        depth: 2,
      });
      if (!result.docs.length) return fallbackCaseStudies;
      const placeholder = fallbackCaseStudies[0];
      const isPlaceholder = (doc: { name?: unknown; description?: unknown }) =>
        String(doc.name) === placeholder.name &&
        String(doc.description) === placeholder.description;
      const docs = result.docs.some((doc) => !isPlaceholder(doc))
        ? result.docs.filter((doc) => !isPlaceholder(doc))
        : result.docs;
      const lookups = await preloadHrefLookups(
        payload,
        docs.map((doc) => (doc as { client?: unknown }).client),
        docs.map((doc) => doc.caseStudy),
      );
      return docs.map((doc) => {
        let href = "#";
        if (doc.caseStudy) {
          href = hrefFromStudyField(lookups, doc.caseStudy, "#");
        } else if ((doc as { client?: unknown }).client) {
          href = hrefFromClientField(lookups, (doc as { client?: unknown }).client, "#");
        }
        return {
          number: String(doc.number),
          name: String(doc.name),
          description: String(doc.description),
          tags: labels(doc.tags as LabelRow[]),
          href,
        };
      });
    } catch (error) {
      console.warn("[cms] homepage case studies fallback", error);
      return fallbackCaseStudies;
    }
  },
  ["homepage-case-studies"],
  [CMS_CACHE_TAGS.home],
);

export const getHomepageCaseStudies = cache(async () => fetchHomepageCaseStudies());

const fallbackIndustriesPhoto = {
  src: "/assets/images/case-study-flower.png",
  alt: "Black-and-white sculptural flower form",
};

const fetchHomepageIndustriesPhoto = cmsCache(
  async (): Promise<{ src: string; alt: string }> => {
    const payload = await getPayloadClient();
    if (!payload) return fallbackIndustriesPhoto;

    try {
      const doc = (await payload.findGlobal({
        slug: "homepage-industries" as never,
        depth: 1,
      })) as unknown as { image?: unknown; alt?: string | null };
      let image = doc?.image;
      const bareId =
        typeof image === "number" || (typeof image === "string" && /^\d+$/.test(image))
          ? image
          : null;
      if (bareId != null) {
        try {
          image = await payload.findByID({
            collection: "media",
            id: bareId,
            depth: 0,
          });
        } catch {
          image = null;
        }
      }
      const src = resolveMediaUrl(image);
      if (!src) return fallbackIndustriesPhoto;
      return {
        src,
        alt: doc?.alt?.trim() || resolveMediaAlt(image) || fallbackIndustriesPhoto.alt,
      };
    } catch (error) {
      console.warn("[cms] homepage industries photo fallback", error);
      return fallbackIndustriesPhoto;
    }
  },
  ["homepage-industries"],
  [CMS_CACHE_TAGS.home],
);

export const getHomepageIndustriesPhoto = cache(async () => fetchHomepageIndustriesPhoto());

const fallbackHomepageHero = {
  desktopSrc: "/assets/images/homepage-hero-desktop.png",
  mobileSrc: "/assets/images/homepage-hero-mobile.png",
  alt: "",
};

async function resolveHomepageHeroUpload(
  payload: PayloadApi,
  value: unknown,
): Promise<unknown> {
  const bareId =
    typeof value === "number" || (typeof value === "string" && /^\d+$/.test(value))
      ? value
      : null;
  if (bareId == null) return value;
  try {
    return await payload.findByID({
      collection: "media",
      id: bareId,
      depth: 0,
    });
  } catch {
    return null;
  }
}

const fetchHomepageHero = cmsCache(
  async (): Promise<{ desktopSrc: string; mobileSrc: string; alt: string }> => {
    const payload = await getPayloadClient();
    if (!payload) return fallbackHomepageHero;

    try {
      const doc = (await payload.findGlobal({
        slug: "homepage-hero" as never,
        depth: 1,
      })) as unknown as {
        desktopImage?: unknown;
        mobileImage?: unknown;
        alt?: string | null;
      };
      const desktopImage = await resolveHomepageHeroUpload(payload, doc?.desktopImage);
      const mobileImage = await resolveHomepageHeroUpload(payload, doc?.mobileImage);
      return {
        desktopSrc: resolveMediaUrl(desktopImage) || fallbackHomepageHero.desktopSrc,
        mobileSrc: resolveMediaUrl(mobileImage) || fallbackHomepageHero.mobileSrc,
        alt:
          doc?.alt?.trim() ||
          resolveMediaAlt(desktopImage) ||
          resolveMediaAlt(mobileImage) ||
          fallbackHomepageHero.alt,
      };
    } catch (error) {
      console.warn("[cms] homepage hero fallback", error);
      return fallbackHomepageHero;
    }
  },
  ["homepage-hero"],
  [CMS_CACHE_TAGS.home],
);

export const getHomepageHero = cache(async () => fetchHomepageHero());

const fetchTestimonials = cmsCache(
  async (): Promise<Testimonial[]> => {
    const payload = await getPayloadClient();
    if (!payload) return fallbackTestimonials;

    try {
      const result = await payload.find({
        collection: "testimonials",
        sort: "order",
        limit: 100,
        depth: 1,
      });
      if (!result.docs.length) return fallbackTestimonials;
      const mapped: Testimonial[] = [];
      for (const doc of result.docs) {
        const imageUrl = safeMediaUrl(doc.image);
        const videoUrl = safeMediaUrl(doc.video);
        const imageIsVideo = isVideoMedia(doc.image) || isVideoSrc(imageUrl);
        const video = videoUrl || (imageIsVideo ? imageUrl : null);
        const poster = imageIsVideo ? null : imageUrl;
        if (!video && !poster) continue;
        const designation = doc.designation?.trim();
        mapped.push({
          image: poster || "",
          alt: String(doc.alt || resolveMediaAlt(doc.image) || ""),
          ...(designation ? { designation } : {}),
          ...(doc.quote ? { quote: String(doc.quote) } : {}),
          ...(video ? { video } : {}),
          width: Number((doc as unknown as { width?: unknown }).width) || 320,
          height: Number((doc as unknown as { height?: unknown }).height) || 320,
        });
      }
      // The second card often has no stored quote. Show the third card's
      // caption under it so the row is complete, without writing that quote back.
      const sharedCaption = mapped[2]?.quote || fallbackTestimonials[2]?.quote;
      if (mapped[1] && !mapped[1].quote && sharedCaption) {
        mapped[1] = { ...mapped[1], quote: sharedCaption };
      }
      return mapped.length ? mapped : fallbackTestimonials;
    } catch (error) {
      console.warn("[cms] testimonials fallback", error);
      return fallbackTestimonials;
    }
  },
  ["testimonials"],
  [CMS_CACHE_TAGS.home],
);

export const getTestimonials = cache(async () => fetchTestimonials());

const fetchFaqItems = cmsCache(
  async (): Promise<FaqItem[]> => {
    const payload = await getPayloadClient();
    if (!payload) return fallbackFaq;

    try {
      const result = await payload.find({
        collection: "faq-items",
        sort: "createdAt",
        limit: 100,
        depth: 0,
      });
      if (!result.docs.length) return fallbackFaq;
      return result.docs.map((doc) => ({
        question: String(doc.question),
        answer: doc.answer ? String(doc.answer) : undefined,
      }));
    } catch (error) {
      console.warn("[cms] faq fallback", error);
      return fallbackFaq;
    }
  },
  ["faq-items"],
  [CMS_CACHE_TAGS.home, CMS_CACHE_TAGS.faq],
);

export const getFaqItems = cache(async () => fetchFaqItems());

export type FooterContent = {
  columns: FooterColumn[];
  aiLinks: string[];
};

// Footer columns that are edited in the CMS. Contact, Services and Capabilities
// come from code (`src/data`).
const FOOTER_LISTS = {
  Industries: "industries",
  Studio: "studio",
} as const;

type LinkedPage = { title?: string | null; slug?: string | null } | string | null | undefined;

type FooterListRow = {
  label?: string | null;
  href?: string | null;
  industryPage?: LinkedPage;
  servicePage?: LinkedPage;
  solutionPage?: LinkedPage;
  workServicePage?: LinkedPage;
};

function resolvePageSlug(page: LinkedPage): { title: string; slug: string } | null {
  if (page && typeof page === "object" && page.slug) {
    return {
      title: page.title?.trim() || "",
      slug: page.slug.replace(/^\/+|\/+$/g, "").trim(),
    };
  }
  return null;
}

function extractRelationId(val: unknown): string | number | null {
  if (typeof val === "number" || typeof val === "string") return val;
  if (val && typeof val === "object" && "id" in val) {
    const id = (val as { id?: unknown }).id;
    if (typeof id === "number" || typeof id === "string") return id;
  }
  return null;
}

function cleanSlugPart(slug?: string | null): string {
  return slug ? slug.replace(/^\/+|\/+$/g, "").trim() : "";
}

function slugifyLabel(label: string): string {
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

type FooterBatchMaps = {
  industryById: Map<string, { title: string; slug: string }>;
  industryByKey: Map<string, { title: string; slug: string }>;
  serviceById: Map<string, { title: string; slug: string }>;
  solutionById: Map<string, { title: string; slug: string }>;
  workById: Map<string, { title: string; slug: string }>;
};

async function preloadFooterBatchMaps(
  payload: NonNullable<Awaited<ReturnType<typeof getPayloadClient>>>,
  global: Partial<Record<(typeof FOOTER_LISTS)[keyof typeof FOOTER_LISTS], FooterListRow[] | null>>,
): Promise<FooterBatchMaps> {
  const maps: FooterBatchMaps = {
    industryById: new Map(),
    industryByKey: new Map(),
    serviceById: new Map(),
    solutionById: new Map(),
    workById: new Map(),
  };

  const industryIds = new Set<string | number>();
  const serviceIds = new Set<string | number>();
  const solutionIds = new Set<string | number>();
  const workIds = new Set<string | number>();
  let needsAllIndustries = false;

  for (const column of fallbackFooterColumns) {
    const key = FOOTER_LISTS[column.title as keyof typeof FOOTER_LISTS];
    if (!key) continue;
    for (const row of global[key] || []) {
      if (!resolvePageSlug(row?.industryPage) && row?.industryPage) {
        const id = extractRelationId(row.industryPage);
        if (id !== null) industryIds.add(id);
      }
      if (!resolvePageSlug(row?.industryPage) && key === "industries" && row?.label?.trim()) {
        needsAllIndustries = true;
      }
      if (!resolvePageSlug(row?.servicePage) && row?.servicePage) {
        const id = extractRelationId(row.servicePage);
        if (id !== null) serviceIds.add(id);
      }
      if (!resolvePageSlug(row?.solutionPage) && row?.solutionPage) {
        const id = extractRelationId(row.solutionPage);
        if (id !== null) solutionIds.add(id);
      }
      if (!resolvePageSlug(row?.workServicePage) && row?.workServicePage) {
        const id = extractRelationId(row.workServicePage);
        if (id !== null) workIds.add(id);
      }
    }
  }

  const queries: Promise<void>[] = [];

  if (needsAllIndustries) {
    queries.push(
      payload
        .find({ collection: "industry-pages", limit: 200, depth: 0 })
        .then((res) => {
          for (const doc of res.docs) {
            const entry = { title: doc.title || "", slug: cleanSlugPart(doc.slug) };
            maps.industryById.set(String(doc.id), entry);
            if (entry.slug) maps.industryByKey.set(entry.slug.toLowerCase(), entry);
            if (entry.title) maps.industryByKey.set(entry.title.trim().toLowerCase(), entry);
          }
        })
        .catch(() => undefined),
    );
  } else if (industryIds.size) {
    queries.push(
      payload
        .find({
          collection: "industry-pages",
          where: { id: { in: Array.from(industryIds) } },
          limit: industryIds.size,
          depth: 0,
        })
        .then((res) => {
          for (const doc of res.docs) {
            maps.industryById.set(String(doc.id), {
              title: doc.title || "",
              slug: cleanSlugPart(doc.slug),
            });
          }
        })
        .catch(() => undefined),
    );
  }

  if (serviceIds.size) {
    queries.push(
      payload
        .find({
          collection: "service-pages",
          where: { id: { in: Array.from(serviceIds) } },
          limit: serviceIds.size,
          depth: 0,
        })
        .then((res) => {
          for (const doc of res.docs) {
            maps.serviceById.set(String(doc.id), {
              title: doc.title || "",
              slug: cleanSlugPart(doc.slug),
            });
          }
        })
        .catch(() => undefined),
    );
  }

  if (solutionIds.size) {
    queries.push(
      payload
        .find({
          collection: "solution-pages",
          where: { id: { in: Array.from(solutionIds) } },
          limit: solutionIds.size,
          depth: 0,
        })
        .then((res) => {
          for (const doc of res.docs) {
            maps.solutionById.set(String(doc.id), {
              title: doc.title || "",
              slug: cleanSlugPart(doc.slug),
            });
          }
        })
        .catch(() => undefined),
    );
  }

  if (workIds.size) {
    queries.push(
      payload
        .find({
          collection: "work-service-pages",
          where: { id: { in: Array.from(workIds) } },
          limit: workIds.size,
          depth: 0,
        })
        .then((res) => {
          for (const doc of res.docs) {
            maps.workById.set(String(doc.id), {
              title: doc.title || "",
              slug: cleanSlugPart(doc.slug),
            });
          }
        })
        .catch(() => undefined),
    );
  }

  await Promise.all(queries);
  return maps;
}

function resolveFooterLinks(
  rows: FooterListRow[] | null | undefined,
  maps: FooterBatchMaps,
  columnKey?: string,
): FooterLink[] | null {
  if (!rows?.length) return null;
  const links: FooterLink[] = [];

  for (const row of rows) {
    let linkedIndustry = resolvePageSlug(row?.industryPage);
    let linkedService = resolvePageSlug(row?.servicePage);
    let linkedSolution = resolvePageSlug(row?.solutionPage);
    let linkedWork = resolvePageSlug(row?.workServicePage);

    if (!linkedIndustry && row?.industryPage) {
      const id = extractRelationId(row.industryPage);
      if (id !== null) linkedIndustry = maps.industryById.get(String(id)) ?? null;
    }
    if (!linkedService && row?.servicePage) {
      const id = extractRelationId(row.servicePage);
      if (id !== null) linkedService = maps.serviceById.get(String(id)) ?? null;
    }
    if (!linkedSolution && row?.solutionPage) {
      const id = extractRelationId(row.solutionPage);
      if (id !== null) linkedSolution = maps.solutionById.get(String(id)) ?? null;
    }
    if (!linkedWork && row?.workServicePage) {
      const id = extractRelationId(row.workServicePage);
      if (id !== null) linkedWork = maps.workById.get(String(id)) ?? null;
    }

    // Auto-match by title/slug if relation wasn't explicitly linked in CMS
    if (!linkedIndustry && columnKey === "industries" && row?.label?.trim()) {
      const slugCandidate = slugifyLabel(row.label);
      linkedIndustry =
        maps.industryByKey.get(slugCandidate.toLowerCase()) ||
        maps.industryByKey.get(row.label.trim().toLowerCase()) ||
        null;
    }

    const industrySlug = cleanSlugPart(linkedIndustry?.slug);
    const serviceSlug = cleanSlugPart(linkedService?.slug);
    const workSlug = cleanSlugPart(linkedWork?.slug);

    const defaultLabel =
      linkedIndustry?.title ||
      linkedService?.title ||
      linkedSolution?.title ||
      linkedWork?.title ||
      "";

    const label = row?.label?.trim() || defaultLabel;
    if (!label) continue;

    const fallbackSlug = slugifyLabel(label);
    const defaultHref = industrySlug
      ? `/industries/${industrySlug}`
      : columnKey === "industries"
        ? `/industries/${fallbackSlug}`
        : serviceSlug
          ? `/services/${serviceSlug}`
          : columnKey === "services"
            ? `/services/${fallbackSlug}`
            : workSlug
              ? `/work/${workSlug}`
              : columnKey === "work"
                ? `/work/${fallbackSlug}`
                : "";

    const validHref = (h?: string | null) => (h && h.trim() && h.trim() !== "#" ? h.trim() : null);
    const href = validHref(row?.href) || validHref(defaultHref) || footerLinkHref(label);
    links.push({ label, href });
  }

  return links.length ? links : null;
}

const fetchFooter = cmsCache(
  async (): Promise<FooterContent> => {
    const fallback: FooterContent = {
      columns: fallbackFooterColumns,
      aiLinks: fallbackAiLinks,
    };
    const payload = await getPayloadClient();
    if (!payload) return fallback;

    try {
      const global = (await payload.findGlobal({
        slug: "site-footer",
        depth: 1,
      })) as Partial<
        Record<(typeof FOOTER_LISTS)[keyof typeof FOOTER_LISTS] | "company", FooterListRow[] | null>
      >;

      const maps = await preloadFooterBatchMaps(payload, global);
      const columns = fallbackFooterColumns.map((column) => {
        const key = FOOTER_LISTS[column.title as keyof typeof FOOTER_LISTS];
        if (!key) return column;
        // Studio shows the former Company list first, then its own links.
        const rows =
          key === "studio" ? [...(global.company ?? []), ...(global.studio ?? [])] : global[key];
        const links = resolveFooterLinks(rows, maps, key);
        const resolvedLinks = links ?? column.links;
        return { ...column, links: resolvedLinks };
      });
      return { columns, aiLinks: fallback.aiLinks };
    } catch (error) {
      console.warn("[cms] footer fallback", error);
      return fallback;
    }
  },
  // Bumped when the column layout changed, so a deploy never serves the old cached columns.
  ["site-footer-v4"],
  [CMS_CACHE_TAGS.footer],
);

export const getFooter = cache(async () => fetchFooter());

export type ClientHubTeamMember = {
  name: string;
  role: string;
  photo: { src: string; alt: string };
  href?: string | null;
};

export type ClientHubContent = {
  slug: string;
  name: string;
  navItems: ClientHubNavItem[];
  about: {
    italic: string;
    rest: string;
    body: string;
    websiteHref: string;
  };
  logoDesign: {
    italic: string;
    rest: string;
    images: { src: string; alt: string }[];
    href: string | null;
  };
  websiteDesign: {
    italic: string;
    rest: string;
    image: { src: string; alt: string };
    href: string | null;
  };
  projectBrochure: {
    italic: string;
    rest: string;
    images: { src: string; alt: string }[];
    href: string | null;
  };
  brandVideo: {
    italic: string;
    rest: string;
    image: { src: string; alt: string };
    videoSrc: string | null;
    href: string | null;
  };
  behindTheScenes: {
    italic: string;
    rest: string;
    images: { src: string; alt: string }[];
  };
  caseStudy: {
    italic: string;
    rest: string;
    subheading: string;
    href: string;
  };
  partnership: {
    label: string;
    heading: string;
    headingAccent: string;
    paragraphs: string[];
  };
  transformation: {
    heading: string;
    subtext: string;
    before: { src: string; alt: string };
    after: { src: string; alt: string };
  };
  projectTeam: {
    heading: string;
    subheading: string;
    members: ClientHubTeamMember[];
  };
};

const fallbackClientHub: ClientHubContent = {
  slug: "sevenloop",
  name: "Sevenloop",
  navItems: fallbackNavItems.map((item) => ({ id: item.id, label: item.label })),
  about: sevenloopAbout,
  logoDesign: { ...sevenloopLogoDesign, href: null },
  websiteDesign: { ...sevenloopWebsiteDesign, href: null },
  projectBrochure: { ...sevenloopProjectBrochure, href: null },
  brandVideo: { ...sevenloopBrandVideo, href: null },
  behindTheScenes: sevenloopBehindTheScenes,
  caseStudy: sevenloopCaseStudy,
  partnership: sevenloopPartnership,
  transformation: sevenloopTransformation,
  projectTeam: sevenloopProjectTeam,
};

export type ClientHubMeta = {
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImage?: unknown;
  noIndex?: boolean | null;
  slug: string;
  name: string;
  projectType: "hub" | "direct";
  featuredStudySlug: string | null;
  /** When the featuredStudy belongs to a different client, this is that client's slug. */
  featuredStudyClientSlug: string | null;
  heroImage: string | null;
  heroHeading: string | null;
  heroSubheading: string | null;
};

export const getClientBySlug = cache(
  async (slug: string): Promise<ClientHubMeta | null> => {
    const payload = await getPayloadClient();
    if (!payload) {
      if (slug === "sevenloop") {
        return {
          slug: "sevenloop",
          name: "Sevenloop",
          projectType: "hub",
          featuredStudySlug: "case-study",
          featuredStudyClientSlug: null,
          heroImage: null,
          heroHeading: null,
          heroSubheading: null,
        };
      }
      return null;
    }

    try {
      const result = await payload.find({
        collection: "clients",
        where: { slug: { equals: slug } },
        limit: 1,
        depth: 1,
      });
      const doc = result.docs[0];
      if (!doc) return null;

      let featuredStudySlug = relatedSlug(doc.featuredStudy);
      // Tracks the actual owner client of the featured study (may differ from this client).
      let featuredStudyClientSlug: string | null = null;

      if (doc.projectType === "direct" && !featuredStudySlug) {
        // No featuredStudy set — find the first case study that belongs to this client.
        const studies = await payload.find({
          collection: "case-studies",
          where: { client: { equals: doc.id } },
          limit: 1,
          depth: 0,
        });
        featuredStudySlug = studies.docs[0]?.slug?.trim() || null;
        // Study belongs to this client — no cross-client redirect needed.
        featuredStudyClientSlug = null;
      } else if (doc.projectType === "direct" && featuredStudySlug) {
        // featuredStudy is set — check if it belongs to a different client.
        // depth:1 on the client doc populates featuredStudy as an object.
        const embeddedStudy = doc.featuredStudy as Record<string, unknown> | null;
        const studyOwnerSlug =
          embeddedStudy && typeof embeddedStudy === "object"
            ? asClientDoc((embeddedStudy as { client?: unknown }).client)?.slug?.trim() || null
            : null;

        if (studyOwnerSlug && studyOwnerSlug !== slug) {
          // Cross-client: the study's canonical URL is under a different client.
          featuredStudyClientSlug = studyOwnerSlug;
        } else if (!studyOwnerSlug) {
          // Population didn't resolve — do an explicit lookup.
          try {
            const studyId = relatedId(doc.featuredStudy as never);
            if (studyId != null) {
              const studyDoc = await payload.findByID({
                collection: "case-studies",
                id: studyId,
                depth: 1,
              });
              const ownerSlug = asClientDoc(studyDoc?.client)?.slug?.trim() || null;
              if (ownerSlug && ownerSlug !== slug) {
                featuredStudyClientSlug = ownerSlug;
              }
            }
          } catch {
            /* ignore — cross-client resolution is best-effort */
          }
        }
      }

      const heroImage = safeMediaUrl(doc.hero?.image);
      const heroHeading = doc.hero?.heading ? String(doc.hero.heading) : null;
      const heroSubheading = doc.hero?.subheading ? String(doc.hero.subheading) : null;

      return {
        metaTitle: doc.metaTitle ? String(doc.metaTitle) : null,
        metaDescription: doc.metaDescription ? String(doc.metaDescription) : null,
        ogImage: doc.ogImage ?? null,
        noIndex: Boolean(doc.noIndex),
        slug: String(doc.slug),
        name: String(doc.name),
        projectType: doc.projectType === "hub" ? "hub" : "direct",
        featuredStudySlug,
        featuredStudyClientSlug,
        heroHeading,
        heroSubheading,
        heroImage,
      };
    } catch (error) {
      console.warn("[cms] getClientBySlug", error);
      return null;
    }
  },
);

function studyRelationId(relation: unknown): string | number | null {
  if (relatedSlug(relation as never)) return null;
  return relatedId(relation as never);
}

function withStudySlug(relation: unknown, slugById: Map<string, string>): unknown {
  const id = studyRelationId(relation);
  if (id == null) return relation;
  const slug = slugById.get(String(id));
  if (!slug) return relation;
  if (relation && typeof relation === "object") return { ...(relation as object), slug };
  return { slug };
}

const fetchClientHub = cmsCache(
  async (slug: string): Promise<ClientHubContent | null> => {
    const cleanSlug = slug.replace(/^\/+|\/+$/g, "").trim();
    const isDefault = cleanSlug === "sevenloop";
    const payload = await getPayloadClient();
    if (!payload) return isDefault ? fallbackClientHub : null;

    try {
      const result = await payload.find({
        collection: "clients",
        where: { slug: { equals: cleanSlug } },
        limit: 1,
        depth: 1,
      });
      const g = result.docs[0];
      if (!g || g.projectType !== "hub") {
        return isDefault ? fallbackClientHub : null;
      }
      if (isDefault && !g.about?.body) {
        return fallbackClientHub;
      }

      const clientSlug = String(g.slug || cleanSlug);
      const defaultStudyHref = isDefault ? caseStudyPath(clientSlug, "case-study") : "";

      const navItems = (g.navItems || [])
        .map((item) => ({
          id: item.navId?.trim() || "",
          label: item.label?.trim() || "",
        }))
        .filter((item) => item.id && item.label);

      const fallbackNav = isDefault ? fallbackClientHub.navItems : [];

      const studyRelations = [
        g.logoDesign?.caseStudy,
        g.websiteDesign?.caseStudy,
        g.projectBrochure?.caseStudy,
        g.brandVideo?.caseStudy,
        g.caseStudy?.caseStudy,
      ];
      const missingStudyIds = new Set<string>();
      for (const relation of studyRelations) {
        const id = studyRelationId(relation);
        if (id != null) missingStudyIds.add(String(id));
      }
      const studySlugById = new Map<string, string>();
      if (missingStudyIds.size) {
        try {
          const studies = await payload.find({
            collection: "case-studies",
            where: { id: { in: Array.from(missingStudyIds) } },
            limit: missingStudyIds.size,
            depth: 0,
          });
          for (const study of studies.docs) {
            const slug = study.slug?.trim();
            if (slug) studySlugById.set(String(study.id), slug);
          }
        } catch {
          // section links stay non-clickable when the study slug is missing
        }
      }

      const rawMembers = g.projectTeam?.members || [];
      const memberHrefByName = new Map<string, string>();
      const memberHrefById = new Map<number, string>();
      const memberIds = new Set<string>();
      const memberNames = new Set<string>();
      for (const member of rawMembers) {
        const typedMember = member as { member?: unknown; href?: string | null };
        if (typedMember.href?.trim()) continue;
        if (relatedSlug(typedMember.member as never)) continue;
        const id = relatedId(typedMember.member as never);
        if (id != null) {
          memberIds.add(String(id));
          continue;
        }
        const name = member.name?.trim();
        if (name) memberNames.add(name);
      }
      if (memberIds.size || memberNames.size) {
        try {
          const clauses: Where[] = [];
          if (memberIds.size) clauses.push({ id: { in: Array.from(memberIds) } });
          if (memberNames.size) clauses.push({ name: { in: Array.from(memberNames) } });
          const where: Where = { or: clauses };
          const teamResult = await payload.find({
            collection: "team-members",
            where,
            limit: memberIds.size + memberNames.size,
            depth: 0,
          });
          for (const tm of teamResult.docs) {
            const tmSlug = typeof tm.slug === "string" ? tm.slug.trim() : "";
            if (!tmSlug) continue;
            if (typeof tm.id === "number") {
              memberHrefById.set(tm.id, `/team/${tmSlug}`);
            }
            const tmName = typeof tm.name === "string" ? tm.name.trim().toLowerCase() : "";
            if (tmName) {
              memberHrefByName.set(tmName, `/team/${tmSlug}`);
            }
          }
        } catch {
          // non-fatal: keep explicit href or populated relation only
        }
      }

      const emptyImg = { src: "", alt: "" };

      return {
        slug: clientSlug,
        name: String(g.name || clientSlug),
        navItems: navItems.length ? navItems : fallbackNav,
        about: {
          italic: g.about?.italic || (isDefault ? fallbackClientHub.about.italic : "About"),
          rest: g.about?.rest || (isDefault ? fallbackClientHub.about.rest : "Client"),
          body: g.about?.body || (isDefault ? fallbackClientHub.about.body : ""),
          websiteHref:
            g.about?.websiteHref || (isDefault ? fallbackClientHub.about.websiteHref : ""),
        },
        logoDesign: {
          italic: g.logoDesign?.italic || (isDefault ? fallbackClientHub.logoDesign.italic : "Logo"),
          rest: g.logoDesign?.rest || (isDefault ? fallbackClientHub.logoDesign.rest : "Design"),
          images: images(
            g.logoDesign?.images,
            isDefault ? fallbackClientHub.logoDesign.images : [],
          ),
          href: optionalStudyHref(
            clientSlug,
            withStudySlug(g.logoDesign?.caseStudy, studySlugById),
          ),
        },
        websiteDesign: {
          italic:
            g.websiteDesign?.italic || (isDefault ? fallbackClientHub.websiteDesign.italic : "Website"),
          rest:
            g.websiteDesign?.rest ||
            (isDefault ? fallbackClientHub.websiteDesign.rest : "Design & Development"),
          image: image(
            g.websiteDesign?.image,
            isDefault ? fallbackClientHub.websiteDesign.image : emptyImg,
          ),
          href: optionalStudyHref(
            clientSlug,
            withStudySlug(g.websiteDesign?.caseStudy, studySlugById),
          ),
        },
        projectBrochure: {
          italic:
            g.projectBrochure?.italic ||
            (isDefault ? fallbackClientHub.projectBrochure.italic : "Brochure"),
          rest:
            g.projectBrochure?.rest ||
            (isDefault ? fallbackClientHub.projectBrochure.rest : "Project"),
          images: images(
            g.projectBrochure?.images,
            isDefault ? fallbackClientHub.projectBrochure.images : [],
          ),
          href: optionalStudyHref(
            clientSlug,
            withStudySlug(g.projectBrochure?.caseStudy, studySlugById),
          ),
        },
        brandVideo: (() => {
          const fallbackBrandImg = isDefault ? fallbackClientHub.brandVideo.image : emptyImg;
          const poster = image(g.brandVideo?.image, fallbackBrandImg);
          const uploadedVideo = safeMediaUrl(g.brandVideo?.video);
          const imageIsVideo =
            isVideoMedia(
              g.brandVideo?.image &&
                typeof g.brandVideo.image === "object" &&
                "image" in g.brandVideo.image
                ? g.brandVideo.image.image
                : null,
            ) || isVideoSrc(poster.src);
          return {
            italic:
              g.brandVideo?.italic || (isDefault ? fallbackClientHub.brandVideo.italic : "Brand"),
            rest: g.brandVideo?.rest || (isDefault ? fallbackClientHub.brandVideo.rest : "Video"),
            image: imageIsVideo ? fallbackBrandImg : poster,
            videoSrc:
              uploadedVideo ||
              (imageIsVideo ? poster.src : null) ||
              (isDefault ? fallbackClientHub.brandVideo.videoSrc : null),
            href: optionalStudyHref(
              clientSlug,
              withStudySlug(g.brandVideo?.caseStudy, studySlugById),
            ),
          };
        })(),
        behindTheScenes: {
          italic:
            g.behindTheScenes?.italic ||
            (isDefault ? fallbackClientHub.behindTheScenes.italic : "Behind"),
          rest:
            g.behindTheScenes?.rest ||
            (isDefault ? fallbackClientHub.behindTheScenes.rest : "The Scenes"),
          images: images(
            g.behindTheScenes?.images,
            isDefault ? fallbackClientHub.behindTheScenes.images : [],
          ),
        },
        caseStudy: {
          italic:
            g.caseStudy?.italic || (isDefault ? fallbackClientHub.caseStudy.italic : "Study"),
          rest: g.caseStudy?.rest || (isDefault ? fallbackClientHub.caseStudy.rest : "Case"),
          subheading:
            g.caseStudy?.subheading || (isDefault ? fallbackClientHub.caseStudy.subheading : ""),
          href: studyHrefFromRelation(
            clientSlug,
            withStudySlug(g.caseStudy?.caseStudy, studySlugById),
            defaultStudyHref,
          ),
        },
        partnership: {
          label:
            g.partnership?.label || (isDefault ? fallbackClientHub.partnership.label : ""),
          heading:
            g.partnership?.heading || (isDefault ? fallbackClientHub.partnership.heading : ""),
          headingAccent:
            g.partnership?.headingAccent ||
            (isDefault ? fallbackClientHub.partnership.headingAccent : ""),
          paragraphs: (() => {
            const next = texts(g.partnership?.paragraphs);
            return next.length ? next : isDefault ? fallbackClientHub.partnership.paragraphs : [];
          })(),
        },
        transformation: {
          heading:
            g.transformation?.heading ||
            (isDefault ? fallbackClientHub.transformation.heading : ""),
          subtext:
            g.transformation?.subtext ||
            (isDefault ? fallbackClientHub.transformation.subtext : ""),
          before: image(
            g.transformation?.before,
            isDefault ? fallbackClientHub.transformation.before : emptyImg,
          ),
          after: image(
            g.transformation?.after,
            isDefault ? fallbackClientHub.transformation.after : emptyImg,
          ),
        },
        projectTeam: {
          heading:
            g.projectTeam?.heading || (isDefault ? fallbackClientHub.projectTeam.heading : ""),
          subheading:
            g.projectTeam?.subheading ||
            (isDefault ? fallbackClientHub.projectTeam.subheading : ""),
          members: rawMembers.length
            ? rawMembers.map((member, i) => {
                const name =
                  member.name || (isDefault ? fallbackClientHub.projectTeam.members[i]?.name || "" : "");
                const typedMember = member as {
                  member?: unknown;
                  href?: string | null;
                };
                const explicitHref = typedMember.href?.trim() || "";
                const relatedMemberSlug = relatedSlug(
                  typedMember.member as Parameters<typeof relatedSlug>[0],
                );
                const idHref =
                  typeof typedMember.member === "number"
                    ? memberHrefById.get(typedMember.member) || ""
                    : "";
                const nameHref = name ? memberHrefByName.get(name.trim().toLowerCase()) || "" : "";
                const resolvedHref =
                  explicitHref ||
                  (relatedMemberSlug ? `/team/${relatedMemberSlug}` : "") ||
                  idHref ||
                  nameHref ||
                  null;

                return {
                  name,
                  role:
                    member.role ||
                    (isDefault ? fallbackClientHub.projectTeam.members[i]?.role || "" : ""),
                  photo: image(
                    member.photo,
                    (isDefault ? fallbackClientHub.projectTeam.members[i]?.photo : null) ||
                      emptyImg,
                  ),
                  href: resolvedHref,
                };
              })
            : isDefault
              ? fallbackClientHub.projectTeam.members
              : [],
        },
      };
    } catch (error) {
      console.warn("[cms] client hub fallback", error);
      return isDefault ? fallbackClientHub : null;
    }
  },
  ["client-hub"],
  [CMS_CACHE_TAGS.clients, CMS_CACHE_TAGS.team],
);

export const getClientHub = cache(async (slug = "sevenloop") => fetchClientHub(slug));

/** Saved case studies still point this button at home. Send those to the clients index. */
function viewAllHref(value: string | null | undefined, fallback: string) {
  const href = value?.trim();
  if (!href || href === "/" || href === "#") return fallback;
  return href;
}

export type CaseStudyTeamMember = {
  id: string;
  name: string;
  role: string;
  href: string;
  image: string;
};

/** Ids of deleted people come back unpopulated, so only full records are kept. */
function mapCaseStudyTeam(value: unknown): CaseStudyTeamMember[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((member) => {
    if (!member || typeof member !== "object") return [];
    const person = member as {
      id?: unknown;
      name?: string | null;
      slug?: string | null;
      role?: string | null;
      faceImage?: unknown;
      photoOne?: unknown;
    };
    const name = person.name?.trim();
    const slug = person.slug?.replace(/^\/+|\/+$/g, "").trim();
    if (!name || !slug) return [];
    return [
      {
        id: String(person.id),
        name,
        role: person.role?.trim() || "",
        href: `/team/${slug}`,
        image: storedImage(person.faceImage, "") || storedImage(person.photoOne, ""),
      },
    ];
  });
}

export type CaseStudyPageContent = {
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImage?: unknown;
  noIndex?: boolean | null;
  clientSlug: string;
  studySlug: string;
  title: string;
  hero: typeof sevenloopCaseStudyHero;
  details: typeof sevenloopCaseStudyDetails;
  team: CaseStudyTeamMember[];
  gallery: typeof sevenloopCaseStudyGallery;
  viewAll: typeof sevenloopCaseStudyViewAllClients;
};

const fallbackCaseStudyPage: CaseStudyPageContent = {
  clientSlug: "sevenloop",
  studySlug: "case-study",
  title: sevenloopCaseStudyHero.heading,
  hero: sevenloopCaseStudyHero,
  details: sevenloopCaseStudyDetails,
  team: [],
  gallery: sevenloopCaseStudyGallery,
  viewAll: sevenloopCaseStudyViewAllClients,
};

export const getCaseStudyPage = cache(
  async (
    clientSlug = "sevenloop",
    studySlug = "case-study",
  ): Promise<CaseStudyPageContent | null> => {
    const payload = await getPayloadClient();
    if (!payload) {
      if (clientSlug === "sevenloop" && studySlug === "case-study") {
        return fallbackCaseStudyPage;
      }
      return null;
    }

    try {
      const clients = await payload.find({
        collection: "clients",
        where: { slug: { equals: clientSlug } },
        limit: 1,
        depth: 0,
      });
      const client = clients.docs[0];
      if (!client) {
        return clientSlug === "sevenloop" && studySlug === "case-study"
          ? fallbackCaseStudyPage
          : null;
      }

      const studies = await payload.find({
        collection: "case-studies",
        where: {
          and: [
            { slug: { equals: studySlug } },
            { client: { equals: client.id } },
          ],
        },
        limit: 1,
        depth: 2,
      });
      let g = studies.docs[0];

      // Fallback: check if the client references this study via featuredStudy
      if (!g && client.featuredStudy) {
        const featuredStudyId =
          typeof client.featuredStudy === "object" && client.featuredStudy !== null
            ? (client.featuredStudy as { id?: unknown }).id
            : client.featuredStudy;
        if (featuredStudyId) {
          try {
            const directStudy = await payload.findByID({
              collection: "case-studies",
              id: featuredStudyId as string | number,
              depth: 2,
            });
            if (directStudy && directStudy.slug === studySlug) {
              g = directStudy;
            }
          } catch {}
        }
      }

      // Fallback: find any case study matching the study slug
      if (!g) {
        try {
          const anyStudy = await payload.find({
            collection: "case-studies",
            where: { slug: { equals: studySlug } },
            limit: 1,
            depth: 2,
          });
          g = anyStudy.docs[0];
        } catch {}
      }

      if (!g) {
        return clientSlug === "sevenloop" && studySlug === "case-study"
          ? fallbackCaseStudyPage
          : null;
      }

      const hubHref = clientHubPath(clientSlug);
      const autoBreadcrumb = [
        { label: "Home", href: "/" },
        { label: "clients", href: hubHref },
        { label: clientSlug, href: hubHref },
      ];

      return {
        metaTitle: g.metaTitle ? String(g.metaTitle) : null,
        metaDescription: g.metaDescription ? String(g.metaDescription) : null,
        ogImage: g.ogImage ?? null,
        noIndex: Boolean(g.noIndex),
        clientSlug,
        studySlug,
        title: String(g.title),
        hero: {
          heading: g.hero?.heading || fallbackCaseStudyPage.hero.heading,
          breadcrumbCurrent:
            g.hero?.breadcrumbCurrent ||
            g.title ||
            fallbackCaseStudyPage.hero.breadcrumbCurrent,
          breadcrumb: (g.hero?.breadcrumb || []).length
            ? (g.hero?.breadcrumb || []).map((item) => ({
                label: item.label || "",
                href: item.href || "#",
              }))
            : autoBreadcrumb,
          media: {
            layout: g.hero?.layout === "split" ? "split" : "full",
            image:
              still(g.hero?.image, fallbackCaseStudyPage.hero.media.image) ||
              fallbackCaseStudyPage.hero.media.image,
            left: still(g.hero?.left, null),
            right: still(g.hero?.right, null),
          },
        },
        details: {
          quote: g.details?.quote || fallbackCaseStudyPage.details.quote,
          logoShape: (g.details?.logoShape === "rectangle" ? "rectangle" : "circle") as "circle" | "rectangle",
          logo: still({ image: g.details?.logo, alt: null }, null),
          tableHeading:
            g.details?.tableHeading || fallbackCaseStudyPage.details.tableHeading,
          rows: (g.details?.rows || []).length
            ? (g.details?.rows || []).map((row) => ({
                label: row.label || "",
                value: row.value || "",
              }))
            : fallbackCaseStudyPage.details.rows,
        },
        team: mapCaseStudyTeam(g.team),
        gallery: mapGallery(g.gallery, fallbackCaseStudyPage.gallery),
        viewAll: {
          label: g.viewAll?.label || fallbackCaseStudyPage.viewAll.label,
          href: viewAllHref(g.viewAll?.href, fallbackCaseStudyPage.viewAll.href),
        },
      };
    } catch (error) {
      console.warn("[cms] case study page fallback", error);
      return clientSlug === "sevenloop" && studySlug === "case-study"
        ? fallbackCaseStudyPage
        : null;
    }
  },
);

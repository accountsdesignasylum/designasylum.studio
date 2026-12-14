import type { Payload } from "payload";
import { cache } from "react";
import { getPayloadClient } from "@/cms/getPayload";
import { resolveMediaUrl } from "@/cms/media";
import { distributeLogosTriangle } from "@/cms/content";
import { workCoverForName } from "@/cms/workPage";
import { relatedSlug, resolvedClientHref } from "@/cms/urls";
import type { ClientLogo } from "@/data/clients";
import type { BrandingStrategyContent } from "@/cms/brandingStrategy";
import type { ManufacturingContent } from "@/cms/manufacturingIndustry";
import type { ArticleSection } from "@/data/brandingAgencyPage";

const DEFAULT_HERO_IMAGE = "/assets/images/branding-agency/hero-media.png";

export type TextRow = { text?: string | null } | null | undefined;
export type PointerRow = { term?: string | null; text?: string | null } | null | undefined;
export type CmsSection = {
  anchor?: string | null;
  tocLabel?: string | null;
  headingBefore?: string | null;
  headingAccent?: string | null;
  headingAfter?: string | null;
  paragraphs?: TextRow[] | null;
  pointers?: PointerRow[] | null;
  closing?: TextRow[] | null;
  blocks?: Array<{
    title?: string | null;
    paragraphs?: TextRow[] | null;
  } | null> | null;
  highlightTitle?: string | null;
  highlightBody?: string | null;
};

export type LinkedClient = {
  id?: string | number;
  name?: string | null;
  slug?: string | null;
  projectType?: "hub" | "direct" | null;
  featuredStudy?: unknown;
  heroImage?: unknown;
  hero?: { image?: unknown; heading?: string | null; subheading?: string | null } | null;
  adminTitle?: string | null;
};

type LinkedMember = {
  id?: string | number;
  name?: string | null;
  role?: string | null;
  slug?: string | null;
  photoOne?: unknown;
};

type LinkedBlogPost = {
  id?: string | number;
  title?: string | null;
  date?: string | null;
  readTime?: string | null;
  image?: unknown;
  heroImage?: unknown;
  slug?: string | null;
  href?: string | null;
};

export type RawBlueprintDoc = {
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImage?: unknown;
  noIndex?: boolean | null;
  title?: string | null;
  slug?: string | null;
  breadcrumbCurrent?: string | null;
  heroTitle?: string | null;
  heroIntro?: string | null;
  heroImage?: unknown;
  lead?: string | null;
  preface?: TextRow[] | null;
  sections?: CmsSection[] | null;
  logos?: Array<{
    clientLogo?: { name?: string; image?: unknown } | string | number | null;
    image?: unknown;
    name?: string | null;
    width?: number | null;
    height?: number | null;
    row?: string | null;
  } | null> | null;
  clientsBefore?: string | null;
  clientsAccent?: string | null;
  clientsAfter?: string | null;
  clientTabs?: Array<{ tabId?: string | null; label?: string | null } | null> | null;
  projects?: Array<{
    client?: LinkedClient | string | number | null;
    image?: unknown;
    heading?: string | null;
    name?: string | null;
    description?: string | null;
    href?: string | null;
    category?: string | null;
    tab?: string | null;
    order?: number | null;
    ctaText?: string | null;
  } | null> | null;
  faqs?: Array<{ question?: string | null; answer?: string | null } | null> | null;
  expertsBefore?: string | null;
  expertsAccent?: string | null;
  expertsSubheading?: string | null;
  experts?: Array<{
    member?: LinkedMember | string | number | null;
    image?: unknown;
    name?: string | null;
    role?: string | null;
    readMoreUrl?: string | null;
  } | null> | null;
  relatedBefore?: string | null;
  relatedAccent?: string | null;
  relatedBlogs?: Array<{
    post?: LinkedBlogPost | string | number | null;
    image?: unknown;
    date?: string | null;
    readTime?: string | null;
    title?: string | null;
    href?: string | null;
  } | null> | null;
};

function linesOf(rows: TextRow[] | null | undefined): string[] {
  if (!rows?.length) return [];
  return rows.map((row) => row?.text?.trim() || "").filter(Boolean);
}

function mediaSrc(value: unknown, fallback: string): string {
  return resolveMediaUrl(value) || fallback;
}

function sectionsFrom(
  rows: CmsSection[] | null | undefined,
  includeBlocks: boolean,
): ArticleSection[] {
  if (!rows?.length) return [];
  return rows.map((row, index) => {
    const highlightTitle = row?.highlightTitle?.trim() || "";
    const highlightBody = row?.highlightBody?.trim() || "";
    const pointers = (row?.pointers || [])
      .map((ptr) => {
        const t = ptr?.text?.trim() || "";
        if (!t) return null;
        return { term: ptr?.term?.trim() || "", text: t };
      })
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    const blocks = includeBlocks
      ? (row?.blocks || [])
          .map((block) => {
            const title = block?.title?.trim() || "";
            const paragraphs = linesOf(block?.paragraphs);
            if (!title || !paragraphs.length) return null;
            return { title, paragraphs };
          })
          .filter((b): b is NonNullable<typeof b> => Boolean(b))
      : [];

    const closing = linesOf(row?.closing);

    const section: ArticleSection = {
      id: row?.anchor?.trim() || `section-${index + 1}`,
      tocLabel: row?.tocLabel?.trim() || `Section ${index + 1}`,
      before: row?.headingBefore?.trim() || "",
      accent: row?.headingAccent?.trim() || "",
      after: row?.headingAfter?.trim() || "",
      paragraphs: linesOf(row?.paragraphs),
    };

    if (pointers.length) section.pointers = pointers;
    if (closing.length) section.closing = closing;
    if (blocks.length) section.blocks = blocks;
    if (highlightTitle || highlightBody) {
      section.highlight = { title: highlightTitle, body: highlightBody };
    }

    return section;
  });
}

export function distributeAssignedLogos(
  rawLogos: RawBlueprintDoc["logos"],
): { row1: ClientLogo[]; row2: ClientLogo[] } {
  const logos = (rawLogos || [])
    .map((logo) => {
      const linked =
        logo && "clientLogo" in logo && logo.clientLogo && typeof logo.clientLogo === "object"
          ? (logo.clientLogo as { name?: string; image?: unknown })
          : null;
      const name = logo?.name?.trim() || linked?.name?.trim() || "";
      if (!name) return null;
      return {
        name,
        image: mediaSrc(logo?.image || linked?.image, DEFAULT_HERO_IMAGE),
        width: 160,
        height: 48,
        row: logo?.row === "2" ? "2" : logo?.row === "1" ? "1" : "",
      };
    })
    .filter((logo): logo is NonNullable<typeof logo> => Boolean(logo));

  if (!logos.length) return { row1: [], row2: [] };

  const toLogo = ({
    name,
    image,
    width,
    height,
  }: {
    name: string;
    image: string;
    width: number;
    height: number;
  }): ClientLogo => ({ name, image, width, height });

  if (logos.length <= 3) {
    return distributeLogosTriangle(logos.map(toLogo));
  }

  const assignedTop = logos.filter((logo) => logo.row === "1");
  const assignedBottom = logos.filter((logo) => logo.row === "2");
  const unassigned = logos.filter((logo) => !logo.row);

  if (assignedTop.length && assignedBottom.length) {
    const splitPoint = Math.floor(unassigned.length / 2);
    return {
      row1: [...assignedTop, ...unassigned.slice(0, splitPoint)].map(toLogo),
      row2: [...assignedBottom, ...unassigned.slice(splitPoint)].map(toLogo),
    };
  }

  return distributeLogosTriangle(logos.map(toLogo));
}

export async function resolveClientProjectHref(
  payload: Payload | null | undefined,
  linked: LinkedClient | null,
  explicitHref?: string | null,
  fallbackHref = "#",
): Promise<string> {
  const trimmed = explicitHref?.trim();
  if (trimmed && trimmed !== "#") return trimmed;
  if (!linked?.slug) return fallbackHref;

  let studySlug: string | null = null;
  if (linked.projectType === "direct") {
    const embedded = linked.featuredStudy as Parameters<typeof relatedSlug>[0];
    studySlug = relatedSlug(embedded);
    if (!studySlug && linked.id && payload) {
      try {
        const studies = await payload.find({
          collection: "case-studies",
          where: { client: { equals: linked.id } },
          limit: 1,
          depth: 0,
        });
        studySlug = studies.docs[0]?.slug?.trim() || null;
      } catch {
        studySlug = null;
      }
    }
  }

  return (
    resolvedClientHref(
      {
        slug: linked.slug,
        projectType: linked.projectType,
        featuredStudy: linked.featuredStudy as Parameters<typeof relatedSlug>[0],
      },
      studySlug,
    ) || fallbackHref
  );
}

async function resolveBlueprintProjects(
  rawProjects: RawBlueprintDoc["projects"],
  keyPrefix: string,
  payload?: NonNullable<Awaited<ReturnType<typeof getPayloadClient>>>,
) {
  const rows = rawProjects || [];
  const missingClientIds: Array<string | number> = [];
  const directClientIdsWithoutStudy: Array<string | number> = [];

  for (const project of rows) {
    const linked =
      project?.client && typeof project.client === "object" ? project.client : null;
    if (!linked?.slug && project?.client) {
      const clientId =
        typeof project.client === "object"
          ? (project.client as { id?: string | number }).id
          : project.client;
      if (clientId != null) missingClientIds.push(clientId);
    } else if (
      linked?.projectType === "direct" &&
      linked.id != null &&
      !relatedSlug(linked.featuredStudy as Parameters<typeof relatedSlug>[0])
    ) {
      directClientIdsWithoutStudy.push(linked.id);
    }
  }

  const clientsById = new Map<string, LinkedClient>();
  if (missingClientIds.length && payload) {
    try {
      const res = await payload.find({
        collection: "clients",
        where: { id: { in: Array.from(new Set(missingClientIds)) } },
        limit: missingClientIds.length,
        depth: 1,
      });
      for (const doc of res.docs) {
        const client = doc as unknown as LinkedClient;
        clientsById.set(String(doc.id), client);
        if (
          client.projectType === "direct" &&
          client.id != null &&
          !relatedSlug(client.featuredStudy as Parameters<typeof relatedSlug>[0])
        ) {
          directClientIdsWithoutStudy.push(client.id);
        }
      }
    } catch {
      // ignore batch client lookup error
    }
  }

  const studySlugByClientId = new Map<string, string>();
  if (directClientIdsWithoutStudy.length && payload) {
    try {
      const studies = await payload.find({
        collection: "case-studies",
        where: { client: { in: Array.from(new Set(directClientIdsWithoutStudy)) } },
        limit: directClientIdsWithoutStudy.length * 2,
        depth: 0,
      });
      for (const s of studies.docs) {
        const cid =
          typeof s.client === "object" && s.client !== null && "id" in s.client
            ? (s.client as { id?: string | number }).id
            : s.client;
        const slug = s.slug?.trim();
        if (cid != null && slug && !studySlugByClientId.has(String(cid))) {
          studySlugByClientId.set(String(cid), slug);
        }
      }
    } catch {
      // ignore batch case-study lookup error
    }
  }

  const resolved = await Promise.all(
    rows.map(async (project, index) => {
    let linked =
      project?.client && typeof project.client === "object" ? project.client : null;

    if (!linked?.slug && project?.client) {
      const clientId =
        typeof project.client === "object"
          ? (project.client as { id?: string | number }).id
          : project.client;
      if (clientId != null) {
        linked = clientsById.get(String(clientId)) ?? linked;
      }
    }

    const name =
      project?.heading?.trim() || project?.name?.trim() || linked?.name?.trim() || "";
    if (!name) return null;

    const ownImage = mediaSrc(
      project?.image || linked?.hero?.image || linked?.heroImage,
      "",
    );
    let image = ownImage;
    if (!image) {
      image = await workCoverForName(name);
      if (!image && linked?.name) image = await workCoverForName(linked.name);
    }
    if (!image) image = DEFAULT_HERO_IMAGE;
    const trimmedExplicit = project?.href?.trim();
    const studySlug =
      linked?.projectType === "direct"
        ? relatedSlug(linked.featuredStudy as Parameters<typeof relatedSlug>[0]) ||
          (linked.id != null ? studySlugByClientId.get(String(linked.id)) || null : null)
        : null;
    const href =
      trimmedExplicit && trimmedExplicit !== "#"
        ? trimmedExplicit
        : linked?.slug
          ? resolvedClientHref(
              {
                slug: linked.slug,
                projectType: linked.projectType,
                featuredStudy: linked.featuredStudy as Parameters<typeof relatedSlug>[0],
              },
              studySlug,
            ) || "#"
          : "#";
    const description =
      project?.description?.trim() || linked?.adminTitle?.trim() || "";
    const order = typeof project?.order === "number" ? project.order : index;

    return {
      image,
      name,
      description,
      href,
      ctaText: "View Project",
      key: `${keyPrefix}-proj-${index}`,
      tab: project?.category?.trim() || project?.tab?.trim() || undefined,
      order,
    };
    }),
  );

  return resolved
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .sort((a, b) => a.order - b.order);
}

async function resolveBlueprintExperts(
  rawExperts: RawBlueprintDoc["experts"],
  keyPrefix: string,
  payload?: NonNullable<Awaited<ReturnType<typeof getPayloadClient>>>,
) {
  const rows = rawExperts || [];
  const missingIds: Array<string | number> = [];
  for (const expert of rows) {
    const linked =
      expert?.member && typeof expert.member === "object" ? expert.member : null;
    const cleanMemberSlug = linked?.slug?.replace(/^\/+|\/+$/g, "").trim();
    if (!cleanMemberSlug && expert?.member) {
      const memberId =
        typeof expert.member === "object"
          ? (expert.member as { id?: string | number }).id
          : expert.member;
      if (memberId != null) missingIds.push(memberId);
    }
  }

  const byId = new Map<string, LinkedMember>();
  if (missingIds.length && payload) {
    try {
      const res = await payload.find({
        collection: "team-members",
        where: { id: { in: Array.from(new Set(missingIds)) } },
        limit: missingIds.length,
        depth: 0,
      });
      for (const m of res.docs) {
        byId.set(String(m.id), m as unknown as LinkedMember);
      }
    } catch {
      // ignore batch member lookup
    }
  }

  const resolved = rows.map((expert, index) => {
    let linked =
      expert?.member && typeof expert.member === "object" ? expert.member : null;
    let cleanMemberSlug = linked?.slug?.replace(/^\/+|\/+$/g, "").trim();

    if (!cleanMemberSlug && expert?.member) {
      const memberId =
        typeof expert.member === "object"
          ? (expert.member as { id?: string | number }).id
          : expert.member;
      const memberDoc = memberId != null ? byId.get(String(memberId)) : undefined;
      if (memberDoc) {
        cleanMemberSlug = memberDoc.slug?.replace(/^\/+|\/+$/g, "").trim();
        if (!linked) linked = memberDoc;
      }
    }

    const name = expert?.name?.trim() || linked?.name?.trim() || "";
    if (!name) return null;
    const role = expert?.role?.trim() || linked?.role?.trim() || "";
    const image = mediaSrc(expert?.image || linked?.photoOne, DEFAULT_HERO_IMAGE);
    const defaultHref = cleanMemberSlug ? `/team/${cleanMemberSlug}` : "#";
    const href = expert?.readMoreUrl?.trim() || defaultHref;

    return {
      image,
      name,
      role,
      key: `${keyPrefix}-expert-${index}`,
      href,
    };
  });

  return resolved.filter((e): e is NonNullable<typeof e> => Boolean(e));
}

async function resolveBlueprintBlogs(
  rawBlogs: RawBlueprintDoc["relatedBlogs"],
  keyPrefix: string,
  payload?: NonNullable<Awaited<ReturnType<typeof getPayloadClient>>>,
) {
  const rows = rawBlogs || [];
  const missingIds: Array<string | number> = [];
  for (const post of rows) {
    const linked = post?.post && typeof post.post === "object" ? post.post : null;
    const cleanPostSlug = linked?.slug?.replace(/^\/+|\/+$/g, "").trim();
    if (!cleanPostSlug && post?.post) {
      const postId =
        typeof post.post === "object"
          ? (post.post as { id?: string | number }).id
          : post.post;
      if (postId != null) missingIds.push(postId);
    }
  }

  const byId = new Map<string, LinkedBlogPost>();
  if (missingIds.length && payload) {
    try {
      const res = await payload.find({
        collection: "blog-posts",
        where: { id: { in: Array.from(new Set(missingIds)) } },
        limit: missingIds.length,
        depth: 0,
      });
      for (const b of res.docs) {
        byId.set(String(b.id), b as unknown as LinkedBlogPost);
      }
    } catch {
      // ignore batch blog lookup
    }
  }

  const resolved = rows.map((post, index) => {
    let linked = post?.post && typeof post.post === "object" ? post.post : null;
    let cleanPostSlug = linked?.slug?.replace(/^\/+|\/+$/g, "").trim();

    if (!cleanPostSlug && post?.post) {
      const postId =
        typeof post.post === "object"
          ? (post.post as { id?: string | number }).id
          : post.post;
      const postDoc = postId != null ? byId.get(String(postId)) : undefined;
      if (postDoc) {
        cleanPostSlug = postDoc.slug?.replace(/^\/+|\/+$/g, "").trim();
        if (!linked) linked = postDoc;
      }
    }

    const title = post?.title?.trim() || linked?.title?.trim() || "";
    if (!title) return null;
    const date = post?.date?.trim() || linked?.date?.trim() || "";
    const readTime = post?.readTime?.trim() || linked?.readTime?.trim() || "";
    const image = mediaSrc(
      post?.image || linked?.heroImage || linked?.image,
      DEFAULT_HERO_IMAGE,
    );
    const href = cleanPostSlug ? `/blogs/${cleanPostSlug}` : post?.href?.trim() || "#";

    return {
      image,
      date,
      readTime,
      title,
      href,
      key: `${keyPrefix}-blog-${index}`,
    };
  });

  return resolved.filter((p): p is NonNullable<typeof p> => Boolean(p));
}

export async function parseBlueprintDoc(
  doc: RawBlueprintDoc,
  options: {
    cleanSlug: string;
    keyPrefix: string;
    faqFallbackSlugs?: readonly string[];
    designedSlugs?: readonly string[];
    slugFallback?: BrandingStrategyContent;
    payload?: NonNullable<Awaited<ReturnType<typeof getPayloadClient>>>;
  },
): Promise<BrandingStrategyContent> {
  const { cleanSlug, keyPrefix, faqFallbackSlugs = [], designedSlugs = [], slugFallback, payload } = options;
  const sections = sectionsFrom(doc.sections, false);

  const clientTabs = (doc.clientTabs || [])
    .map((tab) => ({
      id: tab?.tabId?.trim() || "",
      label: tab?.label?.trim() || "",
    }))
    .filter((tab) => tab.id && tab.label);

  const [projects, experts, relatedBlogs] = await Promise.all([
    resolveBlueprintProjects(doc.projects, keyPrefix, payload),
    resolveBlueprintExperts(doc.experts, keyPrefix, payload),
    resolveBlueprintBlogs(doc.relatedBlogs, keyPrefix, payload),
  ]);

  const faqs = (doc.faqs || [])
    .map((item) => ({
      question: item?.question?.trim() || "",
      answer: item?.answer?.trim() || undefined,
    }))
    .filter((item) => item.question);

  const distributed = distributeAssignedLogos(doc.logos);
  const useSlugFallback = Boolean(slugFallback && faqFallbackSlugs.includes(cleanSlug));

  return {
    metaTitle: doc.metaTitle ? String(doc.metaTitle) : null,
    metaDescription: doc.metaDescription ? String(doc.metaDescription) : null,
    ogImage: doc.ogImage ?? null,
    noIndex: Boolean(doc.noIndex),
    breadcrumbCurrent: doc.breadcrumbCurrent?.trim() || doc.title?.trim() || "",
    heroTitle: doc.heroTitle?.trim() || doc.title?.trim() || "",
    heroIntro: doc.heroIntro?.trim() || "",
    heroImage:
      resolveMediaUrl(doc.heroImage) ||
      (designedSlugs.includes(cleanSlug) ? DEFAULT_HERO_IMAGE : ""),
    lead: doc.lead?.trim() || "",
    sections,
    logoRow1: distributed.row1,
    logoRow2: distributed.row2,
    clientsBefore:
      doc.clientsBefore?.trim() || (useSlugFallback ? slugFallback!.clientsBefore : "Client"),
    clientsAccent:
      doc.clientsAccent?.trim() || (useSlugFallback ? slugFallback!.clientsAccent : "projects"),
    clientsAfter:
      doc.clientsAfter?.trim() || (useSlugFallback ? slugFallback!.clientsAfter : ""),
    clientTabs,
    projects,
    faqs: faqs.length ? faqs : useSlugFallback ? slugFallback!.faqs : [],
    expertsBefore:
      doc.expertsBefore?.trim() || (useSlugFallback ? slugFallback!.expertsBefore : ""),
    expertsAccent:
      doc.expertsAccent?.trim() || (useSlugFallback ? slugFallback!.expertsAccent : ""),
    expertsSubheading:
      doc.expertsSubheading?.trim() ||
      (useSlugFallback ? slugFallback!.expertsSubheading : ""),
    experts,
    relatedBefore:
      doc.relatedBefore?.trim() || (useSlugFallback ? slugFallback!.relatedBefore : "Related"),
    relatedAccent:
      doc.relatedAccent?.trim() || (useSlugFallback ? slugFallback!.relatedAccent : "blogs"),
    relatedBlogs,
  };
}

export async function parseIndustryDocShared(
  doc: RawBlueprintDoc,
  options: {
    cleanSlug: string;
    slugFallback: ManufacturingContent;
    payload?: NonNullable<Awaited<ReturnType<typeof getPayloadClient>>>;
  },
): Promise<ManufacturingContent> {
  const { cleanSlug, slugFallback, payload } = options;
  const isManufacturing = cleanSlug === "manufacturing";
  const sections = sectionsFrom(doc.sections, true);
  const preface = linesOf(doc.preface);

  const clientTabs = (doc.clientTabs || [])
    .map((tab) => ({
      id: tab?.tabId?.trim() || "",
      label: tab?.label?.trim() || "",
    }))
    .filter((tab) => tab.id && tab.label);

  const [projects, experts, relatedBlogs] = await Promise.all([
    resolveBlueprintProjects(doc.projects, "industry", payload),
    resolveBlueprintExperts(doc.experts, "industry", payload),
    resolveBlueprintBlogs(doc.relatedBlogs, "industry", payload),
  ]);

  const faqs = (doc.faqs || [])
    .map((item) => ({
      question: item?.question?.trim() || "",
      answer: item?.answer?.trim() || undefined,
    }))
    .filter((item) => item.question);

  const distributed = distributeAssignedLogos(doc.logos);
  const hasLogos = distributed.row1.length > 0 || distributed.row2.length > 0;

  return {
    metaTitle: doc.metaTitle ? String(doc.metaTitle) : null,
    metaDescription: doc.metaDescription ? String(doc.metaDescription) : null,
    ogImage: doc.ogImage ?? null,
    noIndex: Boolean(doc.noIndex),
    breadcrumbCurrent: doc.breadcrumbCurrent?.trim() || doc.title?.trim() || "",
    heroTitle: doc.heroTitle?.trim() || doc.title?.trim() || "",
    heroIntro: doc.heroIntro?.trim() || "",
    heroImage:
      resolveMediaUrl(doc.heroImage) || (isManufacturing ? DEFAULT_HERO_IMAGE : ""),
    lead: doc.lead?.trim() || "",
    preface,
    sections,
    logos: hasLogos ? distributed : null,
    clientsBefore:
      doc.clientsBefore?.trim() || (isManufacturing ? slugFallback.clientsBefore : "Client"),
    clientsAccent:
      doc.clientsAccent?.trim() || (isManufacturing ? slugFallback.clientsAccent : "projects"),
    clientsAfter:
      doc.clientsAfter?.trim() || (isManufacturing ? slugFallback.clientsAfter : ""),
    clientTabs,
    projects,
    faqs: faqs.length ? faqs : isManufacturing ? slugFallback.faqs : [],
    expertsBefore:
      doc.expertsBefore?.trim() || (isManufacturing ? slugFallback.expertsBefore : ""),
    expertsAccent:
      doc.expertsAccent?.trim() || (isManufacturing ? slugFallback.expertsAccent : ""),
    expertsSubheading:
      doc.expertsSubheading?.trim() || (isManufacturing ? slugFallback.expertsSubheading : ""),
    experts,
    relatedBefore:
      doc.relatedBefore?.trim() || (isManufacturing ? slugFallback.relatedBefore : "Related"),
    relatedAccent:
      doc.relatedAccent?.trim() || (isManufacturing ? slugFallback.relatedAccent : "blogs"),
    relatedBlogs,
  };
}

export type BlueprintCollectionSlug =
  | "service-pages"
  | "solution-pages"
  | "work-service-pages";

export const getBlueprintPageBySlug = cache(
  async (
    collection: BlueprintCollectionSlug,
    slug: string,
    options: {
      keyPrefix: string;
      faqFallbackSlugs?: readonly string[];
      designedSlugs?: readonly string[];
      staticFallbackSlugs?: readonly string[];
      slugFallback?: BrandingStrategyContent;
    },
  ): Promise<BrandingStrategyContent | null> => {
    const cleanSlug = slug.replace(/^\/+|\/+$/g, "").trim().toLowerCase();
    if (!cleanSlug) return null;

    const payload = await getPayloadClient();
    if (payload) {
      try {
        const res = await payload.find({
          collection,
          where: {
            or: [
              { slug: { equals: cleanSlug } },
              { slug: { equals: `/${cleanSlug}` } },
            ],
          },
          limit: 1,
          depth: 1,
        });

        if (res.docs.length > 0 && res.docs[0]) {
          return await parseBlueprintDoc(res.docs[0] as unknown as RawBlueprintDoc, {
            cleanSlug,
            keyPrefix: options.keyPrefix,
            faqFallbackSlugs: options.faqFallbackSlugs,
            designedSlugs: options.designedSlugs,
            slugFallback: options.slugFallback,
            payload,
          });
        }
      } catch (error) {
        console.warn(`[cms] ${collection} collection query error:`, error);
      }
    }

    if (options.slugFallback && options.staticFallbackSlugs?.includes(cleanSlug)) {
      return options.slugFallback;
    }

    return null;
  },
);

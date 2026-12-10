import { cache } from "react";
import { cmsCache } from "@/cms/cache";
import { CMS_CACHE_TAGS } from "@/cms/revalidate";
import { getPayloadClient } from "@/cms/getPayload";
import { isVideoMedia, isVideoSrc } from "@/cms/media";
import { storedImage } from "@/cms/storedImage";
import { resolvedClientHref } from "@/cms/urls";
import {
  studioFit,
  studioHero,
  studioMiss,
  studioProjects,
  studioProjectsHeading,
  studioTeam,
  studioTestimonial,
} from "@/data/studioPage";

export type StudioChip = { label: string; value: string };
export type StudioProject = {
  id: string;
  name: string;
  body: string;
  image: string;
  href: string;
  alt: string;
};
export type StudioPerson = { name: string; image: string; href: string };

export type StudioContent = {
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImage?: unknown;
  noIndex?: boolean | null;
  breadcrumbCurrent: string;
  headingBefore: string;
  headingAccent: string;
  headingAfter: string;
  heroImage: string;
  portrait: string;
  portraitIsVideo: boolean;
  quote: string;
  quoteName: string;
  quoteRole: string;
  chips: StudioChip[];
  projectsBefore: string;
  projectsAccent: string;
  projects: StudioProject[];
  fitBefore: string;
  fitAccent: string;
  fitAfter: string;
  fitCards: string[];
  missBefore: string;
  missAccent: string;
  missAfter: string;
  missCards: string[];
  teamBefore: string;
  teamAccent: string;
  people: StudioPerson[];
};

function text(value: string | null | undefined, fallback: string) {
  const trimmed = value?.trim();
  return trimmed || fallback;
}

function numericMediaId(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && /^\d+$/.test(value)) return Number(value);
  return null;
}

/** Use a populated upload as-is. A bare media id is swapped for the loaded doc. */
function resolvedUpload(value: unknown, mediaById: Map<string, unknown>): unknown {
  const id = numericMediaId(value);
  if (id == null) return value || null;
  return mediaById.get(String(id)) ?? null;
}

const fallback: StudioContent = {
  breadcrumbCurrent: studioHero.breadcrumb,
  headingBefore: studioHero.before,
  headingAccent: studioHero.accent,
  headingAfter: studioHero.after,
  heroImage: studioHero.image,
  portrait: studioTestimonial.image,
  portraitIsVideo: false,
  quote: studioTestimonial.quote,
  quoteName: studioTestimonial.name,
  quoteRole: studioTestimonial.role,
  chips: studioTestimonial.chips.map((chip) => ({ ...chip })),
  projectsBefore: studioProjectsHeading.before,
  projectsAccent: studioProjectsHeading.accent,
  projects: studioProjects.map((project) => ({ ...project, alt: "" })),
  fitBefore: studioFit.before,
  fitAccent: studioFit.accent,
  fitAfter: studioFit.after,
  fitCards: [...studioFit.cards],
  missBefore: studioMiss.before,
  missAccent: studioMiss.accent,
  missAfter: studioMiss.after,
  missCards: [...studioMiss.cards],
  teamBefore: studioTeam.before,
  teamAccent: studioTeam.accent,
  people: studioTeam.people.map((person) => ({ ...person, href: "" })),
};

const fetchStudioPage = cmsCache(
  async (): Promise<StudioContent> => {
    const payload = await getPayloadClient();
    if (!payload) return fallback;

    try {
      const doc = (await payload.findGlobal({
        slug: "studio-page" as "site-footer",
        depth: 1,
      })) as unknown as {
      breadcrumbCurrent?: string | null;
      headingBefore?: string | null;
      headingAccent?: string | null;
      headingAfter?: string | null;
      heroImage?: unknown;
      portrait?: unknown;
      quote?: string | null;
      quoteName?: string | null;
      quoteRole?: string | null;
      chips?: Array<{ label?: string | null; value?: string | null } | null> | null;
      projectsBefore?: string | null;
      projectsAccent?: string | null;
      projects?: Array<{
        client?: {
          id?: string | number;
          slug?: string;
          name?: string;
          projectType?: "hub" | "direct" | null;
          featuredStudy?: { slug?: string; title?: string } | string | number | null;
          hero?: { image?: unknown; heading?: string; subheading?: string };
        } | string | number | null;
        image?: unknown;
        name?: string | null;
        body?: string | null;
        alt?: string | null;
        href?: string | null;
      } | null> | null;
      fitBefore?: string | null;
      fitAccent?: string | null;
      fitAfter?: string | null;
      fitCards?: Array<{ caption?: string | null } | null> | null;
      missBefore?: string | null;
      missAccent?: string | null;
      missAfter?: string | null;
      missCards?: Array<{ caption?: string | null } | null> | null;
      teamBefore?: string | null;
      teamAccent?: string | null;
      people?: Array<{
        member?: { name?: string; slug?: string; photoOne?: unknown } | string | null;
        image?: unknown;
        name?: string | null;
        href?: string | null;
      } | null> | null;
    };

    const chips = (doc.chips || [])
      .map((row) => {
        const label = row?.label?.trim() || "";
        if (!label) return null;
        return { label, value: row?.value?.trim() || "" };
      })
      .filter((row): row is StudioChip => Boolean(row));

    const rawProjects = doc.projects || [];
    const missingClientIds: number[] = [];
    for (const row of rawProjects) {
      if (row?.client && typeof row.client !== "object") {
        const numId = Number(row.client);
        if (Number.isFinite(numId)) missingClientIds.push(numId);
      }
    }

    const clientsById = new Map<string, Record<string, unknown>>();
    if (missingClientIds.length) {
      try {
        const res = await payload.find({
          collection: "clients",
          where: { id: { in: Array.from(new Set(missingClientIds)) } },
          limit: missingClientIds.length,
          depth: 1,
        });
        for (const c of res.docs) {
          clientsById.set(String(c.id), c as unknown as Record<string, unknown>);
        }
      } catch {}
    }

    const mediaIds = new Set<number>();
    const noteMedia = (value: unknown) => {
      const id = numericMediaId(value);
      if (id != null) mediaIds.add(id);
    };
    for (const row of rawProjects) {
      noteMedia(row?.image);
      const linked =
        row?.client && typeof row.client === "object" ? row.client : null;
      const cached =
        !linked && row?.client != null
          ? clientsById.get(String(row.client))
          : null;
      const heroImage = linked?.hero?.image ?? (cached as { hero?: { image?: unknown } } | null)?.hero?.image;
      noteMedia(heroImage);
    }
    for (const row of doc.people || []) {
      noteMedia(row?.image);
      if (row?.member && typeof row.member === "object") noteMedia(row.member.photoOne);
    }

    const mediaById = new Map<string, unknown>();
    if (mediaIds.size) {
      try {
        const res = await payload.find({
          collection: "media",
          where: { id: { in: Array.from(mediaIds) } },
          limit: mediaIds.size,
          depth: 0,
        });
        for (const media of res.docs) {
          mediaById.set(String(media.id), media);
        }
      } catch {}
    }

    const projects = rawProjects
      .map((row, index) => {
        let linkedClient =
          row?.client && typeof row.client === "object" ? row.client : null;

        if (!linkedClient && row?.client) {
          const clientId =
            typeof row.client === "object" && "id" in row.client
              ? (row.client as { id?: unknown }).id
              : row.client;
          if (clientId != null) {
            const cached = clientsById.get(String(clientId));
            if (cached) linkedClient = cached as unknown as typeof linkedClient;
          }
        }

        const designed = fallback.projects[index];
        const name = row?.name?.trim() || linkedClient?.name?.trim() || designed?.name || "";
        if (!name) return null;

        const image = storedImage(
          resolvedUpload(row?.image, mediaById) ||
            resolvedUpload(linkedClient?.hero?.image, mediaById),
          designed?.image || studioProjects[0].image,
        );

        const hero = linkedClient?.hero;
        const body =
          row?.body?.trim() ||
          hero?.subheading?.trim() ||
          hero?.heading?.trim() ||
          designed?.body ||
          "";

        let href = "";
        if (linkedClient) {
          href =
            resolvedClientHref(linkedClient) ||
            (linkedClient.slug ? `/clients/${linkedClient.slug}` : "");
        }
        if (!href && row?.href?.trim()) {
          href = row.href.trim();
        }
        if (!href && designed?.href) {
          href = designed.href;
        }

        return {
          id: `studio-project-${index}`,
          name,
          body,
          image,
          href,
          alt: row?.alt?.trim() || "",
        };
      })
      .filter((row): row is StudioProject => Boolean(row));

    const captions = (rows: Array<{ caption?: string | null } | null> | null | undefined, designed: string[]) => {
      const next = (rows || [])
        .map((row) => row?.caption?.trim() || "")
        .filter(Boolean);
      return next.length ? next : designed;
    };

    const people = (doc.people || [])
      .map((row, index) => {
        const linked =
          row?.member && typeof row.member === "object" ? row.member : null;
        const name = row?.name?.trim() || linked?.name?.trim() || "";
        if (!name) return null;
        const designed = fallback.people[index];
        const customHref = row?.href?.trim();
        const memberSlug = linked?.slug ? linked.slug.replace(/^\/+|\/+$/g, "").trim() : "";
        const href =
          customHref ||
          (memberSlug ? `/team/${memberSlug}` : designed?.href || "");
        const image = storedImage(
          resolvedUpload(row?.image, mediaById) ||
            resolvedUpload(linked?.photoOne, mediaById),
          designed?.image || studioTeam.people[0].image,
        );

        return {
          name,
          image,
          href,
        };
      })
      .filter((row): row is StudioPerson => Boolean(row));

    return {
      metaTitle: (doc as Record<string, unknown>).metaTitle ? String((doc as Record<string, unknown>).metaTitle) : null,
      metaDescription: (doc as Record<string, unknown>).metaDescription ? String((doc as Record<string, unknown>).metaDescription) : null,
      ogImage: (doc as Record<string, unknown>).ogImage ?? null,
      noIndex: Boolean((doc as Record<string, unknown>).noIndex),
      breadcrumbCurrent: text(doc.breadcrumbCurrent, fallback.breadcrumbCurrent),
      headingBefore: text(doc.headingBefore, fallback.headingBefore),
      headingAccent: text(doc.headingAccent, fallback.headingAccent),
      headingAfter: text(doc.headingAfter, fallback.headingAfter),
      heroImage: storedImage(doc.heroImage, fallback.heroImage),
      ...(() => {
        const portrait = storedImage(doc.portrait, fallback.portrait);
        return {
          portrait,
          portraitIsVideo:
            portrait !== fallback.portrait && (isVideoMedia(doc.portrait) || isVideoSrc(portrait)),
        };
      })(),
      quote: text(doc.quote, fallback.quote),
      quoteName: text(doc.quoteName, fallback.quoteName),
      quoteRole: text(doc.quoteRole, fallback.quoteRole),
      chips: chips.length ? chips : fallback.chips,
      projectsBefore: text(doc.projectsBefore, fallback.projectsBefore),
      projectsAccent: text(doc.projectsAccent, fallback.projectsAccent),
      projects: projects.length ? projects : fallback.projects,
      fitBefore: text(doc.fitBefore, fallback.fitBefore),
      fitAccent: text(doc.fitAccent, fallback.fitAccent),
      fitAfter: text(doc.fitAfter, fallback.fitAfter),
      fitCards: captions(doc.fitCards, fallback.fitCards),
      missBefore: text(doc.missBefore, fallback.missBefore),
      missAccent: text(doc.missAccent, fallback.missAccent),
      missAfter: text(doc.missAfter, fallback.missAfter),
      missCards: captions(doc.missCards, fallback.missCards),
      teamBefore: text(doc.teamBefore, fallback.teamBefore),
      teamAccent: text(doc.teamAccent, fallback.teamAccent),
      people: people.length ? people : fallback.people,
    };
    } catch (error) {
      console.warn("[cms] studio page fallback", error);
      return fallback;
    }
  },
  ["studio-page"],
  [CMS_CACHE_TAGS.studio],
);

export const getStudioPage = cache(async () => fetchStudioPage());

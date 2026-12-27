import { cache } from "react";
import { getPayloadClient } from "@/cms/getPayload";
import { storedImage } from "@/cms/storedImage";
import {
  teamGroup,
  teamIntro,
  teamPortrait,
} from "@/data/teamPage";

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  image: string;
  href: string;
};

export type TeamPageContent = {
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImage?: unknown;
  noIndex?: boolean | null;
  breadcrumbCurrent: string;
  intro: string;
  teamAccent: string;
  teamAfter: string;
  /** Everyone in one list, in the CMS order. */
  members: TeamMember[];
};

function text(value: string | null | undefined, fallback: string) {
  const trimmed = value?.trim();
  return trimmed || fallback;
}

const fallback: TeamPageContent = {
  breadcrumbCurrent: "Team",
  intro: teamIntro,
  teamAccent: teamGroup.accent,
  teamAfter: teamGroup.after,
  members: teamGroup.members.map((member, index) => ({
    id: `member-${index}`,
    ...member,
  })),
};

type LinkedMember = {
  id?: string;
  name?: string;
  slug?: string;
  role?: string;
  photoOne?: unknown;
};

type MemberRow = {
  member?: LinkedMember | string | null;
  image?: unknown;
  name?: string | null;
  role?: string | null;
  href?: string | null;
} | null;

function resolveMemberHref(
  row: MemberRow,
  designedHref: string,
): string {
  const custom = row?.href?.trim();
  if (custom) return custom;

  if (row?.member && typeof row.member === "object" && row.member.slug) {
    const cleanSlug = row.member.slug.replace(/^\/+|\/+$/g, "").trim();
    return `/team/${cleanSlug}`;
  }

  return designedHref || "#";
}

function members(
  rows: MemberRow[] | null | undefined,
  designed: TeamMember[],
  prefix: string,
): TeamMember[] {
  const next = (rows || [])
    .map((row, index) => {
      const linked =
        row?.member && typeof row.member === "object" ? row.member : null;
      const name = row?.name?.trim() || linked?.name?.trim() || "";
      if (!name) return null;
      const designedMember = designed[index];
      const role = row?.role?.trim() || linked?.role?.trim() || designedMember?.role || "";
      const imageUpload = row?.image || linked?.photoOne;
      const image = storedImage(imageUpload, designedMember?.image || teamPortrait);
      const isCustomPerson = Boolean(row?.name?.trim() || linked?.name?.trim());
      const fallbackHref = isCustomPerson ? "#" : designedMember?.href || "#";
      const href = resolveMemberHref(row, fallbackHref);

      return {
        id: `${prefix}-${index}`,
        name,
        role,
        image,
        href,
      };
    })
    .filter((row): row is TeamMember => Boolean(row));

  return next.length ? next : designed;
}

function rowKey(row: MemberRow): string {
  const linked = row?.member;
  const id = linked && typeof linked === "object" ? linked.id : linked;
  return id ? `id:${id}` : `name:${row?.name?.trim().toLowerCase() || ""}`;
}

/** Rows whose person is not already in the other list, so nobody shows twice. */
function notIn(rows: MemberRow[] | null | undefined, others: MemberRow[] | null | undefined) {
  const taken = new Set((others || []).map(rowKey));
  return (rows || []).filter((row) => !taken.has(rowKey(row)));
}

export const getTeamPage = cache(async (): Promise<TeamPageContent> => {
  const payload = await getPayloadClient();
  if (!payload) return fallback;

  try {
    const doc = (await payload.findGlobal({
      slug: "team-page" as "site-footer",
      depth: 2,
    })) as unknown as {
      breadcrumbCurrent?: string | null;
      intro?: string | null;
      leadership?: MemberRow[] | null;
      teamAccent?: string | null;
      teamAfter?: string | null;
      members?: MemberRow[] | null;
    };

    return {
      metaTitle: (doc as Record<string, unknown>).metaTitle ? String((doc as Record<string, unknown>).metaTitle) : null,
      metaDescription: (doc as Record<string, unknown>).metaDescription ? String((doc as Record<string, unknown>).metaDescription) : null,
      ogImage: (doc as Record<string, unknown>).ogImage ?? null,
      noIndex: Boolean((doc as Record<string, unknown>).noIndex),
      breadcrumbCurrent: text(doc.breadcrumbCurrent, fallback.breadcrumbCurrent),
      intro: text(doc.intro, fallback.intro),
      teamAccent: text(doc.teamAccent, fallback.teamAccent),
      teamAfter: text(doc.teamAfter, fallback.teamAfter),
      members: [
        // The old Leadership list, for anyone not moved into People yet.
        ...members(notIn(doc.leadership, doc.members), [], "founder"),
        ...members(doc.members, fallback.members, "member"),
      ],
    };
  } catch (error) {
    console.warn("[cms] team page fallback", error);
    return fallback;
  }
});

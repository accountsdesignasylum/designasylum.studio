import type { CollectionBeforeValidateHook, CollectionSlug, Payload } from "payload";
import { relatedSlug, resolvedClientHref } from "@/cms/urls";

function relationId(value: unknown): string | number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "object" && value !== null && "id" in value) {
    const id = (value as { id?: unknown }).id;
    if (typeof id === "number" && Number.isFinite(id)) return id;
    if (typeof id === "string" && id.trim()) return id.trim();
  }
  return null;
}

async function fetchByIdMap<T extends { id: string | number }>(
  payload: Payload,
  collection: CollectionSlug,
  ids: Array<string | number>,
  depth = 0,
): Promise<Map<string, T>> {
  const uniqueIds = Array.from(new Set(ids));
  const map = new Map<string, T>();
  if (!uniqueIds.length) return map;
  try {
    const res = await payload.find({
      collection,
      where: { id: { in: uniqueIds } },
      limit: uniqueIds.length,
      depth,
    });
    for (const doc of res.docs as unknown as T[]) {
      map.set(String(doc.id), doc);
    }
  } catch {
    // ignore batch lookup error
  }
  return map;
}

/**
 * Autofill helper for Logos array in blueprint page collections.
 */
export async function autofillBlueprintLogos(
  logos: unknown,
  payload: Payload,
): Promise<void> {
  if (!Array.isArray(logos)) return;

  const missingIds: Array<string | number> = [];
  for (const row of logos) {
    if (!row || typeof row !== "object") continue;
    const item = row as Record<string, unknown>;
    if (!item.clientLogo || (item.image && item.name)) continue;
    const logoId = relationId(item.clientLogo);
    if (logoId != null) missingIds.push(logoId);
  }

  const byId = await fetchByIdMap<{ id: string | number; image?: unknown; name?: string }>(
    payload,
    "client-logos",
    missingIds,
    0,
  );
  if (!byId.size) return;

  for (const row of logos) {
    if (!row || typeof row !== "object") continue;
    const item = row as Record<string, unknown>;
    if (!item.clientLogo || (item.image && item.name)) continue;
    const logoId = relationId(item.clientLogo);
    const logoDoc = logoId != null ? byId.get(String(logoId)) : undefined;
    if (!logoDoc) continue;
    if (!item.image && logoDoc.image) {
      const imageId = relationId(logoDoc.image);
      if (imageId != null) item.image = imageId;
    }
    if (!item.name && logoDoc.name) item.name = logoDoc.name;
  }
}

/**
 * Autofill helper for Projects array (Clients tab) in blueprint page collections.
 */
export async function autofillBlueprintProjects(
  projects: unknown,
  payload: Payload,
): Promise<void> {
  if (!Array.isArray(projects)) return;

  const clientIds: Array<string | number> = [];
  for (let i = 0; i < projects.length; i++) {
    const row = projects[i];
    if (!row || typeof row !== "object") continue;
    const item = row as Record<string, unknown>;

    if (item.order == null) item.order = i;

    // Synchronize heading <-> name and category <-> tab for cross-collection compatibility
    if (item.heading && !item.name) item.name = item.heading;
    if (item.name && !item.heading) item.heading = item.name;
    if (item.category && !item.tab) item.tab = item.category;
    if (item.tab && !item.category) item.category = item.tab;

    if (!item.client) continue;
    if (!item.heading || !item.name || !item.image || !item.description || !item.href) {
      const clientId = relationId(item.client);
      if (clientId != null) clientIds.push(clientId);
    }
  }

  const clientsById = await fetchByIdMap<{
    id: string | number;
    name?: string | null;
    slug?: string | null;
    adminTitle?: string | null;
    projectType?: "hub" | "direct" | null;
    featuredStudy?: unknown;
    hero?: { image?: unknown; heading?: string | null; subheading?: string | null } | null;
  }>(payload, "clients", clientIds, 1);

  const directIdsWithoutStudy = Array.from(clientsById.values())
    .filter(
      (c) =>
        c.projectType === "direct" &&
        !relatedSlug(c.featuredStudy as Parameters<typeof relatedSlug>[0]),
    )
    .map((c) => c.id);

  const studyByClientId = new Map<string, string>();
  if (directIdsWithoutStudy.length) {
    try {
      const studies = await payload.find({
        collection: "case-studies",
        where: { client: { in: directIdsWithoutStudy } },
        limit: directIdsWithoutStudy.length * 2,
        depth: 0,
      });
      for (const s of studies.docs) {
        const cid = relationId(s.client);
        const sSlug = s.slug?.trim();
        if (cid != null && sSlug && !studyByClientId.has(String(cid))) {
          studyByClientId.set(String(cid), sSlug);
        }
      }
    } catch {
      // ignore study lookup error
    }
  }

  for (const row of projects) {
    if (!row || typeof row !== "object") continue;
    const item = row as Record<string, unknown>;
    if (!item.client) continue;
    if (item.heading && item.name && item.image && item.description && item.href) continue;
    const clientId = relationId(item.client);
    const clientDoc = clientId != null ? clientsById.get(String(clientId)) : undefined;
    if (!clientDoc) continue;

    if (!item.heading && clientDoc.name) item.heading = clientDoc.name;
    if (!item.name && clientDoc.name) item.name = clientDoc.name;
    const heroImg = clientDoc.hero?.image;
    if (!item.image && heroImg) item.image = heroImg;
    if (!item.description) {
      item.description =
        clientDoc.adminTitle || clientDoc.hero?.subheading || clientDoc.hero?.heading || "";
    }
    if (clientDoc.slug && !item.href) {
      const studySlug =
        relatedSlug(clientDoc.featuredStudy as Parameters<typeof relatedSlug>[0]) ||
        studyByClientId.get(String(clientDoc.id)) ||
        null;
      const cleanSlug = clientDoc.slug.replace(/^\/+|\/+$/g, "").trim();
      item.href =
        resolvedClientHref(
          {
            slug: cleanSlug,
            projectType: clientDoc.projectType,
            featuredStudy: clientDoc.featuredStudy as Parameters<typeof relatedSlug>[0],
          },
          studySlug,
        ) || `/clients/${cleanSlug}`;
    }
  }
}

/**
 * Autofill helper for Experts array in blueprint page collections.
 */
export async function autofillBlueprintExperts(
  experts: unknown,
  payload: Payload,
): Promise<void> {
  if (!Array.isArray(experts)) return;

  const missingIds: Array<string | number> = [];
  for (const row of experts) {
    if (!row || typeof row !== "object") continue;
    const item = row as Record<string, unknown>;
    if (!item.member || (item.name && item.role && item.image)) continue;
    const memberId = relationId(item.member);
    if (memberId != null) missingIds.push(memberId);
  }

  const byId = await fetchByIdMap<{
    id: string | number;
    name?: string | null;
    role?: string | null;
    photoOne?: unknown;
    photoTwo?: unknown;
  }>(payload, "team-members", missingIds, 0);
  if (!byId.size) return;

  for (const row of experts) {
    if (!row || typeof row !== "object") continue;
    const item = row as Record<string, unknown>;
    if (!item.member || (item.name && item.role && item.image)) continue;
    const memberId = relationId(item.member);
    const memberDoc = memberId != null ? byId.get(String(memberId)) : undefined;
    if (!memberDoc) continue;

    if (!item.name && memberDoc.name) item.name = memberDoc.name;
    if (!item.role && memberDoc.role) item.role = memberDoc.role;
    if (!item.image) {
      const defaultPhoto = memberDoc.photoOne || memberDoc.photoTwo;
      if (defaultPhoto) item.image = defaultPhoto;
    }
  }
}

/**
 * Autofill helper for Related Blogs array in blueprint page collections.
 */
export async function autofillBlueprintRelatedBlogs(
  relatedBlogs: unknown,
  payload: Payload,
): Promise<void> {
  if (!Array.isArray(relatedBlogs)) return;

  const missingIds: Array<string | number> = [];
  for (const row of relatedBlogs) {
    if (!row || typeof row !== "object") continue;
    const item = row as Record<string, unknown>;
    if (!item.post || (item.image && item.title && item.date && item.readTime)) continue;
    const postId = relationId(item.post);
    if (postId != null) missingIds.push(postId);
  }

  const byId = await fetchByIdMap<{
    id: string | number;
    heroImage?: unknown;
    image?: unknown;
    title?: string | null;
    date?: string | null;
    readTime?: string | null;
  }>(payload, "blog-posts", missingIds, 0);
  if (!byId.size) return;

  for (const row of relatedBlogs) {
    if (!row || typeof row !== "object") continue;
    const item = row as Record<string, unknown>;
    if (!item.post || (item.image && item.title && item.date && item.readTime)) continue;
    const postId = relationId(item.post);
    const postDoc = postId != null ? byId.get(String(postId)) : undefined;
    if (!postDoc) continue;

    if (!item.image) {
      const defaultImg = postDoc.heroImage || postDoc.image;
      if (defaultImg) item.image = defaultImg;
    }
    if (!item.title && postDoc.title) item.title = postDoc.title;
    if (!item.date && postDoc.date) item.date = postDoc.date;
    if (!item.readTime && postDoc.readTime) item.readTime = postDoc.readTime;
  }
}

/**
 * Master beforeValidate hook for blueprint page collections:
 * IndustryPages, ServicePages, SolutionPages, and WorkServicePages.
 */
export const autofillBlueprintFields: CollectionBeforeValidateHook = async ({ data, req }) => {
  if (!data || !req?.payload) return data;

  await Promise.all([
    autofillBlueprintLogos(data.logos, req.payload),
    autofillBlueprintProjects(data.projects, req.payload),
    autofillBlueprintExperts(data.experts, req.payload),
    autofillBlueprintRelatedBlogs(data.relatedBlogs, req.payload),
  ]);

  return data;
};

/**
 * Autofill helper for Blog Post Author & Byline fields when a Team Member / Leader is selected.
 * Keeps all fields editable, preserves custom values, and only updates if the author changes or fields are empty.
 */
export const autofillBlogAuthor: CollectionBeforeValidateHook = async ({ data, req, originalDoc }) => {
  if (!data || !req?.payload) return data;
  if (!data.authorMember) return data;

  const memberId =
    typeof data.authorMember === "object" && data.authorMember !== null && "id" in data.authorMember
      ? (data.authorMember as { id: string | number }).id
      : (data.authorMember as string | number);
  if (!memberId) return data;

  // Check if authorMember changed
  const prevMemberId =
    originalDoc?.authorMember && typeof originalDoc.authorMember === "object"
      ? (originalDoc.authorMember as { id?: string | number }).id
      : originalDoc?.authorMember;
  const memberChanged = prevMemberId !== undefined && prevMemberId !== memberId;

  const shouldPopulateName = memberChanged || !data.authorName;
  const shouldPopulateRole = memberChanged || !data.authorRole;
  const shouldPopulateImage = memberChanged || !data.authorImage;
  const shouldPopulateBio = memberChanged || !data.authorBio;
  const shouldPopulateBylineName = memberChanged || !data.bylineName;
  const shouldPopulateBylineAvatar = memberChanged || !data.bylineAvatar;

  if (
    shouldPopulateName ||
    shouldPopulateRole ||
    shouldPopulateImage ||
    shouldPopulateBio ||
    shouldPopulateBylineName ||
    shouldPopulateBylineAvatar
  ) {
    try {
      const member = await req.payload.findByID({
        collection: "team-members",
        id: memberId,
        depth: 0,
      });
      if (member) {
        if (shouldPopulateName && member.name) data.authorName = member.name;
        if (shouldPopulateRole && member.role) data.authorRole = member.role;
        const photo = member.photoOne || member.photoTwo;
        if (shouldPopulateImage && photo) data.authorImage = photo;
        if (shouldPopulateBio && Array.isArray(member.paragraphs) && member.paragraphs.length > 0) {
          const firstPara = member.paragraphs[0];
          const text =
            typeof firstPara === "object" && firstPara && "text" in firstPara ? firstPara.text : "";
          if (text) data.authorBio = text;
        }
        if (shouldPopulateBylineName && member.name) data.bylineName = member.name;
        if (shouldPopulateBylineAvatar && photo) data.bylineAvatar = photo;
      }
    } catch {
      // ignore lookup error
    }
  }

  return data;
};


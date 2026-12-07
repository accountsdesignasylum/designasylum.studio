import { cache } from "react";
import { getPayloadClient } from "@/cms/getPayload";
import { storedImage } from "@/cms/storedImage";
import {
  blogCategories,
  blogPosts,
  featuredPosts,
  type BlogBadgeIcon,
  type BlogCategory,
  type BlogPost,
} from "@/data/blogIndexPage";

const cardImage = "/assets/images/blog/card.png";
const badgeIcons = new Set<BlogBadgeIcon>(["rocket", "fire", "medal", "smile", "timer"]);
const categories = new Set<Exclude<BlogCategory, "All">>(["Brand", "Digital", "Strategy", "Studio"]);

export type BlogIndexContent = {
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImage?: unknown;
  noIndex?: boolean | null;
  breadcrumbCurrent: string;
  titleBefore: string;
  titleAccent: string;
  titleAfter: string;
  intro: string;
  heroImage: string | null;
  featuredBefore: string;
  featuredAccent: string;
  featuredAfter: string;
  featuredPosts: BlogPost[];
  listingBefore: string;
  listingAccent: string;
  listingAfter: string;
  categories: string[];
  posts: BlogPost[];
};

function text(value: string | null | undefined, fallback: string) {
  const trimmed = value?.trim();
  return trimmed || fallback;
}

type CmsPost = {
  post?: {
    id?: string;
    title?: string;
    slug?: string;
    date?: string;
    category?: string;
    image?: unknown;
    href?: string;
    badge?: string;
    badgeIcon?: string;
  } | string | null;
  image?: unknown;
  title?: string | null;
  date?: string | null;
  category?: string | null;
  href?: string | null;
  badge?: string | null;
  badgeIcon?: string | null;
} | null;

function listingKey(href: string): string {
  const trimmed = href.trim();
  const match = trimmed.match(/\/blogs\/([^/?#]+)/i);
  return (match?.[1] || trimmed).replace(/^\/+|\/+$/g, "").toLowerCase();
}

function postsFrom(rows: CmsPost[] | null | undefined, fallback: BlogPost[]): BlogPost[] {
  if (!rows?.length) return fallback;
  const posts = rows
    .map((row, index) => {
      const linked =
        row?.post && typeof row.post === "object" ? row.post : null;
      const title = row?.title?.trim() || linked?.title?.trim() || "";
      if (!title) return null;
      const rawCategory = row?.category || linked?.category;
      const category = categories.has(rawCategory as Exclude<BlogCategory, "All">)
        ? (rawCategory as Exclude<BlogCategory, "All">)
        : fallback[index]?.category || "Brand";
      const rawIcon = row?.badgeIcon || linked?.badgeIcon;
      const icon = badgeIcons.has(rawIcon as BlogBadgeIcon)
        ? (rawIcon as BlogBadgeIcon)
        : undefined;
      const cleanSlug = linked?.slug?.replace(/^\/+|\/+$/g, "").trim();
      const defaultHref = cleanSlug
        ? `/blogs/${cleanSlug}`
        : fallback[index]?.href || "/blogs/sevenloop-brand-website-redesign";
      const post: BlogPost = {
        id: `cms-${index}`,
        title,
        date: row?.date?.trim() || linked?.date?.trim() || fallback[index]?.date || "",
        category,
        image: storedImage(row?.image || linked?.image, fallback[index]?.image || cardImage),
        href: row?.href?.trim() || linked?.href?.trim() || defaultHref,
      };
      const badge = row?.badge?.trim() || linked?.badge?.trim();
      if (badge && icon) {
        post.badge = badge;
        post.badgeIcon = icon;
      }
      return post;
    })
    .filter((post): post is BlogPost => Boolean(post));
  return posts.length ? posts : fallback;
}

const fallback: BlogIndexContent = {
  breadcrumbCurrent: "Blogs",
  titleBefore: "Things ",
  titleAccent: "worth",
  titleAfter: " thinking about.",
  intro:
    "Ideas, opinions, lessons and the occasional rabbit hole from the people behind Design Asylum.",
  heroImage: null,
  featuredBefore: "What’s getting ",
  featuredAccent: "attention",
  featuredAfter: " around here",
  featuredPosts,
  listingBefore: "Looking for something ",
  listingAccent: "specific",
  listingAfter: "?",
  categories: [...blogCategories],
  posts: blogPosts,
};

export const getBlogIndex = cache(async (): Promise<BlogIndexContent> => {
  const payload = await getPayloadClient();
  if (!payload) return fallback;

  try {
    const doc = (await payload.findGlobal({
      slug: "blog-index" as "site-footer",
      depth: 1,
    })) as unknown as {
      breadcrumbCurrent?: string | null;
      titleBefore?: string | null;
      titleAccent?: string | null;
      titleAfter?: string | null;
      intro?: string | null;
      heroImage?: unknown;
      featuredBefore?: string | null;
      featuredAccent?: string | null;
      featuredAfter?: string | null;
      featuredPosts?: CmsPost[] | null;
      listingBefore?: string | null;
      listingAccent?: string | null;
      listingAfter?: string | null;
      categories?: Array<{ label?: string | null } | null> | null;
      posts?: CmsPost[] | null;
    };

    const labels = (doc.categories || [])
      .map((row) => row?.label?.trim() || "")
      .filter(Boolean);

    // Fetch posts directly from the blog-posts collection so newly created CMS blogs appear immediately
    const collectionPosts = await payload.find({
      collection: "blog-posts",
      limit: 100,
      sort: "-createdAt",
      depth: 1,
    });

    let realCollectionPosts: BlogPost[] = [];
    if (collectionPosts.docs.length > 0) {
      realCollectionPosts = collectionPosts.docs
        .map((p, index: number) => {
          const title = typeof p?.title === "string" ? p.title.trim() : "";
          if (!title) return null;
          const cleanSlug = typeof p?.slug === "string" ? p.slug.replace(/^\/+|\/+$/g, "").trim() : "";
          const href = cleanSlug ? `/blogs/${cleanSlug}` : `/blogs/post-${p.id}`;
          const rawCat = p?.category;
          const category = categories.has(rawCat as Exclude<BlogCategory, "All">)
            ? (rawCat as Exclude<BlogCategory, "All">)
            : "Brand";
          const rawIcon = p?.badgeIcon;
          const badgeIcon = badgeIcons.has(rawIcon as BlogBadgeIcon)
            ? (rawIcon as BlogBadgeIcon)
            : undefined;
          const formattedDate =
            typeof p?.date === "string" && p.date.trim()
              ? p.date.trim()
              : p?.createdAt
                ? new Date(p.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                : "";

          const item: BlogPost = {
            id: String(p.id || `blog-${index}`),
            title,
            date: formattedDate,
            category,
            image: storedImage(p?.image || p?.heroImage, cardImage),
            href,
          };
          const badge = typeof p?.badge === "string" ? p.badge.trim() : "";
          if (badge && badgeIcon) {
            item.badge = badge;
            item.badgeIcon = badgeIcon;
          }
          return item;
        })
        .filter((post): post is BlogPost => Boolean(post));
    }

    const curatedPosts = postsFrom(doc.posts, []);
    const seen = new Set(curatedPosts.map((post) => listingKey(post.href)));
    const extraPosts = realCollectionPosts.filter((post) => {
      const key = listingKey(post.href);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const posts =
      curatedPosts.length || extraPosts.length
        ? [...curatedPosts, ...extraPosts]
        : fallback.posts;

    return {
      metaTitle: (doc as Record<string, unknown>).metaTitle ? String((doc as Record<string, unknown>).metaTitle) : null,
      metaDescription: (doc as Record<string, unknown>).metaDescription ? String((doc as Record<string, unknown>).metaDescription) : null,
      ogImage: (doc as Record<string, unknown>).ogImage ?? null,
      noIndex: Boolean((doc as Record<string, unknown>).noIndex),
      breadcrumbCurrent: text(doc.breadcrumbCurrent, fallback.breadcrumbCurrent),
      titleBefore: text(doc.titleBefore, fallback.titleBefore),
      titleAccent: text(doc.titleAccent, fallback.titleAccent),
      titleAfter: text(doc.titleAfter, fallback.titleAfter),
      intro: text(doc.intro, fallback.intro),
      heroImage: storedImage(doc.heroImage, "") || null,
      featuredBefore: text(doc.featuredBefore, fallback.featuredBefore),
      featuredAccent: text(doc.featuredAccent, fallback.featuredAccent),
      featuredAfter: text(doc.featuredAfter, fallback.featuredAfter),
      featuredPosts: postsFrom(doc.featuredPosts, fallback.featuredPosts),
      listingBefore: text(doc.listingBefore, fallback.listingBefore),
      listingAccent: text(doc.listingAccent, fallback.listingAccent),
      listingAfter: text(doc.listingAfter, fallback.listingAfter),
      categories: labels.length ? labels : fallback.categories,
      posts,
    };
  } catch (error) {
    console.warn("[cms] blog index fallback", error);
    return fallback;
  }
});

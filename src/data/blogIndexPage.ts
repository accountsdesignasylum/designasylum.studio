import { publishedBlogs } from ".//publishedBlogs";

export const BLOG_INDEX_PATH = "/blogs";

export const blogCategories = ["All", "Brand", "Digital", "Strategy", "Studio"] as const;

export type BlogCategory = (typeof blogCategories)[number];

export type BlogBadgeIcon = "rocket" | "fire" | "medal" | "smile" | "timer";

export type BlogPost = {
  id: string;
  title: string;
  date: string;
  category: Exclude<BlogCategory, "All">;
  image: string;
  href: string;
  badge?: string;
  badgeIcon?: BlogBadgeIcon;
};

export const blogPosts: BlogPost[] = publishedBlogs.map((post) => ({
  id: post.slug,
  title: post.title,
  date: post.date,
  category: post.category,
  image: post.image,
  href: `${BLOG_INDEX_PATH}/${post.slug}`,
}));

export const featuredPosts: BlogPost[] = blogPosts.slice(0, 3);

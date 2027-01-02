import faqContent from "@/data/faqContent.json";
import type { RichBlock } from "@/data/brandingAgencyPage";

export type FaqCategory = "about" | "branding" | "packaging" | "website" | "marketing";

export type FaqEntry = {
  id: string;
  question: string;
  category: FaqCategory;
  answer?: string;
  /** Full answer page. Present only when the list shows “Read full answer”. */
  detailSlug?: string;
};

/** One question with its full answer, written in `content/faq/<slug>.md`. */
export type FaqArticle = {
  slug: string;
  category: FaqCategory;
  metaTitle: string;
  metaDescription: string;
  breadcrumb: string;
  question: string;
  summary: string;
  lead: string;
  sections: { id: string; title: string; content: RichBlock[] }[];
  next: { label: string; href: string; note: string }[];
};

export const faqCategories: { id: "all" | FaqCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "about", label: "Working with an agency" },
  { id: "branding", label: "Branding & naming" },
  { id: "packaging", label: "Packaging & labels" },
  { id: "website", label: "Website, app & UI/UX" },
  { id: "marketing", label: "Marketing & ads" },
];

export const faqArticles = faqContent as FaqArticle[];

export const faqEntries: FaqEntry[] = faqArticles.map((article) => ({
  id: article.slug,
  question: article.question,
  category: article.category,
  answer: article.summary,
  detailSlug: article.slug,
}));

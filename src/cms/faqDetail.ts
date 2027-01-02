import { cache } from "react";
import { getPayloadClient } from "@/cms/getPayload";
import { faqArticles, type FaqArticle } from "@/data/faqPage";

export type FaqDetailContent = Pick<
  FaqArticle,
  "slug" | "question" | "lead" | "sections" | "next" | "breadcrumb"
> & {
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImage?: unknown;
  noIndex?: boolean | null;
};

/** Three pages for CMS answers, which have no links of their own. */
const defaultNext: FaqArticle["next"] = [
  { label: "All questions", href: "/faq", note: "are on one page, sorted by subject." },
  { label: "Our clients", href: "/clients", note: "shows the companies we have worked with." },
  { label: "Talk to us", href: "/contact", note: "if your question is not here." },
];

/**
 * Answers written in `content/faq` come from the repo. Any other slug is looked
 * up in the CMS, so the studio can add a question without a release.
 */
export const getFaqDetail = cache(async (slug: string): Promise<FaqDetailContent | null> => {
  const cleanSlug = slug.replace(/^\/+|\/+$/g, "").trim();
  const article = faqArticles.find((item) => item.slug === cleanSlug);
  if (article) return article;

  const payload = await getPayloadClient();
  if (!payload) return null;

  try {
    const found = await payload.find({
      collection: "faq-details",
      where: { slug: { equals: cleanSlug } },
      limit: 1,
      depth: 0,
    });
    const doc = found.docs[0];
    const question = doc?.question?.trim();
    if (!doc || !question) return null;

    return {
      metaTitle: doc.metaTitle,
      metaDescription: doc.metaDescription,
      ogImage: doc.ogImage,
      noIndex: doc.noIndex,
      slug: cleanSlug,
      question,
      breadcrumb: doc.breadcrumbCurrent?.trim() || question,
      lead: doc.lead?.trim() || "",
      sections: (doc.sections || []).flatMap((section) => {
        const id = section.anchor?.trim();
        const title = section.title?.trim();
        const body = section.body?.trim();
        if (!id || !title || !body) return [];
        return [
          {
            id,
            title,
            content: body.split(/\n{2,}/).map((text) => ({ kind: "text" as const, text })),
          },
        ];
      }),
      next: defaultNext,
    };
  } catch (error) {
    console.warn("[cms] faq detail fallback", error);
    return null;
  }
});

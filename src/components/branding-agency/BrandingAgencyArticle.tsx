import Image from "next/image";
import { ResourceButton } from "@/components/branding-agency/ResourceButton";
import type { ArticleSection, TocItem } from "@/data/brandingAgencyPage";
import {
  EditorialHeading,
  EditorialParagraph,
  HighlightBox,
  PointerList,
  RichContent,
} from "@/components/branding-agency/editorial";
import { StickyTableOfContents } from "@/components/branding-agency/StickyTableOfContents";

export function BrandingAgencyArticle({
  lead,
  preface = [],
  sections,
  toc,
  spacing = "logos",
}: {
  lead?: string;
  preface?: string[];
  sections?: ArticleSection[];
  toc?: TocItem[];
  /**
   * logos: gap down to the logo band (service and industry pages).
   * cta: gap down to the blue CTA (location page). Desktop padding is
   * transparent so the artwork can fade up through it.
   */
  spacing?: "logos" | "cta";
} = {}) {
  const hasLead = Boolean(lead?.trim());
  const hasPreface = Boolean(preface && preface.length > 0);
  const hasSections = Boolean(sections && sections.length > 0);

  if (!hasLead && !hasPreface && !hasSections) {
    return null;
  }

  const derivedToc =
    toc && toc.length > 0
      ? toc
      : (sections || []).map((section) => ({
          id: section.id,
          label: section.tocLabel || section.id,
        }));

  return (
    <section
      className={
        spacing === "cta"
          ? "bg-transparent px-5 pb-0 sm:px-8 lg:px-[60px] lg:pb-[150px]"
          : "bg-white px-5 pb-[120px] sm:px-8 lg:px-[60px] lg:pb-[200px]"
      }
    >
      <div className="mx-auto flex w-full max-w-[1350px] flex-col gap-10 lg:flex-row lg:items-start lg:gap-[72px]">
        {derivedToc.length > 0 ? <StickyTableOfContents items={derivedToc} /> : null}

        <div className="flex min-w-0 flex-1 flex-col gap-12 lg:max-w-[931px] lg:gap-16">
          {hasLead ? (
            <p className="max-w-[931px] font-figtree text-[22px] font-normal leading-[1.2] tracking-[-1px] text-[#05201F] sm:text-[28px] lg:text-[32px] lg:tracking-[-2.09px]">
              {lead}
            </p>
          ) : null}
          {preface.length > 0 ? (
            <div className="flex flex-col gap-6">
              {preface.map((paragraph) => (
                <EditorialParagraph key={paragraph}>{paragraph}</EditorialParagraph>
              ))}
            </div>
          ) : null}

          {(sections || []).map((section) => (
            <article
              key={section.id}
              id={section.id}
              className="flex scroll-mt-[100px] flex-col gap-4"
            >
              <EditorialHeading
                before={section.before}
                accent={section.accent}
                after={section.after}
              />
              {section.paragraphs.map((paragraph) => (
                <EditorialParagraph key={paragraph}>{paragraph}</EditorialParagraph>
              ))}
              {section.content ? <RichContent blocks={section.content} /> : null}
              {section.pointers ? <PointerList items={section.pointers} /> : null}
              {section.blocks?.map((block) => (
                <div key={block.title} className="flex flex-col gap-2">
                  <p className="font-satoshi text-[20px] font-medium leading-[1.3] tracking-[-0.5px] text-black lg:text-[24px]">
                    {block.title}
                  </p>
                  {block.paragraphs.map((paragraph) => (
                    <EditorialParagraph key={paragraph}>{paragraph}</EditorialParagraph>
                  ))}
                </div>
              ))}
              {section.highlight ? (
                <HighlightBox
                  title={section.highlight.title}
                  body={section.highlight.body}
                />
              ) : null}
              {section.gallery ? (
                <div className="grid gap-x-6 gap-y-8 py-2 sm:grid-cols-2">
                  {section.gallery.map((item) => (
                    <figure key={item.image} className="flex flex-col gap-3">
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[8px] bg-[#f4f4f4]">
                        <Image
                          quality={90}
                          src={item.image}
                          alt={item.alt}
                          fill
                          sizes="(min-width: 1024px) 454px, (min-width: 640px) 50vw, 100vw"
                          className="object-cover"
                        />
                      </div>
                      <figcaption className="font-satoshi text-[14px] leading-[1.4] tracking-[-0.3px] text-black/70 lg:text-[16px]">
                        {item.caption}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              ) : null}
              {section.closing?.map((paragraph) => (
                <EditorialParagraph key={paragraph}>{paragraph}</EditorialParagraph>
              ))}
              {section.links ? (
                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
                  {section.links.map((link) => (
                    <ResourceButton
                      key={link.href}
                      href={link.href}
                      tone="outline"
                      className="sm:!w-auto"
                    >
                      {link.label}
                    </ResourceButton>
                  ))}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NavBar } from "@/components/layout/NavBar";
import { Footer } from "@/components/sections/15-Footer";
import { LogoMarquee } from "@/components/sections/02-LogoMarquee";
import { ServiceResourceHero } from "@/components/branding-agency/ServiceResourceHero";
import { BrandingAgencyArticle } from "@/components/branding-agency/BrandingAgencyArticle";
import { ResourceCta } from "@/components/branding-agency/ResourceCta";
import { ClientBrandingSection } from "@/components/branding-agency/ClientBrandingSection";
import { BrandingExperts } from "@/components/branding-agency/BrandingExperts";
import { RelatedBlogs } from "@/components/branding-agency/RelatedBlogs";
import { IndustryPager } from "@/components/branding-agency/IndustryPager";
import { FAQ } from "@/components/sections/14-FAQ";
import { SplitHeading } from "@/components/ui/SectionHeading";
import { getFooter } from "@/cms/content";
import { getIndustryPageBySlug } from "@/cms/industryPages";
import { getCollectionStaticParams } from "@/cms/staticParams";
import { buildMetadata } from "@/cms/seo";
import { RIGHT_TO_WIN_ID } from "@/data/manufacturingIndustryPage";

export const revalidate = 3600;

export async function generateStaticParams() {
  return getCollectionStaticParams("industry-pages");
}

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getIndustryPageBySlug(slug);
  if (!page) {
    return {
      title: "Industry",
      description: "Industry expertise at Design Asylum.",
    };
  }

  return buildMetadata({
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
    ogImage: page.ogImage,
    noIndex: page.noIndex,
    fallbackTitle: page.heroTitle || `${page.breadcrumbCurrent} Design Agency`,
    fallbackDescription: page.heroIntro || page.lead,
  });
}

export default async function IndustryDynamicPage({ params }: Props) {
  const { slug } = await params;
  const [page, footer] = await Promise.all([
    getIndustryPageBySlug(slug),
    getFooter(),
  ]);

  if (!page) {
    notFound();
  }

  const showOffer = slug.replace(/^\/+|\/+$/g, "").trim().toLowerCase() === "manufacturing";

  return (
    <>
      <NavBar />
      <main data-nav="light" className="bg-white pt-28">
        <ServiceResourceHero
          title={page.heroTitle}
          intro={page.heroIntro}
          crumbs={[{ label: "Home", href: "/" }]}
          current={page.breadcrumbCurrent}
          imageSrc={page.heroImage}
          showActions={false}
          compactHeading
        />
        {(page.lead || page.preface?.length > 0 || page.sections?.length > 0) && (
          <BrandingAgencyArticle
            lead={page.lead}
            preface={page.preface}
            sections={page.sections}
            toc={[
              ...page.sections.map((section) => ({
                id: section.id,
                label: section.tocLabel,
              })),
              ...(showOffer
                ? [{ id: RIGHT_TO_WIN_ID, label: "Design your right to win" }]
                : []),
            ]}
          />
        )}
        {page.logos && (page.logos.row1?.length > 0 || page.logos.row2?.length > 0) && (
          <LogoMarquee placement="service" logos={page.logos} />
        )}
        {showOffer ? <ResourceCta id={RIGHT_TO_WIN_ID} buttonHref="/contact" /> : null}
        {page.projects?.length > 0 && (
          <ClientBrandingSection
            headingBefore={page.clientsBefore}
            headingAccent={page.clientsAccent}
            headingAfter={page.clientsAfter}
            tabs={page.clientTabs}
            projects={page.projects}
          />
        )}
        {page.faqs?.length > 0 && (
          <FAQ items={page.faqs} heading="FAQs" showCta={false} />
        )}
        {page.experts?.length > 0 && (
          <BrandingExperts
            heading={{
              before: page.expertsBefore,
              accent: page.expertsAccent,
              subheading: page.expertsSubheading,
            }}
            members={page.experts}
          />
        )}
        {page.relatedBlogs?.length > 0 && (
          <RelatedBlogs
            heading={
              <>
                <SplitHeading before={page.relatedBefore} accent={page.relatedAccent} />
              </>
            }
            posts={page.relatedBlogs}
          />
        )}
        <IndustryPager currentSlug={slug} />
      </main>
      <Footer columns={footer.columns} aiLinks={footer.aiLinks} />
    </>
  );
}

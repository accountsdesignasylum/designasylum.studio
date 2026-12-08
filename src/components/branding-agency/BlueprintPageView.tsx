import { NavBar } from "@/components/layout/NavBar";
import { Footer } from "@/components/sections/15-Footer";
import { LogoMarquee } from "@/components/sections/02-LogoMarquee";
import { ServiceResourceHero } from "@/components/branding-agency/ServiceResourceHero";
import { BrandingAgencyArticle } from "@/components/branding-agency/BrandingAgencyArticle";
import { ResourceCta } from "@/components/branding-agency/ResourceCta";
import { ClientBrandingSection } from "@/components/branding-agency/ClientBrandingSection";
import { BrandingExperts } from "@/components/branding-agency/BrandingExperts";
import { RelatedBlogs } from "@/components/branding-agency/RelatedBlogs";
import { FAQ } from "@/components/sections/14-FAQ";
import { SplitHeading } from "@/components/ui/SectionHeading";
import type { BrandingStrategyContent } from "@/cms/brandingStrategy";
import type { FooterContent } from "@/cms/content";

export function BlueprintPageView({
  page,
  footer,
  showOffer = false,
}: {
  page: BrandingStrategyContent;
  footer: FooterContent;
  showOffer?: boolean;
}) {
  return (
    <>
      <NavBar />
      <main data-nav="light" className="bg-white pt-28">
        <ServiceResourceHero
          title={page.heroTitle}
          intro={page.heroIntro}
          current={page.breadcrumbCurrent}
          imageSrc={page.heroImage}
          compactHeading
        />
        {(page.lead || page.sections?.length > 0) && (
          <BrandingAgencyArticle
            lead={page.lead}
            sections={page.sections}
            toc={page.sections.map((section) => ({
              id: section.id,
              label: section.tocLabel,
            }))}
          />
        )}
        {(page.logoRow1?.length > 0 || page.logoRow2?.length > 0) && (
          <LogoMarquee
            placement="service"
            logos={{ row1: page.logoRow1, row2: page.logoRow2 }}
          />
        )}
        {showOffer ? <ResourceCta /> : null}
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
              <SplitHeading before={page.relatedBefore} accent={page.relatedAccent} />
            }
            posts={page.relatedBlogs}
          />
        )}
      </main>
      <Footer columns={footer.columns} aiLinks={footer.aiLinks} />
    </>
  );
}

import Image from "next/image";
import Link from "next/link";
import { Accent } from "@/components/ui/SectionHeading";
import { PillButton } from "@/components/ui/PillButton";
import { CmsMediaFill } from "@/components/ui/CmsMediaFill";
import { ClientHubScroller } from "@/components/clients/ClientHubScroller";
import { getClientHub } from "@/cms/content";

function HubHeading({
  italic,
  rest,
  italicPosition = "first",
}: {
  italic: string;
  rest: string;
  /** Figma varies which word gets the Playfair italic treatment. */
  italicPosition?: "first" | "last";
}) {
  // Desktop: Playfair italic 44 / -2.09 / 62.6. Mobile: scaled type.
  return (
    <h2 className="font-figtree text-[28px] font-normal leading-[1.2] tracking-[-1px] text-[#05201F] sm:text-[36px] lg:text-[44px] lg:leading-[62.6px] lg:tracking-[-2.09px]">
      {italicPosition === "first" ? (
        <>
          <Accent>{italic}</Accent> {rest}
        </>
      ) : (
        <>
          {rest} <Accent>{italic}</Accent>
        </>
      )}
    </h2>
  );
}

/**
 * Media tile for a hub section. When the section has a case study picked in
 * the CMS the tile becomes a link; otherwise it stays a plain visual.
 */
function StudyTile({
  href,
  label,
  className,
  children,
}: {
  href: string | null;
  label: string;
  className: string;
  children: React.ReactNode;
}) {
  if (!href) {
    return <div className={className}>{children}</div>;
  }

  return (
    <Link
      href={href}
      aria-label={`View case study: ${label}`}
      className={`${className} group cursor-pointer transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#05201F]`}
    >
      {children}
    </Link>
  );
}

/**
 * Client hub — section 2: sticky on-page scroller + content blocks.
 * Positions from Figma: scroller x=60, content x=476 (gap ≈120).
 *
 * Desktop (lg+): left rail sticky below the fixed navbar while the 7 Body
 * sections scroll. Hidden below lg. Partnership and later sections are
 * outside this sticky containing block (Figma).
 */
export async function ClientHubBody({ clientSlug = "sevenloop" }: { clientSlug?: string }) {
  const hub = await getClientHub(clientSlug);
  if (!hub) return null;

  const {
    navItems,
    about,
    logoDesign,
    websiteDesign,
    projectBrochure,
    brandVideo,
    behindTheScenes,
    caseStudy,
  } = hub;

  const hasAbout = Boolean(about.body);
  const hasLogo = logoDesign.images.length > 0;
  const hasWebsite = Boolean(websiteDesign.image.src);
  const hasBrochure = projectBrochure.images.length > 0;
  const hasVideo = Boolean(brandVideo.videoSrc || brandVideo.image.src);
  const hasBts = behindTheScenes.images.length > 0;
  const hasCaseStudy = Boolean(caseStudy.subheading || caseStudy.href);

  if (!hasAbout && !hasLogo && !hasWebsite && !hasBrochure && !hasVideo && !hasBts && !hasCaseStudy) {
    return null;
  }

  const visibleIds = new Set<string>();
  if (hasAbout) visibleIds.add("about-client");
  if (hasLogo) visibleIds.add("logo-design");
  if (hasWebsite) visibleIds.add("website-design");
  if (hasBrochure) visibleIds.add("project-brochure");
  if (hasVideo) visibleIds.add("brand-video");
  if (hasBts) visibleIds.add("behind-the-scenes");
  if (hasCaseStudy) visibleIds.add("case-study");

  const defaultVisibleNav = [
    hasAbout ? { id: "about-client", label: `${about.italic} ${about.rest}`.trim() } : null,
    hasLogo ? { id: "logo-design", label: `${logoDesign.italic} ${logoDesign.rest}`.trim() } : null,
    hasWebsite
      ? { id: "website-design", label: `${websiteDesign.italic} ${websiteDesign.rest}`.trim() }
      : null,
    hasBrochure
      ? { id: "project-brochure", label: `${projectBrochure.rest} ${projectBrochure.italic}`.trim() }
      : null,
    hasVideo ? { id: "brand-video", label: `${brandVideo.italic} ${brandVideo.rest}`.trim() } : null,
    hasBts
      ? { id: "behind-the-scenes", label: `${behindTheScenes.italic} ${behindTheScenes.rest}`.trim() }
      : null,
    hasCaseStudy ? { id: "case-study", label: `${caseStudy.rest} ${caseStudy.italic}`.trim() } : null,
  ].filter((item): item is { id: string; label: string } => Boolean(item));

  const resolvedNavItems = navItems.length
    ? navItems.filter((item) => visibleIds.has(item.id))
    : defaultVisibleNav;

  return (
    <section className="bg-white px-5 py-14 sm:px-8 sm:py-16 lg:px-[60px] lg:py-20">
      <div className="mx-auto flex w-full max-w-[1438px] items-start gap-10 lg:gap-[120px]">
        {resolvedNavItems.length > 0 && (
          <aside className="sticky top-[100px] hidden shrink-0 self-start lg:block">
            <ClientHubScroller items={resolvedNavItems} />
          </aside>
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-12 sm:gap-14 lg:max-w-[933px] lg:gap-16">
          {/* About Client — 933 × 239, gap 16 */}
          {hasAbout && (
            <div id="about-client" className="flex scroll-mt-[100px] flex-col gap-4">
              <HubHeading
                italic={about.italic}
                rest={about.rest}
              />
              <p className="max-w-[929px] font-satoshi text-[15px] font-normal leading-[1.45] tracking-[-0.5px] text-black sm:text-[18px] sm:leading-[25.9px] lg:text-[20px]">
                {about.body}
              </p>
              {about.websiteHref && (
                <div className="flex flex-wrap gap-3 pt-2 sm:gap-4">
                  <PillButton
                    variant="dark"
                    size="sm"
                    href={about.websiteHref}
                    className="min-w-[154px] border-black"
                  >
                    Visit Website
                  </PillButton>
                </div>
              )}
            </div>
          )}

          {/* Logo Design — desktop 3-col; mobile stacked full-width */}
          {hasLogo && (
            <div id="logo-design" className="flex scroll-mt-[100px] flex-col gap-5 lg:gap-6">
              <HubHeading
                italic={logoDesign.italic}
                rest={logoDesign.rest}
              />
              <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-3 lg:gap-6">
                {logoDesign.images.map((image) => (
                  <StudyTile
                    key={image.src}
                    href={logoDesign.href}
                    label={`${logoDesign.italic} ${logoDesign.rest}`}
                    className="relative aspect-[300/195] w-full overflow-hidden rounded-xl"
                  >
                    <Image quality={90}
                      src={image.src}
                      alt={image.alt}
                      fill
                      className="object-cover"
                      sizes="(min-width: 1024px) 300px, 100vw"
                    />
                  </StudyTile>
                ))}
              </div>
            </div>
          )}

          {/* Website Design & Development */}
          {hasWebsite && (
            <div
              id="website-design"
              className="flex scroll-mt-[100px] flex-col gap-5 lg:gap-6"
            >
              <HubHeading
                italic={websiteDesign.italic}
                rest={websiteDesign.rest}
              />
              <StudyTile
                href={websiteDesign.href}
                label={`${websiteDesign.italic} ${websiteDesign.rest}`}
                className="relative aspect-[932/515] w-full overflow-hidden rounded-xl"
              >
                <Image quality={90}
                  src={websiteDesign.image.src}
                  alt={websiteDesign.image.alt}
                  fill
                  className="object-cover"
                  sizes="(min-width: 1024px) 932px, 100vw"
                />
              </StudyTile>
            </div>
          )}

          {/* Project Brochure — keep 2-col on mobile */}
          {hasBrochure && (
            <div
              id="project-brochure"
              className="flex scroll-mt-[100px] flex-col gap-5 lg:gap-6"
            >
              <HubHeading
                italic={projectBrochure.italic}
                rest={projectBrochure.rest}
                italicPosition="last"
              />
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-6">
                {projectBrochure.images.map((image) => (
                  <StudyTile
                    key={image.src}
                    href={projectBrochure.href}
                    label={`${projectBrochure.rest} ${projectBrochure.italic}`}
                    className="relative aspect-[458/515] w-full overflow-hidden rounded-xl"
                  >
                    <Image quality={90}
                      src={image.src}
                      alt={image.alt}
                      fill
                      className="object-cover"
                      sizes="(min-width: 1024px) 458px, 50vw"
                    />
                  </StudyTile>
                ))}
              </div>
            </div>
          )}

          {/* Brand Video */}
          {hasVideo && (
            <div id="brand-video" className="flex scroll-mt-[100px] flex-col gap-5 lg:gap-6">
              <HubHeading
                italic={brandVideo.italic}
                rest={brandVideo.rest}
              />
              <StudyTile
                href={brandVideo.href}
                label={`${brandVideo.italic} ${brandVideo.rest}`}
                className="relative aspect-[932/515] w-full overflow-hidden rounded-xl"
              >
                <CmsMediaFill
                  image={brandVideo.image.src}
                  video={brandVideo.videoSrc}
                  alt={brandVideo.image.alt}
                  sizes="(min-width: 1024px) 932px, 100vw"
                />
              </StudyTile>
            </div>
          )}

          {/* Behind the Scenes — desktop 3-col; mobile stacked */}
          {hasBts && (
            <div
              id="behind-the-scenes"
              className="flex scroll-mt-[100px] flex-col gap-5 lg:gap-6"
            >
              <HubHeading
                italic={behindTheScenes.italic}
                rest={behindTheScenes.rest}
              />
              <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-3 lg:gap-6">
                {behindTheScenes.images.map((image, i) => (
                  <div
                    key={`${image.src}-${i}`}
                    className="relative aspect-[299/358] w-full overflow-hidden rounded-xl"
                  >
                    <Image quality={90}
                      src={image.src}
                      alt={image.alt}
                      fill
                      className="object-cover"
                      sizes="(min-width: 1024px) 299px, 100vw"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Case Study — heading + subheading + CTA */}
          {hasCaseStudy && (
            <div id="case-study" className="flex scroll-mt-[100px] flex-col gap-4">
              <HubHeading
                italic={caseStudy.italic}
                rest={caseStudy.rest}
                italicPosition="last"
              />
              {caseStudy.subheading && (
                <p className="max-w-[610px] font-satoshi text-[15px] font-normal leading-[1.45] tracking-[-0.5px] text-black sm:text-[18px] sm:leading-[25.9px] lg:text-[20px]">
                  {caseStudy.subheading}
                </p>
              )}
              {caseStudy.href && (
                <div className="pt-2">
                  <PillButton
                    variant="dark"
                    size="sm"
                    href={caseStudy.href}
                    className="min-w-[177px] border-black"
                  >
                    View Case Study
                  </PillButton>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

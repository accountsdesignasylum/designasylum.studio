import type { Metadata } from "next";
import Image from "next/image";
import { NavBar } from "@/components/layout/NavBar";
import { Footer } from "@/components/sections/15-Footer";
import { BookStrategyCta } from "@/components/sections/BookStrategyCta";
import { Breadcrumbs } from "@/components/branding-agency/Breadcrumbs";
import { PillButton } from "@/components/ui/PillButton";
import { Accent, SectionHeading } from "@/components/ui/SectionHeading";
import { getFooter } from "@/cms/content";
import { buildMetadata } from "@/cms/seo";
import { services } from "@/data/services";

export const revalidate = 3600;

export const metadata: Metadata = buildMetadata({
  metaTitle: "Services | Design Asylum",
  metaDescription:
    "UI/UX design, branding, website and app development, packaging, social media and performance marketing from Design Asylum, a design studio in Pune.",
  // The service pages stay out of Google until their new text is approved.
  noIndex: true,
});

/** Same layout as the "Worked with companies" list on the homepage. */
export default async function ServicesPage() {
  const footer = await getFooter();

  return (
    <>
      <NavBar />
      <main data-nav="light" className="bg-white pt-28">
        <section className="bg-white px-5 pt-6 pb-16 sm:px-6 sm:pb-20 lg:px-[60px] lg:pt-16">
          <div className="flex justify-start">
            <Breadcrumbs items={[{ label: "Home", href: "/" }]} current="Services" />
          </div>
          <SectionHeading
            as="h1"
            className="mt-6 mb-10 max-w-[720px] text-[28px] leading-[1.2] font-medium tracking-[-0.8px] text-ink sm:mb-12 sm:text-[36px] lg:mb-16 lg:text-[40px] lg:leading-[1.15] lg:tracking-[-1px]"
          >
            Six services for a stubbornly <Accent>diverse</Accent> set of companies
          </SectionHeading>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(240px,42%)_minmax(0,1fr)] lg:items-start frame:grid-cols-[485px_minmax(0,1fr)] frame:gap-16">
            <div className="lg:sticky lg:top-[100px]">
              <div className="relative aspect-[485/539] w-full overflow-hidden">
                <Image
                  quality={90}
                  src="/assets/images/case-study-flower.png"
                  alt=""
                  fill
                  preload
                  className="object-cover"
                  sizes="(min-width: 1024px) 485px, 100vw"
                />
              </div>
            </div>

            <ol className="flex flex-col">
              {services.map((service, index) => (
                <li
                  key={service.name}
                  className="flex flex-col gap-4 border-b border-hairline py-8 first:pt-0 last:border-b-0 frame:flex-row frame:justify-between frame:gap-8 frame:py-10"
                >
                  <div className="flex gap-6">
                    <span className="mt-2 shrink-0 font-satoshi text-sm text-muted lg:mt-3">
                      (0{index + 1})
                    </span>
                    <div className="flex flex-col items-start gap-6">
                      <h2 className="font-figtree text-[28px] leading-[1.1] font-medium tracking-[-0.5px] text-black sm:text-[36px] lg:tracking-[-1px]">
                        {service.name}
                      </h2>
                      <div className="hidden frame:block">
                        <PillButton variant="outline" href={service.href} className="!px-4">
                          View service
                        </PillButton>
                      </div>
                    </div>
                  </div>

                  <div className="flex w-full max-w-[326px] flex-col gap-4 frame:shrink-0">
                    <p className="font-satoshi text-sm leading-relaxed text-black">
                      {service.description}
                    </p>
                    <ul className="flex flex-wrap gap-2">
                      {service.tags.map((tag) => (
                        <li
                          key={tag}
                          className="inline-flex h-[38px] items-center rounded-[64px] border-[1.5px] border-[#E3E3E3] bg-[#EDECEC] px-[14px] font-figtree text-[12px] font-medium tracking-[0.8px] whitespace-nowrap text-[#4B4B4B] uppercase"
                        >
                          {tag}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="frame:hidden">
                    <PillButton variant="outline" href={service.href} className="!px-4">
                      View service
                    </PillButton>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <BookStrategyCta />
      </main>
      <Footer columns={footer.columns} aiLinks={footer.aiLinks} />
    </>
  );
}

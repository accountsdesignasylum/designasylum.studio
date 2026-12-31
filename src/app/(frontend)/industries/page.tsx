import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { NavBar } from "@/components/layout/NavBar";
import { Footer } from "@/components/sections/15-Footer";
import { Breadcrumbs } from "@/components/branding-agency/Breadcrumbs";
import { getFooter } from "@/cms/content";
import { buildMetadata } from "@/cms/seo";
import { industriesIndex, industryCards } from "@/data/industriesIndexPage";

export const revalidate = 3600;

export const metadata: Metadata = buildMetadata(industriesIndex);

/** Same layout as /work, with brand logos as the picture. */
export default async function IndustriesPage() {
  const footer = await getFooter();

  return (
    <>
      <NavBar />
      <main data-nav="light" className="bg-white pt-28">
        <section className="bg-white px-4 pt-10 pb-[120px] lg:px-[60px] lg:pt-20 lg:pb-[200px]">
          <div className="mx-auto flex w-full max-w-[1350px] flex-col items-center gap-8 lg:gap-20">
            <div className="flex flex-col items-center gap-6 text-center lg:gap-8">
              <Breadcrumbs
                items={[{ label: "Home", href: "/" }]}
                current={industriesIndex.breadcrumbCurrent}
              />
              <h1 className="max-w-[570px] font-figtree text-[32px] leading-[1.2] font-normal tracking-[-2px] text-black lg:text-[44px] lg:leading-none lg:tracking-[-2.09px]">
                {industriesIndex.heading}
              </h1>
            </div>

            <ul className="grid w-full grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-x-6 lg:gap-y-[46px]">
              {industryCards.map((industry) => (
                <li key={industry.name}>
                  <Link href={industry.href} className="group block">
                    <div className="flex aspect-[358/201] w-full items-center justify-center gap-[7%] bg-[#F1F1F1] px-[8%] transition-colors group-hover:bg-[#E7E7E7] lg:aspect-[663/373]">
                      {industry.logos.map((logo) => (
                        <div
                          key={logo.name}
                          className={`relative h-[24%] min-w-0 ${
                            industry.logos.length === 1 ? "w-[46%]" : "flex-1"
                          }`}
                        >
                          <Image
                            quality={90}
                            src={logo.src}
                            alt={logo.name}
                            fill
                            sizes="(min-width: 1024px) 300px, 45vw"
                            className="object-contain"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 flex items-start justify-between gap-4 lg:items-center">
                      <div className="flex min-w-0 flex-col gap-1 frame:flex-row frame:items-center frame:gap-6">
                        <h2 className="font-figtree text-[16px] leading-[26px] font-semibold tracking-[-0.4px] text-black lg:text-[20px] frame:shrink-0">
                          {industry.name}
                        </h2>
                        <p className="font-satoshi text-[16px] leading-[26px] tracking-[-0.1px] text-black lg:text-[20px]">
                          {industry.brands}
                        </p>
                      </div>
                      <Image
                        src="/assets/images/work/arrow.svg"
                        alt=""
                        width={27}
                        height={11}
                        className="mt-2 shrink-0 lg:mt-0"
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <Footer columns={footer.columns} aiLinks={footer.aiLinks} />
    </>
  );
}

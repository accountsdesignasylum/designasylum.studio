import type { Metadata } from "next";
import Link from "next/link";
import { NavBar } from "@/components/layout/NavBar";
import { Footer } from "@/components/sections/15-Footer";
import { Breadcrumbs } from "@/components/branding-agency/Breadcrumbs";
import { PillButton } from "@/components/ui/PillButton";
import { CapabilityIcon } from "@/components/ui/CapabilityIcon";
import { getFooter } from "@/cms/content";
import { buildMetadata } from "@/cms/seo";
import { capabilities, capabilitySlug } from "@/data/capabilities";
import { clientsCta } from "@/data/clientsIndexPage";

export const revalidate = 3600;

export const metadata: Metadata = buildMetadata({
  metaTitle: "Capabilities | Design Asylum",
  metaDescription:
    "Logo design, packaging design, branding, websites, marketing and more: the work clients ask Design Asylum for, in one list.",
});

/** Capabilities with somewhere to go. The rest join once their page is public. */
const linked = capabilities.flatMap(({ name, href }) => (href ? [{ name, href }] : []));

/** Same layout as /clients, with an icon and the name as the picture. */
export default async function CapabilitiesPage() {
  const footer = await getFooter();

  return (
    <>
      <NavBar />
      <main data-nav="light" className="bg-white pt-28">
        <section className="bg-white px-4 pt-6 pb-[120px] lg:px-[60px] lg:pt-16 lg:pb-[160px]">
          <div className="mx-auto flex w-full max-w-[1022px] flex-col items-center">
            <Breadcrumbs items={[{ label: "Home", href: "/" }]} current="Capabilities" />
            <h1 className="mt-8 text-balance max-w-[348px] text-center font-figtree text-[32px] leading-[1.2] font-normal tracking-[-2px] text-black lg:max-w-[570px] lg:text-[44px] lg:leading-none lg:tracking-[-2.0865px]">
              The work companies come to us for
            </h1>

            <ul className="mt-8 grid w-full grid-cols-2 gap-3 lg:mt-20 lg:grid-cols-3 lg:gap-4">
              {linked.map(({ name, href }) => (
                <li key={name}>
                  <Link
                    href={href}
                    className="group flex aspect-square w-full flex-col justify-between rounded-[13px] bg-[#F1F1F1] p-4 text-black transition-colors hover:bg-black hover:text-white lg:rounded-xl lg:p-7"
                  >
                    <CapabilityIcon
                      slug={capabilitySlug(name)}
                      className="size-10 lg:size-[72px]"
                    />
                    <h2 className="font-figtree text-[20px] leading-[1.1] font-normal tracking-[-0.8px] lg:text-[32px] lg:tracking-[-1.5px]">
                      {name}
                    </h2>
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-[120px] flex flex-col items-center gap-3 text-center lg:mt-[240px] lg:gap-8">
              <h2 className="max-w-[268px] font-figtree text-[32px] leading-[1.2] font-normal tracking-[-2px] text-black lg:max-w-none lg:text-[60px] lg:leading-[72px] lg:tracking-[-3px]">
                {clientsCta.heading}
              </h2>
              <PillButton href={clientsCta.href}>{clientsCta.button}</PillButton>
            </div>
          </div>
        </section>
      </main>
      <Footer columns={footer.columns} aiLinks={footer.aiLinks} />
    </>
  );
}

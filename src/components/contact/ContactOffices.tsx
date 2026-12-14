import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { CtaHoverLabel, ctaArrowClass } from "@/components/ui/CtaHoverLabel";
import { Breadcrumbs } from "@/components/branding-agency/Breadcrumbs";
import { SplitHeading } from "@/components/ui/SectionHeading";
import { contactOffices, type ContactOffice } from "@/data/contactPage";
import { OfficeClock } from "@/components/contact/OfficeClock";

export function ContactOffices({
  breadcrumbCurrent = "Contact us",
  titleBefore = "Get in ",
  titleAccent = "Touch",
  titleAfter = "!",
  offices = contactOffices,
}: {
  breadcrumbCurrent?: string;
  titleBefore?: string;
  titleAccent?: string;
  titleAfter?: string;
  offices?: ContactOffice[];
} = {}) {
  return (
    <header className="bg-white px-4 pt-10 lg:pt-20">
      <div className="mx-auto flex w-full max-w-[1136px] flex-col items-center gap-4 text-center">
        <Breadcrumbs items={[{ label: "Home", href: "/" }]} current={breadcrumbCurrent} />
        <h1 className="font-figtree text-[32px] leading-[1.2] font-normal tracking-[-0.5px] text-black capitalize lg:text-[56px]">
          <SplitHeading
            before={titleBefore}
            accent={titleAccent}
            after={titleAfter}
            accentClassName="text-[32px] tracking-[-2.09px] lg:text-[56px]"
          />
        </h1>
      </div>

      <div className="mx-auto mt-8 flex w-full max-w-[964px] flex-col items-center gap-8 lg:mt-8 lg:flex-row lg:items-start lg:justify-center lg:gap-6">
        {offices.map((office) => (
          <article key={office.city} className="flex w-full max-w-[470px] flex-col gap-4">
            <div className="relative aspect-square w-full overflow-hidden rounded-2xl">
              <Image quality={90}
                src={office.image}
                alt=""
                fill
                sizes="(min-width: 1024px) 470px, 100vw"
                className="object-cover"
                priority
              />
              <div
                className="absolute inset-0 bg-gradient-to-b from-transparent from-50% to-black"
                aria-hidden="true"
              />
              {office.tint ? (
                <div className="absolute inset-0 bg-[#003766]/20" aria-hidden="true" />
              ) : null}
              <OfficeClock timeZone={office.timeZone} />
              <p className="absolute bottom-4 left-4 font-figtree text-[24px] leading-[1.2] font-normal tracking-[-1.15px] text-white lg:text-[28px] lg:tracking-[-1.51px]">
                {office.city}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {office.links.map((link) => (
                <a
                  key={link.href + link.label}
                  href={link.href}
                  className="group inline-flex h-[42px] shrink-0 items-center gap-2 rounded-full border border-black px-3 font-satoshi text-[12px] leading-4 font-medium whitespace-nowrap text-black lg:h-auto lg:px-[17px] lg:py-[17px] lg:text-[14px]"
                >
                  <CtaHoverLabel>{link.label}</CtaHoverLabel>
                  <ArrowUpRight className={`size-3 ${ctaArrowClass}`} aria-hidden="true" />
                </a>
              ))}
            </div>
          </article>
        ))}
      </div>
    </header>
  );
}

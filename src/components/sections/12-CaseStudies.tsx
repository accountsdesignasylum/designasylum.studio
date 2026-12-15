import Image from "next/image";
import { PillButton } from "@/components/ui/PillButton";
import { SectionHeading, Accent } from "@/components/ui/SectionHeading";
import { getHomepageCaseStudies, getHomepageIndustriesPhoto } from "@/cms/content";
import type { CaseStudy } from "@/data/caseStudies";

function displayListNumber(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  if (trimmed.startsWith("(") && trimmed.endsWith(")")) return trimmed;
  return `(${trimmed})`;
}

function CaseStudyRow({ study }: { study: CaseStudy }) {
  // Phone: heading, description, View Project, then tags.
  // Frame: heading with the button under it on the left; description
  // (326×73) and the tag pills on the right.
  return (
    <div className="flex flex-col gap-4 border-b border-hairline py-8 first:pt-0 last:border-b-0 frame:flex-row frame:items-start frame:justify-between frame:gap-8 frame:py-10">
      <div className="contents frame:relative frame:block frame:min-h-[142px] frame:w-[281px] frame:shrink-0">
        <div className="order-1 flex h-[45px] w-full items-center gap-6 frame:order-none">
          <span className="font-satoshi text-sm text-muted">{displayListNumber(study.number)}</span>
          <h3 className="font-figtree text-[28px] font-medium tracking-[-0.5px] text-black sm:text-[36px] lg:text-[44px] lg:leading-[45px] lg:tracking-[-1px]">
            {study.name}
          </h3>
        </div>
        <PillButton
          variant="outline"
          size="sm"
          className="order-3 mt-0 h-[50px] w-fit !px-4 frame:absolute frame:top-[91.28px] frame:left-0 frame:order-none frame:mt-0"
          href={study.href}
        >
          View Project
        </PillButton>
      </div>

      <div className="contents frame:block frame:w-[326px] frame:shrink-0">
        <p className="order-2 w-full max-w-[326px] font-satoshi text-sm leading-relaxed text-black frame:order-none frame:h-[73px]">
          {study.description}
        </p>
        <div className="order-4 flex w-full max-w-[326px] flex-wrap content-start gap-2 pt-0 frame:order-none frame:h-[98px] frame:pt-[14px]">
          {study.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex h-[38px] shrink-0 items-center justify-center whitespace-nowrap rounded-[64px] border-[1.5px] border-[#E3E3E3] bg-[#EDECEC] px-[14px] font-figtree text-[12px] font-medium leading-[10px] tracking-[0.8px] text-[#4B4B4B] uppercase"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Case studies — Group 12.
 * Desktop (lg+): sticky left image + right list — unchanged.
 * Mobile: image first, then stacked project rows.
 * BookStrategyCta (next section) provides the session CTA.
 */
export async function CaseStudies() {
  const caseStudies = await getHomepageCaseStudies();
  const industriesPhoto = await getHomepageIndustriesPhoto();

  return (
    <section className="bg-white px-5 py-16 sm:px-6 sm:py-20 lg:px-[60px]">
      <SectionHeading className="mb-10 max-w-[720px] text-[28px] font-medium leading-[1.2] tracking-[-0.8px] text-ink sm:mb-12 sm:text-[36px] lg:mb-16 lg:text-[40px] lg:leading-[1.15] lg:tracking-[-1px]">
        Worked with companies from a stubbornly{" "}
        <Accent>diverse</Accent> set of industries
      </SectionHeading>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(240px,42%)_minmax(0,1fr)] lg:items-start lg:gap-10 frame:grid-cols-[485px_minmax(0,1fr)] frame:gap-16">
        <div className="w-full lg:sticky lg:top-[100px] lg:self-start">
          <div className="relative aspect-[485/539] w-full overflow-hidden frame:-ml-[0.1px] frame:h-[539px] frame:w-[485px]">
            <Image quality={90}
              src={industriesPhoto.src}
              alt={industriesPhoto.alt}
              fill
              className="object-cover"
              sizes="(min-width: 1024px) 485px, 100vw"
            />
          </div>
        </div>

        <div className="flex flex-col">
          {caseStudies.map((study, i) => (
            <CaseStudyRow key={i} study={study} />
          ))}
        </div>
      </div>
    </section>
  );
}

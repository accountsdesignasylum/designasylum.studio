import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ctaArrowClass } from "@/components/ui/CtaHoverLabel";
import { getCaseStudyPage } from "@/cms/content";

/**
 * Case study — who worked on it, as chips the size of the site CTA
 * (Figma 2113:1288). Sits after the gallery, above "View all clients".
 * Each chip opens the person's profile.
 *
 * Desktop: centred rows. Mobile: full-width stack.
 */
export async function CaseStudyProjectTeam({
  clientSlug,
  studySlug,
}: {
  clientSlug: string;
  studySlug: string;
}) {
  const page = await getCaseStudyPage(clientSlug, studySlug);
  if (!page?.team.length) return null;

  return (
    <section className="bg-white px-5 pt-2 pb-10 sm:px-8 lg:px-[60px] lg:pt-4 lg:pb-14">
      <div className="mx-auto flex w-full max-w-[1350px] flex-col items-center gap-5 sm:gap-7">
        <h2 className="text-center font-figtree text-[28px] leading-[1.2] font-normal tracking-[-1px] text-[#05201F] lg:text-[40px] lg:tracking-[-2px]">
          Project Team
        </h2>
        <ul className="flex w-full flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-3">
          {page.team.map((member) => (
            <li key={member.id}>
              <Link
                href={member.href}
                className="group flex h-[50px] items-center gap-2.5 rounded-pill border border-black bg-white pr-[18px] pl-[5px] text-black transition-colors duration-300 hover:bg-[#f2f2f2]"
              >
                <span className="relative flex size-[38px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#f2f2f2] font-figtree text-[14px] font-medium">
                  {member.image ? (
                    <Image
                      quality={90}
                      src={member.image}
                      alt=""
                      fill
                      sizes="38px"
                      className="object-cover object-top"
                    />
                  ) : (
                    <span aria-hidden="true">{member.name.charAt(0)}</span>
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-px font-figtree">
                  <span className="truncate text-[13px] leading-4 font-medium tracking-[0.04em] uppercase">
                    {member.name}
                  </span>
                  {member.role && (
                    <span className="truncate text-[12px] leading-[15px] font-normal text-black/70">
                      {member.role}
                    </span>
                  )}
                </span>
                <ArrowUpRight className={`h-4 w-4 ${ctaArrowClass}`} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

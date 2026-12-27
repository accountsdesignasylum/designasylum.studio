import Image from "next/image";
import {
  ContactSendIcon,
  ContactSparkleIcon,
  ContactPhoneIcon,
} from "@/components/ui/ContactIcons";
import {
  SocialLinkedIn,
  SocialInstagram,
  SocialYouTube,
} from "@/components/ui/SocialIcons";
import { FitWordmark } from "@/components/ui/FitWordmark";
import { AiSummaryLinks } from "@/components/ui/AiSummaryLinks";
import { FOOTER_COLUMNS, AI_LINKS, FOOTER_SOCIAL_LINKS, footerLinkHref, type FooterColumn } from "@/data/footer";

/**
 * Case study — footer: same gradient background, wordmark and copyright
 * bar as the Homepage/Client-Hub footer, but with a different top
 * arrangement per Figma:
 * 1) Phone + email + address stacked on the left, with 3 contact icons
 *    beneath them (send/sparkle/phone-handset) instead of WhatsApp/Schedule
 *    buttons.
 * 2) Social icons sit directly above "Ask AI for a summary of Design
 *    Asylum" (not in their own column further down).
 * 3) The remaining link columns (Contact dropped — folded into #1) laid
 *    out over a 610×500 grid.
 *
 * Desktop (lg+): unchanged Case Study-specific structure.
 * Mobile: typography/gutters; keep 2-col links; preserve Case content.
 */
export function CaseStudyFooter({
  columns = FOOTER_COLUMNS,
  aiLinks = AI_LINKS,
}: {
  columns?: FooterColumn[];
  aiLinks?: string[];
}) {
  const caseStudyColumns = columns.filter((col) => col.title !== "Contact");
  return (
    <footer className="relative overflow-hidden bg-black">
      <Image quality={90}
        src="/assets/images/footer-gradient.png"
        alt=""
        fill
        aria-hidden="true"
        className="pointer-events-none object-cover object-top"
      />

      {/* Contact block + link columns */}
      <div className="relative mx-auto flex w-full max-w-[1470px] flex-col gap-10 px-5 pt-12 pb-8 sm:gap-12 sm:px-6 sm:pt-16 lg:flex-row lg:justify-between lg:px-[60px]">
        {/* Phone / email / address + contact icons + socials + Ask AI */}
        <div className="flex max-w-[360px] flex-col gap-6 sm:gap-8">
          <div className="flex flex-col gap-1">
            <a
              href="tel:+918956879792"
              className="font-figtree text-[22px] font-medium tracking-[-0.5px] text-[#111111] sm:text-[28px] lg:text-[32.55px]"
            >
              +91 89568 79792
            </a>
            <a
              href="mailto:hello@designasylum.in"
              className="break-all font-satoshi text-[22px] font-medium tracking-[-0.5px] text-[#1D1D1D] sm:text-[28px] lg:break-normal lg:text-[32.55px]"
            >
              hello@designasylum.in
            </a>
            <p className="font-satoshi text-[22px] font-medium tracking-[-0.5px] text-[#1D1D1D] sm:text-[28px] lg:text-[32.55px]">
              Pune, India
            </p>
          </div>

          <div className="flex items-center gap-6 text-[#1D1D1D]">
            <ContactSendIcon className="h-7 w-7" />
            <ContactSparkleIcon className="h-[39px] w-[39px]" />
            <ContactPhoneIcon className="h-10 w-5" />
          </div>

          <div className="flex flex-col gap-5">
            <div className="flex gap-6 text-[#1D1D1D]">
              <a
                href={FOOTER_SOCIAL_LINKS.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
              >
                <SocialLinkedIn className="h-6 w-6" />
              </a>
              <a
                href={FOOTER_SOCIAL_LINKS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
              >
                <SocialInstagram className="h-6 w-6" />
              </a>
              <a
                href={FOOTER_SOCIAL_LINKS.youtube}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
              >
                <SocialYouTube className="h-6 w-6" />
              </a>
            </div>

            <AiSummaryLinks links={aiLinks} />
          </div>
        </div>

        {/* Link columns (Contact dropped) — Figma: 610×500 grid, gap 60 */}
        <div className="grid w-full max-w-[610px] grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 sm:gap-x-[60px] sm:gap-y-10">
          {caseStudyColumns.map((col) => (
            <div
              key={col.title}
              className={`flex flex-col gap-3 ${col.split ? "col-span-2" : "w-auto sm:w-[150px]"}`}
            >
              <h3 className="font-satoshi text-[14px] leading-[15px] font-bold tracking-[-0.4px] text-black uppercase">
                {col.title}
              </h3>
              <ul
                className={
                  col.split
                    ? "grid grid-flow-col grid-cols-2 grid-rows-6 gap-x-6 gap-y-[9px] sm:gap-x-[60px]"
                    : "flex flex-col gap-[9px]"
                }
              >
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.href !== null ? (
                      <a
                        href={link.href && link.href !== "#" ? link.href : footerLinkHref(link.label)}
                        className="font-satoshi text-[16px] leading-[21px] font-medium tracking-[-0.4px] text-black/70 capitalize transition-opacity hover:opacity-70"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <span className="font-satoshi text-[16px] leading-[21px] font-medium tracking-[-0.4px] text-black/70 capitalize">
                        {link.label}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-[1470px] px-5 pb-8 sm:px-6 lg:px-[60px]">
        <FitWordmark text="Design_ Asylum" />

        <div className="mt-8 flex flex-col gap-2 pt-4 font-figtree text-[11px] leading-[15px] font-semibold tracking-[0.8px] text-white uppercase sm:mt-10 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-6">
          <span>&copy; Design Asylum 2026</span>
          <span>Built in-house by Asylum Build</span>
          <span>Last updated 10 June 2026</span>
        </div>
      </div>
    </footer>
  );
}

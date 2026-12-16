"use client";

import Image from "next/image";
import {
  SocialLinkedIn,
  SocialInstagram,
  SocialYouTube,
} from "@/components/ui/SocialIcons";
import { FitWordmark } from "@/components/ui/FitWordmark";
import { AiSummaryLinks } from "@/components/ui/AiSummaryLinks";
import { FOOTER_COLUMNS, AI_LINKS, FOOTER_SOCIAL_LINKS, footerLinkHref, type FooterColumn } from "@/data/footer";

function FooterLinkColumn({ col }: { col: FooterColumn }) {
  return (
    <div className="flex flex-col gap-4">
      <h3 className="font-satoshi text-[14px] leading-[15px] font-bold tracking-[-0.4px] text-black uppercase">
        {col.title}
      </h3>
      <ul className="flex flex-col gap-[9px]">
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
  );
}

function FooterFollowColumn() {
  return (
    <div className="flex flex-col gap-4">
      <h3 className="font-satoshi text-[14px] leading-[15px] font-bold tracking-[-0.4px] text-black uppercase">
        Follow Us
      </h3>
      <div className="flex gap-4 text-[#1D1D1D]">
        <a
          href={FOOTER_SOCIAL_LINKS.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="LinkedIn"
        >
          <SocialLinkedIn className="h-5 w-5" />
        </a>
        <a
          href={FOOTER_SOCIAL_LINKS.instagram}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram"
        >
          <SocialInstagram className="h-5 w-5" />
        </a>
        <a
          href={FOOTER_SOCIAL_LINKS.youtube}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="YouTube"
        >
          <SocialYouTube className="h-5 w-5" />
        </a>
      </div>
    </div>
  );
}

/**
 * Full Homepage footer:
 * 1) Contact + AI pills
 * 2) Link columns + Follow Us
 * 3) Full-width Design_ Asylum wordmark + copyright bar
 *
 * Mobile: stacked contact, AI 2×2, links 2-col.
 * Desktop (lg+): original 2-col contact/AI + 8-col links.
 * Homepage (`layout="home"`) keeps the stacked footer until the 1470px frame.
 */
export function Footer({
  columns = FOOTER_COLUMNS,
  aiLinks = AI_LINKS,
  layout = "default",
}: {
  columns?: FooterColumn[];
  aiLinks?: string[];
  layout?: "default" | "home";
}) {
  const home = layout === "home";
  return (
    <footer
      data-nav="dark"
      className="relative overflow-hidden bg-black"
      style={{ colorScheme: "light" }}
    >
      <Image quality={90}
        src="/assets/images/footer-gradient.png"
        alt=""
        fill
        priority
        unoptimized
        sizes="(max-width: 1470px) 100vw, 1470px"
        aria-hidden="true"
        className="pointer-events-none object-cover object-top"
      />

      {/* Contact + AI */}
      <div
        className={
          home
            ? "relative mx-auto grid max-w-[1470px] grid-cols-1 gap-10 px-5 pt-12 pb-8 sm:px-6 sm:pt-14 frame:grid-cols-2 frame:items-start frame:gap-8 frame:px-12 frame:pt-14 frame:pb-24"
            : "relative mx-auto grid max-w-[1470px] grid-cols-1 gap-10 px-5 pt-12 pb-8 sm:px-6 sm:pt-14 lg:grid-cols-2 lg:items-start lg:gap-8 lg:px-12 lg:pt-14 lg:pb-24"
        }
      >
        <div className="flex flex-col">
          <a
            href="mailto:accounts@designasylum.in"
            className="block font-figtree text-[clamp(20px,6.8vw,32px)] leading-[1.2] font-normal tracking-[-1.38px] text-[#1D1D1D] break-all sm:break-normal xs:whitespace-nowrap md:text-[clamp(28px,4vw,55px)] md:whitespace-normal frame:text-[55px] frame:leading-[73px] frame:whitespace-nowrap"
          >
            accounts@designasylum.in
          </a>
          <a
            href="tel:+918547807934"
            className="block whitespace-nowrap font-figtree text-[clamp(20px,6.8vw,32px)] leading-[1.2] font-normal tracking-[-1.38px] text-[#111] md:text-[clamp(28px,4vw,55px)] md:whitespace-normal frame:text-[55px] frame:leading-[73px] frame:whitespace-nowrap"
          >
            +91 8547807934
          </a>
        </div>

        <div className={home ? "flex flex-col items-start frame:items-end" : "flex flex-col items-start lg:items-end"}>
          <AiSummaryLinks links={aiLinks} alignFrom={home ? "frame" : "lg"} />
        </div>
      </div>

      {/* Link columns */}
      <div className="relative mx-auto max-w-[1470px] px-5 sm:px-6 lg:px-12">
        <div className={home ? "flex gap-x-6 frame:hidden" : "flex gap-x-6 md:hidden"}>
          {(() => {
            const mobileItems = [
              ...columns.map((col) => (
                <FooterLinkColumn key={col.title} col={col} />
              )),
              <FooterFollowColumn key="follow" />,
            ];
            return (
              <>
                <div className="flex min-w-0 flex-1 flex-col gap-8">
                  {mobileItems.filter((_, index) => index % 2 === 0)}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-8">
                  {mobileItems.filter((_, index) => index % 2 === 1)}
                </div>
              </>
            );
          })()}
        </div>
        <div
          className={
            home
              ? "hidden gap-x-6 gap-y-8 frame:grid frame:grid-cols-8 frame:gap-x-6"
              : "hidden gap-x-6 gap-y-8 md:grid md:grid-cols-4 frame:grid-cols-8 frame:gap-x-6"
          }
        >
          {columns.map((col) => (
            <FooterLinkColumn key={col.title} col={col} />
          ))}
          <FooterFollowColumn />
        </div>
      </div>

      {/* Desktop wordmark: 1470 frame, left 33.4px. Mobile logo is 351.8×43.9, centered. */}
      <div className="relative mx-auto w-full max-w-[1470px] px-[19.1px] lg:px-[33.4px]">
        <FitWordmark text="Design_ Asylum" fullBleedFrom={home ? "frame" : "lg"} />
      </div>

      <div className="relative mx-auto max-w-[1470px] px-5 pb-8 sm:px-6 lg:px-[60px]">
        <div className="mt-8 flex flex-col gap-2 pt-4 font-figtree text-[11px] leading-[15px] font-semibold tracking-[0.8px] text-white uppercase lg:mt-10 lg:flex-row lg:items-center lg:justify-between lg:gap-3 lg:pt-6">
          <span className="flex w-full items-center justify-between gap-4 lg:contents">
            <span>&copy; Design Asylum 2026</span>
            <span className="whitespace-nowrap lg:order-last">
              Last updated 10 June 2026
            </span>
          </span>
          <span>Built in-house by Asylum Build</span>
        </div>
      </div>
    </footer>
  );
}

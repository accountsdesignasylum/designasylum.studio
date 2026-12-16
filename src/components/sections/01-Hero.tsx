import Image from "next/image";
import { PillButton } from "@/components/ui/PillButton";
import { Accent } from "@/components/ui/SectionHeading";

/**
 * Hero — Group 1707480280 (254:98) inside Homepage Frame 2095588027.
 *
 * Under 768px: stacked/absolute composition matching Homepagemobile @ 390px.
 * 768–1469px: two-column row. The 1470px absolute frame stays off.
 * 1470px and up: absolute %-positioned composition — unchanged.
 */
export function Hero() {
  return (
    <section className="relative z-0 h-[720px] w-full overflow-x-clip bg-white sm:h-[780px] frame:aspect-[1470/1225] frame:h-auto frame:min-h-0">
      {/* Rectangle 1 — hero photograph, rotated 180° */}
      <div
        data-nav="dark"
        className="absolute inset-x-0 top-0 h-[58%] rotate-180 overflow-hidden md:h-full frame:top-[calc(-160/1225*100%)] frame:aspect-[1470/831] frame:h-auto"
        aria-hidden="true"
      >
        <Image quality={90}
          src="/assets/images/hero.png"
          alt=""
          fill
          priority
          fetchPriority="high"
          sizes="(max-width: 1470px) 100vw, 1470px"
          className="object-cover object-[center_35%] frame:object-center"
        />
      </div>

      {/*
        Rectangle 6 — Figma radial on the same 1470×636 box.
        Center sits at 97.6% of the box: white at the bottom, cyan/blue
        in the middle, transparent top over the hero photo.
        Phones: start 80px above the photo’s bottom edge so the
        transparent stop covers the photo and no white band shows.
        768–1469px: start at 70% so the solid blue sits below the head.
        Frame: top 429, full width of the 1470 hero.
      */}
      <div
        data-nav="light"
        aria-hidden="true"
        className="pointer-events-none absolute top-[calc(58%-80px)] left-1/2 h-[636px] w-[1470px] -translate-x-1/2 md:top-[70%] frame:top-[429px] frame:left-0 frame:w-full frame:translate-x-0"
        style={{
          background:
            "radial-gradient(ellipse 175.7% 95.66% at 50% 97.6%, #FFFFFF 25.89%, #7BCFE9 62.98%, #3481F4 89.9%, rgba(52, 129, 244, 0) 100%)",
        }}
      />

      <div className="contents md:relative md:z-10 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:content-start md:items-start md:gap-x-8 md:gap-y-10 md:px-8 md:pt-28 frame:contents">
        <h1 className="relative z-10 max-w-[20ch] px-5 pt-28 font-figtree text-[32px] font-medium leading-[1.05] tracking-[-1.5px] text-white sm:px-6 sm:text-3xl sm:tracking-[-2px] md:static md:max-w-none md:px-0 md:pt-0 frame:absolute frame:top-[15.35%] frame:left-[4.08%] frame:w-[592px] frame:max-w-[40.27%] frame:px-0 frame:pt-0 frame:text-hero frame:leading-none">
          Strategic rebranding &amp; digital build for{" "}
          <Accent className="text-white">brands with nerve</Accent>
        </h1>

        <div className="absolute top-[48%] right-5 z-10 flex w-[min(100%-2.5rem,240px)] flex-col items-end gap-5 text-right sm:right-6 md:static md:w-[min(100%,360px)] md:items-start md:text-left frame:absolute frame:top-[32.73%] frame:left-[73.47%] frame:right-auto frame:w-[19.73%] frame:items-start frame:gap-6 frame:text-left">
          <p className="font-satoshi text-[15px] font-normal leading-relaxed text-white/78 sm:text-body frame:leading-none">
            Branding is about the story, confidence, and clarity that makes your
            audience say &ldquo;yes&rdquo;, your team eager to join, and investors
            ready to invest.
          </p>

          <PillButton variant="light" size="sm" href="/contact#contact-form">
            Get started
          </PillButton>
        </div>

        <p className="absolute bottom-[7%] left-1/2 z-10 w-[min(100%-2.5rem,242px)] -translate-x-1/2 text-center font-figtree text-[16px] font-normal leading-[37.71px] tracking-[-1px] text-white md:static md:bottom-auto md:left-auto md:col-span-2 md:mx-auto md:w-[min(100%,460px)] md:translate-x-0 frame:absolute frame:top-[calc(673/1225*100%)] frame:bottom-auto frame:left-1/2 frame:mx-0 frame:w-auto frame:-translate-x-1/2 frame:whitespace-nowrap frame:text-quote frame:font-medium">
          &ldquo;And that&apos;s when the room went quiet.&rdquo;
        </p>
      </div>
    </section>
  );
}

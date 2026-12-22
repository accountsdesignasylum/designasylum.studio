import { getImageProps } from "next/image";
import { getHomepageHero } from "@/cms/content";
import { PillButton } from "@/components/ui/PillButton";
import { Accent } from "@/components/ui/SectionHeading";

/**
 * Hero — homepage composite banners (photo + blue fade + white bottom).
 *
 * Under 768px: mobile banner, stacked text matching Homepagemobile @ 390px.
 * 768–1469px: desktop banner, two-column row. Quote is pinned at 673/1225.
 * 1470px and up: absolute %-positioned composition — unchanged.
 */
export async function Hero() {
  const hero = await getHomepageHero();
  const common = {
    alt: hero.alt,
    fill: true as const,
    sizes: "(max-width: 1470px) 100vw, 1470px",
    quality: 90 as const,
  };
  const {
    props: { srcSet: desktopSrcSet },
  } = getImageProps({
    ...common,
    src: hero.desktopSrc,
  });
  const {
    props: { srcSet: mobileSrcSet, ...imgProps },
  } = getImageProps({
    ...common,
    src: hero.mobileSrc,
  });

  return (
    <section className="relative z-0 h-[min(1100px,calc(100vw*986/390))] w-full overflow-x-clip bg-white md:aspect-[1470/1225] md:h-auto md:max-h-none">
      {/* Composite banner: mobile under 768px, desktop from 768px. No rotation. */}
      <picture className="absolute inset-0">
        <source
          media="(min-width: 768px)"
          srcSet={desktopSrcSet}
          sizes="(max-width: 1470px) 100vw, 1470px"
        />
        <img
          {...imgProps}
          srcSet={mobileSrcSet}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-bottom md:object-center"
        />
      </picture>

      {/* Navbar contrast markers. Upper grass stays dark; lower fade stays light. */}
      <div
        data-nav="dark"
        className="absolute inset-x-0 top-0 z-[1] h-[55%]"
        aria-hidden="true"
      />
      <div
        data-nav="light"
        className="absolute inset-x-0 bottom-0 z-[1] h-[45%]"
        aria-hidden="true"
      />

      <div className="contents md:relative md:z-10 md:grid md:h-full md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:content-start md:items-start md:gap-x-8 md:gap-y-10 md:px-8 md:pt-28 frame:contents">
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

        <p className="absolute top-[calc(717/986*100%)] left-1/2 z-10 w-[min(100%-2.5rem,242px)] -translate-x-1/2 text-center font-figtree text-[16px] font-normal leading-[37.71px] tracking-[-1px] text-white md:top-[calc(673/1225*100%)] md:w-[min(100%,460px)] frame:top-[calc(673/1225*100%)] frame:bottom-auto frame:left-1/2 frame:mx-0 frame:w-auto frame:-translate-x-1/2 frame:whitespace-nowrap frame:text-quote frame:font-medium">
          &ldquo;And that&apos;s when the room went quiet.&rdquo;
        </p>
      </div>
    </section>
  );
}

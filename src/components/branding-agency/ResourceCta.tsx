import type { ReactNode } from "react";
import Image from "next/image";
import { ResourceButton } from "@/components/branding-agency/ResourceButton";

/**
 * Homepage contact artwork, without the form.
 * The two PNGs crossfade where they overlap (the lower file fades in as
 * the upper file fades out). Cropping each one on its own leaves a hard
 * line, so they stay stacked the way the homepage does.
 * Desktop shows that stack through the logo gap as well, so the white above
 * the logos eases into blue the same way the blue eases out to white below.
 * Copy stays at the Figma coordinates (y 404 desktop, y 367 mobile).
 */
function CtaArtwork() {
  return (
    <>
      <div className="absolute inset-x-0 top-0 aspect-[1470/839]">
        <Image quality={90}
          src="/assets/images/contact-form-bg-top.png"
          alt=""
          fill
          sizes="1470px"
          className="object-cover object-top"
        />
      </div>
      <div className="absolute inset-x-0 top-[calc(604/1374*100%)] aspect-[1470/770]">
        <Image quality={90}
          src="/assets/images/contact-form-bg-bottom.png"
          alt=""
          fill
          sizes="1470px"
          className="object-cover object-top"
        />
      </div>
    </>
  );
}

const defaultHeading = (
  <>
    Design your{" "}
    <span className="font-playfair font-medium italic px-[0.08em]">right to win.</span>
  </>
);

const defaultBody =
  "From strategy and design to development and marketing, we're ready when you are.";

/** Same radial as the homepage contact wash. White pools at the bottom of an unrotated box. */
const SERVICE_WASH =
  "radial-gradient(ellipse 175.7% 95.66% at 50% 97.6%, #FFFFFF 25.89%, #249BF0 62.98%, #0863ED 89.9%, rgba(52, 129, 244, 0) 100%)";

/** Stops from the Location CTA frame 1454:119356. Both radial layers share them. */
const LOCATION_RADIAL_STOPS =
  "rgb(255,255,255) 25.895%, rgb(200,230,251) 35.166%, rgb(145,205,248) 44.438%, rgb(91,180,244) 53.709%, rgb(63,168,242) 58.345%, rgb(36,155,240) 62.981%, rgb(22,127,238) 76.442%, rgb(8,99,237) 89.904%, rgba(52,129,244,0) 100%";

export function ResourceCta({
  id,
  variant = "service",
  heading = defaultHeading,
  body = defaultBody,
  buttonLabel = "Book a strategy call with Design Asylum",
  buttonHref = "/contact",
  buttonClassName = "!h-11 !min-h-11 !w-[327px] lg:!h-14 lg:!min-h-14 lg:!w-[384px]",
}: {
  id?: string;
  /** service keeps its band placement. location centers the copy in the blue section. */
  variant?: "service" | "location";
  heading?: ReactNode;
  body?: string;
  buttonLabel?: string;
  buttonHref?: string;
  buttonClassName?: string;
} = {}) {
  const location = variant === "location";

  return (
    <section
      id={id}
      data-nav="dark"
      className={`relative isolate bg-white${id ? " scroll-mt-[100px]" : ""}`}
    >
      {location ? (
        <>
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden lg:hidden"
            aria-hidden="true"
          >
            <div className="absolute bottom-0 left-1/2 h-full w-auto -translate-x-1/2 aspect-[1470/1374]">
              <CtaArtwork />
            </div>
            <div
              className="absolute inset-x-0 top-0 h-[300px]"
              style={{
                background:
                  "linear-gradient(180deg, #ffffff 0%, rgba(255,255,255,0.94) 22%, rgba(255,255,255,0.62) 50%, rgba(255,255,255,0.22) 78%, rgba(255,255,255,0) 100%)",
              }}
            />
          </div>
          {/* Desktop frame 1454:119356. Two radial layers, 732px then 532px, inside the 1029px frame. */}
          <div className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden="true">
            <div
              className="absolute inset-x-0 top-0"
              style={{
                height: "71.137%",
                background: `radial-gradient(ellipse 175.707% 95.654% at 50% 2.399%, ${LOCATION_RADIAL_STOPS})`,
              }}
            />
            <div
              className="absolute inset-x-0"
              style={{
                top: "48.299%",
                height: "51.701%",
                background: `radial-gradient(ellipse 175.707% 95.654% at 50% 104.3%, ${LOCATION_RADIAL_STOPS})`,
              }}
            />
          </div>
        </>
      ) : (
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden min-[1033px]:-top-[150px]"
          aria-hidden="true"
        >
          {/*
            Under 1033px: the two desktop layers, scaled to this section.
            The rotated layer fades white at the top, the other at the bottom,
            and the dark blue is the overlap in the middle.
          */}
          <div className="absolute inset-0 min-[1033px]:hidden">
            <div
              className="absolute top-0 overflow-hidden"
              style={{
                left: "calc(-732 / 390 * 100%)",
                width: "calc(1892 / 390 * 100%)",
                height: "calc(839 / 1374 * 100%)",
              }}
            >
              <div className="absolute inset-0 rotate-180" style={{ background: SERVICE_WASH }} />
            </div>
            <div
              className="absolute overflow-hidden"
              style={{
                top: "calc(604 / 1374 * 100%)",
                left: "calc(-732 / 390 * 100%)",
                width: "calc(1892 / 390 * 100%)",
                height: "calc(770 / 1374 * 100%)",
              }}
            >
              <div className="absolute inset-0" style={{ background: SERVICE_WASH }} />
            </div>
          </div>
          {/* From 1033px: the two homepage layers inside the 1470×1374 frame. */}
          <div className="absolute inset-x-0 bottom-0 hidden aspect-[1470/1374] w-full min-[1033px]:block">
            <div className="absolute inset-x-0 top-0 aspect-[1470/839] overflow-hidden">
              <div className="absolute inset-0 rotate-180" style={{ background: SERVICE_WASH }} />
            </div>
            <div className="absolute inset-x-0 top-[calc(604/1374*100%)] aspect-[1470/770] overflow-hidden">
              <div className="absolute inset-0" style={{ background: SERVICE_WASH }} />
            </div>
          </div>
        </div>
      )}

      <div
        className={`relative z-10 mx-auto w-full max-w-[1470px] ${
          location
            ? "aspect-[390/1030] lg:aspect-[1470/1029]"
            : "aspect-[390/1030] min-[1033px]:aspect-[1470/1029]"
        }`}
      >

        <div
          className={
            location
              ? "absolute top-1/2 left-1/2 z-10 flex w-[min(360px,calc(100%-1.5rem))] -translate-x-1/2 -translate-y-[calc(50%+1.5rem)] flex-col items-center gap-10 text-center lg:top-[calc(394/1029*100%)] lg:w-[545px] lg:translate-y-0 lg:gap-[39px]"
              : "absolute top-[44%] left-1/2 z-10 flex w-[min(360px,calc(100%-1.5rem))] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-10 text-center min-[1033px]:top-[calc(33.82%-109px)] min-[1033px]:w-[545px] min-[1033px]:translate-y-0 min-[1033px]:gap-[39px]"
          }
        >
          <div className="flex w-full flex-col items-center gap-3 lg:gap-6">
            <h2
              className={`font-figtree text-[32px] leading-[1.15] font-medium text-white lg:text-[44px] lg:leading-[44px]${
                location ? " lg:w-full lg:tracking-[-2px]" : ""
              }`}
            >
              {heading}
            </h2>
            <p
              className={`font-satoshi text-[16px] leading-snug font-medium tracking-[-0.5px] text-white lg:text-[20.24px] lg:leading-[26px]${
                location ? " lg:w-full" : ""
              }`}
            >
              {body}
            </p>
          </div>

          <ResourceButton href={buttonHref} size="lg" className={buttonClassName}>
            {buttonLabel}
          </ResourceButton>
        </div>
      </div>
    </section>
  );
}

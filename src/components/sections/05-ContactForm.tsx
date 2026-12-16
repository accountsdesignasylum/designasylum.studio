import { ContactLeadForm } from "@/components/sections/ContactLeadForm";

/**
 * Contact form — Homepage after Services.
 *
 * Desktop (lg+): absolute form in aspect box — same coordinates as before.
 * Mobile (<lg): normal-flow single-column form; no aspect lock.
 * Negative pull under Services is max-lg only.
 */

/** Figma contact wash. White pools at the bottom of an unrotated box. */
const CONTACT_WASH =
  "radial-gradient(ellipse 175.7% 95.66% at 50% 97.6%, #FFFFFF 25.89%, #249BF0 62.98%, #0863ED 89.9%, rgba(52, 129, 244, 0) 100%)";

export function ContactForm() {
  return (
    <section
      id="contact"
      className="relative z-0 w-full scroll-mt-[100px] overflow-hidden bg-white max-[1033px]:-mt-24 max-[1033px]:bg-transparent max-[1033px]:pt-24"
    >
      {/*
        Under the frame: one unrotated radial. The box is a percentage of
        the section so the blue reaches the submit button on phones and
        tablets, and the white pool sits below it.
        The box stays 1892px wide and centered so the ellipse does not squash.
      */}
      <div className="pointer-events-none absolute inset-0 min-[1033px]:hidden" aria-hidden="true">
        <div
          className="absolute top-[-73%] left-1/2 h-[433%] w-[1892px] -translate-x-1/2"
          style={{ background: CONTACT_WASH }}
        />
        {/* Soft Services → Contact join (mobile only). Does not affect bottom fade. */}
        <div
          className="absolute inset-x-0 top-0 z-[1] h-[13rem] md:z-[3] md:h-48"
          style={{
            background:
              "linear-gradient(180deg, #FFFFFF 0%, #FFFFFF 48%, rgba(255,255,255,0.9) 56%, rgba(255,255,255,0.62) 66%, rgba(255,255,255,0.32) 76%, rgba(255,255,255,0.1) 88%, rgba(255,255,255,0) 100%)",
          }}
          aria-hidden="true"
        />
        {/* Same join, flipped, so the phone blue eases into white under the submit button. */}
        <div
          className="absolute inset-x-0 bottom-0 z-[1] h-32 md:h-24"
          style={{
            background:
              "linear-gradient(0deg, #FFFFFF 0%, #FFFFFF 48%, rgba(255,255,255,0.9) 56%, rgba(255,255,255,0.62) 66%, rgba(255,255,255,0.32) 76%, rgba(255,255,255,0.1) 88%, rgba(255,255,255,0) 100%)",
          }}
          aria-hidden="true"
        />
      </div>

      <div className="relative mx-auto w-full max-w-[1470px] min-[1033px]:aspect-[1470/1374]">
        {/* Desktop top half: 1470×839, rotated 180 so white sits at the top. */}
        <div
          className="absolute inset-x-0 top-0 hidden aspect-[1470/839] overflow-hidden min-[1033px]:block"
          aria-hidden="true"
        >
          <div className="absolute inset-0 rotate-180" style={{ background: CONTACT_WASH }} />
        </div>

        {/* Desktop bottom half: 1470×770, 604px down, unrotated. */}
        <div
          className="absolute inset-x-0 top-[calc(604/1374*100%)] hidden aspect-[1470/770] overflow-hidden min-[1033px]:block"
          aria-hidden="true"
        >
          <div className="absolute inset-0" style={{ background: CONTACT_WASH }} />
        </div>

        <ContactLeadForm />
      </div>
    </section>
  );
}

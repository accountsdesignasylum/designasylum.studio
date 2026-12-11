export type CaseStudyStill = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
};

export type CaseStudyMediaFrame = {
  layout: "full" | "split";
  image: CaseStudyStill;
  left: CaseStudyStill | null;
  right: CaseStudyStill | null;
};

function fullFrame(image: CaseStudyStill): CaseStudyMediaFrame {
  return { layout: "full", image, left: null, right: null };
}

// Sevenloop case study — Figma: heading + breadcrumb + hero image.
export const sevenloopCaseStudyHero = {
  heading: "Sevenloop — Branding and project brochure design",
  breadcrumb: [
    { label: "Home", href: "/" },
    { label: "clients", href: "/clients/sevenloop" },
    { label: "sevenloop", href: "/clients/sevenloop" },
  ],
  breadcrumbCurrent: "Branding",
  media: fullFrame({
    src: "/assets/images/client-hub/case-study-hero.jpg",
    alt: "Sevenloop branding and project brochure design preview",
  }),
};

// Sevenloop case study — pull-quote + "Details" fact table.
// NOTE: Industries / Headquarters / Target Audience have no value in Figma
// — they render as a plain "-" placeholder.
export const sevenloopCaseStudyDetails = {
  quote:
    "We wrote four thousand words on how that film actually got made. The brief, the dead ends, the bit we’d never do again. Worth a read.",
  logoShape: "circle" as "circle" | "rectangle",
  logo: null as { src: string; alt: string } | null,
  tableHeading: "Details",
  rows: [
    { label: "Client", value: "Sevenloop" },
    { label: "Funding", value: "Seed Funding" },
    { label: "Lead Investors", value: "Matrix Partners, Better" },
    { label: "Industries", value: "-" },
    { label: "Headquarters", value: "-" },
    { label: "Target Audience", value: "-" },
  ],
};

// Sevenloop case study — 4 full-bleed gallery images, each 1350×759 with
// 13.98px radius, stacked one per section.
export const sevenloopCaseStudyGallery: CaseStudyMediaFrame[] = [
  fullFrame({
    src: "/assets/images/client-hub/case-study-gallery-1.jpg",
    alt: "Sevenloop case study gallery image 1",
  }),
  fullFrame({
    src: "/assets/images/client-hub/case-study-gallery-2.jpg",
    alt: "Sevenloop case study gallery image 2",
  }),
  fullFrame({
    src: "/assets/images/client-hub/case-study-gallery-3.jpg",
    alt: "Sevenloop case study gallery image 3",
  }),
  fullFrame({
    src: "/assets/images/client-hub/case-study-gallery-4.jpg",
    alt: "Sevenloop case study gallery image 4",
  }),
];

// Sevenloop case study — "View all clients" CTA below the gallery.
export const sevenloopCaseStudyViewAllClients = {
  label: "View All Clients",
  href: "/clients",
};

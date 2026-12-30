import type { BrandingStrategyContent } from "@/cms/brandingStrategy";
import type { ArticleSection, RichBlock } from "./brandingAgencyPage";
import { capabilities, capabilitySlug } from "./capabilities";
import rawContent from "./capabilityContent.json";
import { isCapabilityLive } from "./capabilityPublishing";

/**
 * Pages under /capabilities, one per keyword leads use (see capabilities.ts).
 * The words live in content/capabilities/*.md. After editing one, run
 * `npm run capabilities`. Which pages are public is in capabilityPublishing.ts.
 *
 * The client logo band is added by the route, from the same list as the homepage.
 */
export type CapabilityPage = Omit<
  BrandingStrategyContent,
  "logoRow1" | "logoRow2"
>;

type RawPage = {
  metaTitle: string;
  metaDescription: string;
  heroTitle: string;
  lead: string[];
  sections: {
    id: string;
    tocLabel: string;
    before: string;
    accent: string;
    content: RichBlock[];
  }[];
  faqs: { question: string; answer: string }[];
  next: string[];
};

const content = rawContent as unknown as Record<string, RawPage>;

/** Preview links and local builds show all 36, the live site only the public ones. */
const SHOW_ALL = process.env.VERCEL_ENV !== "production";
const isVisible = (slug: string) => SHOW_ALL || isCapabilityLive(slug);

const BLOB = "https://khayvdikir4iu4ci.public.blob.vercel-storage.com";
const LOGO = "/assets/images/capabilities/logo-design";

/** Same pictures as the cards on /clients. */
const clients: Record<string, { name: string; work: string; image: string }> = {
  "/clients/puma/puma": {
    name: "Puma",
    work: "UX research, UI/UX design and development",
    image: `${BLOB}/PUMA.png`,
  },
  "/clients/abso-essentials/abso": {
    name: "ABSO Essentials",
    work: "Branding, packaging design and website design",
    image: `${BLOB}/abso-01-hero-4NwddpnqfLpRWnZ7az64EAcHlyv7AP.webp`,
  },
  "/clients/sunrooof/sunrooof": {
    name: "Sunrooof",
    work: "Research, UI/UX design and development",
    image: `${BLOB}/client-sunrooof-jPxuQOnPSM5XPvXO8wmP7yLGJdpoK8.webp`,
  },
  "/clients/stellar-sanitar/stellar": {
    name: "Stellar Sanitar",
    work: "Brand identity, outdoor design and UI/UX design",
    image: `${BLOB}/stellar-01-hero-RrJ2jnLtvcGrzkAnCLSiRvnwNwfi21.webp`,
  },
  "/clients/owlminds/owlminds": {
    name: "OwlMinds",
    work: "Branding and website design",
    image: `${BLOB}/client-owlminds-aKBfGIsOJMfpN2qC88Bv55xCemfe9e.webp`,
  },
  "/clients/house-of-believe/hob": {
    name: "House of Believe",
    work: "Branding, marketing and website",
    image: `${BLOB}/client-house-of-believe-MvyPZjCK3uhR8gOqbK2deEkzrZBC0K.webp`,
  },
  "/clients/k-rklub/korklub": {
    name: "Kōr Klub",
    work: "Brand strategy and brand identity",
    image: `${BLOB}/Group%201707480263-q4djoS1SIn1U4CzfZCcKuQpmRzUPd9.png`,
  },
  "/clients/sri-family-guide/sri-family-guide": {
    name: "Sri Family Guide",
    work: "Branding, digital design and motion design",
    image: `${BLOB}/client-sri-family-guide-cqzSk6r8so9KcRkSZI2qndXRkcyO8t.webp`,
  },
  "/clients/snobs/snobs": {
    name: "Snobs",
    work: "Brand identity and UI/UX design",
    image: `${BLOB}/snobs-01-hero-NZzfsNvx43NaPQW5S4SjzNjy0fkSjC.webp`,
  },
  "/clients/axis-bank/asap": {
    name: "Axis Bank ASAP",
    work: "Brand identity, outdoor design and UI/UX design",
    image: `${BLOB}/cover-axis-asap-4OinSK8ay1PJKoZsgkclMHj3SjrUa8.webp`,
  },
  "/clients/direct-meds/directmeds": {
    name: "DirectMeds",
    work: "Branding and website design",
    image: `${BLOB}/client-directmeds-y2FqZisyJcAKp5Y3EOhVBfzvEZPnZy.webp`,
  },
  "/clients/magppie/magppie": {
    name: "Magppie",
    work: "Website design and UI/UX design",
    image: `${BLOB}/client-magppie-uGVPeG1CnyX3LZWVfGfD9VjMDnQCE6.webp`,
  },
  "/clients/bacalt/bacalt": {
    name: "BacAlt",
    work: "Brand identity",
    image: `${LOGO}/card-bacalt.webp`,
  },
};

const heroImages: Record<string, string> = {
  "logo-design": `${LOGO}/hero-signboard.webp`,
};

const galleries: Record<string, Record<string, ArticleSection["gallery"]>> = {
  "logo-design": {
    "what-you-get": [
      {
        image: `${LOGO}/version-backgrounds.webp`,
        alt: "Stellar Sanitar logo in green on black, white on green and black on off-white",
        caption: "Stellar Sanitar on dark, coloured and light backgrounds",
      },
      {
        image: `${LOGO}/version-app-icon.webp`,
        alt: "Sri Family Guide symbol as a red app icon on a phone",
        caption: "Sri Family Guide as an app icon, using only the symbol",
      },
      {
        image: `${LOGO}/version-browser-tab.webp`,
        alt: "OwlMinds owl symbol in a browser tab",
        caption: "The OwlMinds owl in a browser tab",
      },
      {
        image: `${LOGO}/idea-abso.webp`,
        alt: "ABSO Essentials logo on a body wash bottle, with the O shaped like the pump bottle",
        caption: "ABSO Essentials: look at the O, then at the bottle",
      },
    ],
  },
};

const CAPABILITY_LINK = /\[([^\]]+)\]\(\/capabilities\/([^)#]+)\)/g;

/** A link to a page that is not public yet becomes plain text. */
const hideUnpublished = (text: string) =>
  text.replace(CAPABILITY_LINK, (match, label: string, slug: string) =>
    isVisible(slug) ? match : label,
  );

const hideInBlock = (block: RichBlock): RichBlock =>
  block.kind === "list"
    ? { ...block, items: block.items.map(hideUnpublished) }
    : { ...block, text: hideUnpublished(block.text) };

function toPage(slug: string, raw: RawPage): CapabilityPage {
  const next = raw.next.map(hideUnpublished).filter((item) => item.includes("]("));
  const named = [
    ...new Set(JSON.stringify(raw.sections).match(/\/clients\/[^)"]+/g) ?? []),
  ].filter((href) => clients[href]);
  const [first, ...rest] = named;
  // The first client is the big picture on top, so it needs no card below,
  // unless that would leave a single card.
  const cards = heroImages[slug] || rest.length < 2 ? named : rest;

  return {
    metaTitle: raw.metaTitle,
    metaDescription: raw.metaDescription,
    breadcrumbCurrent:
      capabilities.find((item) => capabilitySlug(item.name) === slug)?.name ??
      raw.heroTitle,
    heroTitle: raw.heroTitle,
    heroIntro: raw.metaDescription,
    heroImage: heroImages[slug] ?? (first ? clients[first].image : ""),
    lead: raw.lead.join(" "),
    sections: [
      ...raw.sections.map((section) => ({
        ...section,
        paragraphs: [],
        content: section.content.map(hideInBlock),
        gallery: galleries[slug]?.[section.id],
      })),
      ...(next.length > 0
        ? [
            {
              id: "where-to-go-next",
              tocLabel: "Where to go next",
              before: "Where to ",
              accent: "go next",
              paragraphs: [],
              content: [{ kind: "list" as const, items: next }],
            },
          ]
        : []),
    ],
    clientsBefore: "See the ",
    clientsAccent: "full projects",
    clientsAfter: "",
    clientTabs: [],
    projects: cards.map((href) => ({
      key: href,
      name: clients[href].name,
      description: clients[href].work,
      image: clients[href].image,
      href,
    })),
    faqs: raw.faqs.map((faq) => ({
      ...faq,
      answer: hideUnpublished(faq.answer),
    })),
    expertsBefore: "",
    expertsAccent: "",
    expertsSubheading: "",
    experts: [],
    relatedBefore: "",
    relatedAccent: "",
    relatedBlogs: [],
  };
}

export const capabilityPages: Record<string, CapabilityPage> =
  Object.fromEntries(
    Object.entries(content)
      .filter(([slug]) => isVisible(slug))
      .map(([slug, raw]) => [slug, toPage(slug, raw)]),
  );

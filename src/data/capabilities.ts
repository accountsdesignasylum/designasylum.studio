// Capabilities, in the order leads ask for them (ranked from what they typed in
// their enquiries, Dec 2026). The footer lists the first 12.
//
// `href` is the closest page that is live today. Once a capability is listed in
// capabilityPublishing.ts, its own page takes over by itself.
import { isCapabilityLive } from "./capabilityPublishing";

export interface Capability {
  name: string;
  href: string | null;
}

const BRANDING = "/solutions/branding-and-identity";
const WEB_DEVELOPMENT = "/services/development";
const WEB_AND_APPS = "/solutions/web-and-mobile-apps";
const UI_UX = "/services/ui-ux-design";
const MARKETING = "/solutions/performance-marketing";
const SOCIAL = "/solutions/social-media-strategy";

const ranked: Capability[] = [
  { name: "Logo design", href: BRANDING },
  { name: "Packaging design", href: BRANDING },
  { name: "Branding", href: BRANDING },
  { name: "Website", href: WEB_AND_APPS },
  { name: "Marketing", href: MARKETING },
  { name: "Social media", href: SOCIAL },
  { name: "UI/UX design", href: UI_UX },
  { name: "Website redesign", href: UI_UX },
  { name: "Brand building", href: BRANDING },
  { name: "Website design", href: UI_UX },
  { name: "Website development", href: WEB_DEVELOPMENT },
  { name: "Brand name", href: BRANDING },
  // Not in the footer yet: these wait for their own pages.
  { name: "Brand identity", href: null },
  { name: "Mobile app", href: null },
  { name: "Rebranding", href: null },
  { name: "Label design", href: null },
  { name: "Brand positioning", href: null },
  { name: "Digital marketing", href: null },
  { name: "E-commerce website", href: null },
  { name: "Brand strategy", href: null },
  { name: "Brand guidelines", href: null },
  { name: "Brand voice", href: null },
  { name: "Box design", href: null },
  { name: "Content creation", href: null },
  { name: "Colour palette", href: null },
  { name: "Brochure", href: null },
  { name: "SEO", href: null },
  { name: "Marketplace", href: null },
  { name: "Shopify website", href: null },
  { name: "Product design", href: null },
  { name: "Brand design", href: null },
  { name: "Brand storytelling", href: null },
  { name: "Brand awareness", href: null },
  { name: "Meta ads", href: null },
  { name: "Packaging renders", href: null },
  { name: "E-commerce management", href: null },
];

export const capabilitySlug = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export const capabilities: Capability[] = ranked.map((item) => {
  const slug = capabilitySlug(item.name);
  return isCapabilityLive(slug)
    ? { ...item, href: `/capabilities/${slug}` }
    : item;
});

export const FOOTER_CAPABILITY_COUNT = 12;

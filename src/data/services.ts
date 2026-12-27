// Services — Homepage Frame 2095588027 / updated Services section.
// Six cards in a 3×2 grid. Names must match the keys of `homepageServiceIcons`.
export type ServiceIcon = "stack" | "grid";

export interface Service {
  name: string;
  tags: string[];
  icon: ServiceIcon;
  /** Page the footer links to. */
  href: string;
}

export const services: Service[] = [
  {
    name: "UI/UX design",
    tags: ["Research", "Product Design", "Design Systems"],
    icon: "stack",
    href: "/services/ui-ux-design",
  },
  {
    name: "Brand Strategy & Identity",
    tags: ["Positioning", "Logo", "Guidelines"],
    icon: "stack",
    href: "/services/branding",
  },
  {
    name: "Website & App development",
    tags: ["Web Apps", "Shopify", "CMS"],
    icon: "grid",
    href: "/services/development",
  },
  {
    name: "Packaging Design",
    tags: ["Labels", "Boxes", "Print files"],
    icon: "stack",
    href: "/services/branding",
  },
  {
    name: "Social media & AI films",
    tags: ["Reels", "Statics", "Brand films"],
    icon: "stack",
    href: "/services/social-media-strategy",
  },
  {
    name: "Performance marketing",
    tags: ["Meta ads", "Google Ads", "Landing Pages"],
    icon: "stack",
    href: "/services/performance-marketing",
  },
];

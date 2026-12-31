// Services — Homepage Frame 2095588027 / updated Services section.
// Six cards in a 3×2 grid. Names must match the keys of `homepageServiceIcons`.
export type ServiceIcon = "stack" | "grid";

export interface Service {
  name: string;
  /** Shown on /services. */
  description: string;
  tags: string[];
  icon: ServiceIcon;
  /** Page the footer links to. */
  href: string;
}

export const services: Service[] = [
  {
    name: "UI/UX design",
    description:
      "Research, flows and screens for websites, apps and internal software, tested with the people who will use them.",
    tags: ["Research", "Product Design", "Design Systems"],
    icon: "stack",
    href: "/services/ui-ux-design",
  },
  {
    name: "Brand Strategy & Identity",
    description:
      "We find why people should pick you, then turn it into a name, a logo and guidelines your team can use.",
    tags: ["Positioning", "Logo", "Guidelines"],
    icon: "stack",
    href: "/services/branding",
  },
  {
    name: "Website & App development",
    description:
      "Websites, online stores and apps, built by the same studio that designs them.",
    tags: ["Web Apps", "Shopify", "CMS"],
    icon: "grid",
    href: "/services/development",
  },
  {
    name: "Packaging Design",
    description:
      "Labels and boxes that work on a shelf and as a small picture on a phone, with files ready for print.",
    tags: ["Labels", "Boxes", "Print files"],
    icon: "stack",
    href: "/services/branding",
  },
  {
    name: "Social media & AI films",
    description:
      "A plan for what to post, and the reels, statics and films to post with it.",
    tags: ["Reels", "Statics", "Brand films"],
    icon: "stack",
    href: "/services/social-media-strategy",
  },
  {
    name: "Performance marketing",
    description:
      "Ads on Meta and Google, and the landing pages they lead to, measured by the business they bring in.",
    tags: ["Meta ads", "Google Ads", "Landing Pages"],
    icon: "stack",
    href: "/services/performance-marketing",
  },
];

// Services — Homepage Frame 2095588027 / updated Services section.
// Six cards in a 3×2 grid. Names must match the keys of `homepageServiceIcons`.
export type ServiceIcon = "stack" | "grid";

export interface Service {
  name: string;
  tags: string[];
  icon: ServiceIcon;
}

export const services: Service[] = [
  {
    name: "UI/UX design",
    tags: ["Research", "Product Design", "Design Systems"],
    icon: "stack",
  },
  {
    name: "Brand Strategy & Identity",
    tags: ["Positioning", "Logo", "Guidelines"],
    icon: "stack",
  },
  {
    name: "Website & App development",
    tags: ["Web Apps", "Shopify", "CMS"],
    icon: "grid",
  },
  {
    name: "Packaging Design",
    tags: ["Labels", "Boxes", "Print files"],
    icon: "stack",
  },
  {
    name: "Social media & AI films",
    tags: ["Reels", "Statics", "Brand films"],
    icon: "stack",
  },
  {
    name: "Performance marketing",
    tags: ["Meta ads", "Google Ads", "Landing Pages"],
    icon: "stack",
  },
];

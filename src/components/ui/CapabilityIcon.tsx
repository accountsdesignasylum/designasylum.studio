import {
  AudioLines, BadgeCheck, Blocks, BookOpen, Box, ChartNoAxesCombined, Clapperboard, ClipboardList,
  CodeXml, Compass, Component, Crosshair, Eye, Feather, Fingerprint, Globe, LayoutTemplate,
  Megaphone, MessagesSquare, Monitor, Newspaper, Package, Palette, PenTool, RefreshCw, Rotate3d,
  Search, Shapes, ShoppingBag, ShoppingCart, Smartphone, Sparkles, Store, Tag, Target, Type,
  type LucideIcon,
} from "lucide-react";

/** One icon per capability, keyed by slug (see data/capabilities.ts). */
const icons: Record<string, LucideIcon> = {
  "logo-design": PenTool,
  "packaging-design": Package,
  branding: Fingerprint,
  website: Globe,
  marketing: Megaphone,
  "social-media": MessagesSquare,
  "ui-ux-design": LayoutTemplate,
  "website-redesign": RefreshCw,
  "brand-building": Blocks,
  "website-design": Monitor,
  "website-development": CodeXml,
  "brand-name": Type,
  "brand-identity": BadgeCheck,
  "mobile-app": Smartphone,
  rebranding: Sparkles,
  "label-design": Tag,
  "brand-positioning": Crosshair,
  "digital-marketing": ChartNoAxesCombined,
  "e-commerce-website": ShoppingCart,
  "brand-strategy": Compass,
  "brand-guidelines": BookOpen,
  "brand-voice": AudioLines,
  "box-design": Box,
  "content-creation": Clapperboard,
  "colour-palette": Palette,
  brochure: Newspaper,
  seo: Search,
  marketplace: Store,
  "shopify-website": ShoppingBag,
  "product-design": Component,
  "brand-design": Shapes,
  "brand-storytelling": Feather,
  "brand-awareness": Eye,
  "meta-ads": Target,
  "packaging-renders": Rotate3d,
  "e-commerce-management": ClipboardList,
};

export function CapabilityIcon({ slug, className }: { slug: string; className?: string }) {
  const Icon = icons[slug] ?? Shapes;
  return <Icon className={className} strokeWidth={1} aria-hidden="true" />;
}

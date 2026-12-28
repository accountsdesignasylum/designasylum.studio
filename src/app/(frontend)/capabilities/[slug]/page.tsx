import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlueprintPageView } from "@/components/branding-agency/BlueprintPageView";
import {
  distributeLogosTriangle,
  getClientLogoLayouts,
  getFooter,
} from "@/cms/content";
import { buildMetadata } from "@/cms/seo";
import { capabilityPages } from "@/data/capabilityPages";

export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(capabilityPages).map((slug) => ({ slug }));
}

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = capabilityPages[slug];
  if (!page) return {};

  return {
    ...buildMetadata({
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
    fallbackTitle: page.heroTitle,
    fallbackDescription: page.heroIntro,
    }),
    alternates: {
      canonical: `https://www.designasylum.studio/capabilities/${slug}`,
    },
  };
}

export default async function CapabilityPageRoute({ params }: Props) {
  const { slug } = await params;
  const page = capabilityPages[slug];
  if (!page) notFound();

  const [footer, layouts] = await Promise.all([
    getFooter(),
    getClientLogoLayouts(),
  ]);
  const { row1, row2 } = distributeLogosTriangle(layouts.logos ?? []);

  return (
    <BlueprintPageView
      page={{ ...page, logoRow1: row1, logoRow2: row2 }}
      footer={footer}
    />
  );
}

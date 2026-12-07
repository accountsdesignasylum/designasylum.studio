import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlueprintPageView } from "@/components/branding-agency/BlueprintPageView";
import { getFooter } from "@/cms/content";
import { getServicePageBySlug, isDesignedServiceSlug } from "@/cms/servicePages";
import { getCollectionStaticParams } from "@/cms/staticParams";
import { buildMetadata } from "@/cms/seo";

export const revalidate = 3600;

export async function generateStaticParams() {
  return getCollectionStaticParams("service-pages");
}

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getServicePageBySlug(slug);
  if (!page) {
    return {
      title: "Service",
      description: "Service offering at Design Asylum.",
    };
  }

  return buildMetadata({
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
    ogImage: page.ogImage,
    noIndex: page.noIndex,
    fallbackTitle: page.heroTitle || `${page.breadcrumbCurrent} — Design Asylum`,
    fallbackDescription: page.heroIntro || page.lead,
  });
}

export default async function ServiceDynamicPage({ params }: Props) {
  const { slug } = await params;
  const [page, footer] = await Promise.all([
    getServicePageBySlug(slug),
    getFooter(),
  ]);

  if (!page) {
    notFound();
  }

  return (
    <BlueprintPageView page={page} footer={footer} showOffer={isDesignedServiceSlug(slug)} />
  );
}

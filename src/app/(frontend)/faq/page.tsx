import type { Metadata } from "next";
import { NavBar } from "@/components/layout/NavBar";
import { Footer } from "@/components/sections/15-Footer";
import { FaqExplorer } from "@/components/faq/FaqExplorer";
import { getFaqPage } from "@/cms/faqPage";
import { getFooter } from "@/cms/content";
import { buildMetadata } from "@/cms/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getFaqPage();
  return buildMetadata({
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
    ogImage: page.ogImage,
    noIndex: page.noIndex,
    fallbackTitle: "Branding, Packaging, Website & Ads FAQ | Design Asylum",
    fallbackDescription:
      "Plain answers to the questions people ask about starting a brand, choosing a name, packaging, websites, apps and ads, from a studio in Pune.",
  });
}

export default async function FaqPage() {
  const [page, footer] = await Promise.all([getFaqPage(), getFooter()]);

  return (
    <>
      <NavBar />
      <main data-nav="light" className="bg-white pt-28">
        <FaqExplorer
          titleBefore={page.titleBefore}
          titleAccent={page.titleAccent}
          titleAfter={page.titleAfter}
          categories={page.categories}
          entries={page.entries}
        />
      </main>
      <Footer columns={footer.columns} aiLinks={footer.aiLinks} />
    </>
  );
}

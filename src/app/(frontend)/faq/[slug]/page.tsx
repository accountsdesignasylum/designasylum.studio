import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { NavBar } from "@/components/layout/NavBar";
import { Footer } from "@/components/sections/15-Footer";
import { Breadcrumbs } from "@/components/branding-agency/Breadcrumbs";
import { RichContent } from "@/components/branding-agency/editorial";
import { StickyTableOfContents } from "@/components/branding-agency/StickyTableOfContents";
import { getFaqDetail } from "@/cms/faqDetail";
import { getFooter } from "@/cms/content";
import { getCollectionStaticParams } from "@/cms/staticParams";
import { buildMetadata } from "@/cms/seo";
import { faqArticles } from "@/data/faqPage";
import { retiredFaqs } from "@/data/faqRetired";

export const revalidate = 3600;

export async function generateStaticParams() {
  const own = faqArticles.map(({ slug }) => ({ slug }));
  const fromCms = await getCollectionStaticParams("faq-details");
  return [
    ...own,
    ...fromCms.filter(
      ({ slug }) => !retiredFaqs[slug] && !own.some((article) => article.slug === slug),
    ),
  ];
}

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getFaqDetail(slug);
  if (!detail) return { title: "FAQ" };
  return buildMetadata({
    metaTitle: detail.metaTitle,
    metaDescription: detail.metaDescription,
    ogImage: detail.ogImage,
    noIndex: detail.noIndex,
    fallbackTitle: `${detail.question} | Design Asylum FAQ`,
    fallbackDescription: detail.lead || "Frequently asked questions at Design Asylum.",
  });
}

export default async function FaqDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const [detail, footer] = await Promise.all([getFaqDetail(slug), getFooter()]);
  if (!detail) notFound();
  const toc = [
    ...detail.sections.map((section) => ({ id: section.id, label: section.title })),
    { id: "where-to-go-next", label: "Where to go next" },
  ];

  return (
    <>
      <NavBar />
      <main data-nav="light" className="bg-white pt-28">
        <header className="bg-white px-4 pt-10 lg:pt-20">
          <div className="mx-auto flex w-full max-w-[1136px] flex-col items-center gap-4 text-center">
            <Breadcrumbs
              items={[{ label: "FAQs", href: "/faq" }]}
              current={detail.breadcrumb}
            />
            <h1 className="font-figtree text-[32px] leading-[1.2] font-normal tracking-[-0.5px] text-black lg:text-[56px]">
              {detail.question}
            </h1>
          </div>
        </header>

        <section className="bg-white px-5 pt-10 pb-[120px] sm:px-8 lg:px-[60px] lg:pt-16 lg:pb-[200px]">
          <div className="mx-auto flex w-full max-w-[1350px] flex-col gap-10 lg:flex-row lg:items-start lg:gap-[120px]">
            <div className="sticky top-[100px] hidden self-start lg:block">
              <StickyTableOfContents items={toc} />
            </div>
            <article className="flex min-w-0 flex-1 flex-col gap-14 lg:max-w-[929px] lg:gap-20">
              <p className="font-figtree text-[24px] leading-[1.2] font-normal tracking-[-1px] text-[#05201F] lg:text-[32px] lg:tracking-[-2.09px]">
                {detail.lead}
              </p>
              {detail.sections.map((section) => (
                <section key={section.id} id={section.id} className="flex scroll-mt-[100px] flex-col gap-8">
                  <h2 className="font-figtree text-[32px] leading-[1.2] font-normal tracking-[-1px] text-[#05201F] lg:text-[44px] lg:tracking-[-2.09px]">
                    {section.title}
                  </h2>
                  <div className="flex flex-col gap-4">
                    <RichContent blocks={section.content} />
                  </div>
                </section>
              ))}
              <section id="where-to-go-next" className="flex scroll-mt-[100px] flex-col gap-8">
                <h2 className="font-figtree text-[32px] leading-[1.2] font-normal tracking-[-1px] text-[#05201F] lg:text-[44px] lg:tracking-[-2.09px]">
                  Where to go next
                </h2>
                <ul className="flex flex-col border-t border-black/10">
                  {detail.next.map((link) => (
                    <li key={link.href} className="border-b border-black/10">
                      <Link
                        href={link.href}
                        className="group flex items-start justify-between gap-6 py-5 font-satoshi text-[18px] leading-[1.45] tracking-[-0.5px] text-black/70 lg:text-[20px]"
                      >
                        <span>
                          <span className="font-medium text-black underline decoration-black/30 underline-offset-4 transition-colors group-hover:decoration-black">
                            {link.label}
                          </span>{" "}
                          {link.note}
                        </span>
                        <ArrowUpRight
                          className="mt-1 size-5 shrink-0 text-black transition-colors group-hover:text-[#FE5A28]"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </article>
          </div>
        </section>
      </main>
      <Footer columns={footer.columns} aiLinks={footer.aiLinks} />
    </>
  );
}

import { createHash } from "node:crypto";
import type { Payload } from "payload";

import { readFingerprint, writeFingerprint, type QueryClient } from "@/cms/kvFingerprint";
import { pageEntries } from "./pageEntries";
import { faqDetails } from "../data/faqDetailPage";
import { faqEntries } from "../data/faqPage";
import {
  ahmedabadBreadcrumbCurrent,
  ahmedabadCallout,
  ahmedabadFaqItems,
  ahmedabadHero,
  ahmedabadLead,
  ahmedabadProjectTabs,
  ahmedabadSections,
} from "../data/ahmedabadLocationPage";
import {
  articleSections,
  brandingExperts,
  brandingExpertsHeading,
  brandingProjects,
  breadcrumbCurrent,
  clientBrandingTabs,
  relatedBlogs,
  relatedBlogsHeading,
  serviceFaqItems,
} from "../data/brandingAgencyPage";
import {
  manufacturingBreadcrumbCurrent,
  manufacturingFaqItems,
  manufacturingHero,
  manufacturingLead,
  manufacturingPreface,
  manufacturingSections,
} from "../data/manufacturingIndustryPage";

const FINGERPRINT_KEY = "cms-page-entries";
const COLLECTIONS_FINGERPRINT_KEY = "cms-collections-prefill";
// Changing this string re-runs the prefill on the live database.
const COLLECTIONS_FINGERPRINT = createHash("sha256")
  .update("v1:faq-details|location-pages:ahmedabad|blog-posts:sevenloop-brand-website-redesign|industry-pages:manufacturing|service-pages:brand-systems")
  .digest("hex");

/**
 * Writes the public page copy into a CMS global only when that global has
 * no saved fields yet. A document the client has saved is never updated:
 * a global write replaces the stored row, so a partial fill could rewrite
 * lists and uploads that were left out of the patch.
 */
export async function prefillPageEntries(payload: Payload): Promise<void> {
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  try {
    await fillEmptyEntries(payload);
    await prefillCollections(payload);
  } catch (error) {
    payload.logger.error({
      err: error,
      msg: "Could not fill empty CMS page entries. Existing content was not changed.",
    });
  }
}

let collectionsPrefilled = false;

async function prefillCollections(payload: Payload): Promise<void> {
  if (collectionsPrefilled) return;

  const db = payload.db as Payload["db"] & {
    pool?: { connect: () => Promise<unknown> };
  };
  let lockClient: QueryClient | null = null;
  let acquiredLock = false;
  if (db.pool) {
    try {
      lockClient = (await db.pool.connect()) as QueryClient;
      if ((await readFingerprint(lockClient, COLLECTIONS_FINGERPRINT_KEY)) === COLLECTIONS_FINGERPRINT) {
        collectionsPrefilled = true;
        lockClient.release();
        return;
      }
      const { rows } = await lockClient.query<{ locked: boolean }>(
        "SELECT pg_try_advisory_lock(54829104) AS locked",
      );
      if (!rows[0]?.locked) {
        lockClient.release();
        return;
      }
      acquiredLock = true;
    } catch {
      if (lockClient) {
        lockClient.release();
        lockClient = null;
      }
    }
  }

  let allSucceeded = true;
  try {
    collectionsPrefilled = true;

    // 1. Prefill FAQ Details collection
    try {
      const existingFaqs = await payload.find({
        collection: "faq-details",
        limit: 100,
        depth: 0,
        overrideAccess: true,
      });
      const existingSlugs = new Set(
        existingFaqs.docs.map((doc) => String(doc.slug || "").trim().toLowerCase()),
      );

      // Defense-tech detail
      const defense = faqDetails["defense-tech"];
      if (defense && !existingSlugs.has("defense-tech")) {
        await payload.create({
          collection: "faq-details",
          data: {
            slug: "defense-tech",
            question: defense.question,
            lead: defense.lead,
            breadcrumbCurrent: "Defense-Tech Branding",
            sections: defense.sections.map((s) => ({
              anchor: s.id,
              title: s.title,
              body: s.body,
            })),
          },
          overrideAccess: true,
        });
        existingSlugs.add("defense-tech");
        payload.logger.info({ msg: "Prefilled FAQ Detail: defense-tech" });
      }

      // Prefill remaining faqEntries
      for (const item of faqEntries) {
        const slug = (item.detailSlug || item.id).trim().toLowerCase();
        if (!slug || existingSlugs.has(slug)) continue;

        await payload.create({
          collection: "faq-details",
          data: {
            slug,
            question: item.question,
            lead: item.answer || item.question,
            breadcrumbCurrent: item.question,
            sections: [
              {
                anchor: "strategic-overview",
                title: "Strategic Overview",
                body:
                  item.answer ||
                  "Developing a rigorous brand framework requires direct alignment with market expectations and commercial objectives.",
              },
              {
                anchor: "messaging-positioning",
                title: "Messaging & Positioning",
                body:
                  "Clear differentiation stems from translating complex technical value into unambiguous commercial incentives for enterprise decision-makers.",
              },
              {
                anchor: "execution-impact",
                title: "Execution & Commercial Impact",
                body:
                  "A disciplined identity system accelerates sales velocity, elevates market perception, and establishes lasting authority across competitive sectors.",
              },
            ],
          },
          overrideAccess: true,
        });
        existingSlugs.add(slug);
      }
    } catch (err) {
      allSucceeded = false;
      payload.logger.warn({ err, msg: "Skipped prefilling faq-details collection." });
    }

    // 2. Prefill Location Pages collection
    try {
      const existingLocations = await payload.find({
        collection: "location-pages",
        where: { slug: { equals: "ahmedabad" } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      });

      if (existingLocations.docs.length === 0) {
        await payload.create({
          collection: "location-pages",
          data: {
            title: "Ahmedabad",
            slug: "ahmedabad",
            breadcrumbCurrent: ahmedabadBreadcrumbCurrent,
            heroTitle: ahmedabadHero.title,
            heroIntro: ahmedabadHero.intro,
            clientsBefore: "Design projects for ",
            clientsAccent: "Ahmedabad",
            clientsAfter: " brands",
            clientTabs: ahmedabadProjectTabs.map((tab) => ({
              tabId: tab.id,
              label: tab.label,
            })),
            projects: brandingProjects.map((p) => ({
              name: p.name,
              description: p.description,
              href: p.href,
            })),
            calloutBefore: ahmedabadCallout.before,
            calloutAccent: ahmedabadCallout.accent,
            calloutAfter: ahmedabadCallout.after,
            calloutBody: ahmedabadCallout.body,
            lead: ahmedabadLead,
            sections: ahmedabadSections.map((s) => ({
              anchor: s.id,
              tocLabel: s.tocLabel,
              headingBefore: s.before,
              headingAccent: s.accent,
              headingAfter: s.after,
              paragraphs: s.paragraphs.map((text) => ({ text })),
              blocks: (s.blocks ?? []).map((b) => ({
                title: b.title,
                paragraphs: b.paragraphs.map((text) => ({ text })),
              })),
              pointers: (s.pointers ?? []).map((p) => ({ text: p.text })),
            })),
            faqs: ahmedabadFaqItems.map((f) => ({
              question: f.question,
              answer: f.answer || undefined,
            })),
            relatedBefore: "",
            relatedAccent: "Related ",
            relatedAfter: "blogs",
            relatedBlogs: relatedBlogs.map((b) => ({
              date: b.date,
              readTime: b.readTime,
              title: b.title,
              href: b.href,
            })),
          },
          overrideAccess: true,
        });
        payload.logger.info({ msg: "Prefilled Location Page: Ahmedabad" });
      }
    } catch (err) {
      allSucceeded = false;
      payload.logger.warn({ err, msg: "Skipped prefilling location-pages collection." });
    }

    // 4. Prefill Industry Pages collection
    try {
      const existingIndustry = await payload.find({
        collection: "industry-pages",
        where: { slug: { equals: "manufacturing" } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      });

      if (existingIndustry.docs.length === 0) {
        await payload.create({
          collection: "industry-pages",
          data: {
            title: "Manufacturing",
            slug: "manufacturing",
            breadcrumbCurrent: manufacturingBreadcrumbCurrent,
            heroTitle: manufacturingHero.title,
            heroIntro: manufacturingHero.intro,
            lead: manufacturingLead,
            preface: manufacturingPreface.map((text) => ({ text })),
            sections: manufacturingSections.map((s) => ({
              anchor: s.id,
              tocLabel: s.tocLabel,
              headingBefore: s.before,
              headingAccent: s.accent,
              headingAfter: s.after,
              paragraphs: s.paragraphs.map((text) => ({ text })),
              blocks: (s.blocks ?? []).map((b) => ({
                title: b.title,
                paragraphs: b.paragraphs.map((text) => ({ text })),
              })),
            })),
            clientsBefore: "Design projects in",
            clientsAccent: "manufacturing",
            clientsAfter: "industry",
            clientTabs: clientBrandingTabs.map((t) => ({
              tabId: t.id,
              label: t.label,
            })),
            projects: brandingProjects.map((p) => ({
              name: p.name,
              description: p.description,
              tab: "solution",
            })),
            faqs: manufacturingFaqItems.map((f) => ({
              question: f.question,
              answer: f.answer || undefined,
            })),
            expertsBefore: "Manufacturing design",
            expertsAccent: "experts",
            expertsSubheading:
              "The same core team across Ximkart, Revind and Sevenloop — strategy, design, film and build under one roof.",
            experts: brandingExperts.map((e) => ({
              name: e.name,
              role: e.role,
            })),
            relatedBefore: "Related",
            relatedAccent: "blogs",
            relatedBlogs: relatedBlogs.map((b) => ({
              title: b.title,
              date: b.date,
              readTime: b.readTime,
              href: b.href,
            })),
          },
          overrideAccess: true,
        });
        payload.logger.info({ msg: "Prefilled Industry Page: manufacturing" });
      }
    } catch (err) {
      allSucceeded = false;
      payload.logger.warn({ err, msg: "Skipped prefilling industry-pages collection." });
    }

    // 5. Prefill Service Pages collection
    try {
      const existingService = await payload.find({
        collection: "service-pages",
        where: { slug: { equals: "brand-systems" } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      });

      if (existingService.docs.length === 0) {
        await payload.create({
          collection: "service-pages",
          data: {
            title: "Brand Systems",
            slug: "brand-systems",
            breadcrumbCurrent: breadcrumbCurrent || "Brand Systems",
            heroTitle: "Branding agency in Pune",
            heroIntro:
              "A branding agency should answer one question first: what do you want a buyer, an investor, or a hire to believe about you before they meet you. Most agencies skip the question and go straight to logo exploration. Design Asylum starts where every B2B brand actually has to start — with diagnosis, positioning, and the words on the page — and only then builds the identity.",
            lead:
              "Choosing a branding agency is one of the highest-leverage decisions a leadership team makes — and one of the easiest to get wrong.",
            sections: articleSections.map((s) => ({
              anchor: s.id,
              tocLabel: s.tocLabel,
              headingBefore: s.before,
              headingAccent: s.accent,
              headingAfter: s.after,
              paragraphs: s.paragraphs.map((text) => ({ text })),
              pointers: (s.pointers ?? []).map((p) => ({ term: p.term, text: p.text })),
              closing: (s.closing ?? []).map((text) => ({ text })),
            })),
            clientsBefore: "Clients we did ",
            clientsAccent: "branding",
            clientsAfter: " for",
            clientTabs: clientBrandingTabs.map((t) => ({
              tabId: t.id,
              label: t.label,
            })),
            projects: brandingProjects.map((p) => ({
              name: p.name,
              description: p.description,
              tab: "service",
            })),
            faqs: serviceFaqItems.map((f) => ({
              question: f.question,
              answer: f.answer || undefined,
            })),
            expertsBefore: brandingExpertsHeading.before,
            expertsAccent: brandingExpertsHeading.accent,
            expertsSubheading: brandingExpertsHeading.subheading,
            experts: brandingExperts.map((e) => ({
              name: e.name,
              role: e.role,
            })),
            relatedBefore: relatedBlogsHeading.before,
            relatedAccent: relatedBlogsHeading.accent,
            relatedBlogs: relatedBlogs.map((b) => ({
              title: b.title,
              date: b.date,
              readTime: b.readTime,
              href: b.href,
            })),
          },
          overrideAccess: true,
        });
        payload.logger.info({ msg: "Prefilled Service Page: brand-systems" });
      }
    } catch (err) {
      allSucceeded = false;
      payload.logger.warn({ err, msg: "Skipped prefilling service-pages collection." });
    }
    if (allSucceeded && lockClient) {
      await writeFingerprint(lockClient, COLLECTIONS_FINGERPRINT_KEY, COLLECTIONS_FINGERPRINT).catch(
        () => undefined,
      );
    }
  } finally {
    if (lockClient) {
      if (acquiredLock) {
        try {
          await lockClient.query("SELECT pg_advisory_unlock(54829104)");
        } catch {
          // ignore unlock error
        }
      }
      lockClient.release();
    }
  }
}

async function fillEmptyEntries(payload: Payload): Promise<void> {
  const entries = pageEntries();
  const fingerprint = createHash("sha256")
    .update(entries.map((entry) => entry.slug).join("|"))
    .digest("hex");
  const db = payload.db as Payload["db"] & {
    pool?: { connect: () => Promise<unknown> };
  };
  if (!db.pool) return;

  const client = (await db.pool.connect()) as QueryClient;
  try {
    if ((await readFingerprint(client, FINGERPRINT_KEY)) === fingerprint) return;
  } finally {
    client.release();
  }

  const filled: string[] = [];
  for (const entry of entries) {
    try {
      const current = (await payload.findGlobal({
        slug: entry.slug as "site-footer",
        depth: 0,
        overrideAccess: true,
      })) as unknown as Record<string, unknown>;
      if (hasSavedContent(current, entry.data)) continue;
      await payload.updateGlobal({
        slug: entry.slug as "site-footer",
        data: entry.data,
      } as Parameters<typeof payload.updateGlobal>[0]);
      filled.push(entry.slug);
    } catch {
      // ignore if global is missing or migrated to collections
    }
  }

  const writer = (await db.pool.connect()) as QueryClient;
  try {
    await writeFingerprint(writer, FINGERPRINT_KEY, fingerprint);
  } finally {
    writer.release();
  }

  if (filled.length) {
    payload.logger.info({
      msg: `Filled empty CMS page entries: ${filled.join(", ")}. Saved fields were kept.`,
    });
  }
}

function hasSavedContent(
  current: Record<string, unknown>,
  designed: Record<string, unknown>,
): boolean {
  return Object.entries(designed).some(([key, value]) => {
    if (value === undefined) return false;
    return !isEmpty(current[key]);
  });
}

function isEmpty(value: unknown): boolean {
  if (value == null) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

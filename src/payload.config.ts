import path from "path";
import { fileURLToPath } from "url";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { vercelBlobStorage } from "@payloadcms/storage-vercel-blob";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { buildConfig } from "payload";
import sharp from "sharp";

import { absoluteSiteUrl } from "./lib/siteUrl";
import { ensureSchema } from "./cms/ensureSchema";
import { prefillPageEntries } from "./cms/prefillPages";
import { postgresConnectionString } from "./cms/postgres";
import { Users } from "./collections/Users";
import { Media } from "./collections/Media";
import { Services } from "./collections/Services";
import { FeaturedProjects } from "./collections/FeaturedProjects";
import { PortfolioItems } from "./collections/PortfolioItems";
import { PainPoints } from "./collections/PainPoints";
import { ClientLogos } from "./collections/ClientLogos";
import { HomepageCaseStudies } from "./collections/HomepageCaseStudies";
import { Testimonials } from "./collections/Testimonials";
import { FaqItems } from "./collections/FaqItems";
import { Clients } from "./collections/Clients";
import { CaseStudies } from "./collections/CaseStudies";
import { TeamMembers } from "./collections/TeamMembers";
import { BlogPosts } from "./collections/BlogPosts";
import { IndustryPages } from "./collections/IndustryPages";
import { ServicePages } from "./collections/ServicePages";
import { SolutionPages } from "./collections/SolutionPages";
import { WorkServicePages } from "./collections/WorkServicePages";
import { FaqDetails } from "./collections/FaqDetails";
import { LocationPages } from "./collections/LocationPages";
import { SiteFooter } from "./globals/SiteFooter";
import { BlogIndex } from "./globals/BlogIndex";
import { ContactPage } from "./globals/ContactPage";
import { FaqPage } from "./globals/FaqPage";
import { CareersPage } from "./globals/CareersPage";
import { OpenRolesPage } from "./globals/OpenRolesPage";
import { WorkPage } from "./globals/WorkPage";
import { ClientsIndex } from "./globals/ClientsIndex";
import { StudioPage } from "./globals/StudioPage";
import { TeamPage } from "./globals/TeamPage";
import { ClientsGridGlobal } from "./globals/ClientsGrid";
import { HomepageIndustries } from "./globals/HomepageIndustries";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);
const blobToken = process.env.BLOB_READ_WRITE_TOKEN;

import type { CollectionConfig, GlobalConfig } from "payload";
import {
  revalidateForCollection,
  revalidateForGlobal,
  scheduleCaseStudyRevalidation,
} from "./cms/revalidate";

function withRevalidation(collection: CollectionConfig): CollectionConfig {
  return {
    ...collection,
    hooks: {
      ...collection.hooks,
      afterChange: [
        ...(collection.hooks?.afterChange || []),
        async ({ doc, req, context, previousDoc }) => {
          if (context?.skipRevalidation || context?.skipSync) return doc;
          const slug =
            doc && typeof doc === "object" && "slug" in doc && typeof doc.slug === "string"
              ? doc.slug
              : undefined;
          if (collection.slug === "case-studies") {
            await scheduleCaseStudyRevalidation(doc, req, slug, previousDoc);
            return doc;
          }
          revalidateForCollection(collection.slug, slug);
          return doc;
        },
      ],
      afterDelete: [
        ...(collection.hooks?.afterDelete || []),
        async ({ doc, req, context }) => {
          if (context?.skipRevalidation || context?.skipSync) return doc;
          const slug =
            doc && typeof doc === "object" && "slug" in doc && typeof doc.slug === "string"
              ? doc.slug
              : undefined;
          if (collection.slug === "case-studies") {
            await scheduleCaseStudyRevalidation(doc, req, slug);
            return doc;
          }
          revalidateForCollection(collection.slug, slug);
          return doc;
        },
      ],
    },
  };
}

function withGlobalRevalidation(global: GlobalConfig): GlobalConfig {
  return {
    ...global,
    hooks: {
      ...global.hooks,
      afterChange: [
        ...(global.hooks?.afterChange || []),
        ({ doc, context }) => {
          if (context?.skipRevalidation || context?.skipSync) return doc;
          revalidateForGlobal(global.slug);
          return doc;
        },
      ],
    },
  };
}

function resolvePayloadSecret(): string {
  const secret = process.env.PAYLOAD_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error("PAYLOAD_SECRET environment variable must be set in production.");
  }
  return "dev-only-change-me-32-chars-min!!";
}

export default buildConfig({
  onInit: async (payload) => {
    await ensureSchema(payload);
    await prefillPageEntries(payload);
  },
  serverURL: absoluteSiteUrl(
    process.env.NEXT_PUBLIC_SERVER_URL,
    "http://localhost:3000",
  ),
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: " — Design Asylum CMS",
    },
  },
  collections: [
    Users,
    withRevalidation(Media),
    withRevalidation(Services),
    withRevalidation(FeaturedProjects),
    withRevalidation(PortfolioItems),
    withRevalidation(PainPoints),
    withRevalidation(ClientLogos),
    withRevalidation(HomepageCaseStudies),
    withRevalidation(Testimonials),
    withRevalidation(FaqItems),
    withRevalidation(Clients),
    withRevalidation(CaseStudies),
    withRevalidation(TeamMembers),
    withRevalidation(BlogPosts),
    withRevalidation(IndustryPages),
    withRevalidation(ServicePages),
    withRevalidation(SolutionPages),
    withRevalidation(WorkServicePages),
    withRevalidation(FaqDetails),
    withRevalidation(LocationPages),
  ],
  globals: [
    SiteFooter,
    BlogIndex,
    ContactPage,
    FaqPage,
    CareersPage,
    OpenRolesPage,
    WorkPage,
    ClientsIndex,
    StudioPage,
    TeamPage,
    ClientsGridGlobal,
    HomepageIndustries,
  ].map(withGlobalRevalidation),
  editor: lexicalEditor(),
  secret: resolvePayloadSecret(),
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  db: postgresAdapter({
    pool: {
      connectionString: postgresConnectionString(),
      max: process.env.VERCEL ? 5 : 10,
      connectionTimeoutMillis: 15000,
      idleTimeoutMillis: 20000,
      allowExitOnIdle: Boolean(process.env.VERCEL),
    },
    // First Neon / local boot can push schema. Set PAYLOAD_PUSH=false once
    // you switch to `npm run migrate`. Never push on Vercel: a push locks
    // tables during the request and the function is killed at 60 seconds.
    push:
      process.env.NEXT_PHASE === "phase-production-build" || process.env.VERCEL
        ? false
        : process.env.PAYLOAD_PUSH !== "false",
  }),
  sharp,
  plugins: [
    vercelBlobStorage({
      enabled: Boolean(blobToken),
      collections: {
        media: {
          disablePayloadAccessControl: true,
        },
      },
      token: blobToken,
      addRandomSuffix: true,
      // Browser uploads straight to Blob. The token route stays same-origin,
      // so a file over Vercel's 4.5MB function limit can still be saved.
      clientUploads: true,
    }),
  ],
});

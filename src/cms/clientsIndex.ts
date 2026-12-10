import { cache } from "react";
import { cmsCache } from "@/cms/cache";
import { CMS_CACHE_TAGS } from "@/cms/revalidate";
import { getPayloadClient } from "@/cms/getPayload";
import {
  preloadClientCardData,
  resolveClientCardMedia,
  type ClientRelationInput,
} from "@/cms/clientCardMedia";
import { clientCards, clientsHeading } from "@/data/clientsIndexPage";

export type ClientsIndexContent = {
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImage?: unknown;
  noIndex?: boolean | null;
  breadcrumbCurrent: string;
  heading: string;
  cards: {
    id: string;
    name: string;
    service: string;
    image: string;
    href: string;
  }[];
};

function text(value: string | null | undefined, fallback: string) {
  const trimmed = value?.trim();
  return trimmed || fallback;
}

const GENERIC_CLIENT_IMAGE = "/assets/images/client-hub/case-study-hero.jpg";

const fallback: ClientsIndexContent = {
  breadcrumbCurrent: "Clients",
  heading: clientsHeading,
  cards: clientCards.map((card) => ({ ...card })),
};

const fetchClientsIndex = cmsCache(
  async (): Promise<ClientsIndexContent> => {
    const payload = await getPayloadClient();
    if (!payload) return fallback;

    try {
      const doc = (await payload.findGlobal({
        slug: "clients-index" as "site-footer",
        depth: 1,
      })) as unknown as {
        metaTitle?: string | null;
        metaDescription?: string | null;
        ogImage?: unknown;
        noIndex?: boolean | null;
        breadcrumbCurrent?: string | null;
        heading?: string | null;
        cards?: Array<{
          client?: ClientRelationInput;
          image?: unknown;
          name?: string | null;
          service?: string | null;
          href?: string | null;
          order?: number | string | null;
        } | null> | null;
      };

      const rawCards = doc.cards || [];
      const preloaded = await preloadClientCardData(payload, rawCards);

      const resolved = await Promise.all(
        rawCards.map(async (row, index) => {
          const linkedClient =
            row?.client && typeof row.client === "object" ? row.client : null;
          const name = row?.name?.trim() || linkedClient?.name?.trim() || "";
          if (!name) return null;

          const designed = fallback.cards[index];
          const designedImage =
            designed?.image && designed.name.toLowerCase() === name.toLowerCase()
              ? designed.image
              : null;

          const { image, href } = await resolveClientCardMedia({
            payload,
            client: row?.client,
            rowImage: row?.image,
            rowHref: row?.href,
            name,
            designedImage,
            defaultImage: GENERIC_CLIENT_IMAGE,
            preloaded,
          });

          const rawOrder = row?.order;
          const order =
            typeof rawOrder === "number" && !Number.isNaN(rawOrder)
              ? rawOrder
              : typeof rawOrder === "string" && /^\d+/.test(rawOrder)
                ? parseInt(rawOrder, 10)
                : index + 1;

          return {
            order,
            card: {
              id: `client-card-${index}`,
              name,
              service: row?.service?.trim() || designed?.service || "",
              image,
              href,
            },
          };
        }),
      );

      const cards = resolved
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
        .sort((a, b) => a.order - b.order)
        .map((item) => item.card);

      return {
        metaTitle: doc.metaTitle ? String(doc.metaTitle) : null,
        metaDescription: doc.metaDescription ? String(doc.metaDescription) : null,
        ogImage: doc.ogImage ?? null,
        noIndex: Boolean(doc.noIndex),
        breadcrumbCurrent: text(doc.breadcrumbCurrent, fallback.breadcrumbCurrent),
        heading: text(doc.heading, fallback.heading),
        cards: cards.length ? cards : fallback.cards,
      };
    } catch (error) {
      console.warn("[cms] clients page fallback", error);
      return fallback;
    }
  },
  ["clients-index"],
  [CMS_CACHE_TAGS.clients],
);

export const getClientsIndex = cache(async () => fetchClientsIndex());

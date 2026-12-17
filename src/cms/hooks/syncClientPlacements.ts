import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeDeleteHook,
  Where,
} from "payload";
import { caseStudies as placeholderCaseStudies } from "../../data/caseStudies";

type PlacementReq = Parameters<CollectionAfterChangeHook>[0]["req"];

async function deleteFeaturedProjectsForClient(req: PlacementReq, clientId: number) {
  const existingFP = await req.payload.find({
    collection: "featured-projects",
    where: { client: { equals: clientId } },
    limit: 100,
    depth: 0,
    req,
  });
  for (const row of existingFP.docs) {
    await req.payload.delete({
      collection: "featured-projects",
      id: row.id,
      context: { skipSync: true, skipRevalidation: true },
      req,
    });
  }
}

function isCloudphysPlaceholder(row: { name?: unknown; description?: unknown }) {
  const placeholder = placeholderCaseStudies[0];
  return (
    String(row.name) === placeholder.name &&
    String(row.description) === placeholder.description
  );
}

async function deletePlaceholderHomepageCaseStudies(
  req: PlacementReq,
  keepId: number | string,
) {
  const existing = await req.payload.find({
    collection: "homepage-case-studies",
    limit: 100,
    depth: 0,
    req,
  });
  if (!existing.docs.some((row) => !isCloudphysPlaceholder(row))) return;

  for (const row of existing.docs) {
    if (!isCloudphysPlaceholder(row)) continue;
    if (String(row.id) === String(keepId)) continue;
    await req.payload.delete({
      collection: "homepage-case-studies",
      id: row.id,
      context: { skipSync: true, skipRevalidation: true },
      req,
    });
  }
}

async function deletePortfolioItemsForClient(req: PlacementReq, clientId: number) {
  const existingPI = await req.payload.find({
    collection: "portfolio-items",
    where: { client: { equals: clientId } },
    limit: 100,
    depth: 0,
    req,
  });
  for (const row of existingPI.docs) {
    await req.payload.delete({
      collection: "portfolio-items",
      id: row.id,
      context: { skipSync: true, skipRevalidation: true },
      req,
    });
  }
}

function extractId(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  if (typeof value === "object") {
    if ("id" in value && (value as { id: unknown }).id != null) {
      return extractId((value as { id: unknown }).id);
    }
    if ("image" in value && (value as { image: unknown }).image != null) {
      return extractId((value as { image: unknown }).image);
    }
  }
  return null;
}

function parseOrder(value: unknown, defaultVal = 0): number {
  if (typeof value === "number" && !isNaN(value)) return value;
  if (typeof value === "string") {
    const cleaned = value.trim().replace(/[^0-9-]/g, "");
    const parsed = parseInt(cleaned, 10);
    return Number.isFinite(parsed) ? parsed : defaultVal;
  }
  return defaultVal;
}

function isExplicitlyOff(section: unknown): boolean {
  return (
    section != null &&
    typeof section === "object" &&
    (section as { enabled?: unknown }).enabled === false
  );
}

async function deletePainPointsForClient(req: PlacementReq, clientId: number) {
  const existing = await req.payload.find({
    collection: "pain-points",
    where: { client: { equals: clientId } },
    limit: 100,
    depth: 0,
    req,
  });
  for (const row of existing.docs) {
    await req.payload.delete({
      collection: "pain-points",
      id: row.id,
      context: { skipSync: true, skipRevalidation: true },
      req,
    });
  }
}

async function caseStudyIdsForClient(req: PlacementReq, clientId: number): Promise<number[]> {
  const studies = await req.payload.find({
    collection: "case-studies",
    where: { client: { equals: clientId } },
    limit: 100,
    depth: 0,
    req,
  });
  return studies.docs
    .map((row) => extractId(row.id))
    .filter((id): id is number => id != null);
}

/**
 * Homepage rows for this client, plus rows with no client that point at this
 * client's case study. Rows owned by a different client are left in place.
 */
async function deleteHomepageCaseStudiesForClient(req: PlacementReq, clientId: number) {
  const studyIds = await caseStudyIdsForClient(req, clientId);
  const or: Where[] = [{ client: { equals: clientId } }];
  if (studyIds.length) {
    or.push({ caseStudy: { in: studyIds } });
  }
  const existing = await req.payload.find({
    collection: "homepage-case-studies",
    where: { or },
    limit: 100,
    depth: 0,
    req,
  });
  for (const row of existing.docs) {
    const owner = extractId((row as { client?: unknown }).client);
    if (owner != null && owner !== clientId) continue;
    await req.payload.delete({
      collection: "homepage-case-studies",
      id: row.id,
      context: { skipSync: true, skipRevalidation: true },
      req,
    });
  }
}

function globalRowMatchesClient(
  row: Record<string, unknown>,
  clientId: number,
  clientName: string,
  clientPath: string,
): boolean {
  const rowClient = extractId(row.client);
  const rowHref = String(row.href || "");
  const rowName = String(row.name || "").toLowerCase();
  return (
    (rowClient != null && rowClient === clientId) ||
    (Boolean(clientPath) && rowHref === clientPath) ||
    (Boolean(clientName) && rowName === clientName.toLowerCase())
  );
}

async function removeClientFromGlobalList(
  req: PlacementReq,
  slug: "clients-index" | "work-page",
  field: "cards" | "projects",
  clientId: number,
  clientName: string,
  clientPath: string,
) {
  const globalDoc = (await req.payload.findGlobal({
    slug,
    depth: 0,
    req,
  })) as unknown as Record<string, unknown>;
  const current = Array.isArray(globalDoc?.[field])
    ? [...(globalDoc[field] as Array<Record<string, unknown>>)]
    : [];
  const filtered = current.filter(
    (row) => !globalRowMatchesClient(row, clientId, clientName, clientPath),
  );
  if (filtered.length !== current.length) {
    await req.payload.updateGlobal({
      slug,
      data: { [field]: filtered },
      context: { skipSync: true, skipRevalidation: true },
      req,
    });
  }
}

type PlacementFlags = {
  featuredProject?: unknown;
  portfolioItem?: unknown;
  painPoint?: unknown;
  homepageCaseStudy?: unknown;
  clientsPage?: unknown;
  workPage?: unknown;
};

/**
 * Drops section rows only where the checkbox was saved as off.
 * Undefined is ignored so an unrelated save cannot clear a section that was
 * never explicitly turned off.
 */
async function removeExplicitlyDisabledPlacements(
  req: PlacementReq,
  args: {
    clientId: number;
    clientName: string;
    clientPath: string;
    placements: PlacementFlags;
  },
) {
  const { clientId, clientName, clientPath, placements } = args;

  if (isExplicitlyOff(placements.featuredProject)) {
    try {
      await deleteFeaturedProjectsForClient(req, clientId);
    } catch (err) {
      req.payload.logger.error({
        err,
        msg: `Could not remove Featured Project for client ${clientId}`,
      });
    }
  }

  if (isExplicitlyOff(placements.portfolioItem)) {
    try {
      await deletePortfolioItemsForClient(req, clientId);
    } catch (err) {
      req.payload.logger.error({
        err,
        msg: `Could not remove Portfolio Item for client ${clientId}`,
      });
    }
  }

  if (isExplicitlyOff(placements.painPoint)) {
    try {
      await deletePainPointsForClient(req, clientId);
    } catch (err) {
      req.payload.logger.error({
        err,
        msg: `Could not remove Pain Point for client ${clientId}`,
      });
    }
  }

  if (isExplicitlyOff(placements.homepageCaseStudy)) {
    try {
      await deleteHomepageCaseStudiesForClient(req, clientId);
    } catch (err) {
      req.payload.logger.error({
        err,
        msg: `Could not remove Homepage Case Study for client ${clientId}`,
      });
    }
  }

  if (isExplicitlyOff(placements.clientsPage)) {
    try {
      await removeClientFromGlobalList(
        req,
        "clients-index",
        "cards",
        clientId,
        clientName,
        clientPath,
      );
    } catch (err) {
      req.payload.logger.error({
        err,
        msg: `Could not remove client ${clientId} from the Clients directory`,
      });
    }
  }

  if (isExplicitlyOff(placements.workPage)) {
    try {
      await removeClientFromGlobalList(
        req,
        "work-page",
        "projects",
        clientId,
        clientName,
        clientPath,
      );
    } catch (err) {
      req.payload.logger.error({
        err,
        msg: `Could not remove client ${clientId} from the Work portfolio`,
      });
    }
  }
}

/**
 * Triggered after a Client document changes.
 * Syncs the configured placements to their respective collections & globals.
 */
export const syncClientPlacementsAfterChange: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  req,
  context,
}) => {
  if (context?.skipSync) return doc;

  const clientId = doc.id;
  if (clientId == null) return doc;

  const placements = doc.placements || {};
  const clientName = String(doc.name || "");
  const clientSlug = String(doc.slug || "");
  const clientPath = clientSlug ? `/clients/${clientSlug}` : "";
  const numericClientId = extractId(clientId);

  // Already-unchecked sections still have leftover rows. Remove those even when
  // this save did not change placements. Enabled sections are not touched here.
  if (numericClientId != null) {
    await removeExplicitlyDisabledPlacements(req, {
      clientId: numericClientId,
      clientName,
      clientPath,
      placements,
    });
  }

  // If this is an update and none of the fields affecting placements changed, skip completely.
  if (previousDoc) {
    const prevPlacements = previousDoc.placements || {};
    const prevName = String(previousDoc.name || "");
    const prevSlug = String(previousDoc.slug || "");
    const prevHeroImageId = extractId(previousDoc.hero?.image);
    const prevHeroHeading = String(previousDoc.hero?.heading || "").trim();
    const prevFeaturedStudy = extractId(previousDoc.featuredStudy);

    const currHeroImageId = extractId(doc.hero?.image);
    const currHeroHeading = String(doc.hero?.heading || "").trim();
    const currFeaturedStudy = extractId(doc.featuredStudy);

    const placementsEqual = JSON.stringify(placements) === JSON.stringify(prevPlacements);
    const identifiersEqual =
      clientName === prevName &&
      clientSlug === prevSlug &&
      currHeroImageId === prevHeroImageId &&
      currHeroHeading === prevHeroHeading &&
      currFeaturedStudy === prevFeaturedStudy;

    if (placementsEqual && identifiersEqual) {
      return doc;
    }
  }

  // Resolve hero image fallback from Client Hub or associated Case Study
  let defaultHeroImageId = extractId(doc.hero?.image);
  let defaultHeroHeading = String(doc.hero?.heading || "").trim();

  if (!defaultHeroImageId) {
    let studyDoc: Record<string, unknown> | null = null;
    const studyId = extractId(doc.featuredStudy);
    if (studyId) {
      try {
        studyDoc = (await req.payload.findByID({
          collection: "case-studies",
          id: studyId,
          depth: 0,
          req,
        })) as unknown as Record<string, unknown>;
      } catch {}
    }
    if (!studyDoc && clientId) {
      try {
        const found = await req.payload.find({
          collection: "case-studies",
          where: { client: { equals: clientId } },
          limit: 1,
          depth: 0,
          req,
        });
        studyDoc = (found.docs[0] as unknown as Record<string, unknown>) || null;
      } catch {}
    }
    if (studyDoc) {
      const studyHero = studyDoc.hero as {
        layout?: string;
        left?: unknown;
        right?: unknown;
        image?: unknown;
        heading?: string;
      } | undefined;
      const cLeft = extractId(studyHero?.left);
      const cRight = extractId(studyHero?.right);
      const cImg = extractId(studyHero?.image);
      defaultHeroImageId =
        studyHero?.layout === "split"
          ? cLeft || cRight || cImg
          : cImg || cLeft || cRight;
      if (!defaultHeroHeading) {
        defaultHeroHeading = String(studyHero?.heading || studyDoc.title || "").trim();
      }
    }
  }

  let fallbackMediaId: number | null | undefined;
  const getFallbackMediaId = async () => {
    if (fallbackMediaId !== undefined) return fallbackMediaId;
    try {
      const anyMedia = await req.payload.find({
        collection: "media",
        limit: 1,
        depth: 0,
        req,
      });
      fallbackMediaId = anyMedia.docs[0]?.id ?? null;
    } catch {
      fallbackMediaId = null;
    }
    return fallbackMediaId;
  };

  // Execute sync operations sequentially inside the same transaction
  // 1. Featured Projects Sync
  try {
    const fpConfig = placements.featuredProject;
    const existingFP = await req.payload.find({
      collection: "featured-projects",
      where: { client: { equals: clientId } },
      limit: 100,
      depth: 0,
      req,
    });
    const fpDoc = existingFP.docs[0];
    const extraFP = existingFP.docs.slice(1);

    if (fpConfig?.enabled) {
      const description =
        String(fpConfig.description || "").trim() || defaultHeroHeading;
      if (description) {
        const imgId = extractId(fpConfig.image) || defaultHeroImageId || (await getFallbackMediaId());

        const data: Record<string, unknown> = {
          name: clientName,
          description,
          metric: fpConfig.metric?.trim() || "",
          metricLabel: fpConfig.metricLabel?.trim() || "",
          alt: fpConfig.alt || `${clientName} preview`,
          order: parseOrder(fpConfig.order, 0),
          client: clientId,
        };
        if (imgId != null) {
          data.image = imgId;
        }

        if (fpDoc) {
          await req.payload.update({
            collection: "featured-projects",
            id: fpDoc.id,
            data: data as never,
            context: { skipSync: true, skipRevalidation: true },
            req,
          });
        } else {
          await req.payload.create({
            collection: "featured-projects",
            data: data as never,
            context: { skipSync: true, skipRevalidation: true },
            req,
          });
        }

        for (const extra of extraFP) {
          await req.payload.delete({
            collection: "featured-projects",
            id: extra.id,
            context: { skipSync: true, skipRevalidation: true },
            req,
          });
        }
      }
    } else if (existingFP.docs.length) {
      await deleteFeaturedProjectsForClient(req, clientId);
    }
  } catch (err) {
    req.payload.logger.error({
      err,
      msg: `Could not sync Featured Project for client ${clientId}`,
    });
  }

  // 2. Portfolio Items Sync
  try {
    const piConfig = placements.portfolioItem;
    const existingPI = await req.payload.find({
      collection: "portfolio-items",
      where: { client: { equals: clientId } },
      limit: 100,
      depth: 0,
      req,
    });
    const piDoc = existingPI.docs[0];
    const extraPI = existingPI.docs.slice(1);

    if (piConfig?.enabled) {
      const imgId = extractId(piConfig.image) || defaultHeroImageId || (await getFallbackMediaId());

      const data: Record<string, unknown> = {
        name: clientName,
        category: piConfig.category || "Brand & Web",
        alt: piConfig.alt || `${clientName} portfolio visual`,
        order: parseOrder(piConfig.order, 0),
        client: clientId,
      };
      if (imgId != null) {
        data.image = imgId;
      }

      if (piDoc) {
        await req.payload.update({
          collection: "portfolio-items",
          id: piDoc.id,
          data: data as never,
          context: { skipSync: true, skipRevalidation: true },
          req,
        });
      } else {
        await req.payload.create({
          collection: "portfolio-items",
          data: data as never,
          context: { skipSync: true, skipRevalidation: true },
          req,
        });
      }

      for (const extra of extraPI) {
        await req.payload.delete({
          collection: "portfolio-items",
          id: extra.id,
          context: { skipSync: true, skipRevalidation: true },
          req,
        });
      }
    } else if (existingPI.docs.length) {
      await deletePortfolioItemsForClient(req, clientId);
    }
  } catch (err) {
    req.payload.logger.error({
      err,
      msg: `Could not sync Portfolio Item for client ${clientId}`,
    });
  }

  // 3. Pain Points Sync
  try {
    const ppConfig = placements.painPoint;
    const existingPP = await req.payload.find({
      collection: "pain-points",
      where: { client: { equals: clientId } },
      limit: 1,
      depth: 0,
      req,
    });
    const ppDoc = existingPP.docs[0];

    if (ppConfig?.enabled) {
      const data = {
        tag: ppConfig.tag || clientName,
        quote: ppConfig.quote || defaultHeroHeading || `${clientName} challenge`,
        resolution: ppConfig.resolution || "Complete brand & digital system built by Design Asylum.",
        order: parseOrder(ppConfig.order, 0),
        client: clientId,
      };

      if (ppDoc) {
        await req.payload.update({
          collection: "pain-points",
          id: ppDoc.id,
          data,
          context: { skipSync: true, skipRevalidation: true },
          req,
        });
      } else {
        await req.payload.create({
          collection: "pain-points",
          data: data as never,
          context: { skipSync: true, skipRevalidation: true },
          req,
        });
      }
    } else if (isExplicitlyOff(ppConfig) && numericClientId != null) {
      await deletePainPointsForClient(req, numericClientId);
    }
  } catch (err) {
    req.payload.logger.error({
      err,
      msg: `Could not sync Pain Point for client ${clientId}`,
    });
  }

  // 4. Homepage Case Studies Sync (Diverse)
  try {
    const hcsConfig = placements.homepageCaseStudy;
    const targetStudyId =
      extractId(hcsConfig?.caseStudy) || extractId(doc.featuredStudy);

    const existingHCS = await req.payload.find({
      collection: "homepage-case-studies",
      where: { client: { equals: clientId } },
      limit: 1,
      depth: 0,
      req,
    });
    const hcsDoc = existingHCS.docs[0];

    if (hcsConfig?.enabled) {
      const data: Record<string, unknown> = {
        number: hcsConfig.number || "01",
        name: clientName,
        description: hcsConfig.description || defaultHeroHeading || "",
        tags: Array.isArray(hcsConfig.tags) ? hcsConfig.tags : [],
        order: parseOrder(hcsConfig.order, 0),
        client: clientId,
      };
      if (targetStudyId) {
        data.caseStudy = targetStudyId;
      }

      const saved = hcsDoc
        ? await req.payload.update({
            collection: "homepage-case-studies",
            id: hcsDoc.id,
            data: data as never,
            context: { skipSync: true, skipRevalidation: true },
            req,
          })
        : await req.payload.create({
            collection: "homepage-case-studies",
            data: data as never,
            context: { skipSync: true, skipRevalidation: true },
            req,
          });

      await deletePlaceholderHomepageCaseStudies(req, saved.id);
    } else if (isExplicitlyOff(hcsConfig) && numericClientId != null) {
      await deleteHomepageCaseStudiesForClient(req, numericClientId);
    }
  } catch (err) {
    req.payload.logger.error({
      err,
      msg: `Could not sync Homepage Case Study for client ${clientId}`,
    });
  }

  // 5. Clients Page Global Sync (/clients)
  try {
    const cpConfig = placements.clientsPage;
    const globalClients = (await req.payload.findGlobal({
      slug: "clients-index",
      depth: 0,
      req,
    })) as { cards?: Array<Record<string, unknown>> };

    let currentCards = Array.isArray(globalClients?.cards)
      ? [...globalClients.cards]
      : [];

    const isMatch = (card: Record<string, unknown>) => {
      const cardClient = extractId(card.client);
      const cardHref = String(card.href || "");
      const cardName = String(card.name || "").toLowerCase();
      return (
        (cardClient != null && cardClient === clientId) ||
        (clientPath && cardHref === clientPath) ||
        (clientName && cardName === clientName.toLowerCase())
      );
    };

    if (cpConfig?.enabled) {
      const cardImageId = extractId(cpConfig.image) || defaultHeroImageId;
      const cardOrder = parseOrder(cpConfig.order, 0);
      const cardData = {
        client: clientId,
        name: clientName,
        service: cpConfig.service || defaultHeroHeading || "",
        image: cardImageId || null,
        order: cardOrder,
      };

      const matchIndex = currentCards.findIndex(isMatch);
      if (matchIndex >= 0) {
        currentCards[matchIndex] = {
          ...currentCards[matchIndex],
          ...cardData,
        };
      } else {
        currentCards.push(cardData);
      }

      currentCards = currentCards.map((card, idx) => ({
        ...card,
        order:
          typeof card.order === "number" && card.order !== 0
            ? card.order
            : card.order === 0
              ? 0
              : idx + 1,
      }));

      currentCards.sort((a, b) => parseOrder(a.order) - parseOrder(b.order));

      const cardsChanged = JSON.stringify(currentCards) !== JSON.stringify(globalClients?.cards || []);
      if (cardsChanged) {
        await req.payload.updateGlobal({
          slug: "clients-index",
          data: { cards: currentCards },
          context: { skipSync: true, skipRevalidation: true },
          req,
        });
      }
    } else {
      const filtered = currentCards.filter((card) => !isMatch(card));
      if (filtered.length !== currentCards.length) {
        await req.payload.updateGlobal({
          slug: "clients-index",
          data: { cards: filtered },
          context: { skipSync: true, skipRevalidation: true },
          req,
        });
      }
    }
  } catch (err) {
    req.payload.logger.error({
      err,
      msg: `Could not sync Clients Page global for client ${clientId}`,
    });
  }

  // 6. Work Page Global Sync (/work)
  try {
    const wpConfig = placements.workPage;
    const globalWork = (await req.payload.findGlobal({
      slug: "work-page",
      depth: 0,
      req,
    })) as { projects?: Array<Record<string, unknown>> };

    let currentProjects = Array.isArray(globalWork?.projects)
      ? [...globalWork.projects]
      : [];

    const isMatch = (proj: Record<string, unknown>) => {
      const projClient = extractId(proj.client);
      const projHref = String(proj.href || "");
      const projName = String(proj.name || "").toLowerCase();
      return (
        (projClient != null && projClient === clientId) ||
        (clientPath && projHref === clientPath) ||
        (clientName && projName === clientName.toLowerCase())
      );
    };

    if (wpConfig?.enabled) {
      const projectImageId = extractId(wpConfig.image) || defaultHeroImageId;
      const projectOrder = parseOrder(wpConfig.order, 0);
      const projectData = {
        client: clientId,
        name: clientName,
        service: wpConfig.service || defaultHeroHeading || "",
        category: wpConfig.category || "technology",
        image: projectImageId || null,
        order: projectOrder,
      };

      const matchIndex = currentProjects.findIndex(isMatch);
      if (matchIndex >= 0) {
        currentProjects[matchIndex] = {
          ...currentProjects[matchIndex],
          ...projectData,
        };
      } else {
        currentProjects.push(projectData);
      }

      currentProjects = currentProjects.map((proj, idx) => ({
        ...proj,
        order:
          typeof proj.order === "number" && proj.order !== 0
            ? proj.order
            : proj.order === 0
              ? 0
              : idx + 1,
      }));

      currentProjects.sort((a, b) => parseOrder(a.order) - parseOrder(b.order));

      const projectsChanged = JSON.stringify(currentProjects) !== JSON.stringify(globalWork?.projects || []);
      if (projectsChanged) {
        await req.payload.updateGlobal({
          slug: "work-page",
          data: { projects: currentProjects },
          context: { skipSync: true, skipRevalidation: true },
          req,
        });
      }
    } else {
      const filtered = currentProjects.filter((proj) => !isMatch(proj));
      if (filtered.length !== currentProjects.length) {
        await req.payload.updateGlobal({
          slug: "work-page",
          data: { projects: filtered },
          context: { skipSync: true, skipRevalidation: true },
          req,
        });
      }
    }
  } catch (err) {
    req.payload.logger.error({
      err,
      msg: `Could not sync Work Page global for client ${clientId}`,
    });
  }

  return doc;
};

/**
 * Removes homepage featured and portfolio rows while the client id still matches.
 * afterDelete is too late: Postgres has already cleared the relationship.
 */
export const syncClientPlacementsBeforeDelete: CollectionBeforeDeleteHook = async ({
  id,
  req,
}) => {
  const clientId = extractId(id);
  if (!clientId) return;
  try {
    await deleteFeaturedProjectsForClient(req, clientId);
  } catch (err) {
    req.payload.logger.error({
      err,
      msg: `Could not remove Featured Projects before deleting client ${clientId}`,
    });
  }
  try {
    await deletePortfolioItemsForClient(req, clientId);
  } catch (err) {
    req.payload.logger.error({
      err,
      msg: `Could not remove Portfolio Items before deleting client ${clientId}`,
    });
  }
};

/**
 * Triggered after a Client document is deleted.
 * Cleans up secondary placements and removes the client from globals.
 */
export const syncClientPlacementsAfterDelete: CollectionAfterDeleteHook = async ({
  id,
  req,
}) => {
  const clientId = extractId(id);
  if (!clientId) return;

  // 1. Delete associated Featured Projects (also runs in beforeDelete, while the client id still matches)
  try {
    await deleteFeaturedProjectsForClient(req, clientId);
  } catch {}

  // 2. Delete associated Portfolio Items (also runs in beforeDelete, while the client id still matches)
  try {
    await deletePortfolioItemsForClient(req, clientId);
  } catch {}

  // 3. Delete associated Pain Point
  try {
    const existingPP = await req.payload.find({
      collection: "pain-points",
      where: { client: { equals: clientId } },
      limit: 10,
      depth: 0,
    });
    for (const doc of existingPP.docs) {
      await req.payload.delete({
        collection: "pain-points",
        id: doc.id,
        context: { skipSync: true, skipRevalidation: true },
      });
    }
  } catch {}

  // 4. Delete associated Homepage Case Study
  try {
    const existingHCS = await req.payload.find({
      collection: "homepage-case-studies",
      where: { client: { equals: clientId } },
      limit: 10,
      depth: 0,
    });
    for (const doc of existingHCS.docs) {
      await req.payload.delete({
        collection: "homepage-case-studies",
        id: doc.id,
        context: { skipSync: true, skipRevalidation: true },
      });
    }
  } catch {}

  // 5. Remove from Clients Page global
  try {
    const globalClients = (await req.payload.findGlobal({
      slug: "clients-index",
      depth: 0,
      req,
    })) as { cards?: Array<Record<string, unknown>> };
    const currentCards = Array.isArray(globalClients?.cards) ? globalClients.cards : [];
    const filtered = currentCards.filter((card) => extractId(card.client) !== clientId);
    if (filtered.length !== currentCards.length) {
      await req.payload.updateGlobal({
        slug: "clients-index",
        data: { cards: filtered },
        context: { skipSync: true, skipRevalidation: true },
        req,
      });
    }
  } catch {}

  // 6. Remove from Work Page global
  try {
    const globalWork = (await req.payload.findGlobal({
      slug: "work-page",
      depth: 0,
      req,
    })) as { projects?: Array<Record<string, unknown>> };
    const currentProjects = Array.isArray(globalWork?.projects) ? globalWork.projects : [];
    const filtered = currentProjects.filter((proj) => extractId(proj.client) !== clientId);
    if (filtered.length !== currentProjects.length) {
      await req.payload.updateGlobal({
        slug: "work-page",
        data: { projects: filtered },
        context: { skipSync: true, skipRevalidation: true },
        req,
      });
    }
  } catch {}
};


/**
 * Reverse sync: Updates the parent Client record when Featured Projects is changed.
 */
export const syncFeaturedProjectToClient: CollectionAfterChangeHook = async ({
  doc,
  req,
  context,
}) => {
  if (context?.skipSync) return doc;
  const clientId = extractId(doc.client);
  if (!clientId) return doc;

  try {
    const client = await req.payload.findByID({
      collection: "clients",
      id: clientId,
      depth: 0,
      req,
    });
    if (!client) return doc;

    const placements = (client.placements as Record<string, unknown>) || {};
    await req.payload.update({
      collection: "clients",
      id: clientId,
      data: {
        placements: {
          ...placements,
          featuredProject: {
            enabled: true,
            metric: doc.metric || "",
            metricLabel: doc.metricLabel || "",
            description: doc.description || "",
            image: extractId(doc.image),
            alt: doc.alt || "",
            order: typeof doc.order === "number" ? doc.order : 0,
          },
        },
      } as never,
      context: { skipSync: true, skipRevalidation: true },
      req,
    });
  } catch (err) {
    req.payload.logger.error({
      err,
      msg: `Reverse sync failed from Featured Project ${doc.id} to client ${clientId}`,
    });
  }
  return doc;
};

export const syncFeaturedProjectDeleteToClient: CollectionAfterDeleteHook = async ({
  doc,
  req,
  context,
}) => {
  if (context?.skipSync) return doc;
  const clientId = extractId(doc?.client);
  if (!clientId) return doc;

  try {
    const client = await req.payload.findByID({
      collection: "clients",
      id: clientId,
      depth: 0,
      req,
    });
    if (!client) return doc;

    const placements = (client.placements as Record<string, unknown>) || {};
    const existingFP = (placements.featuredProject as Record<string, unknown>) || {};
    await req.payload.update({
      collection: "clients",
      id: clientId,
      data: {
        placements: {
          ...placements,
          featuredProject: {
            ...existingFP,
            enabled: false,
          },
        },
      },
      context: { skipSync: true, skipRevalidation: true },
      req,
    });
  } catch (err) {
    req.payload.logger.error({
      err,
      msg: `Reverse delete sync failed from Featured Project ${doc?.id} to client ${clientId}`,
    });
  }
  return doc;
};

/**
 * Reverse sync: Updates the parent Client record when Portfolio Item is changed.
 */
export const syncPortfolioItemToClient: CollectionAfterChangeHook = async ({
  doc,
  req,
  context,
}) => {
  if (context?.skipSync) return doc;
  const clientId = extractId(doc.client);
  if (!clientId) return doc;

  try {
    const client = await req.payload.findByID({
      collection: "clients",
      id: clientId,
      depth: 0,
      req,
    });
    if (!client) return doc;

    const placements = (client.placements as Record<string, unknown>) || {};
    await req.payload.update({
      collection: "clients",
      id: clientId,
      data: {
        placements: {
          ...placements,
          portfolioItem: {
            enabled: true,
            category: doc.category || "",
            image: extractId(doc.image),
            alt: doc.alt || "",
            order: typeof doc.order === "number" ? doc.order : 0,
          },
        },
      } as never,
      context: { skipSync: true, skipRevalidation: true },
      req,
    });
  } catch (err) {
    req.payload.logger.error({
      err,
      msg: `Reverse sync failed from Portfolio Item ${doc.id} to client ${clientId}`,
    });
  }
  return doc;
};

export const syncPortfolioItemDeleteToClient: CollectionAfterDeleteHook = async ({
  doc,
  req,
  context,
}) => {
  if (context?.skipSync) return doc;
  const clientId = extractId(doc?.client);
  if (!clientId) return doc;

  try {
    const client = await req.payload.findByID({
      collection: "clients",
      id: clientId,
      depth: 0,
      req,
    });
    if (!client) return doc;

    const placements = (client.placements as Record<string, unknown>) || {};
    const existingPI = (placements.portfolioItem as Record<string, unknown>) || {};
    await req.payload.update({
      collection: "clients",
      id: clientId,
      data: {
        placements: {
          ...placements,
          portfolioItem: {
            ...existingPI,
            enabled: false,
          },
        },
      },
      context: { skipSync: true, skipRevalidation: true },
      req,
    });
  } catch (err) {
    req.payload.logger.error({
      err,
      msg: `Reverse delete sync failed from Portfolio Item ${doc?.id} to client ${clientId}`,
    });
  }
  return doc;
};

/**
 * Reverse sync: Updates the parent Client record when Pain Point is changed.
 */
export const syncPainPointToClient: CollectionAfterChangeHook = async ({
  doc,
  req,
  context,
}) => {
  if (context?.skipSync) return doc;
  const clientId = extractId(doc.client);
  if (!clientId) return doc;

  try {
    const client = await req.payload.findByID({
      collection: "clients",
      id: clientId,
      depth: 0,
      req,
    });
    if (!client) return doc;

    const placements = (client.placements as Record<string, unknown>) || {};
    await req.payload.update({
      collection: "clients",
      id: clientId,
      data: {
        placements: {
          ...placements,
          painPoint: {
            enabled: true,
            tag: doc.tag || "",
            quote: doc.quote || "",
            resolution: doc.resolution || "",
            order: typeof doc.order === "number" ? doc.order : 0,
          },
        },
      },
      context: { skipSync: true, skipRevalidation: true },
      req,
    });
  } catch (err) {
    req.payload.logger.error({
      err,
      msg: `Reverse sync failed from Pain Point ${doc.id} to client ${clientId}`,
    });
  }
  return doc;
};

export const syncPainPointDeleteToClient: CollectionAfterDeleteHook = async ({
  doc,
  req,
  context,
}) => {
  if (context?.skipSync) return doc;
  const clientId = extractId(doc?.client);
  if (!clientId) return doc;

  try {
    const client = await req.payload.findByID({
      collection: "clients",
      id: clientId,
      depth: 0,
      req,
    });
    if (!client) return doc;

    const placements = (client.placements as Record<string, unknown>) || {};
    const existingPP = (placements.painPoint as Record<string, unknown>) || {};
    await req.payload.update({
      collection: "clients",
      id: clientId,
      data: {
        placements: {
          ...placements,
          painPoint: {
            ...existingPP,
            enabled: false,
          },
        },
      },
      context: { skipSync: true, skipRevalidation: true },
      req,
    });
  } catch (err) {
    req.payload.logger.error({
      err,
      msg: `Reverse delete sync failed from Pain Point ${doc?.id} to client ${clientId}`,
    });
  }
  return doc;
};

/**
 * Reverse sync: Updates the parent Client record when Homepage Case Study is changed.
 */
export const syncHomepageCaseStudyToClient: CollectionAfterChangeHook = async ({
  doc,
  req,
  context,
}) => {
  if (context?.skipSync) return doc;
  const studyId = extractId(doc.caseStudy);
  let clientId = extractId(doc.client);

  if (!clientId && studyId) {
    try {
      const study = await req.payload.findByID({
        collection: "case-studies",
        id: studyId,
        depth: 0,
        req,
      });
      clientId = extractId(study?.client);
    } catch {}
  }
  if (!clientId) return doc;

  try {
    const client = await req.payload.findByID({
      collection: "clients",
      id: clientId,
      depth: 0,
      req,
    });
    if (!client) return doc;

    const placements = (client.placements as Record<string, unknown>) || {};
    await req.payload.update({
      collection: "clients",
      id: clientId,
      data: {
        placements: {
          ...placements,
          homepageCaseStudy: {
            enabled: true,
            caseStudy: studyId || null,
            number: doc.number || "",
            description: doc.description || "",
            tags: doc.tags || [],
            order: parseOrder(doc.order, 0),
          },
        },
      } as never,
      context: { skipSync: true, skipRevalidation: true },
      req,
    });
  } catch (err) {
    req.payload.logger.error({
      err,
      msg: `Reverse sync failed from Homepage Case Study ${doc.id} to client`,
    });
  }
  return doc;
};

export const syncHomepageCaseStudyDeleteToClient: CollectionAfterDeleteHook = async ({
  doc,
  req,
  context,
}) => {
  if (context?.skipSync) return doc;
  const studyId = extractId(doc?.caseStudy);
  let clientId = extractId(doc?.client);

  if (!clientId && studyId) {
    try {
      const study = await req.payload.findByID({
        collection: "case-studies",
        id: studyId,
        depth: 0,
        req,
      });
      clientId = extractId(study?.client);
    } catch {}
  }
  if (!clientId) return doc;

  try {
    const client = await req.payload.findByID({
      collection: "clients",
      id: clientId,
      depth: 0,
      req,
    });
    if (!client) return doc;

    const placements = (client.placements as Record<string, unknown>) || {};
    const existingHCS =
      (placements.homepageCaseStudy as Record<string, unknown>) || {};
    await req.payload.update({
      collection: "clients",
      id: clientId,
      data: {
        placements: {
          ...placements,
          homepageCaseStudy: {
            ...existingHCS,
            enabled: false,
          },
        },
      },
      context: { skipSync: true, skipRevalidation: true },
      req,
    });
  } catch (err) {
    req.payload.logger.error({
      err,
      msg: `Reverse delete sync failed from Homepage Case Study ${doc?.id} to client`,
    });
  }
  return doc;
};

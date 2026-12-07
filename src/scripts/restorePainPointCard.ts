import "dotenv/config";
import { getPayload } from "payload";
import config from "@payload-config";
import { painPoints } from "../data/painPoints";

/**
 * One-time restore of the deleted third homepage pain-point card.
 * Inserts only when exactly two rows exist and both are the design placeholder.
 */
const placeholder = painPoints[0];

function clientId(value: unknown): number | string | null {
  if (typeof value === "number" || typeof value === "string") return value;
  if (value && typeof value === "object" && "id" in value) {
    const id = (value as { id?: number | string }).id;
    return id ?? null;
  }
  return null;
}

async function main() {
  const payload = await getPayload({ config });
  const existing = await payload.find({
    collection: "pain-points",
    limit: 100,
    depth: 0,
    sort: "order",
  });

  const docs = existing.docs;
  const matchesPlaceholder = docs.every(
    (doc) =>
      doc.tag === placeholder.tag &&
      doc.quote === placeholder.quote &&
      doc.resolution === placeholder.resolution,
  );

  if (docs.length !== 2 || !matchesPlaceholder) {
    console.log(
      `Skipped. Found ${docs.length} pain-point row(s); restore runs only for the two design placeholders.`,
    );
    return;
  }

  const ownerIds = docs.map((doc) => clientId(doc.client));
  const owner = ownerIds[0];
  if (typeof owner !== "number" || ownerIds.some((id) => id !== owner)) {
    console.log("Skipped. The two placeholder rows do not share one client.");
    return;
  }

  const nextOrder =
    Math.max(
      ...docs.map((doc) => (typeof doc.order === "number" ? doc.order : 0)),
    ) + 1;

  const created = await payload.create({
    collection: "pain-points",
    data: {
      tag: placeholder.tag,
      quote: placeholder.quote,
      resolution: placeholder.resolution,
      client: owner,
      order: nextOrder,
    },
  });

  console.log(`Restored pain-point card ${created.id} at order ${nextOrder}.`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

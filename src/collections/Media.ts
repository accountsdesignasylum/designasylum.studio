import type { CollectionAfterChangeHook, CollectionConfig } from "payload";

/** A generated preview name, such as `photo-400x230-abc.webp`. */
const GENERATED_SIZE_NAME = /-\d+x\d+-/;

function isGeneratedSizeName(filename: unknown): filename is string {
  if (typeof filename !== "string" || filename.length === 0) return false;
  const base = filename.split("/").pop() ?? filename;
  const dot = base.lastIndexOf(".");
  const stem = dot > 0 ? base.slice(0, dot) : base;
  return GENERATED_SIZE_NAME.test(stem);
}

type ThumbnailFile = {
  filename?: string | null;
  [key: string]: unknown;
};

type MediaDoc = {
  id?: number | string;
  filename?: string | null;
  sizes?: {
    thumbnail?: ThumbnailFile | null;
  } | null;
};

/**
 * Storage writes the preview's name onto the main filename. Put the original
 * name back and keep the preview name on the thumbnail, before that save lands.
 */
const keepOriginalFilename: CollectionAfterChangeHook = ({ doc, previousDoc, req, context }) => {
  if (context?.restoreMediaFilename) return doc;

  const current = doc as MediaDoc;
  const previousName = (previousDoc as MediaDoc | undefined)?.filename;
  const originalName =
    typeof previousName === "string" && !isGeneratedSizeName(previousName)
      ? previousName
      : typeof current.filename === "string" && !isGeneratedSizeName(current.filename)
        ? current.filename
        : undefined;
  if (!originalName || req.context?.mediaFilenameGuard) return doc;

  req.context = req.context ?? {};
  req.context.mediaFilenameGuard = true;
  const originalUpdate = req.payload.update.bind(req.payload);

  req.payload.update = (async (args: {
    collection?: string;
    data?: MediaDoc & Record<string, unknown>;
    context?: Record<string, unknown>;
  }) => {
    const data = args?.data;
    if (args?.collection === "media" && data && isGeneratedSizeName(data.filename)) {
      const generated = data.filename;
      data.filename = originalName;
      data.sizes = {
        ...(data.sizes ?? {}),
        thumbnail: {
          ...(data.sizes?.thumbnail ?? {}),
          filename: generated,
        },
      };
      args.context = { ...(args.context ?? {}), restoreMediaFilename: true };
    }
    return originalUpdate(args as never);
  }) as typeof req.payload.update;

  return doc;
};

export const Media: CollectionConfig = {
  slug: "media",
  access: {
    read: () => true,
  },
  admin: {
    useAsTitle: "filename",
    defaultColumns: ["filename", "alt", "updatedAt"],
  },
  upload: {
    mimeTypes: ["image/*", "video/mp4", "video/webm", "video/quicktime"],
    adminThumbnail: "thumbnail",
    imageSizes: [
      {
        name: "thumbnail",
        width: 400,
        withoutEnlargement: true,
        formatOptions: { format: "webp", options: { quality: 80 } },
      },
    ],
  },
  hooks: {
    afterChange: [keepOriginalFilename],
  },
  fields: [
    {
      name: "alt",
      type: "text",
    },
    {
      name: "sourcePath",
      type: "text",
      index: true,
      admin: {
        hidden: true,
        description: "Original public path used by seed, for idempotent upserts.",
      },
    },
  ],
};

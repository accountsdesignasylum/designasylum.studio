import type { GlobalConfig } from "payload";

/**
 * Homepage hero backgrounds. Empty fields keep the current composite banners.
 * Each file must already include the photograph, blue fade, and white bottom.
 */
export const HomepageHero: GlobalConfig = {
  slug: "homepage-hero",
  label: "Homepage hero",
  access: { read: () => true },
  fields: [
    {
      name: "desktopImage",
      label: "Desktop hero image",
      type: "upload",
      relationTo: "media",
      filterOptions: { mimeType: { contains: "image/" } },
      admin: {
        description:
          "Desktop homepage hero. Use 2940×2450 px, or 1470×1225 px. The file must already include the photograph, blue fade, and white bottom. Leave empty to keep the current desktop banner.",
      },
    },
    {
      name: "mobileImage",
      label: "Mobile hero image",
      type: "upload",
      relationTo: "media",
      filterOptions: { mimeType: { contains: "image/" } },
      admin: {
        description:
          "Mobile homepage hero. Use 780×1972 px, or 390×986 px. The file must already include the photograph, blue fade, and white bottom. Leave empty to keep the current mobile banner.",
      },
    },
    {
      name: "alt",
      type: "text",
      label: "Image alt text",
      admin: {
        description:
          "Short description for screen readers. Leave empty to use the media alt, or keep the hero decorative.",
      },
    },
  ],
};

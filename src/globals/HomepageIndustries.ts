import type { GlobalConfig } from "payload";

/** Left photo on the homepage industries list. Empty keeps the designed flower. */
export const HomepageIndustries: GlobalConfig = {
  slug: "homepage-industries",
  label: "Homepage industries photo",
  access: { read: () => true },
  fields: [
    {
      name: "image",
      label: "Photo",
      type: "upload",
      relationTo: "media",
      filterOptions: { mimeType: { contains: "image/" } },
      admin: {
        description:
          "Left photo in “Worked with companies from a stubbornly diverse set of industries”. Leave empty to keep the current flower.",
      },
    },
    {
      name: "alt",
      type: "text",
      label: "Image alt text",
      admin: {
        description:
          "Short description for screen readers. Leave empty to use the media alt, or the current flower description.",
      },
    },
  ],
};

import type { Field, GlobalConfig } from "payload";
import { seoTab } from "../fields/seoFields";

function memberFields(): Field[] {
  return [
    {
      name: "member",
      label: "Linked Team Member Profile",
      type: "relationship",
      relationTo: "team-members",
      admin: {
        description:
          "Select a profile created under Collections > Team Members. The card automatically uses their photo, name, role, and profile link.",
      },
    },
    {
      name: "customOverride",
      label: "Customize photo, name, or role for this card",
      type: "checkbox",
      defaultValue: false,
      admin: {
        condition: (_data, siblingData) => Boolean(siblingData?.member),
        description:
          "Check this only if you want to override the name, role, or photo from the linked profile.",
      },
    },
    {
      name: "image",
      label: "Photo",
      type: "upload",
      relationTo: "media",
      filterOptions: { mimeType: { contains: "image/" } },
      admin: {
        condition: (_data, siblingData) => !siblingData?.member || Boolean(siblingData?.customOverride),
        description: "Upload a photo for this card.",
      },
    },
    {
      name: "name",
      type: "text",
      admin: {
        condition: (_data, siblingData) => !siblingData?.member || Boolean(siblingData?.customOverride),
        description: "Full name for this card.",
      },
    },
    {
      name: "role",
      type: "text",
      admin: {
        condition: (_data, siblingData) => !siblingData?.member || Boolean(siblingData?.customOverride),
        description: "Role / title for this card.",
      },
    },
  ];
}

/**
 * The team page at /team.
 * Empty fields fall back to the designed page.
 * "This is who you’d be working with." and Book an intro stay in code.
 */
export const TeamPage: GlobalConfig = {
  slug: "team-page",
  label: "Team",
  access: { read: () => true },
  hooks: {
    beforeValidate: [
      async ({ data, req }) => {
        if (!data) return data;
        const autofillRows = async (rows: unknown) => {
          if (!Array.isArray(rows)) return;
          for (const row of rows) {
            if (!row || !row.member) continue;
            const rawId = typeof row.member === "object" ? row.member.id : row.member;
            const idNum = Number(rawId);
            if (isNaN(idNum)) continue;
            try {
              const member = await req.payload.findByID({
                collection: "team-members",
                id: idNum,
                depth: 0,
              });
              if (member) {
                if (!row.name || !row.customOverride) row.name = member.name;
                if (!row.role || !row.customOverride) row.role = member.role;
                const photoId =
                  typeof member.photoOne === "object" && member.photoOne
                    ? (member.photoOne as { id?: number }).id
                    : member.photoOne;
                if ((!row.image || !row.customOverride) && photoId) row.image = photoId;
              }
            } catch {
              // Ignore lookup errors
            }
          }
        };
        await autofillRows(data.leadership);
        await autofillRows(data.members);
        return data;
      },
    ],
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Hero",
          fields: [
            { name: "breadcrumbCurrent", label: "Breadcrumb", type: "text" },
            // Not shown any more: the page title is the Team tab's "Our Team".
            { name: "heading", type: "text", admin: { hidden: true } },
            { name: "intro", type: "textarea" },
          ],
        },
        {
          label: "Team",
          fields: [
            { name: "teamAccent", label: "Italic word", type: "text" },
            { name: "teamAfter", label: "Heading ending", type: "text" },
            {
              name: "members",
              label: "People",
              type: "array",
              admin: {
                description: "Everyone on the team page, in this order. Drag a row to move someone.",
              },
              fields: memberFields(),
            },
            // The old separate Leadership list. Kept so its saved rows still load:
            // anyone in it who is not in People yet is shown first on the page.
            { name: "leadershipHeading", type: "text", admin: { hidden: true } },
            {
              name: "leadership",
              type: "array",
              admin: { hidden: true },
              fields: memberFields(),
            },
          ],
        },
        seoTab,
      ],
    },
  ],
};

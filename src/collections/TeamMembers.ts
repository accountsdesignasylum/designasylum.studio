import type {
  CollectionBeforeValidateHook,
  CollectionConfig,
  Field,
} from "payload";
import { seoTab } from "../fields/seoFields";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/^\/+|\/+$/g, "")
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

const ensureSlug: CollectionBeforeValidateHook = ({ data }) => {
  if (!data) return data;
  const source = String(data.slug || data.name || "");
  if (source) data.slug = slugify(source);
  return data;
};

function photo(name: string, label: string, description: string): Field {
  return {
    name,
    label,
    type: "upload",
    relationTo: "media",
    filterOptions: { mimeType: { contains: "image/" } },
    admin: { description },
  };
}

function chips(name: string): Field {
  return {
    name,
    type: "array",
    fields: [
      photo("icon", "Icon", "Leave empty to keep the grey placeholder."),
      { name: "label", type: "text", required: true },
    ],
  };
}

export const TeamMembers: CollectionConfig = {
  slug: "team-members",
  labels: {
    singular: "Team Member",
    plural: "Team Members",
  },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "role", "slug"],
    description: "Full profile pages (/team/[slug]) for everyone at the studio.",
  },
  access: { read: () => true },
  defaultPopulate: {
    name: true,
    slug: true,
    role: true,
    photoOne: true,
    photoTwo: true,
    faceImage: true,
  },
  hooks: {
    beforeValidate: [ensureSlug],
  },
  fields: [
    {
      name: "name",
      label: "Full Name",
      type: "text",
      required: true,
    },
    {
      name: "slug",
      label: "URL Slug",
      type: "text",
      required: true,
      unique: true,
      admin: {
        description: "URL slug, e.g. 'tanmaya-rao' (accessible at /team/tanmaya-rao). Do not include slashes.",
      },
    },
    {
      name: "role",
      label: "Role / Title",
      type: "text",
      admin: {
        description: "e.g. 'Lead Brand Designer | Illustrator'",
      },
    },
    {
      type: "tabs",
      tabs: [
        {
          label: "Hero",
          fields: [
            { name: "breadcrumbCurrent", label: "Breadcrumb", type: "text" },
            photo(
              "faceImage",
              "Face photo",
              "Square close-up of the face, for the small round picture on case studies. Leave empty to use Photo 1.",
            ),
            photo("photoOne", "Photo 1", "Front card. Leave empty to keep the grey placeholder."),
            photo("photoTwo", "Photo 2", "Middle card. Leave empty to keep the grey placeholder."),
            photo("photoThree", "Photo 3", "Back card. Leave empty to keep the grey placeholder."),
            {
              name: "paragraphs",
              label: "Biography",
              type: "array",
              fields: [{ name: "text", type: "textarea", required: true }],
            },
          ],
        },
        {
          label: "Services",
          fields: [
            { name: "servicesBefore", label: "Heading", type: "text" },
            { name: "servicesAccent", label: "Italic word", type: "text" },
            { name: "servicesAfter", label: "Heading ending", type: "text" },
            chips("services"),
          ],
        },
        {
          label: "Clients",
          fields: [
            { name: "clientsBefore", label: "Heading", type: "text" },
            { name: "clientsAccent", label: "Italic word", type: "text" },
            { name: "clientsAfter", label: "Heading ending", type: "text" },
            {
              name: "logos",
              type: "array",
              fields: [
                photo("image", "Logo", "Leave the list empty to keep the temporary logos."),
              ],
            },
          ],
        },
        {
          label: "Projects",
          fields: [
            { name: "projectsBefore", label: "Heading", type: "text" },
            { name: "projectsAccent", label: "Italic word", type: "text" },
            { name: "projectsAfter", label: "Heading ending", type: "text" },
            {
              name: "caseStudies",
              label: "Case studies",
              type: "join",
              collection: "case-studies",
              on: "team",
              defaultLimit: 0,
              admin: {
                allowCreate: false,
                defaultColumns: ["adminTitle", "updatedAt"],
                description:
                  "These show on the profile automatically. To add or remove one, open the case study and edit its Project team tab.",
              },
            },
            {
              name: "projects",
              label: "Other projects",
              type: "array",
              admin: {
                description:
                  "Only for work that has no case study on the site. These show after the case studies above.",
              },
              fields: [
                photo("image", "Image", "Leave empty to keep the designed photo."),
                { name: "name", type: "text", required: true },
                { name: "body", type: "textarea" },
                {
                  name: "href",
                  label: "Website URL",
                  type: "text",
                  admin: { description: "Where View goes. Leave empty until that page exists." },
                },
              ],
            },
          ],
        },
        {
          label: "Blogs",
          fields: [
            { name: "blogsBefore", label: "Heading", type: "text" },
            { name: "blogsAccent", label: "Italic word", type: "text" },
            { name: "blogsAfter", label: "Heading ending", type: "text" },
            {
              name: "posts",
              type: "array",
              fields: [
                { name: "title", type: "text", required: true },
                {
                  name: "href",
                  label: "URL",
                  type: "text",
                  admin: { description: "Where the row goes. Leave empty until that page exists." },
                },
              ],
            },
          ],
        },
        {
          label: "Solutions",
          fields: [
            { name: "solutionsBefore", label: "Heading", type: "text" },
            { name: "solutionsAccent", label: "Italic word", type: "text" },
            { name: "solutionsAfter", label: "Heading ending", type: "text" },
            chips("solutions"),
          ],
        },
        {
          label: "Industries",
          fields: [
            { name: "industriesBefore", label: "Heading", type: "text" },
            { name: "industriesAccent", label: "Italic word", type: "text" },
            { name: "industriesAfter", label: "Heading ending", type: "text" },
            chips("industries"),
          ],
        },
        seoTab,
      ],
    },
  ],
};

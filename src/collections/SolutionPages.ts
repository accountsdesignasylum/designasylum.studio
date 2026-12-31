import type {
  ArrayField,
  CollectionBeforeValidateHook,
  CollectionConfig,
  Field,
} from "payload";
import { autofillBlueprintFields } from "../cms/sharedBlueprintAutofill";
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
  const source = String(data.slug || data.title || "");
  if (source) data.slug = slugify(source);
  return data;
};

function lines(name: string, label: string): ArrayField {
  return {
    name,
    label,
    type: "array",
    fields: [{ name: "text", type: "textarea", required: true }],
  };
}

const imageUpload: Field = {
  name: "image",
  type: "upload",
  relationTo: "media",
  filterOptions: { mimeType: { contains: "image/" } },
};

export const SolutionPages: CollectionConfig = {
  slug: "solution-pages",
  labels: {
    singular: "Solution Page",
    plural: "Solution Pages",
  },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "slug", "updatedAt"],
    // Solutions became Capabilities (Dec 2026) and nothing is served under
    // /solutions. The collection stays so the database tables are kept.
    hidden: true,
    description: "No longer shown on the site.",
  },
  access: { read: () => true },
  defaultPopulate: {
    title: true,
    slug: true,
  },
  hooks: {
    beforeValidate: [ensureSlug, autofillBlueprintFields],
  },
  fields: [
    {
      name: "title",
      label: "Solution Name",
      type: "text",
      required: true,
      admin: {
        description:
          "e.g. 'B2B Branding', 'Brand Strategy', 'Rebrand', 'Naming'. Used as default footer link label.",
      },
    },
    {
      name: "slug",
      label: "URL Slug",
      type: "text",
      required: true,
      unique: true,
      admin: {
        description:
          "URL slug, e.g. 'b2b-branding' (accessible at /solutions/b2b-branding).",
      },
    },
    {
      type: "tabs",
      tabs: [
        {
          label: "Hero",
          fields: [
            {
              name: "breadcrumbCurrent",
              label: "Breadcrumb",
              type: "text",
              admin: { description: "Leave empty to use the Solution Name." },
            },
            { name: "heroTitle", label: "Title", type: "text" },
            { name: "heroIntro", label: "Introduction", type: "textarea" },
            { ...imageUpload, name: "heroImage", label: "Hero image" },
          ],
        },
        {
          label: "Article",
          fields: [
            {
              name: "lead",
              type: "textarea",
              admin: { description: "The large paragraph above the first section." },
            },
            {
              name: "sections",
              type: "array",
              labels: { singular: "Section", plural: "Sections" },
              admin: {
                description:
                  "Each section becomes a heading, its body, and a table-of-contents item.",
              },
              fields: [
                {
                  name: "anchor",
                  type: "text",
                  required: true,
                  admin: { description: "Stable id, for example definitive-guide." },
                },
                { name: "tocLabel", label: "Table of contents label", type: "text", required: true },
                { name: "headingBefore", label: "Heading before the italic", type: "text" },
                { name: "headingAccent", label: "Italic heading", type: "text" },
                { name: "headingAfter", label: "Heading after the italic", type: "text" },
                lines("paragraphs", "Paragraphs"),
                {
                  name: "pointers",
                  type: "array",
                  fields: [
                    { name: "term", type: "text" },
                    { name: "text", type: "textarea", required: true },
                  ],
                },
                lines("closing", "Closing paragraphs"),
                { name: "highlightTitle", label: "Highlight title", type: "textarea" },
                { name: "highlightBody", label: "Highlight body", type: "textarea" },
              ],
            },
          ],
        },
        {
          label: "Logos",
          fields: [
            {
              name: "logos",
              type: "array",
              labels: { singular: "Logo", plural: "Logos" },
              admin: {
                description:
                  "Logos on this solution page only. They do not change the homepage.",
              },
              fields: [
                {
                  name: "clientLogo",
                  label: "Select Client Logo",
                  type: "relationship",
                  relationTo: "client-logos",
                  admin: {
                    description:
                      "Optionally pick a logo from Collections > Client Logos. Leave image upload and name empty to use it automatically.",
                  },
                },
                {
                  name: "image",
                  type: "upload",
                  relationTo: "media",
                  admin: { description: "Leave empty to use image from selected client logo." },
                },
                {
                  name: "name",
                  type: "text",
                  admin: { description: "Leave empty to use client logo name." },
                },
                {
                  name: "row",
                  type: "select",
                  options: [
                    { label: "Top row", value: "1" },
                    { label: "Bottom row", value: "2" },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: "Clients",
          fields: [
            {
              name: "clientsBefore",
              label: "Heading before italic",
              type: "text",
              admin: { description: "e.g. 'Clients we did'" },
            },
            {
              name: "clientsAccent",
              label: "Italic heading word",
              type: "text",
              admin: { description: "e.g. 'branding'" },
            },
            {
              name: "clientsAfter",
              label: "Heading ending",
              type: "text",
              admin: { description: "e.g. 'for'" },
            },
            {
              name: "clientTabs",
              label: "Tabs",
              type: "array",
              fields: [
                { name: "tabId", label: "Id", type: "text", required: true },
                { name: "label", type: "text", required: true },
              ],
            },
            {
              name: "projects",
              label: "Client Projects (Select from Clients)",
              type: "array",
              fields: [
                {
                  name: "client",
                  label: "Select Client",
                  type: "relationship",
                  relationTo: "clients",
                  admin: {
                    description:
                      "Select from existing clients list to automatically pull heading, image, description, and link.",
                  },
                },
                {
                  name: "category",
                  label: "Category",
                  type: "select",
                  defaultValue: "solution",
                  options: [
                    { label: "Solution", value: "solution" },
                    { label: "Service", value: "service" },
                    { label: "Industry", value: "industry" },
                    { label: "Branding Projects", value: "branding-projects" },
                  ],
                  admin: {
                    description: "Which category tab this project appears under. Defaults to Solution.",
                  },
                },
                {
                  name: "order",
                  label: "Order",
                  type: "number",
                  defaultValue: 0,
                  admin: {
                    description: "Display order. Lower numbers appear first.",
                  },
                },
                {
                  name: "heading",
                  label: "Heading",
                  type: "text",
                  admin: { description: "Project heading. Leave empty to use client name." },
                },
                {
                  name: "description",
                  label: "Description",
                  type: "textarea",
                  admin: { description: "Project summary or highlights. Leave empty to use client description." },
                },
                {
                  ...imageUpload,
                  admin: { description: "Project image. Leave empty to use client hero image." },
                },
                {
                  name: "href",
                  type: "text",
                  admin: { hidden: true },
                },
                {
                  name: "name",
                  type: "text",
                  admin: { hidden: true },
                },
                {
                  name: "tab",
                  type: "text",
                  admin: { hidden: true },
                },
              ],
            },
          ],
        },
        {
          label: "FAQs",
          fields: [
            {
              name: "faqs",
              type: "array",
              labels: { singular: "Question", plural: "FAQs" },
              fields: [
                { name: "question", type: "text", required: true },
                {
                  name: "answer",
                  type: "textarea",
                  admin: { description: "Leave empty to keep the question closed." },
                },
              ],
            },
          ],
        },
        {
          label: "Experts",
          fields: [
            {
              name: "expertsBefore",
              label: "Heading before italic",
              type: "text",
              admin: { description: "e.g. 'Branding'" },
            },
            {
              name: "expertsAccent",
              label: "Italic word",
              type: "text",
              admin: { description: "e.g. 'experts'" },
            },
            { name: "expertsSubheading", label: "Subheading", type: "textarea" },
            {
              name: "experts",
              label: "Branding Experts (Select from Team Members)",
              type: "array",
              fields: [
                {
                  name: "member",
                  label: "Select Team Member",
                  type: "relationship",
                  relationTo: "team-members",
                  admin: {
                    description:
                      "Select from team members to automatically pull name, role, photo, and link, with the option to edit.",
                  },
                },
                {
                  ...imageUpload,
                  admin: { description: "Leave empty to use photo from selected team member." },
                },
                {
                  name: "name",
                  type: "text",
                  admin: { description: "Leave empty to use member name." },
                },
                {
                  name: "role",
                  type: "text",
                  admin: { description: "Leave empty to use member role." },
                },
              ],
            },
          ],
        },
        {
          label: "Related blogs",
          fields: [
            {
              name: "relatedBefore",
              label: "Heading before italic",
              type: "text",
              admin: { description: "e.g. 'Related'" },
            },
            {
              name: "relatedAccent",
              label: "Italic word",
              type: "text",
              admin: { description: "e.g. 'blogs'" },
            },
            {
              name: "relatedBlogs",
              label: "Related Blogs (Select from all blogs list)",
              type: "array",
              fields: [
                {
                  name: "post",
                  label: "Select Blog Post",
                  type: "relationship",
                  relationTo: "blog-posts",
                  admin: {
                    description: "Select from all blogs list to automatically pull title, image, date, and link.",
                  },
                },
                {
                  ...imageUpload,
                  admin: { description: "Leave empty to use hero image from selected blog post." },
                },
                {
                  name: "date",
                  type: "text",
                  admin: { description: "Leave empty to use date from selected blog post." },
                },
                {
                  name: "readTime",
                  label: "Read time",
                  type: "text",
                },
                {
                  name: "title",
                  type: "text",
                  admin: { description: "Leave empty to use blog post title." },
                },
              ],
            },
          ],
        },
        seoTab,
      ],
    },
  ],
};

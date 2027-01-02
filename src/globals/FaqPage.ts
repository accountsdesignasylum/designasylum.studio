import type { GlobalConfig } from "payload";
import { seoTab } from "../fields/seoFields";

/**
 * The FAQ index at /faq.
 * The main questions live in `content/faq` and are not edited here. Questions
 * added here are listed after them. Chip counts are counted from the questions.
 */
export const FaqPage: GlobalConfig = {
  slug: "faq-page",
  label: "FAQ",
  access: { read: () => true },
  fields: [
    { name: "titleBefore", type: "text", admin: { hidden: true } },
    { name: "titleAccent", type: "text", admin: { hidden: true } },
    { name: "titleAfter", type: "text", admin: { hidden: true } },
    {
      type: "tabs",
      tabs: [
        {
          label: "Categories",
          fields: [
            {
              name: "categories",
              type: "array",
              fields: [
                {
                  name: "categoryId",
                  label: "Id",
                  type: "select",
                  required: true,
                  options: [
                    { label: "All", value: "all" },
                    { label: "About us", value: "about" },
                    { label: "Branding & strategy", value: "branding" },
                    { label: "Website & development", value: "website" },
                    { label: "Marketing", value: "marketing" },
                  ],
                },
                { name: "label", type: "text", required: true },
              ],
            },
          ],
        },
        {
          label: "Questions",
          fields: [
            {
              name: "entries",
              type: "array",
              fields: [
                { name: "entryId", label: "Id", type: "text", required: true },
                { name: "question", type: "text", required: true },
                {
                  name: "category",
                  type: "select",
                  required: true,
                  options: [
                    { label: "About us", value: "about" },
                    { label: "Branding & strategy", value: "branding" },
                    { label: "Website & development", value: "website" },
                    { label: "Marketing", value: "marketing" },
                  ],
                },
                {
                  name: "answer",
                  type: "textarea",
                  admin: { description: "Answer displayed when opened. Leave empty to use default answer." },
                },
                {
                  name: "faqDetail",
                  label: "Select FAQ Detail Page",
                  type: "relationship",
                  relationTo: "faq-details",
                  admin: {
                    description:
                      "Select an FAQ detail page from Collections > FAQ Details to link 'Read full answer'.",
                  },
                },
                {
                  name: "detailSlug",
                  label: "Custom Detail Page Slug / URL",
                  type: "text",
                  admin: {
                    description:
                      "Optional slug override (e.g. defense-tech). If left empty and a detail page is selected above, its slug is used.",
                  },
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

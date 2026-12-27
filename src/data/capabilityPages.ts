import type { BrandingStrategyContent } from "@/cms/brandingStrategy";
import { publishedBlogs } from "./publishedBlogs";

/**
 * Pages under /capabilities, one per keyword leads use (see capabilities.ts).
 * Each page covers its own keyword only. The service pages keep strategy,
 * process and choosing an agency, so the two never compete for one search.
 *
 * The client logo band is added by the route, from the same list as the homepage.
 */
export type CapabilityPage = Omit<
  BrandingStrategyContent,
  "logoRow1" | "logoRow2"
>;

const LOGO = "/assets/images/capabilities/logo-design";

const blogCards = (slugs: string[]) =>
  slugs.flatMap((slug) => {
    const post = publishedBlogs.find((item) => item.slug === slug);
    return post
      ? [
          {
            image: post.image,
            date: post.date,
            readTime: post.readTime,
            title: post.title,
            href: `/blogs/${post.slug}`,
            key: post.slug,
          },
        ]
      : [];
  });

const logoDesign: CapabilityPage = {
  metaTitle: "Logo Design Services | Design Asylum",
  metaDescription:
    "Logo design for new and growing brands. One clear idea, tested from a browser tab to a shop sign, and handed over in every version you need.",
  breadcrumbCurrent: "Logo design",
  heroTitle: "Logo design that works at every size",
  heroIntro:
    "We draw your logo around one idea, check it everywhere your customers will see it, and hand over every version your team and your printer will ask for.",
  heroImage: `${LOGO}/hero-signboard.webp`,
  lead: "Most people will see your logo small. It will be in a browser tab, on a phone screen or in the corner of a pack, so it has to be clear there before it looks good on a big sign.",
  sections: [
    {
      id: "what-you-get",
      tocLabel: "What you get",
      before: "What you ",
      accent: "get",
      paragraphs: [
        "One drawing can't do every job. A logo that suits a shop sign is too detailed for an app icon, and a green logo disappears on a green wall. So you get a small family of files that all look like the same brand.",
      ],
      pointers: [
        {
          term: "The main logo",
          text: "your name, with a symbol if you need one, for places that have room.",
        },
        {
          term: "A small version",
          text: "a symbol or a letter for app icons, browser tabs and profile pictures.",
        },
        {
          term: "Light and dark versions",
          text: "so it stays readable on a white page, a black pack or a photo.",
        },
        {
          term: "A one-colour version",
          text: "for stamps, engraving, invoices and anything printed in a single ink.",
        },
        {
          term: "Files for print and screen",
          text: "vector files for your printer and sign maker, and SVG and PNG files for your website and social media.",
        },
        {
          term: "Simple rules",
          text: "how much space to leave around it, how small it can go, and what nobody should do to it.",
        },
      ],
      gallery: [
        {
          image: `${LOGO}/version-backgrounds.webp`,
          alt: "Stellar Sanitar logo in green on black, white on green and black on off-white",
          caption: "Stellar Sanitar on dark, coloured and light backgrounds",
        },
        {
          image: `${LOGO}/version-app-icon.webp`,
          alt: "Sri Family Guide symbol as a red app icon on a phone",
          caption: "Sri Family Guide as an app icon, using only the symbol",
        },
        {
          image: `${LOGO}/version-browser-tab.webp`,
          alt: "OwlMinds owl symbol in a browser tab",
          caption: "The OwlMinds owl in a browser tab",
        },
        {
          image: `${LOGO}/version-web-address.webp`,
          alt: "Snobs S symbol in a circle beside the web address",
          caption: "The Snobs letter S next to a web address",
        },
      ],
    },
    {
      id: "one-idea",
      tocLabel: "One idea per logo",
      before: "One idea ",
      accent: "per logo",
      paragraphs: [
        "Founders often ask for a logo that shows quality, trust, nature and speed together. A drawing that small can carry one of those, so we help you pick.",
        "ABSO Essentials is a vegan personal care brand, and we shaped the O in its name like the product bottle. BacAlt makes new materials through precision fermentation. Its symbol is built from simple rounded blocks on a strict grid, which suits a company that works in a lab.",
      ],
      gallery: [
        {
          image: `${LOGO}/idea-abso.webp`,
          alt: "ABSO Essentials logo on a body wash bottle, with the O shaped like the pump bottle",
          caption: "ABSO Essentials: look at the O, then at the bottle",
        },
        {
          image: `${LOGO}/idea-bacalt.webp`,
          alt: "BacAlt symbol drawn over its construction grid",
          caption: "BacAlt: the symbol on the grid it was drawn on",
        },
      ],
    },
    {
      id: "how-we-design-a-logo",
      tocLabel: "How we design a logo",
      before: "How we ",
      accent: "design a logo",
      paragraphs: [
        "We start with questions, because a logo is hard to judge when nobody has agreed what it should say.",
      ],
      pointers: [
        {
          term: "Listen",
          text: "we talk to you about the business, the people who buy from you and the brands they compare you with.",
        },
        {
          term: "Agree on one sentence",
          text: "why people should choose you. Every drawing is checked against it, so feedback is about more than taste.",
        },
        {
          term: "Draw",
          text: "we explore the name, the letters and possible symbols, and show you the directions worth discussing.",
        },
        {
          term: "Try it in real places",
          text: "on your pack, your sign, your website and a phone, next to the brands you compete with.",
        },
        {
          term: "Finish and hand over",
          text: "we clean up the chosen logo, make all the versions and write the rules.",
        },
      ],
    },
    {
      id: "test-your-logo",
      tocLabel: "Test the logo you have",
      before: "Test the logo ",
      accent: "you have",
      paragraphs: [
        "If you already have a logo, these checks will show you whether it needs work. You can do all of them today.",
      ],
      pointers: [
        {
          term: "Shrink it",
          text: "until it is as small as the icon in a browser tab. Can you still tell what it is?",
        },
        {
          term: "Print it in black",
          text: "on an ordinary printer. If it needs its colours or a gradient to make sense, it will fail on a stamp or an invoice.",
        },
        {
          term: "Put it in a line-up",
          text: "with five competitors. If you could swap the names and nobody would notice, it isn't helping you.",
        },
        {
          term: "Ask for the original file",
          text: "in SVG, AI or PDF format. If all you can find is a JPG from an old chat, your next sign or box will print badly.",
        },
      ],
    },
    {
      id: "new-logo-or-redesign",
      tocLabel: "New logo or a redesign?",
      before: "New logo or ",
      accent: "a redesign?",
      paragraphs: [
        "Being bored of your logo is a poor reason to change it, since you see it far more often than your customers do. Ask a few of them what they remember about it first.",
      ],
      blocks: [
        {
          title: "Refine it",
          paragraphs: [
            "Choose this when people recognise your logo but it is hard to use. We keep the part they know and fix the rest, such as the spacing, the thin lines and the missing versions. Our work for BacAlt included this kind of refinement.",
          ],
        },
        {
          title: "Start again",
          paragraphs: [
            "Choose this when the name has changed, the business has moved on, or customers mix you up with somebody else.",
          ],
        },
      ],
    },
    {
      id: "logo-or-branding",
      tocLabel: "Do you need a logo or branding?",
      before: "Do you need a logo ",
      accent: "or branding?",
      paragraphs: [
        "If you need a simple mark for a visiting card this week, a good freelancer can draw it for you. You don't need a studio for that.",
        "We design a logo together with the colours, fonts and rules around it, because that is what people see on your pack, your website and your ads. If you are also working out who you are for and why they should pick you, start with branding, and the logo will come out of that work.",
      ],
      links: [
        { label: "See our branding service", href: "/services/branding" },
        {
          label: "Why we draw the logo in step 5",
          href: "/blogs/the-complete-brand-design-guide-from-logo-creation-to-visual-identity",
        },
      ],
    },
  ],
  clientsBefore: "Logos we have ",
  clientsAccent: "worked on",
  clientsAfter: "",
  clientTabs: [],
  projects: [
    {
      key: "stellar-sanitar",
      name: "Stellar Sanitar",
      description:
        "A light word above a heavy one, for a company that makes stainless steel plumbing.",
      image: `${LOGO}/card-stellar.webp`,
      href: "/clients/stellar-sanitar/stellar",
    },
    {
      key: "abso",
      name: "ABSO Essentials",
      description:
        "The O is shaped like the product bottle, for a vegan personal care brand.",
      image: `${LOGO}/card-abso.webp`,
      href: "/clients/abso-essentials/abso",
    },
    {
      key: "kor-klub",
      name: "Kōr Klub",
      description:
        "We chose the name and designed the wordmark for a movement studio in Hyderabad.",
      image: `${LOGO}/card-kor-klub.webp`,
      href: "/clients/k-rklub/korklub",
    },
    {
      key: "bacalt",
      name: "BacAlt BioSciences",
      description: "A refined identity for a company that makes biomaterials.",
      image: `${LOGO}/card-bacalt.webp`,
      href: "/clients/bacalt/bacalt",
    },
    {
      key: "snobs",
      name: "Snobs",
      description:
        "A single letter S for a music discovery app.",
      image: `${LOGO}/card-snobs.webp`,
      href: "/clients/snobs/snobs",
    },
    {
      key: "sri-family-guide",
      name: "Sri Family Guide",
      description:
        "Three people in one symbol, for a family wellness programme.",
      image: `${LOGO}/card-sri-family-guide.webp`,
      href: "/clients/sri-family-guide/sri-family-guide",
    },
  ],
  faqs: [
    {
      question: "Can I hire you for only a logo?",
      answer:
        "We design the logo along with the colours, fonts and rules that go with it. If you only want a mark on its own, a freelancer will be a better fit.",
    },
    {
      question: "How much does logo design cost?",
      answer:
        "It depends on what you need with it. A logo for one product is a smaller job than an identity for a company with a website, packaging and a sales team. Tell us what you have in mind and we will send you a written scope and a quote.",
    },
    {
      question: "Can you redesign the logo we already have?",
      answer:
        "Yes. We first find out what your customers recognise, keep that part, and fix what makes the logo hard to use.",
    },
    {
      question: "We don't have a name yet. Can you help?",
      answer:
        "Yes. We can work on the name first and then design the logo for it. We did both for Kōr Klub.",
    },
    {
      question: "Which files will I get?",
      answer:
        "Vector files for print and signs, and SVG and PNG files for screens. You get the main logo, the small version, light and dark versions and a one-colour version.",
    },
    {
      question: "Can you design our packaging as well?",
      answer:
        "Yes. For ABSO Essentials we worked on the brand strategy, the packaging and the website, so the logo and the bottle were designed to go together.",
    },
  ],
  expertsBefore: "",
  expertsAccent: "",
  expertsSubheading: "",
  experts: [],
  relatedBefore: "Related ",
  relatedAccent: "blogs",
  relatedBlogs: blogCards([
    "the-complete-brand-design-guide-from-logo-creation-to-visual-identity",
  ]),
};

export const capabilityPages: Record<string, CapabilityPage> = {
  "logo-design": logoDesign,
};

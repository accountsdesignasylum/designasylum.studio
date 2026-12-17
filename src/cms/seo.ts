import type { Metadata } from "next";

const SHARE_IMAGE = {
  url: "/og.jpg",
  width: 1200,
  height: 678,
  alt: "Design Asylum",
} as const;

export type SeoInput = {
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImage?: unknown;
  noIndex?: boolean | null;
  fallbackTitle?: string;
  fallbackDescription?: string;
};

export function buildMetadata({
  metaTitle,
  metaDescription,
  noIndex,
  fallbackTitle,
  fallbackDescription,
}: SeoInput): Metadata {
  const title = metaTitle?.trim() || fallbackTitle;
  const description = metaDescription?.trim() || fallbackDescription;

  const metadata: Metadata = {};

  if (title) {
    metadata.title = title;
  }

  if (description) {
    metadata.description = description;
  }

  if (title || description) {
    metadata.openGraph = {
      ...(title ? { title } : {}),
      ...(description ? { description } : {}),
      images: [SHARE_IMAGE],
    };

    metadata.twitter = {
      card: "summary_large_image",
      ...(title ? { title } : {}),
      ...(description ? { description } : {}),
      images: [SHARE_IMAGE.url],
    };
  }

  if (noIndex) {
    metadata.robots = {
      index: false,
      follow: false,
    };
  }

  return metadata;
}


import type { Metadata, Viewport } from "next";
import { Doto, Figtree, Playfair_Display } from "next/font/google";
import localFont from "next/font/local";
import {
  GoogleTagManager,
  GoogleTagManagerNoscript,
} from "@/components/analytics/GoogleTagManager";
import { absoluteSiteUrl } from "@/lib/siteUrl";
import "./globals.css";

// Confirmed via design.md: font-family Figtree, weight 400, style Regular.
// Loaded without a fixed `weight` so the full variable-font weight range is
// available; only weight 400 is confirmed by Figma today, but this avoids
// hard-blocking future sections that may need other confirmed weights later.
const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

// Confirmed via design.md: font-family Playfair Display, weight 400,
// style Italic (used for the accent word inside headings) and Regular.
const playfairDisplay = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

// Contact office clocks. Figma uses Doto Black for the digits.
const doto = Doto({
  variable: "--font-doto",
  subsets: ["latin"],
  weight: "900",
});

// Same Satoshi Regular (400) and Medium (500) the page already used.
// Self-hosted so the family no longer waits on the Fontshare stylesheet.
const satoshi = localFont({
  src: [
    {
      path: "./fonts/Satoshi-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/Satoshi-Medium.woff2",
      weight: "500",
      style: "normal",
    },
  ],
  variable: "--font-satoshi",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export const metadata: Metadata = {
  metadataBase: new URL(
    absoluteSiteUrl(
      process.env.NEXT_PUBLIC_SERVER_URL,
      "https://designasylum.studio",
    ),
  ),
  title: "Design Asylum — Strategic Branding & Digital Design Studio",
  description:
    "Design Asylum is a strategic branding and digital design studio crafting high-impact identity systems and high-converting B2B websites.",
  openGraph: {
    title: "Design Asylum — Strategic Branding & Digital Design Studio",
    description:
      "Design Asylum is a strategic branding and digital design studio crafting high-impact identity systems and high-converting B2B websites.",
    type: "website",
    images: [
      {
        url: "/og.jpg",
        width: 1200,
        height: 678,
        alt: "Design Asylum",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/og.jpg"],
  },
};

// Incremental Static Regeneration (ISR): Serve instant pre-rendered pages (<50ms)
// and background revalidate every 3600 seconds (1 hour) or on-demand via CMS hooks.
export const revalidate = 3600;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${figtree.variable} ${playfairDisplay.variable} ${doto.variable} ${satoshi.variable} h-full scroll-smooth antialiased`}
    >
      <GoogleTagManager />
      <body className="flex min-h-full flex-col bg-white">
        <GoogleTagManagerNoscript />
        <div className="mx-auto flex min-h-full w-full max-w-[1470px] flex-1 flex-col bg-white">
          {children}
        </div>
      </body>
    </html>
  );
}

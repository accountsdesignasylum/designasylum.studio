import Image from "next/image";
import Link from "next/link";
import { CtaHoverLabel, ctaArrowClass } from "@/components/ui/CtaHoverLabel";

const ICONS = {
  light: "/assets/images/branding-agency/arrow-up-right-white.png",
  dark: "/assets/images/branding-agency/arrow-up-right-black.png",
} as const;

/**
 * Page pill. Existing PillButton is Figtree with a Lucide arrow and a
 * different border treatment, so this page keeps its own Satoshi pill.
 */
export function ResourceButton({
  href,
  children,
  tone = "solid",
  size = "sm",
  className = "",
}: {
  href: string;
  children: string;
  tone?: "solid" | "outline";
  size?: "sm" | "lg";
  className?: string;
}) {
  const solid = tone === "solid";

  return (
    <Link
      href={href}
      className={[
        "group inline-flex w-full items-center justify-center gap-2 rounded-pill border border-black px-4 text-center",
        "font-satoshi font-medium uppercase leading-4 tracking-[-0.5px]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#05201F]",
        size === "lg"
          ? "h-[50px] whitespace-nowrap px-4 text-[13px] sm:h-[56px] sm:px-[19.84px] sm:text-[14px]"
          : "h-[50px] whitespace-nowrap text-[13px] sm:text-[14px]",
        solid ? "bg-black text-white" : "bg-transparent text-black",
        className,
      ].join(" ")}
    >
      <CtaHoverLabel>{children}</CtaHoverLabel>
      <Image quality={90}
        src={solid ? ICONS.light : ICONS.dark}
        alt=""
        width={9}
        height={9}
        unoptimized
        aria-hidden="true"
        className={`h-[9px] w-[9px] ${ctaArrowClass}`}
      />
    </Link>
  );
}

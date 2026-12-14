import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { clientHubPath } from "@/cms/urls";

/**
 * Client hub — first section: breadcrumb + title + category line + media visual.
 */
export function ClientHubHero({
  name,
  slug,
  heading,
  subheading,
  imageSrc,
}: {
  name: string;
  slug: string;
  heading?: string | null;
  subheading?: string | null;
  imageSrc?: string | null;
}) {
  const hubHref = clientHubPath(slug);
  return (
    <section className="bg-white">
      <div className="mx-auto flex w-full max-w-[1438px] flex-col items-center gap-3 px-5 pb-6 sm:gap-4 sm:px-8 sm:pb-8">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center justify-center gap-1 font-satoshi text-[12px] leading-[19.6px] tracking-[-0.5px] uppercase sm:text-[14px]"
        >
          <Link
            href="/"
            className="text-center font-normal text-black transition-opacity hover:opacity-70"
          >
            Home
          </Link>
          <ChevronRight
            className="size-4 shrink-0 text-black"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <Link
            href={hubHref}
            className="text-center font-normal text-black transition-opacity hover:opacity-70"
          >
            clients
          </Link>
          <ChevronRight
            className="size-4 shrink-0 text-black"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span className="text-center font-medium text-black">{slug}</span>
        </nav>

        <h1 className="font-figtree text-[40px] font-normal leading-[1.15] tracking-[-0.5px] text-black uppercase sm:text-[48px] lg:text-[56px] lg:leading-[79.2px]">
          {heading || name}
        </h1>

        {subheading?.trim() && (
          <p className="max-w-[842px] px-1 text-center font-satoshi text-[11px] font-normal leading-[140%] tracking-[-0.5px] text-black uppercase sm:text-[13px] sm:leading-[120%] lg:text-[14px]">
            {subheading.trim()}
          </p>
        )}
      </div>

      <div className="mx-auto flex w-full max-w-[1438px] items-center justify-center px-5 sm:px-8 lg:h-[573px]">
        {imageSrc ? (
          <div className="relative aspect-[1150.4/532] w-full max-w-[1150.4px] overflow-hidden rounded-xl bg-black">
            <Image quality={90}
              src={imageSrc}
              alt={heading || name}
              fill
              priority
              className="object-cover"
              sizes="(max-width: 1438px) 100vw, 1150px"
            />
          </div>
        ) : (
          <div
            className="aspect-[1150.4/532] w-full max-w-[1150.4px] rounded-xl bg-black"
            aria-label={`${name} media placeholder`}
            role="img"
          />
        )}
      </div>
    </section>
  );
}

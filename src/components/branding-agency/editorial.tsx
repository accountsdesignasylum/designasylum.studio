import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { SplitHeading } from "@/components/ui/SectionHeading";
import type { PointerEntry, RichBlock } from "@/data/brandingAgencyPage";

const headingClass =
  "max-w-[931px] font-figtree text-[28px] font-normal leading-[1.2] tracking-[-1px] text-[#05201F] sm:text-[36px] lg:text-[44px] lg:tracking-[-2.09px]";

const accentClass =
  "font-playfair text-[28px] font-normal italic leading-[1.2] tracking-[-1px] sm:text-[36px] lg:text-[44px] lg:leading-[62.6px] lg:tracking-[-2.09px]";

const paragraphClass =
  "font-satoshi text-[16px] font-normal leading-[1.45] tracking-[-0.5px] text-black sm:text-[18px] sm:leading-[25.9px] lg:text-[20px]";

export function EditorialHeading({
  before,
  accent,
  after,
}: {
  before?: string;
  accent?: string;
  after?: string;
}) {
  return (
    <h2 className={headingClass}>
      <SplitHeading
        before={before}
        accent={accent}
        after={after}
        accentClassName={accentClass}
      />
    </h2>
  );
}

export function EditorialParagraph({ children }: { children: ReactNode }) {
  return <p className={paragraphClass}>{children}</p>;
}

function PointerIcon() {
  return (
    <span className="relative mt-0.5 h-6 w-6 shrink-0" aria-hidden="true">
      <Image quality={90}
        src="/assets/images/branding-agency/pointer-shaft.png"
        alt=""
        width={19}
        height={2}
        unoptimized
        className="absolute top-1/2 left-0 h-[2px] w-[19px] -translate-y-1/2"
      />
      <Image quality={90}
        src="/assets/images/branding-agency/pointer-head.png"
        alt=""
        width={8}
        height={14}
        unoptimized
        className="absolute top-1/2 right-0 h-[14px] w-[8px] -translate-y-1/2"
      />
    </span>
  );
}

export function PointerList({ items }: { items: PointerEntry[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {items.map((item) => (
        <li key={`${item.term ?? ""}-${item.text}`} className="flex items-start gap-3">
          <PointerIcon />
          <p className={paragraphClass}>
            {item.term ? <span className="font-medium">{item.term}</span> : null}
            {item.term ? <span className="font-normal"> — </span> : null}
            <span className={item.term ? "font-normal" : "font-medium"}>{item.text}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}

export function HighlightBox({ title, body }: { title: string; body: string }) {
  return (
    <aside className="flex flex-col gap-4 rounded-2xl border-l-4 border-[#FE5A28] bg-[#D5D5D533] p-6 sm:p-8">
      <h3 className="font-figtree text-[24px] font-normal leading-[1.2] text-[#05201F] sm:text-[28px] lg:text-[32px]">
        {title}
      </h3>
      <p className={paragraphClass}>{body}</p>
    </aside>
  );
}

const inlineLinkClass =
  "underline decoration-black/30 underline-offset-4 transition-colors hover:decoration-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#05201F]";

function renderLinks(text: string, keyPrefix: string): ReactNode[] {
  return text.split(/(\[[^\]]+\]\([^)]+\))/g).map((part, index) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (!link) return part;
    const [, label, href] = link;
    const key = `${keyPrefix}-${index}`;
    return href.startsWith("/") ? (
      <Link key={key} href={href} className={inlineLinkClass}>
        {label}
      </Link>
    ) : (
      <a
        key={key}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={inlineLinkClass}
      >
        {label}
      </a>
    );
  });
}

/** Renders **bold** and [links](/address); everything else stays as typed. */
export function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={index} className="font-medium">
            {renderLinks(part.slice(2, -2), String(index))}
          </strong>
        ) : (
          <span key={index}>{renderLinks(part, String(index))}</span>
        ),
      )}
    </>
  );
}

export function RichContent({ blocks }: { blocks: RichBlock[] }) {
  return (
    <>
      {blocks.map((block, index) => {
        if (block.kind === "title") {
          return (
            <h3
              key={index}
              className={`font-satoshi text-[20px] font-medium leading-[1.3] tracking-[-0.5px] text-black lg:text-[24px] ${
                index > 0 ? "mt-4" : ""
              }`}
            >
              {block.text}
            </h3>
          );
        }
        if (block.kind === "list") {
          return (
            <ul key={index} className="flex flex-col gap-3 py-1">
              {block.items.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <PointerIcon />
                  <p className={paragraphClass}>
                    <RichText text={item} />
                  </p>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index} className={paragraphClass}>
            <RichText text={block.text} />
          </p>
        );
      })}
    </>
  );
}

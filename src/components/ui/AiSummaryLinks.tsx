"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { CtaHoverLabel, ctaArrowClass } from "@/components/ui/CtaHoverLabel";
import { AI_LINKS, AI_SUMMARY_PROMPT, aiButtonWidth, aiSummaryHref } from "@/data/footer";

/**
 * Heading, then two right-aligned rows.
 * 20px under the heading, 8px between the pills in a row and between the rows.
 */

function AiPill({ name, onCopied }: { name: string; onCopied: () => void }) {
  const href = aiSummaryHref(name) ?? "#";
  const copiesPrompt = name.trim().toLowerCase() === "gemini";

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={
        copiesPrompt
          ? (event) => {
              event.preventDefault();
              void navigator.clipboard.writeText(AI_SUMMARY_PROMPT).then(
                () => onCopied(),
                () => {},
              );
              window.open(href, "_blank", "noopener,noreferrer");
            }
          : undefined
      }
      className={`group inline-flex h-12 shrink-0 items-center justify-between rounded-pill border border-black px-4 font-satoshi text-[13px] font-medium leading-[16px] tracking-[-0.26px] text-black uppercase ${aiButtonWidth(name)}`}
    >
      <CtaHoverLabel>{name}</CtaHoverLabel>
      <ArrowUpRight
        className={ctaArrowClass}
        style={{ width: 10.203, height: 13.008 }}
        aria-hidden="true"
      />
    </a>
  );
}

export function AiSummaryLinks({
  links = AI_LINKS,
  alignFrom = "lg",
}: {
  links?: string[];
  /** Homepage keeps the left stack until 1470px. Default matches the lg footer. */
  alignFrom?: "lg" | "frame";
}) {
  const [copyStatus, setCopyStatus] = useState("");
  const rows: string[][] = [];
  for (let i = 0; i < links.length; i += 2) {
    rows.push(links.slice(i, i + 2));
  }

  const frameAlign = alignFrom === "frame";

  function announceCopied() {
    setCopyStatus("");
    window.setTimeout(() => {
      setCopyStatus("Prompt copied — paste it into Gemini");
    }, 0);
  }

  return (
    <div
      className={
        frameAlign
          ? "flex w-full flex-col items-start gap-5 frame:items-end"
          : "flex w-full flex-col items-start gap-5 lg:items-end"
      }
    >
      <p
        className={
          frameAlign
            ? "h-[15px] max-w-full text-left font-satoshi text-[12px] leading-[15px] font-bold tracking-[-0.4px] whitespace-nowrap text-black uppercase frame:w-[290px] frame:text-right frame:font-figtree frame:text-[11px] frame:font-medium frame:tracking-[0.14em] frame:text-[#1D1D1D]"
            : "h-[15px] max-w-full text-left font-satoshi text-[12px] leading-[15px] font-bold tracking-[-0.4px] whitespace-nowrap text-black uppercase lg:w-[290px] lg:text-right lg:font-figtree lg:text-[11px] lg:font-medium lg:tracking-[0.14em] lg:text-[#1D1D1D]"
        }
      >
        Ask AI for a summary of Design Asylum
      </p>
      <div
        className={
          frameAlign
            ? "flex flex-col items-start gap-2 frame:items-end"
            : "flex flex-col items-start gap-2 lg:items-end"
        }
      >
        {rows.map((row) => (
          <div
            key={row.join("-")}
            className={
              frameAlign
                ? "flex justify-start gap-2 frame:justify-end"
                : "flex justify-start gap-2 lg:justify-end"
            }
          >
            {row.map((name) => (
              <AiPill key={name} name={name} onCopied={announceCopied} />
            ))}
          </div>
        ))}
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {copyStatus}
      </p>
    </div>
  );
}

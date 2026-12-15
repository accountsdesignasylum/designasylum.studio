import { CmsMediaFill } from "@/components/ui/CmsMediaFill";
import { isVideoSrc } from "@/cms/media";
import type { CaseStudyMediaFrame } from "@/data/caseStudyPage";

/** One photo, GIF, or video filling its cell. */
export function CaseStudyMedia({
  src,
  alt,
  width,
  height,
  priority = false,
  sizes,
  autoFit = false,
}: {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  priority?: boolean;
  sizes: string;
  autoFit?: boolean;
}) {
  if (!src) return null;
  const video = isVideoSrc(src);
  return (
    <CmsMediaFill
      image={video ? null : src}
      video={video ? src : null}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      priority={priority && !video}
      autoFit={autoFit}
      unoptimized
      fit="contain"
    />
  );
}

const cell =
  "relative w-full overflow-hidden rounded-[13.98px] bg-transparent transform-gpu isolate";

/**
 * Desktop frame fills the padded column and sits 19px higher.
 * Complete fills that frame. Two columns share it, 702px tall with 16px between them.
 */
export function CaseStudyMediaFrame({
  frame,
  priority = false,
}: {
  frame: CaseStudyMediaFrame;
  priority?: boolean;
}) {
  const shell = "w-full lg:-mt-[19px]";

  if (frame.layout === "split") {
    return (
      <div className={shell}>
        <div className="flex w-full flex-col gap-4 lg:h-[740px] lg:flex-row lg:items-center lg:gap-[16px]">
          {[frame.left, frame.right].map((side, index) => (
            <div
              key={index}
              className={`${cell} aspect-[648/702] lg:aspect-auto lg:h-[702px] lg:min-w-0 lg:flex-1`}
            >
              {side ? (
                <CaseStudyMedia
                  src={side.src}
                  alt={side.alt}
                  sizes="(min-width: 1024px) min(667px, calc((100vw - 136px) / 2)), 100vw"
                />
              ) : null}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={shell}>
      <div className={`${cell} w-full`}>
        <CaseStudyMedia
          src={frame.image.src}
          alt={frame.image.alt}
          width={frame.image.width}
          height={frame.image.height}
          priority={priority}
          sizes="(min-width: 1024px) min(1350px, calc(100vw - 120px)), 100vw"
          autoFit
        />
      </div>
    </div>
  );
}

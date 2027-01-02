import Image from "next/image";

/**
 * Project card shared by the Work page grid and the team profile pages:
 * picture on top, then name, service line and arrow.
 */
export function WorkProjectCard({
  name,
  service,
  image,
  href,
}: {
  name: string;
  service: string;
  image: string;
  href?: string;
}) {
  return (
    <a href={href || "#"} className="group block">
      <div className="relative aspect-[358/201] w-full overflow-hidden lg:aspect-[663/373]">
        {image ? (
          <Image quality={90}
            src={image}
            alt=""
            fill
            sizes="(min-width: 1024px) 663px, 100vw"
            className="object-cover"
          />
        ) : null}
      </div>
      <div className="mt-4 flex items-start justify-between gap-4 lg:items-center">
        <div className="flex min-w-0 flex-col gap-1 lg:flex-row lg:items-center lg:gap-6">
          <p className="min-w-0 font-figtree text-[16px] leading-[26px] font-semibold tracking-[-0.4px] text-black lg:text-[20px] frame:shrink-0 frame:whitespace-nowrap">
            {name}
          </p>
          <p className="font-satoshi text-[16px] leading-[26px] font-normal tracking-[-0.1px] text-black lg:min-w-0 lg:text-[20px] frame:truncate frame:whitespace-nowrap">
            {service}
          </p>
        </div>
        <Image quality={90}
          src="/assets/images/work/arrow.svg"
          alt=""
          width={27}
          height={11}
          className="mt-2 shrink-0 lg:mt-0"
        />
      </div>
    </a>
  );
}

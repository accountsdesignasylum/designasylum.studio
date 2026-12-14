"use client";

import { useState } from "react";
import Image from "next/image";
import { workFilters, workProjects, type WorkFilterId } from "@/data/workPage";

export type WorkProjectItem = {
  id: string;
  name: string;
  service: string;
  image: string;
  category: string;
  href?: string;
};

export function WorkGrid({
  filters = workFilters,
  projects = workProjects.map((project) => ({ ...project, href: "#" })),
}: {
  filters?: readonly { id: WorkFilterId; label: string }[];
  projects?: WorkProjectItem[];
} = {}) {
  const [filter, setFilter] = useState<WorkFilterId>("all");
  const visible =
    filter === "all" ? projects : projects.filter((project) => project.category === filter);

  return (
    <div>
      <div className="flex gap-0 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] lg:flex-wrap lg:justify-center lg:overflow-visible [&::-webkit-scrollbar]:hidden">
        {filters.map((item) => {
          const active = item.id === filter;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(item.id)}
              className={`h-10 shrink-0 border-b-2 px-2.5 font-satoshi text-[14px] leading-4 font-medium text-black uppercase ${
                active ? "border-[#FE5A28]" : "border-transparent"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <ul className="mt-8 grid grid-cols-1 gap-8 lg:mt-12 lg:grid-cols-2 lg:gap-x-6 lg:gap-y-[46px]">
        {visible.map((project) => (
          <li key={project.id}>
            <a href={project.href || "#"} className="group block">
              <div className="relative aspect-[358/201] w-full overflow-hidden lg:aspect-[663/373]">
                <Image quality={90}
                  src={project.image}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 663px, 100vw"
                  className="object-cover"
                />
              </div>
              <div className="mt-4 flex items-start justify-between gap-4 lg:items-center">
                <div className="flex min-w-0 flex-col gap-1 lg:flex-row lg:items-center lg:gap-6">
                  <p className="min-w-0 font-figtree text-[16px] leading-[26px] font-semibold tracking-[-0.4px] text-black lg:text-[20px] frame:shrink-0 frame:whitespace-nowrap">
                    {project.name}
                  </p>
                  <p className="font-satoshi text-[16px] leading-[26px] font-normal tracking-[-0.1px] text-black lg:min-w-0 lg:text-[20px] frame:truncate frame:whitespace-nowrap">
                    {project.service}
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
          </li>
        ))}
      </ul>
    </div>
  );
}

"use client";

import { useState } from "react";
import { WorkProjectCard } from "@/components/work/WorkProjectCard";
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
            <WorkProjectCard
              name={project.name}
              service={project.service}
              image={project.image}
              href={project.href}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

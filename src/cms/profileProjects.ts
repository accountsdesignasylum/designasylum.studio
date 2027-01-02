import type { Payload } from "payload";
import type { PersonProject } from "@/cms/teamPerson";
import { storedImage } from "@/cms/storedImage";
import { caseStudyPath } from "@/cms/urls";
import { getWorkPage } from "@/cms/workPage";

const cleanPath = (href: string) => href.replace(/^https?:\/\/[^/]+/, "").replace(/\/+$/, "");

/**
 * Projects on a profile. Case studies come from the Project team picked on each
 * one, in the Work page's order, then newest first. Hand-typed rows follow,
 * unless they point at a case study that has its own team: that team decides.
 */
export async function profileProjects(
  payload: Payload,
  personId: number | string | undefined,
  typed: PersonProject[],
): Promise<PersonProject[]> {
  if (personId == null) return typed;

  try {
    const [studies, work] = await Promise.all([
      payload.find({
        collection: "case-studies",
        where: { team: { exists: true } },
        sort: "-createdAt",
        limit: 500,
        depth: 1,
        select: { title: true, slug: true, client: true, team: true, cardImage: true, hero: true, details: true },
      }),
      getWorkPage(),
    ]);

    const teamPaths = new Set<string>();
    const linked: Array<{ order: number; project: PersonProject }> = [];

    for (const study of studies.docs) {
      const client = typeof study.client === "object" ? study.client : null;
      if (!client?.slug || !study.slug || !study.team?.length) continue;
      const href = caseStudyPath(client.slug, study.slug);
      teamPaths.add(href);

      const onTeam = study.team.some(
        (member) => String(typeof member === "object" ? member.id : member) === String(personId),
      );
      if (!onTeam) continue;

      const workIndex = work.projects.findIndex((project) => cleanPath(project.href) === href);
      const workCard = work.projects[workIndex];
      const category = study.details?.rows?.find(
        (row) => row.label?.trim().toLowerCase() === "category",
      )?.value;

      linked.push({
        order: workIndex === -1 ? work.projects.length : workIndex,
        project: {
          id: `case-study-${study.id}`,
          name: workCard?.name || client.name || study.title,
          body: workCard?.service || category?.trim() || "",
          image:
            storedImage(study.cardImage, "") ||
            workCard?.image ||
            storedImage(study.hero?.image?.image, "") ||
            storedImage(study.hero?.left?.image, ""),
          href,
        },
      });
    }

    linked.sort((a, b) => a.order - b.order);
    return [
      ...linked.map((item) => item.project),
      ...typed.filter((project) => !teamPaths.has(cleanPath(project.href))),
    ];
  } catch (error) {
    console.warn("[cms] profile projects fell back to the typed list:", error);
    return typed;
  }
}

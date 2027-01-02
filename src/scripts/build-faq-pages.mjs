// Turns content/faq/*.md into src/data/faqContent.json.
// Run after editing a question: npm run faq
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const DIR = "content/faq";
const CATEGORIES = ["about", "branding", "packaging", "website", "marketing"];
const slugify = (text) =>
  text.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function parse(slug) {
  const source = readFileSync(`${DIR}/${slug}.md`, "utf8");
  const [, meta, body] = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const field = (name) => {
    const value = meta.match(new RegExp(`^${name}: (.*)$`, "m"))?.[1].trim();
    if (!value) throw new Error(`${slug}: ${name} is missing`);
    return value;
  };
  const page = {
    slug,
    order: Number(field("order")),
    category: field("category"),
    metaTitle: field("title"),
    metaDescription: field("description"),
    breadcrumb: field("breadcrumb"),
    question: "",
    summary: field("summary"),
    lead: "",
    sections: [],
    next: [],
  };
  if (!CATEGORIES.includes(page.category)) throw new Error(`${slug}: unknown category`);
  let inNext = false;
  for (const chunk of body.trim().split(/\n{2,}/)) {
    const section = page.sections.at(-1);
    if (chunk.startsWith("# ")) page.question = chunk.slice(2);
    else if (chunk === "## Where to go next") inNext = true;
    else if (chunk.startsWith("## ")) {
      const title = chunk.slice(3);
      page.sections.push({ id: slugify(title), title, content: [] });
    } else if (inNext) {
      for (const line of chunk.split("\n")) {
        const link = line.match(/^- \[([^\]]+)\]\((\/[^)]*)\) (.+)$/);
        if (!link) throw new Error(`${slug}: odd link line ${line}`);
        page.next.push({ label: link[1], href: link[2], note: link[3] });
      }
    } else if (chunk.startsWith("- ")) {
      section.content.push({ kind: "list", items: chunk.split("\n").map((line) => line.slice(2)) });
    } else if (/^(#|>|\||\d+\. |!)/.test(chunk) || chunk.includes("\n")) {
      throw new Error(`${slug}: cannot place "${chunk.slice(0, 60)}"`);
    } else if (!section && !page.lead) page.lead = chunk;
    else section.content.push({ kind: "text", text: chunk });
  }
  if (!page.question || !page.lead || page.sections.length < 3) {
    throw new Error(`${slug}: something is missing`);
  }
  if (new Set(page.next.map((link) => link.href)).size !== 3 || page.next.length !== 3) {
    throw new Error(`${slug}: link to exactly three other pages`);
  }
  return page;
}

const pages = readdirSync(DIR)
  .filter((file) => file.endsWith(".md"))
  .map((file) => parse(file.slice(0, -3)))
  .sort((a, b) => a.order - b.order);

const slugs = new Set(pages.map((page) => page.slug));
for (const page of pages) {
  for (const { href } of page.next) {
    if (href === `/faq/${page.slug}`) throw new Error(`${page.slug}: links to itself`);
    if (href.startsWith("/faq/") && !slugs.has(href.slice(5))) {
      throw new Error(`${page.slug}: ${href} does not exist`);
    }
  }
}

writeFileSync("src/data/faqContent.json", `${JSON.stringify(pages, null, 2)}\n`);
console.log(`${pages.length} questions written`);

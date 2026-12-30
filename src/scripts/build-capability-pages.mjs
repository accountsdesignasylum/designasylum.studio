// Turns content/capabilities/*.md into src/data/capabilityContent.json.
// Run after editing a page: npm run capabilities
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const DIR = "content/capabilities";
const plain = (text) =>
  text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1");
const slugify = (text) =>
  plain(text).toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Last word or two in the italic accent, the way the other pages do it. */
function splitHeading(text) {
  const words = text.split(" ");
  const count = words.length > 3 ? 2 : 1;
  return {
    before: words.length > count ? `${words.slice(0, -count).join(" ")} ` : "",
    accent: words.slice(-count).join(" "),
  };
}

function parse(slug) {
  const source = readFileSync(`${DIR}/${slug}.md`, "utf8");
  const [, meta, body] = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const field = (name) => meta.match(new RegExp(`^${name}: (.*)$`, "m"))[1].trim();
  const chunks = body.trim().split(/\n{2,}/);
  const page = {
    metaTitle: field("title"),
    metaDescription: field("description"),
    heroTitle: "",
    lead: [],
    sections: [],
    faqs: [],
    next: [],
  };
  let section = null;
  let mode = "lead";
  for (const chunk of chunks) {
    if (chunk.startsWith("# ")) page.heroTitle = chunk.slice(2);
    else if (chunk.startsWith("## ")) {
      const title = chunk.slice(3);
      if (/^Questions people ask us/.test(title)) mode = "faq";
      else if (title === "Where to go next") mode = "next";
      else {
        mode = "section";
        section = { id: slugify(title), tocLabel: title, ...splitHeading(title), content: [] };
        page.sections.push(section);
      }
    } else if (chunk.startsWith("### ")) {
      const title = chunk.slice(4);
      if (mode === "faq") page.faqs.push({ question: plain(title), answer: "" });
      else section.content.push({ kind: "title", text: title });
    } else if (/^- /.test(chunk)) {
      const items = chunk.split("\n").map((line) => {
        if (!line.startsWith("- ")) throw new Error(`${slug}: odd list line ${line}`);
        return line.slice(2);
      });
      if (mode === "next") page.next.push(...items);
      else if (mode === "section") section.content.push({ kind: "list", items });
      else throw new Error(`${slug}: list in ${mode}`);
    } else if (/^(#|>|\||\d+\. |!)/.test(chunk) || chunk.includes("\n")) {
      throw new Error(`${slug}: cannot place "${chunk.slice(0, 60)}"`);
    } else if (mode === "lead") page.lead.push(plain(chunk));
    else if (mode === "faq") {
      const faq = page.faqs.at(-1);
      faq.answer = [faq.answer, chunk].filter(Boolean).join(" ");
    } else if (mode === "section") section.content.push({ kind: "text", text: chunk });
    else throw new Error(`${slug}: text in ${mode}`);
  }
  if (!page.heroTitle || !page.lead.length || page.sections.length < 3 || page.faqs.length < 3 || !page.next.length) {
    throw new Error(`${slug}: something is missing`);
  }
  return page;
}

const slugs = readdirSync(DIR).filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3)).sort();
writeFileSync(
  "src/data/capabilityContent.json",
  `${JSON.stringify(Object.fromEntries(slugs.map((s) => [s, parse(s)])), null, 2)}\n`,
);
console.log(`${slugs.length} capability pages written`);

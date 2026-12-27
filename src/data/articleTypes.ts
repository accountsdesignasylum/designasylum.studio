export type TextPart = string | { strong: string };

export type ArticleBlock =
  | { kind: "paragraphs"; items: string[] }
  | { kind: "rich"; parts: TextPart[] }
  | { kind: "subhead"; title: string; body?: string }
  | { kind: "arrows"; items: { lead?: string; rest: string }[] }
  | { kind: "rows"; items: { label: string; value: string }[] }
  | { kind: "image"; src: string; alt: string }
  | { kind: "gallery"; srcs: string[]; alt: string }
  | { kind: "quote"; quote: string; name: string; role: string }
  | { kind: "note"; kicker: string; body: string }
  | { kind: "links"; kicker: string; items: { href: string; label: string }[] };

export type ArticleSection = {
  id: string;
  label: string;
  before?: string;
  accent?: string;
  after?: string;
  blocks: ArticleBlock[];
};

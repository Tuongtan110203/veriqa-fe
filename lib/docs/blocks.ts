/** What a guide of the Documentation is made of, and the tiny builders that write it. Every text is [English, Vietnamese]. */
import type { DocMark } from "@/components/docs/doc-figure";

export type PortalDocBlock =
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "p"; text: string }
  | { type: "callout"; tone: "info" | "tip" | "warn"; title: string; text: string }
  | { type: "list"; items: string[] }
  | { type: "steps"; items: { title: string; text: string }[] }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "features"; groups: { name: string; items: DocFeature[] }[] }
  | { type: "image"; shot: string; caption?: string; marks?: DocMark[] }
  | { type: "code"; lang?: string; filename?: string; code: string };

/** One thing Veriqa can do, linked to its guide. No plan = every plan has it. */
export type DocFeature = { article: string; name: string; text: string; plan?: "Team" | "Business" | "Enterprise" };

export interface PortalDocArticle {
  id: string;
  cat: string;
  title: string;
  desc: string;
  blocks: PortalDocBlock[];
}

export type Lang = "en" | "vi";
export type T = [string, string];
export type Src =
  | { type: "h2" | "h3" | "p"; text: T }
  | { type: "callout"; tone: "info" | "tip" | "warn"; title: T; text: T }
  | { type: "list"; items: T[] }
  | { type: "steps"; items: [T, T][] }
  | { type: "table"; head: T[]; rows: T[][] }
  | { type: "features"; groups: { name: T; items: { article: string; name: T; text: T; plan?: DocFeature["plan"] }[] }[] }
  | { type: "image"; shot: string; caption?: T; marks?: [string, T][] }
  | { type: "code"; lang?: string; filename?: string; code: string };
export type SrcArticle = { id: string; cat: T; title: T; desc: T; blocks: Src[] };

// ---- tiny builders, so the articles read like a document ----
export const h2 = (en: string, vi: string): Src => ({ type: "h2", text: [en, vi] });
export const p = (en: string, vi: string): Src => ({ type: "p", text: [en, vi] });
export const list = (...items: T[]): Src => ({ type: "list", items });
export const steps = (...items: [T, T][]): Src => ({ type: "steps", items });
export const table = (head: T[], ...rows: T[][]): Src => ({ type: "table", head, rows });
export const tip = (title: T, text: T): Src => ({ type: "callout", tone: "tip", title, text });
export const note = (title: T, text: T): Src => ({ type: "callout", tone: "info", title, text });
export const warn = (title: T, text: T): Src => ({ type: "callout", tone: "warn", title, text });
export const img = (shot: string, caption: T, ...marks: [string, T][]): Src => ({ type: "image", shot, caption, marks });
export const code = (filename: string, lang: string, c: string): Src => ({ type: "code", filename, lang, code: c });

export const CAT = {
  start: ["Getting started", "Bắt đầu"] as T,
  design: ["Test design", "Thiết kế test"] as T,
  run: ["Running tests", "Chạy test"] as T,
  ai: ["AI & insights", "AI & phân tích"] as T,
  auto: ["Automation", "Tự động hoá"] as T,
  integ: ["Integrations", "Tích hợp"] as T,
  admin: ["Administration", "Quản trị"] as T,
};

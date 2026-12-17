"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  Globe,
  Info,
  Lightbulb,
  AlertTriangle,
  Menu,
  Search,
  X,
} from "lucide-react";
import { PORTAL_ARTICLES, type PortalDocArticle, type PortalDocBlock } from "@/lib/docs/portal-articles";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u00C0-\u024F\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function CodeBlock({ block }: { block: Extract<PortalDocBlock, { type: "code" }> }) {
  const [copied, setCopied] = React.useState(false);
  const copy = () => {
    void navigator.clipboard.writeText(block.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-[#0f1117] text-[#e6edf3]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 text-xs text-white/60">
        <span className="font-mono">{block.filename || block.lang || "code"}</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] hover:bg-white/10 hover:text-white"
        >
          {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-6">
        <code>{block.code}</code>
      </pre>
    </div>
  );
}

export function DocsPortal() {
  const params = useSearchParams();
  const router = useRouter();
  const [lang, setLang] = React.useState<"en" | "vi">(
    params.get("lang") === "vi" ? "vi" : "en",
  );
  const [query, setQuery] = React.useState("");
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);

  const articles = PORTAL_ARTICLES[lang];
  const requestedId = params.get("article") || "getting-started";
  const active: PortalDocArticle =
    articles.find((a) => a.id === requestedId) ?? articles[0];

  const activeIdx = articles.findIndex((a) => a.id === active.id);
  const prev = activeIdx > 0 ? articles[activeIdx - 1] : null;
  const next = activeIdx < articles.length - 1 ? articles[activeIdx + 1] : null;

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.desc.toLowerCase().includes(q) ||
        a.cat.toLowerCase().includes(q),
    );
  }, [articles, query]);

  const categories = React.useMemo(() => {
    const map = new Map<string, PortalDocArticle[]>();
    for (const art of filtered) {
      const list = map.get(art.cat) ?? [];
      list.push(art);
      map.set(art.cat, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const headings = React.useMemo(
    () =>
      active.blocks
        .filter((b): b is Extract<PortalDocBlock, { type: "h2" | "h3" }> =>
          b.type === "h2" || b.type === "h3",
        )
        .map((b) => ({ text: b.text, id: slugify(b.text), level: b.type })),
    [active],
  );

  const selectArticle = (id: string, nextLang = lang) => {
    setMobileNavOpen(false);
    router.replace(`/docs?article=${encodeURIComponent(id)}&lang=${nextLang}`, {
      scroll: true,
    });
  };

  return (
    <div className="h-full overflow-y-auto bg-background text-foreground">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/projects" className="flex items-center gap-2 font-semibold">
              <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
                V
              </span>
              <span>Veriqa</span>
            </Link>
            <span className="rounded bg-elevated px-2 py-0.5 text-xs font-medium text-muted-foreground">
              Docs
            </span>
          </div>

          <div className="relative hidden max-w-sm flex-1 md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === "vi" ? "Tìm tài liệu Veriqa..." : "Search Veriqa documentation..."}
              className="h-8 pl-8 text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="xs"
              onClick={() => {
                const nextLang = lang === "en" ? "vi" : "en";
                setLang(nextLang);
                selectArticle(active.id, nextLang);
              }}
            >
              <Globe className="mr-1 size-3.5" />
              {lang === "en" ? "EN" : "VI"}
            </Button>
            <Button size="xs" asChild>
              <Link href="/projects">
                <ArrowLeft className="mr-1 size-3.5" />
                {lang === "vi" ? "Mở ứng dụng" : "Open App"}
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* 3-Column Docs Body */}
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)_220px] lg:gap-8 lg:py-8">
        <div className="lg:hidden">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full justify-between"
            onClick={() => setMobileNavOpen((v) => !v)}
          >
            <span className="inline-flex items-center gap-2">
              {mobileNavOpen ? <X className="size-4" /> : <Menu className="size-4" />}
              {lang === "vi" ? "Danh mục tài liệu" : "Browse documentation"}
            </span>
            <span className="truncate text-xs text-muted-foreground">{active.title}</span>
          </Button>
        </div>

        {/* Left Navigation */}
        <aside className={cn("space-y-6 lg:sticky lg:top-20 lg:block lg:self-start", mobileNavOpen ? "block" : "hidden")}>
          <div className="relative md:hidden">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === "vi" ? "Tìm tài liệu..." : "Search docs..."}
              className="h-8 pl-8 text-xs"
            />
          </div>
          {categories.map(([cat, items]) => (
            <div key={cat} className="space-y-1.5">
              <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {cat}
              </div>
              <nav className="space-y-0.5">
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectArticle(item.id)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm transition",
                      item.id === active.id
                        ? "bg-primary/10 font-medium text-primary"
                        : "text-muted-foreground hover:bg-hover hover:text-foreground",
                    )}
                  >
                    <BookOpen className="size-3.5 shrink-0 opacity-70" />
                    <span className="truncate">{item.title}</span>
                  </button>
                ))}
              </nav>
            </div>
          ))}
        </aside>

        {/* Center Article */}
        <main className="min-w-0">
          <div className="mb-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>{active.cat}</span>
            <ChevronRight className="size-3.5" />
            <span className="text-foreground">{active.title}</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{active.title}</h1>
          <p className="mt-2 text-base text-muted-foreground">{active.desc}</p>

          <div className="mt-8 space-y-5 border-t border-border pt-6">
            {active.blocks.map((block, idx) => {
              if (block.type === "h2") {
                return (
                  <h2
                    key={idx}
                    id={slugify(block.text)}
                    className="scroll-mt-20 pt-3 text-xl font-semibold tracking-tight"
                  >
                    {block.text}
                  </h2>
                );
              }
              if (block.type === "h3") {
                return (
                  <h3
                    key={idx}
                    id={slugify(block.text)}
                    className="scroll-mt-20 pt-2 text-base font-semibold"
                  >
                    {block.text}
                  </h3>
                );
              }
              if (block.type === "p") {
                return (
                  <p key={idx} className="text-sm leading-7 text-foreground/90">
                    {block.text}
                  </p>
                );
              }
              if (block.type === "list") {
                return (
                  <ul key={idx} className="list-disc space-y-2 pl-5 text-sm leading-6 text-foreground/90">
                    {block.items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                );
              }
              if (block.type === "callout") {
                const Icon =
                  block.tone === "warn"
                    ? AlertTriangle
                    : block.tone === "tip"
                      ? Lightbulb
                      : Info;
                return (
                  <div
                    key={idx}
                    className="flex gap-3 rounded-xl border border-primary/25 bg-primary/5 p-4 text-sm"
                  >
                    <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
                    <div className="space-y-1">
                      <div className="font-semibold text-foreground">{block.title}</div>
                      <p className="text-xs leading-relaxed text-muted-foreground">{block.text}</p>
                    </div>
                  </div>
                );
              }
              return <CodeBlock key={idx} block={block} />;
            })}
          </div>

          {/* Prev / Next Footer */}
          <div className="mt-12 grid gap-3 border-t border-border pt-6 sm:grid-cols-2">
            {prev ? (
              <button
                type="button"
                onClick={() => selectArticle(prev.id)}
                className="flex flex-col items-start rounded-xl border border-border bg-surface p-4 text-left transition hover:border-border-strong"
              >
                <span className="text-xs text-muted-foreground">
                  {lang === "vi" ? "← Bài trước" : "← Previous"}
                </span>
                <span className="mt-1 text-sm font-medium">{prev.title}</span>
              </button>
            ) : (
              <div />
            )}
            {next && (
              <button
                type="button"
                onClick={() => selectArticle(next.id)}
                className="flex flex-col items-end rounded-xl border border-border bg-surface p-4 text-right transition hover:border-border-strong"
              >
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  {lang === "vi" ? "Bài tiếp theo" : "Next"}
                  <ArrowRight className="size-3" />
                </span>
                <span className="mt-1 text-sm font-medium">{next.title}</span>
              </button>
            )}
          </div>
        </main>

        {/* Right TOC */}
        <aside className="hidden lg:sticky lg:top-20 lg:block lg:self-start">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {lang === "vi" ? "Trong trang này" : "On this page"}
          </div>
          <nav className="mt-3 space-y-1.5 border-l border-border pl-3">
            {headings.map((h) => (
              <a
                key={h.id}
                href={`#${h.id}`}
                className={cn(
                  "block text-xs text-muted-foreground transition hover:text-foreground",
                  h.level === "h3" && "pl-2",
                )}
              >
                {h.text}
              </a>
            ))}
          </nav>
        </aside>
      </div>
    </div>
  );
}

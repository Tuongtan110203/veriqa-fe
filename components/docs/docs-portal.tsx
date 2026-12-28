"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Bug,
  Check,
  ChevronRight,
  ClipboardList,
  Clock,
  Code2,
  Compass,
  Copy,
  CreditCard,
  FileText,
  GitBranch,
  GitPullRequest,
  Globe,
  Hash,
  Images,
  Info,
  Keyboard,
  Layers,
  LayoutGrid,
  LifeBuoy,
  Lightbulb,
  Lock,
  type LucideIcon,
  Menu,
  MessageSquare,
  PlayCircle,
  Plug,
  Rocket,
  ScanEye,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  ThumbsDown,
  ThumbsUp,
  Users,
  Wand2,
  X,
} from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { PORTAL_ARTICLES, type PortalDocArticle, type PortalDocBlock } from "@/lib/docs/portal-articles";
import { cn } from "@/lib/utils";
import { DocFigure, DocSteps, rich } from "./doc-figure";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9À-ɏ\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

/** An icon per guide, so the sidebar reads at a glance. */
const ARTICLE_ICON: Record<string, LucideIcon> = {
  "getting-started": Rocket,
  "workspaces-projects": Users,
  roles: ShieldCheck,
  billing: CreditCard,
  "account-security": Lock,
  requirements: FileText,
  "test-generator": Wand2,
  "test-cases": ClipboardList,
  "shared-steps-plans": Layers,
  "manual-runs": PlayCircle,
  "ci-reporter": Terminal,
  "github-actions": GitBranch,
  bugs: Bug,
  "failure-analysis": Sparkles,
  assistant: Bot,
  analytics: BarChart3,
  "automation-scripts": Code2,
  "pr-impact": GitPullRequest,
  "self-healing": ScanEye,
  "visual-regression": Images,
  "ai-explorer": Compass,
  "all-features": LayoutGrid,
  "personal-settings": Keyboard,
  "import-export": ArrowLeftRight,
  "environments-statuses": SlidersHorizontal,
  "reports-sharing": Share2,
  "flaky-tests": ShieldAlert,
  "slack-jira": MessageSquare,
  mcp: Plug,
  notifications: Bell,
};
/** "PR Impact Analysis (Team)" → the name and the plan it needs. */
const splitPlan = (title: string) => {
  const m = /^(.*?)\s*\((Team|Business|Enterprise)\)\s*$/.exec(title);
  return m ? { name: m[1], plan: m[2] } : { name: title, plan: null as string | null };
};
const textOf = (a: PortalDocArticle) =>
  a.blocks
    .map((b) => {
      if (b.type === "list") return b.items.join(" ");
      if (b.type === "steps") return b.items.map((x) => `${x.title} ${x.text}`).join(" ");
      if (b.type === "table") return [b.head, ...b.rows].flat().join(" ");
      if (b.type === "features") return b.groups.flatMap((g) => [g.name, ...g.items.map((f) => `${f.name} ${f.text}`)]).join(" ");
      return "text" in b ? b.text : "";
    })
    .join(" ");
const minutesToRead = (a: PortalDocArticle) => Math.max(1, Math.round(textOf(a).split(/\s+/).length / 200));

/** Headings of the page, in order; used by the "On this page" list. */
type Heading = { text: string; id: string; level: "h2" | "h3" };

const CALLOUT_STYLE = {
  info: { border: "border-l-primary", icon: Info, iconClass: "text-primary", label: { en: "Note", vi: "Ghi chú" } },
  tip: { border: "border-l-pass", icon: Lightbulb, iconClass: "text-pass", label: { en: "Tip", vi: "Mẹo" } },
  warn: { border: "border-l-flaky", icon: AlertTriangle, iconClass: "text-flaky", label: { en: "Warning", vi: "Lưu ý" } },
} as const;

function CodeBlock({ block, lang }: { block: Extract<PortalDocBlock, { type: "code" }>; lang: "en" | "vi" }) {
  const [copied, setCopied] = React.useState(false);
  const copy = () => {
    void navigator.clipboard?.writeText(block.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-elevated">
      <div className="flex items-center justify-between border-b border-border px-4 py-2 text-xs text-muted-foreground">
        <span className="font-mono">{block.filename || block.lang || "code"}</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-2xs transition hover:bg-hover hover:text-foreground"
        >
          {copied ? <Check className="size-3 text-pass" /> : <Copy className="size-3" />}
          {copied ? (lang === "vi" ? "Đã chép" : "Copied") : lang === "vi" ? "Chép" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[0.78125rem] leading-6 text-foreground">
        <code>{block.code}</code>
      </pre>
    </div>
  );
}

function HeadingLink({ id, className, children, Tag }: { id: string; className: string; children: React.ReactNode; Tag: "h2" | "h3" }) {
  return (
    <Tag id={id} className={cn("group scroll-mt-24", className)}>
      {children}
      <a
        href={`#${id}`}
        aria-label="Link to this section"
        className="ml-2 inline-flex size-5 translate-y-[-2px] items-center justify-center rounded text-faint opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100"
      >
        <Hash className="size-3.5" />
      </a>
    </Tag>
  );
}

const PlanPill = ({ plan }: { plan: string }) => <span className="shrink-0 rounded-full bg-primary/10 px-1.5 py-0.5 text-[0.625rem] font-bold text-primary">{plan}</span>;

function DocTable({ block }: { block: Extract<PortalDocBlock, { type: "table" }> }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full min-w-[34rem] border-collapse text-left text-sm leading-6">
        <thead>
          <tr className="border-b border-border bg-elevated/60">
            {block.head.map((h, i) => (
              <th key={i} scope="col" className="px-4 py-2 text-[0.8125rem] font-semibold">
                {rich(h)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {block.rows.map((r, i) => (
            <tr key={i} className="align-top">
              {r.map((c, j) => (
                <td key={j} className={cn("px-4 py-2.5", j === 0 ? "font-medium text-foreground" : "text-foreground/85")}>
                  {rich(c)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The list of everything the platform does; each entry opens its guide. */
function DocFeatures({ block, onOpen }: { block: Extract<PortalDocBlock, { type: "features" }>; onOpen: (article: string) => void }) {
  return (
    <>
      {block.groups.map((g) => (
        <React.Fragment key={g.name}>
          <HeadingLink Tag="h2" id={slugify(g.name)} className="mt-9 text-xl font-semibold tracking-tight first:mt-6">
            {g.name}
          </HeadingLink>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {g.items.map((f) => (
              <li key={f.name}>
                <button
                  type="button"
                  onClick={() => onOpen(f.article)}
                  className="group flex h-full w-full items-start gap-3 rounded-xl border border-border bg-surface p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-primary/[0.03]"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                    {React.createElement(ARTICLE_ICON[f.article] ?? BookOpen, { className: "size-4" })}
                  </span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold group-hover:text-primary">
                      {f.name} {f.plan && <PlanPill plan={f.plan} />}
                    </span>
                    <span className="mt-0.5 block text-[0.8125rem] leading-5 text-muted-foreground">{f.text}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </React.Fragment>
      ))}
    </>
  );
}

export function DocsPortal() {
  const params = useSearchParams();
  const router = useRouter();
  const [lang, setLang] = React.useState<"en" | "vi">(params.get("lang") === "vi" ? "vi" : "en");
  const [query, setQuery] = React.useState("");
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [activeHeading, setActiveHeading] = React.useState<string | null>(null);

  const articles = PORTAL_ARTICLES[lang];
  const requestedId = params.get("article") || "getting-started";
  const active: PortalDocArticle = articles.find((a) => a.id === requestedId) ?? articles[0];

  const activeIdx = articles.findIndex((a) => a.id === active.id);
  const prev = activeIdx > 0 ? articles[activeIdx - 1] : null;
  const next = activeIdx < articles.length - 1 ? articles[activeIdx + 1] : null;

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter(
      (a) => a.title.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q) || a.cat.toLowerCase().includes(q) || textOf(a).toLowerCase().includes(q),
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

  const headings = React.useMemo<Heading[]>(
    () =>
      active.blocks
        .flatMap((b): { text: string; type: "h2" | "h3" }[] =>
          b.type === "h2" || b.type === "h3" ? [b] : b.type === "features" ? b.groups.map((g) => ({ text: g.name, type: "h2" })) : [],
        )
        .map((b) => ({ text: b.text, id: slugify(b.text), level: b.type })),
    [active],
  );

  // highlight the section being read in "On this page"
  React.useEffect(() => {
    setActiveHeading(headings[0]?.id ?? null);
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).map((e) => e.target.id);
        if (visible.length) setActiveHeading(visible[0]);
      },
      { rootMargin: "-80px 0px -65% 0px" },
    );
    headings.forEach((h) => {
      const el = document.getElementById(h.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [headings]);

  const selectArticle = (id: string, nextLang = lang) => {
    setMobileNavOpen(false);
    router.replace(`/docs?article=${encodeURIComponent(id)}&lang=${nextLang}`, { scroll: true });
  };

  const searchInput = (className: string) => (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={lang === "vi" ? "Tìm trong tài liệu…" : "Search the docs…"}
        aria-label={lang === "vi" ? "Tìm trong tài liệu" : "Search the docs"}
        className="h-9 pl-8 text-sm"
      />
    </div>
  );

  return (
    <div className="h-dvh overflow-y-auto bg-background text-foreground">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[90rem] items-center gap-4 px-4 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Veriqa">
            <Logo />
          </Link>
          <span className="hidden h-5 w-px bg-border sm:block" aria-hidden="true" />
          <span className="hidden text-sm font-semibold text-muted-foreground sm:inline">{lang === "vi" ? "Tài liệu" : "Documentation"}</span>

          <div className="ml-auto hidden w-full max-w-sm md:block">{searchInput("")}</div>

          <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
            <Link href="/contact" className="hidden rounded-lg px-2.5 py-1.5 text-sm font-medium text-muted-foreground transition hover:bg-hover hover:text-foreground lg:inline">
              {lang === "vi" ? "Liên hệ" : "Contact"}
            </Link>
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
                {lang === "vi" ? "Mở ứng dụng" : "Open app"}
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[90rem] grid-cols-1 lg:grid-cols-[15.75rem_minmax(0,1fr)_13.25rem]">
        {/* Mobile: open the navigation */}
        <div className="border-b border-border p-4 lg:hidden">
          <Button type="button" variant="outline" size="sm" className="w-full justify-between" onClick={() => setMobileNavOpen((v) => !v)}>
            <span className="inline-flex items-center gap-2">
              {mobileNavOpen ? <X className="size-4" /> : <Menu className="size-4" />}
              {lang === "vi" ? "Danh mục tài liệu" : "Browse documentation"}
            </span>
            <span className="truncate text-xs text-muted-foreground">{active.title}</span>
          </Button>
        </div>

        {/* Left: navigation grouped by category */}
        <aside
          className={cn(
            "border-r border-border px-4 py-6 lg:sticky lg:top-14 lg:block lg:h-[calc(100dvh-3.5rem)] lg:overflow-y-auto lg:py-8",
            mobileNavOpen ? "block" : "hidden",
          )}
        >
          <div className="mb-6 md:hidden">{searchInput("")}</div>
          {categories.length === 0 && (
            <p className="px-2 text-sm text-muted-foreground">{lang === "vi" ? "Không có bài nào khớp." : "No article matches."}</p>
          )}
          <div className="space-y-6">
            {categories.map(([cat, items]) => (
              <div key={cat}>
                <div className="mb-1.5 px-2.5 text-xs font-semibold text-foreground">{cat}</div>
                <nav className="space-y-0.5">
                  {items.map((item) => {
                    const isActive = item.id === active.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectArticle(item.id)}
                        aria-current={isActive ? "page" : undefined}
                        className={cn(
                          "relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm transition",
                          isActive
                            ? "bg-primary-soft font-medium text-primary"
                            : "text-muted-foreground hover:bg-hover hover:text-foreground",
                        )}
                      >
                        {isActive && <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary" />}
                        {React.createElement(ARTICLE_ICON[item.id] ?? BookOpen, { className: cn("size-4 shrink-0", isActive ? "text-primary" : "opacity-60") })}
                        <span className="min-w-0 flex-1 leading-snug">{splitPlan(item.title).name}</span>
                        {splitPlan(item.title).plan && <PlanPill plan={splitPlan(item.title).plan!} />}
                      </button>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>
        </aside>

        {/* Centre: the article */}
        <main className="min-w-0 px-5 py-7 sm:px-8 lg:py-8">
          <article className="mx-auto max-w-[56rem]">
            <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
              <span>{active.cat}</span>
              <ChevronRight className="size-3.5" />
              <span className="truncate text-foreground">{active.title}</span>
            </nav>

            <div className="flex items-start gap-4">
              <span className="mt-1 hidden size-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary sm:grid">
                {React.createElement(ARTICLE_ICON[active.id] ?? BookOpen, { className: "size-6" })}
              </span>
              <div className="min-w-0">
                <h1 className="text-3xl font-bold tracking-[-0.025em] sm:text-[2.125rem] sm:leading-[1.15]">{splitPlan(active.title).name}</h1>
                <p className="mt-2 text-base leading-[1.6] text-muted-foreground">{active.desc}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1">
                    <Clock className="size-3.5" /> {lang === "vi" ? `${minutesToRead(active)} phút đọc` : `${minutesToRead(active)} min read`}
                  </span>
                  {splitPlan(active.title).plan && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/[0.06] px-2.5 py-1 font-semibold text-primary">
                      {lang === "vi" ? `Có từ gói ${splitPlan(active.title).plan}` : `${splitPlan(active.title).plan} plan and above`}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-border pt-1">
              {active.blocks.map((block, idx) => {
                if (block.type === "h2") {
                  return (
                    <HeadingLink key={idx} Tag="h2" id={slugify(block.text)} className="mt-9 text-xl font-semibold tracking-tight first:mt-6">
                      {block.text}
                    </HeadingLink>
                  );
                }
                if (block.type === "h3") {
                  return (
                    <HeadingLink key={idx} Tag="h3" id={slugify(block.text)} className="mt-6 text-base font-semibold">
                      {block.text}
                    </HeadingLink>
                  );
                }
                if (block.type === "p") {
                  return (
                    <p key={idx} className="mt-3 text-[0.9375rem] leading-[1.65] text-foreground/90">
                      {rich(block.text)}
                    </p>
                  );
                }
                if (block.type === "list") {
                  return (
                    <ul key={idx} className="mt-3 space-y-1.5 text-[0.9375rem] leading-[1.65] text-foreground/90">
                      {block.items.map((item, i) => (
                        <li key={i} className="flex gap-3">
                          <span className="mt-[0.625rem] size-1.5 shrink-0 rounded-full bg-primary/70" />
                          <span className="min-w-0">{rich(item)}</span>
                        </li>
                      ))}
                    </ul>
                  );
                }
                if (block.type === "table") return <DocTable key={idx} block={block} />;
                if (block.type === "features") return <DocFeatures key={idx} block={block} onOpen={selectArticle} />;
                if (block.type === "image") {
                  return <DocFigure key={idx} shot={block.shot} caption={block.caption} marks={block.marks} />;
                }
                if (block.type === "steps") {
                  return <DocSteps key={idx} items={block.items} />;
                }
                if (block.type === "callout") {
                  const style = CALLOUT_STYLE[block.tone];
                  const Icon = style.icon;
                  return (
                    <div key={idx} className={cn("mt-4 flex gap-3 rounded-r-xl border border-l-4 border-border bg-surface px-4 py-3", style.border)}>
                      <Icon className={cn("mt-0.5 size-4 shrink-0", style.iconClass)} />
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-semibold text-foreground">
                          <span className="sr-only">{style.label[lang]}: </span>
                          {block.title}
                        </div>
                        <p className="text-sm leading-6 text-muted-foreground">{rich(block.text)}</p>
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={idx} className="mt-4">
                    <CodeBlock block={block} lang={lang} />
                  </div>
                );
              })}
            </div>

            <DocFeedback key={active.id} lang={lang} />

            {/* Previous / next */}
            <div className="mt-8 grid gap-3 border-t border-border pt-8 sm:grid-cols-2">
              {prev ? (
                <button
                  type="button"
                  onClick={() => selectArticle(prev.id)}
                  className="group flex flex-col items-start rounded-xl border border-border bg-surface p-4 text-left transition hover:border-border-strong"
                >
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <ArrowLeft className="size-3" />
                    {lang === "vi" ? "Bài trước" : "Previous"}
                  </span>
                  <span className="mt-1 text-sm font-medium group-hover:text-primary">{splitPlan(prev.title).name}</span>
                </button>
              ) : (
                <div />
              )}
              {next && (
                <button
                  type="button"
                  onClick={() => selectArticle(next.id)}
                  className="group flex flex-col items-end rounded-xl border border-border bg-surface p-4 text-right transition hover:border-border-strong"
                >
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    {lang === "vi" ? "Bài tiếp theo" : "Next"}
                    <ArrowRight className="size-3" />
                  </span>
                  <span className="mt-1 text-sm font-medium group-hover:text-primary">{splitPlan(next.title).name}</span>
                </button>
              )}
            </div>
          </article>
        </main>

        {/* Right: on this page */}
        <aside className="hidden py-8 lg:sticky lg:top-14 lg:block lg:h-[calc(100dvh-3.5rem)] lg:overflow-y-auto lg:py-10 lg:pr-6">
          {headings.length > 0 && (
            <>
              <div className="text-xs font-semibold text-muted-foreground">{lang === "vi" ? "Trong trang này" : "On this page"}</div>
              <nav className="mt-3 space-y-0.5 border-l border-border">
                {headings.map((h) => {
                  const isActive = activeHeading === h.id;
                  return (
                    <a
                      key={h.id}
                      href={`#${h.id}`}
                      className={cn(
                        "-ml-px block border-l py-1 text-[0.8125rem] leading-5 transition",
                        h.level === "h3" ? "pl-6" : "pl-3",
                        isActive ? "border-primary font-medium text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {h.text}
                    </a>
                  );
                })}
              </nav>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

/** "Was this page helpful?" and where to get more help. */
function DocFeedback({ lang }: { lang: "en" | "vi" }) {
  const [vote, setVote] = React.useState<"up" | "down" | null>(null);
  const vi = lang === "vi";
  return (
    <div className="mt-14 grid gap-3 sm:grid-cols-2">
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface p-5">
        <p className="text-sm font-semibold">{vi ? "Trang này có hữu ích không?" : "Was this page helpful?"}</p>
        {vote ? (
          <p className="text-sm text-muted-foreground">
            {vote === "up" ? (vi ? "Cảm ơn bạn!" : "Thanks for letting us know!") : vi ? "Cảm ơn — hãy cho chúng tôi biết còn thiếu gì qua trang Liên hệ." : "Thanks — tell us what was missing on the Contact page."}
          </p>
        ) : (
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setVote("up")}>
              <ThumbsUp /> {vi ? "Có" : "Yes"}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setVote("down")}>
              <ThumbsDown /> {vi ? "Chưa" : "Not really"}
            </Button>
          </div>
        )}
      </div>
      <Link href="/contact" className="group flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/[0.04] p-5 transition hover:border-primary/40">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-white">
          <LifeBuoy className="size-4" />
        </span>
        <span>
          <span className="block text-sm font-semibold">{vi ? "Vẫn cần giúp?" : "Still need help?"}</span>
          <span className="mt-0.5 block text-[0.8125rem] leading-5 text-muted-foreground">
            {vi ? "Hỏi Ask AI trong ứng dụng, hoặc nhắn cho đội Veriqa — trả lời trong một ngày làm việc." : "Ask AI in the app, or message the Veriqa team — we reply within one business day."}
          </span>
          <span className="mt-2 inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-primary">
            {vi ? "Liên hệ" : "Contact us"} <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
          </span>
        </span>
      </Link>
    </div>
  );
}

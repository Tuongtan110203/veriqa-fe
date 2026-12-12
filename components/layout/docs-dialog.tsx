"use client";
import * as React from "react";
import { ArrowLeft, ArrowUpRight, BookOpen, Code2, FileText, PlayCircle, Sparkles, Zap } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/shared/primitives";
import { docArticles, type DocArticle, type DocBlock } from "@/lib/docs/articles";
import { getLocale, t } from "@/lib/i18n";
import { useUI } from "./ui-store";

const ICON: Record<DocArticle["id"], typeof Zap> = { quickstart: Zap, requirements: FileText, generation: Sparkles, scripts: Code2, ci: PlayCircle, failures: BookOpen };

const text = (b: DocBlock) => ("h" in b ? b.h : "p" in b ? b.p : "list" in b ? b.list.join(" ") : b.code);

function Block({ b }: { b: DocBlock }) {
  if ("h" in b) return <h3 className="pt-2 text-sm font-semibold">{b.h}</h3>;
  if ("p" in b) return <p className="text-sm text-muted-foreground">{b.p}</p>;
  if ("code" in b) return <pre className="overflow-x-auto rounded-md bg-elevated p-3 font-mono text-2xs">{b.code}</pre>;
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
      {b.list.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </ul>
  );
}

export function DocsDialog() {
  const { docsOpen, setDocsOpen } = useUI();
  const [q, setQ] = React.useState("");
  const [openId, setOpenId] = React.useState<DocArticle["id"] | null>(null);
  const docs = docArticles(getLocale());
  const article = docs.find((d) => d.id === openId);
  const needle = q.toLowerCase();
  const list = docs.filter((d) => [d.title, d.desc, d.cat, ...d.blocks.map(text)].join(" ").toLowerCase().includes(needle));

  return (
    <Dialog open={docsOpen} onOpenChange={(o) => { setDocsOpen(o); if (!o) setOpenId(null); }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{article ? article.title : t("Documentation")}</DialogTitle>
          <DialogDescription>{article ? article.desc : t("Guides and references for Veriqa.")}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[70vh] overflow-y-auto p-4">
          {article ? (
            <div className="space-y-3">
              <Button variant="ghost" size="xs" onClick={() => setOpenId(null)}>
                <ArrowLeft /> {t("All guides")}
              </Button>
              {article.blocks.map((b, i) => (
                <Block key={i} b={b} />
              ))}
            </div>
          ) : (
            <>
              <SearchInput value={q} onChange={setQ} placeholder={t("Search documentation…")} className="mb-3" />
              <div className="space-y-1">
                {list.map((d) => {
                  const Icon = ICON[d.id];
                  return (
                    <button key={d.id} onClick={() => setOpenId(d.id)} className="group flex w-full items-start gap-3 rounded-md p-2.5 text-left transition hover:bg-hover">
                      <span className="mt-0.5 flex size-7 items-center justify-center rounded-md border border-border bg-elevated text-muted-foreground">
                        <Icon className="size-3.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{d.title}</span>
                        <span className="block text-xs text-muted-foreground">{d.desc}</span>
                      </span>
                      <span className="text-2xs text-faint">{d.cat}</span>
                      <ArrowUpRight aria-hidden className="reveal-on-hover size-3.5 text-faint" />
                    </button>
                  );
                })}
                {list.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">{t("No guides match “{q}”.", { q })}</p>}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

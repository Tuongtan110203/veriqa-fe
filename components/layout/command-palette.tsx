"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Dialog as DialogPrimitive } from "radix-ui";
import { FolderKanban, ListChecks, Loader2, Moon, PlayCircle, Plus, Sparkles, Upload, Settings, FileCode2 } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Kbd } from "@/components/ui/input";
import { type ApiTestCase, testCasesApi } from "@/lib/api/test-management.api";
import { executions, scripts } from "@/lib/mock-data";
import { RESULT_LABEL } from "@/lib/test-cases/labels";
import { useWorkspaceProjects } from "@/lib/projects/use-workspace-projects";
import { RunStatusBadge, ResultIcon } from "@/components/shared/status";
import { allNav } from "./nav";
import { useUI } from "./ui-store";
import { atLeast, useSession } from "@/lib/session";

/** Test cases matching the palette query, across the workspace's projects (first 6, 5 hits each). */
function useCaseSearch(query: string, projectIds: string[]) {
  const [hits, setHits] = React.useState<ApiTestCase[]>([]);
  const [loading, setLoading] = React.useState(false);
  const key = projectIds.slice(0, 6).join(",");
  React.useEffect(() => {
    const q = query.trim();
    if (q.length < 2 || !key) {
      setHits([]);
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    const t = setTimeout(() => {
      Promise.all(key.split(",").map((id) => testCasesApi.list(id, { q, pageSize: 5 }).then((r) => r.data).catch(() => [])))
        .then((lists) => alive && setHits(lists.flat()))
        .finally(() => alive && setLoading(false));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [query, key]);
  return { hits, loading };
}

export function CommandPalette() {
  const { commandOpen, setCommandOpen, openAssistant } = useUI();
  const { workspace } = useSession();
  const canEdit = atLeast(workspace?.role, "member");
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { projects } = useWorkspaceProjects(commandOpen);
  const [query, setQuery] = React.useState("");
  const { hits, loading } = useCaseSearch(commandOpen ? query : "", (projects ?? []).map((p) => p.id));
  React.useEffect(() => {
    if (!commandOpen) setQuery("");
  }, [commandOpen]);
  const go = (href: string) => {
    setCommandOpen(false);
    router.push(href);
  };

  return (
    <DialogPrimitive.Root open={commandOpen} onOpenChange={setCommandOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="fixed left-1/2 top-[14vh] z-50 w-[calc(100%-32px)] max-w-[620px] -translate-x-1/2 overflow-hidden rounded-xl border border-border-strong bg-surface shadow-pop outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.98]">
          <DialogPrimitive.Title className="sr-only">Search</DialogPrimitive.Title>
          <Command loop>
            <CommandInput placeholder="Search or type a command…" autoFocus value={query} onValueChange={setQuery} />
            <CommandList>
              <CommandEmpty>
                {loading ? (
                  <span className="inline-flex items-center gap-2"><Loader2 className="size-3.5 animate-spin" /> Searching test cases…</span>
                ) : (
                  <>No results. Try a project name or key, a test case title or id like &quot;VPW-1043&quot;.</>
                )}
              </CommandEmpty>
              <CommandGroup heading="Actions">
                <CommandItem onSelect={() => go("/test-generator")} value="generate tests ai">
                  <Sparkles className="!text-ai" /> Generate test cases with AI
                </CommandItem>
                {canEdit && (
                  <>
                    <CommandItem onSelect={() => go("/projects?new=1")} value="create new project">
                      <Plus /> Create project
                    </CommandItem>
                    <CommandItem onSelect={() => go("/requirements?upload=1")} value="upload requirement document">
                      <Upload /> Upload requirement document
                    </CommandItem>
                  </>
                )}
                <CommandItem
                  value="ask ai assistant"
                  onSelect={() => {
                    setCommandOpen(false);
                    openAssistant();
                  }}
                >
                  <Sparkles /> Ask AI Assistant <span className="ml-auto"><Kbd>⌘J</Kbd></span>
                </CommandItem>
                <CommandItem
                  value="toggle theme dark light"
                  onSelect={() => {
                    setTheme(resolvedTheme === "dark" ? "light" : "dark");
                    setCommandOpen(false);
                  }}
                >
                  <Moon /> Toggle theme
                </CommandItem>
              </CommandGroup>
              <CommandGroup heading="Navigate">
                {allNav.map((n) => (
                  <CommandItem key={n.href} onSelect={() => go(n.href)} value={`go ${n.label}`}>
                    <n.icon /> {n.label}
                  </CommandItem>
                ))}
                <CommandItem onSelect={() => go("/settings")} value="go settings">
                  <Settings /> Settings
                </CommandItem>
              </CommandGroup>
              {!!projects?.length && (
                <CommandGroup heading="Projects">
                  {projects.map((p) => (
                    <CommandItem key={p.id} onSelect={() => go(`/projects?focus=${p.id}`)} value={`${p.name} ${p.key} ${p.id}`}>
                      <FolderKanban /> {p.name}
                      <span className="ml-auto font-mono text-2xs text-faint">{p.key}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {hits.length > 0 && (
                <CommandGroup heading="Test cases">
                  {hits.map((t) => (
                    // value includes what the API matched on, so cmdk's own filter keeps the row
                    <CommandItem
                      key={t.id}
                      onSelect={() => go(`/test-cases?project=${t.projectId}&open=${t.id}`)}
                      value={`${t.code} ${t.title} ${t.module ?? ""} ${t.id}`}
                    >
                      <ListChecks /> <span className="font-mono text-xs text-muted-foreground">{t.code}</span>
                      <span className="truncate">{t.title}</span>
                      <span className="ml-auto"><ResultIcon result={RESULT_LABEL[t.lastResult]} /></span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              <CommandGroup heading="Executions">
                {executions.slice(0, 8).map((e) => (
                  <CommandItem key={e.id} onSelect={() => go(`/executions/${e.id}`)} value={`${e.id} ${e.name}`}>
                    <PlayCircle /> <span className="font-mono text-xs text-muted-foreground">{e.id}</span>
                    <span className="truncate">{e.name}</span>
                    <span className="ml-auto"><RunStatusBadge status={e.status} /></span>
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandGroup heading="Scripts">
                {scripts.map((s) => (
                  <CommandItem key={s.id} onSelect={() => go(`/automation?file=${s.id}`)} value={`${s.path}`}>
                    <FileCode2 /> <span className="font-mono text-xs">{s.path}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
            <div className="flex items-center gap-3 border-t border-border px-3 py-2 text-2xs text-faint">
              <span className="flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd> navigate</span>
              <span className="flex items-center gap-1"><Kbd>↵</Kbd> open</span>
              <span className="flex items-center gap-1"><Kbd>esc</Kbd> close</span>
            </div>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

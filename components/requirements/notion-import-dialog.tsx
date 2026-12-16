"use client";
import * as React from "react";
import {
  ArrowRight,
  Check,
  Database,
  ExternalLink,
  FileText,
  Info,
  Link2,
  Loader2,
  Plug,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Unplug,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Checkbox, Skeleton, Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SearchInput } from "@/components/shared/primitives";
import { errorMessage } from "@/lib/api/client";
import type { ApiProject } from "@/lib/api/projects.api";
import {
  type ApiNotionPagePreview,
  type ApiNotionSearchPage,
  type ApiRequirementDetail,
  type ApiWorkspaceNotionStatus,
  notionApi,
  requirementsApi,
} from "@/lib/api/requirements.api";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

export function NotionMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex size-4 items-center justify-center rounded-md bg-foreground font-serif text-2xs font-bold leading-none text-background", className)}>
      N
    </span>
  );
}

export function NotionImportDialog({
  open,
  onOpenChange,
  workspaceId,
  canManageConnection,
  projects,
  projectId,
  canAnalyze,
  onImported,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  workspaceId: string | null;
  canManageConnection: boolean;
  projects: ApiProject[];
  projectId: string | null;
  canAnalyze: boolean;
  onImported: (created: ApiRequirementDetail[]) => void;
}) {
  const [status, setStatus] = React.useState<ApiWorkspaceNotionStatus | null>(null);
  const [statusLoading, setStatusLoading] = React.useState(false);
  const [tokenInput, setTokenInput] = React.useState("");
  const [connecting, setConnecting] = React.useState(false);

  const [q, setQ] = React.useState("");
  const [pages, setPages] = React.useState<ApiNotionSearchPage[]>([]);
  const [pagesLoading, setPagesLoading] = React.useState(false);
  const [directUrl, setDirectUrl] = React.useState("");
  const [manualIds, setManualIds] = React.useState<string[]>([]);

  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [focusedId, setFocusedId] = React.useState<string | null>(null);
  const [preview, setPreview] = React.useState<ApiNotionPagePreview | null>(null);
  const [previewLoading, setPreviewLoading] = React.useState(false);

  const [targetProject, setTargetProject] = React.useState<string>(projectId ?? projects[0]?.id ?? "");
  const [analyze, setAnalyze] = React.useState(canAnalyze);
  const [importing, setImporting] = React.useState(false);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (projectId) setTargetProject(projectId);
    else if (projects[0]?.id) setTargetProject((prev) => prev || projects[0].id);
  }, [projectId, projects]);

  React.useEffect(() => {
    setAnalyze(canAnalyze);
  }, [canAnalyze]);

  const loadStatus = React.useCallback(async () => {
    if (!workspaceId) return;
    setStatusLoading(true);
    try {
      setStatus(await notionApi.get(workspaceId));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setStatusLoading(false);
    }
  }, [workspaceId]);

  const loadPages = React.useCallback(
    async (searchText: string) => {
      if (!workspaceId) return;
      setPagesLoading(true);
      setError("");
      try {
        const list = await notionApi.listPages(workspaceId, {
          q: searchText.trim() || undefined,
          projectId: targetProject || undefined,
        });
        setPages(list);
        setFocusedId((prev) => (prev && list.some((p) => p.id === prev) ? prev : list[0]?.id ?? null));
      } catch (e) {
        setError(errorMessage(e));
        setPages([]);
      } finally {
        setPagesLoading(false);
      }
    },
    [workspaceId, targetProject],
  );

  React.useEffect(() => {
    if (!open) return;
    setError("");
    void loadStatus();
  }, [open, loadStatus]);

  React.useEffect(() => {
    if (!open || !status?.connected) return;
    const timer = window.setTimeout(() => void loadPages(q), 240);
    return () => window.clearTimeout(timer);
  }, [open, status?.connected, q, targetProject, loadPages]);

  React.useEffect(() => {
    if (!open || !status?.connected || !workspaceId || !focusedId) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    setPreviewLoading(true);
    notionApi
      .previewPage(workspaceId, focusedId)
      .then((res) => {
        if (!cancelled) setPreview(res);
      })
      .catch(() => {
        if (!cancelled) setPreview(null);
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, status?.connected, workspaceId, focusedId]);

  const connectToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId || !tokenInput.trim()) return;
    setConnecting(true);
    setError("");
    try {
      const next = await notionApi.connectToken(workspaceId, tokenInput.trim());
      setStatus(next);
      setTokenInput("");
      toast.success(t("Notion workspace connected"));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setConnecting(false);
    }
  };

  const connectOAuth = async () => {
    if (!workspaceId) return;
    setConnecting(true);
    setError("");
    try {
      const { url } = await notionApi.oauthStart(workspaceId, "/requirements");
      window.location.href = url;
    } catch (err) {
      setError(errorMessage(err));
      setConnecting(false);
    }
  };

  const disconnect = async () => {
    if (!workspaceId) return;
    setConnecting(true);
    try {
      await notionApi.disconnect(workspaceId);
      setStatus((s) => (s ? { ...s, connected: false, connection: null } : null));
      setPages([]);
      setSelectedIds([]);
      setManualIds([]);
      setPreview(null);
      toast.success(t("Notion disconnected"));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setConnecting(false);
    }
  };

  const addDirectUrl = () => {
    const val = directUrl.trim();
    if (!val) return;
    if (!manualIds.includes(val)) {
      setManualIds((prev) => [...prev, val]);
    }
    setFocusedId(val);
    setDirectUrl("");
    setError("");
  };

  const totalSelectedCount = selectedIds.length + manualIds.length;

  const handleImport = async () => {
    if (!targetProject) {
      setError("Select a target project first.");
      return;
    }
    const allIds = Array.from(new Set([...selectedIds, ...manualIds]));
    if (!allIds.length) {
      setError("Select at least one Notion page or paste a Notion page URL.");
      return;
    }
    setImporting(true);
    setError("");
    try {
      const created = await requirementsApi.importNotion(targetProject, {
        pageIds: allIds,
        autoAnalyze: canAnalyze ? analyze : false,
      });
      setSelectedIds([]);
      setManualIds([]);
      onImported(created);
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setImporting(false);
    }
  };

  const connected = !!status?.connected;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[880px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <NotionMark className="size-5 text-xs" />{" "}{t("Import requirements from Notion")}
          </DialogTitle>
          <DialogDescription>
            {t("Veriqa reads pages you share with your Notion integration, converts blocks to Markdown, and keeps source links for re-syncing.")}
          </DialogDescription>
        </DialogHeader>

        {statusLoading && !status ? (
          <div className="space-y-3 p-6">
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-36 w-full" />
          </div>
        ) : !connected ? (
          <div className="grid gap-5 p-6 md:grid-cols-[1fr_260px]">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-lg border border-border-strong bg-elevated">
                  <Plug className="size-4" />
                </span>
                <div>
                  <div className="text-sm font-semibold">{t("Connect your Notion workspace")}</div>
                  <div className="text-xs text-muted-foreground">
                    {t("Authorize once per Veriqa workspace; members can browse & import shared spec pages.")}
                  </div>
                </div>
              </div>

              {canManageConnection ? (
                <>
                  {status?.oauthEnabled && (
                    <div className="rounded-lg border border-border bg-elevated/40 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-xs text-muted-foreground">
                          {t("Authorize directly with Notion OAuth")}
                        </div>
                        <Button type="button" size="sm" onClick={() => void connectOAuth()} disabled={connecting}>
                          <NotionMark className="bg-background text-foreground" />{" "}{t("Connect via OAuth")}
                        </Button>
                      </div>
                    </div>
                  )}

                  <form onSubmit={(e) => void connectToken(e)} className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <Label htmlFor="notion-token-input">{t("Notion Integration Token")}</Label>
                      <a
                        href="https://www.notion.so/profile/integrations"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        {t("Open Notion integrations")}{" "}<ExternalLink className="size-3" />
                      </a>
                    </div>
                    <Input
                      id="notion-token-input"
                      type="password"
                      value={tokenInput}
                      onChange={(e) => {
                        setTokenInput(e.target.value);
                        setError("");
                      }}
                      placeholder={t("ntn_... or secret_...")}
                      required
                    />
                    <p className="text-2xs text-muted-foreground">
                      {t("In Notion, create an internal integration, copy its secret, and click")}{" "}<strong>{t("Connections → Add connection")}</strong>{" "}{t("on the spec pages you want Veriqa to read.")}
                    </p>
                    {error && <p className="text-xs text-fail">{error}</p>}
                    <Button type="submit" disabled={connecting || !tokenInput.trim()}>
                      {connecting ? <Loader2 className="size-4 animate-spin" /> : <NotionMark className="bg-background text-foreground" />}
                      {connecting ? t("Verifying token…") : t("Connect Notion")}
                    </Button>
                  </form>
                </>
              ) : (
                <div className="rounded-lg border border-border bg-elevated/40 p-4 text-xs text-muted-foreground">
                  {t("Ask a workspace")}{" "}<strong>{t("Admin")}</strong>{" "}{t("or")}{" "}<strong>{t("Owner")}</strong>{" "}{t("to connect Notion in")}{" "}
                  <strong>{t("Settings → Workspace → Integrations")}</strong>.
                </div>
              )}
            </div>

            <div className="space-y-2 rounded-md border border-border bg-elevated/30 p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium">
                <ShieldCheck className="size-3.5 text-pass" />{" "}{t("Requested access")}
              </div>
              {[
                t("Read pages you share with the integration"),
                t("Read database rows and properties"),
                t("Check last-edited timestamps for sync"),
                t("Never modifies or deletes Notion pages"),
              ].map((t) => (
                <div key={t} className="flex items-start gap-2 text-xs text-muted-foreground">
                  <Check className="mt-0.5 size-3 shrink-0 text-foreground" />
                  {t}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 text-pass">
                <span className="size-1.5 rounded-full bg-pass" />{" "}{t("Connected")}
              </span>
              <span className="font-medium text-foreground">{status?.connection?.notionWorkspaceName}</span>
              <span className="font-mono text-2xs text-faint">••••{status?.connection?.tokenLast4}</span>
              <div className="ml-auto flex items-center gap-1.5">
                <Button size="xs" variant="ghost" onClick={() => void loadPages(q)} disabled={pagesLoading}>
                  <RefreshCw className={cn("size-3", pagesLoading && "animate-spin")} />{" "}{t("Refresh")}
                </Button>
                {canManageConnection && (
                  <Button size="xs" variant="ghost" onClick={() => void disconnect()} disabled={connecting}>
                    <Unplug className="size-3" />{" "}{t("Disconnect")}
                  </Button>
                )}
              </div>
            </div>
            <div className="flex items-start gap-2 border-b border-warn/25 bg-warn/10 px-5 py-2.5 text-xs leading-relaxed text-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0 text-warn" />
              <div>
                <strong className="font-semibold text-warn">{t("Missing a page?")}</strong>{" "}
                <span className="text-foreground/90">
                  {t("In Notion, open the page (or a parent page) → ··· → Connections → add Veriqa, then click Refresh. Child pages inside a shared parent page appear automatically.")}
                </span>
              </div>
            </div>

            <div className="grid md:grid-cols-[1fr_320px]">
              {/* Left: Search + Page list + Direct URL */}
              <div className="border-b border-border md:border-b-0 md:border-r">
                <div className="space-y-2 border-b border-border p-3">
                  <SearchInput value={q} onChange={setQ} placeholder={t("Search shared Notion pages…")} />
                  <div className="flex gap-1.5">
                    <Input
                      value={directUrl}
                      onChange={(e) => setDirectUrl(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addDirectUrl();
                        }
                      }}
                      placeholder={t("Or paste Notion page URL / ID…")}
                      className="h-8 text-xs"
                    />
                    <Button type="button" size="xs" variant="secondary" onClick={addDirectUrl} disabled={!directUrl.trim()}>
                      <Link2 className="size-3" />{" "}{t("Add")}
                    </Button>
                  </div>
                  {manualIds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {manualIds.map((id) => (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-2xs font-medium text-primary"
                        >
                          <span className="max-w-[180px] truncate">{id}</span>
                          <button
                            type="button"
                            aria-label={t("Remove {0}", { 0: String(id) })}
                            onClick={() => setManualIds((prev) => prev.filter((x) => x !== id))}
                            className="hover:text-foreground"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="h-[290px] overflow-y-auto p-2">
                  {pagesLoading ? (
                    <div className="space-y-1.5 p-1">
                      {[0, 1, 2, 3, 4].map((i) => (
                        <Skeleton key={i} className="h-11 rounded-md" />
                      ))}
                    </div>
                  ) : pages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center p-6 text-center text-xs text-muted-foreground">
                      <p className="font-medium text-foreground">{t("No Notion pages found")}</p>
                      <p className="mt-1.5 max-w-xs leading-relaxed">
                        {t("In Notion, open the page → ··· → Connections → add Veriqa, then click Refresh (or paste the page URL above).")}
                      </p>
                      <p className="mt-2 max-w-xs text-[11px] text-faint">
                        {t("Tip: Share one parent page once — all new sub-pages inside it inherit access automatically.")}
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-1">
                      {pages.map((p) => {
                        const already = !!p.importedRequirementCode;
                        const checked = selectedIds.includes(p.id);
                        return (
                          <li
                            key={p.id}
                            onClick={() => setFocusedId(p.id)}
                            className={cn(
                              "flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition",
                              focusedId === p.id ? "bg-hover" : "hover:bg-hover/60",
                            )}
                          >
                            <span onClick={(e) => e.stopPropagation()} className="flex">
                              <Checkbox
                                checked={already || checked}
                                disabled={already}
                                onCheckedChange={(v) => {
                                  setError("");
                                  setSelectedIds((s) => (v ? [...s, p.id] : s.filter((x) => x !== p.id)));
                                }}
                                aria-label={t("Select {0}", { 0: String(p.title) })}
                              />
                            </span>
                            {p.kind === "row" ? (
                              <Database className="size-3.5 shrink-0 text-faint" />
                            ) : (
                              <FileText className="size-3.5 shrink-0 text-faint" />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className={cn("truncate text-xs font-medium", already && "text-muted-foreground")}>
                                {p.title}
                              </div>
                              <div className="truncate text-2xs text-faint">
                                {p.path} · {timeAgo(p.lastEditedTime)}
                              </div>
                            </div>
                            {p.status && !already && (
                              <span className="shrink-0 rounded-md bg-elevated px-1.5 py-0.5 text-2xs text-muted-foreground">
                                {p.status}
                              </span>
                            )}
                            {already && (
                              <span className="shrink-0 rounded-full bg-pass/10 px-2 py-0.5 font-mono text-2xs text-pass">
                                {p.importedRequirementCode}
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>

              {/* Right: Live Page Preview */}
              <div className="flex flex-col p-4">
                {previewLoading ? (
                  <div className="space-y-2.5">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-32 w-full rounded-md" />
                  </div>
                ) : preview ? (
                  <>
                    <div className="text-2xs text-faint">{preview.path}</div>
                    <div className="mt-0.5 flex items-start justify-between gap-2">
                      <div className="text-sm font-semibold text-foreground">{preview.title}</div>
                      <a
                        href={preview.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={t("Open in Notion")}
                        className="shrink-0 text-muted-foreground hover:text-primary"
                      >
                        <ExternalLink className="size-3.5" />
                      </a>
                    </div>
                    <div className="mt-1 text-2xs text-muted-foreground">
                      {t("Edited")}{" "}{timeAgo(preview.lastEditedTime)} · {preview.charCount.toLocaleString()}{" "}{t("chars")}
                    </div>
                    <pre className="mt-3 max-h-[170px] overflow-y-auto whitespace-pre-wrap rounded-md border border-border bg-background p-3 font-sans text-xs leading-5 text-muted-foreground">
                      {preview.excerpt || "(Empty page body)"}
                    </pre>
                    <div className="ai-dashed mt-3 rounded-md p-2.5 text-xs">
                      <div className="flex items-center gap-1.5 font-medium text-ai">
                        <Sparkles className="size-3" />{" "}{t("Ready for extraction")}
                      </div>
                      <div className="mt-0.5 text-2xs text-muted-foreground">
                        {t("Blocks converted to Markdown cleanly for AI criteria & risk analysis.")}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="m-auto text-center text-xs text-muted-foreground">
                    {t("Select a Notion page on the left to preview its extracted content.")}
                  </div>
                )}
              </div>
            </div>

            <div className="grid gap-3 border-t border-border px-5 py-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label>{t("Import into project")}</Label>
                <Select value={targetProject} onValueChange={setTargetProject}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("Select project")} />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name} ({p.key})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <label className="flex cursor-pointer items-center justify-between gap-3 self-end rounded-md border border-border px-3 py-1.5">
                <span>
                  <span className="block text-xs font-medium">{t("Analyze with AI")}</span>
                  <span className="block text-2xs text-faint">
                    {canAnalyze ? t("Extract criteria right after import") : t("AI is currently off")}
                  </span>
                </span>
                <Switch checked={canAnalyze && analyze} disabled={!canAnalyze} onCheckedChange={setAnalyze} />
              </label>
            </div>
          </>
        )}

        <DialogFooter>
          {connected && (
            <span className="mr-auto text-xs text-muted-foreground">
              {error ? (
                <span className="text-fail">{error}</span>
              ) : (
                t("{0} page{1} selected", { 0: String(totalSelectedCount), 1: String(totalSelectedCount === 1 ? "" : "s") })
              )}
            </span>
          )}
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("Cancel")}
          </Button>
          {connected && (
            <Button onClick={() => void handleImport()} disabled={importing || totalSelectedCount === 0}>
              {importing ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
              {importing ? t("Importing…") : t("Import {0}", { 0: String(totalSelectedCount || "") })}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

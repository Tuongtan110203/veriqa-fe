"use client";
/**
 * The services of the application PR Impact reads: one per repository (microservices), or one per folder of a
 * shared repository (monorepo), and who depends on whom. Admins change it; everyone else reads it.
 */
import * as React from "react";
import { toast } from "sonner";
import { ArrowRight, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SourceRepoPicker, type SourceRepoValue } from "@/components/settings/source-repo-picker";
import { ServiceGraph } from "@/components/pull-requests/service-graph";
import { errorMessage } from "@/lib/api/client";
import { DEPENDENCY_KINDS, type DependencyKind, type DependencySuggestion, type ServiceGraph as Graph, servicesApi } from "@/lib/api/services.api";
import { t } from "@/lib/i18n";

const KIND_HINT: Record<DependencyKind, string> = {
  calls: "calls its API",
  library: "uses its package",
  contract: "reads its API contract (OpenAPI, proto, GraphQL)",
  event: "consumes its events or messages",
};

const NAME = /^[a-z0-9][a-z0-9._-]{0,49}$/;
const emptyRepo: SourceRepoValue = { owner: "", name: "", branch: "main", token: "" };

export function ServicesDialog({
  projectId,
  workspaceId,
  open,
  onOpenChange,
  canEdit,
  onChanged,
}: {
  projectId: string;
  workspaceId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canEdit: boolean;
  /** services or dependencies changed: the pull request list may read other repositories now */
  onChanged: () => void;
}) {
  const [graph, setGraph] = React.useState<Graph | null>(null);
  const [busy, setBusy] = React.useState("");
  const [adding, setAdding] = React.useState(false);
  const [name, setName] = React.useState("");
  const [folder, setFolder] = React.useState("");
  const [repo, setRepo] = React.useState<SourceRepoValue>(emptyRepo);
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [kind, setKind] = React.useState<DependencyKind>("calls");
  const [suggested, setSuggested] = React.useState<{ items: DependencySuggestion[]; unreadable: string[] } | null>(null);

  const load = React.useCallback(async () => {
    try {
      setGraph(await servicesApi.graph(projectId));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }, [projectId]);
  React.useEffect(() => {
    if (!open) return;
    setSuggested(null);
    void load();
  }, [open, load]);

  const services = graph?.services ?? [];
  const nameOf = (id: string) => services.find((s) => s.id === id)?.name ?? "?";

  const work = async (key: string, fn: () => Promise<unknown>, done?: string) => {
    setBusy(key);
    try {
      await fn();
      if (done) toast.success(done);
      await load();
      onChanged();
      return true;
    } catch (e) {
      toast.error(errorMessage(e));
      return false;
    } finally {
      setBusy("");
    }
  };

  const validName = NAME.test(name.trim().toLowerCase());
  const addService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validName || !repo.owner.trim() || !repo.name.trim()) return;
    const ok = await work(
      "add",
      () =>
        servicesApi.create(projectId, {
          name: name.trim().toLowerCase(),
          repoOwner: repo.owner.trim(),
          repoName: repo.name.trim(),
          defaultBranch: repo.branch.trim() || "main",
          pathPrefix: folder.trim() || undefined,
          token: repo.token.trim() || undefined,
        }),
      t("Service added"),
    );
    if (ok) {
      setAdding(false);
      setName("");
      setFolder("");
      setRepo(emptyRepo);
    }
  };

  const addDependency = async (body: { fromServiceId: string; toServiceId: string; kind: DependencyKind }, key = "dep") => {
    const ok = await work(key, () => servicesApi.addDependency(projectId, body));
    if (ok) setSuggested((s) => s && { ...s, items: s.items.filter((x) => !(x.fromServiceId === body.fromServiceId && x.toServiceId === body.toServiceId)) });
    return ok;
  };

  const suggest = async () => {
    setBusy("suggest");
    try {
      setSuggested(await servicesApi.suggestions(projectId));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("Services and repositories")}</DialogTitle>
          <DialogDescription>
            {t("List each service of your application: its own repository, or a folder of a shared one. PR Impact reads the pull requests of all of them, and follows the dependencies to the services a change can break.")}
          </DialogDescription>
        </DialogHeader>

        {!graph ? (
          <div className="flex items-center gap-2 px-6 py-8 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" /> {t("Loading…")}
          </div>
        ) : (
          <div className="grid gap-6 px-6 py-4">
            {/* ── services ── */}
            <section className="grid gap-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{t("Services")} <span className="font-normal text-faint">({services.length})</span></h3>
                {canEdit && !adding && (
                  <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
                    <Plus /> {t("Add service")}
                  </Button>
                )}
              </div>
              {!services.length && (
                <p className="rounded-lg border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">
                  {graph.testsRepo
                    ? t("No service yet: PR Impact reads {repo}, your tests repository. Add the services of your application to read their repositories instead.", { repo: graph.testsRepo })
                    : t("No service yet. Add the repository of your application to read its pull requests.")}
                </p>
              )}
              {!!services.length && (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {services.map((s) => (
                    <li key={s.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                      <span className="w-32 shrink-0 truncate font-mono text-xs font-medium">{s.name}</span>
                      <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                        {s.repoOwner}/{s.repoName}
                        {s.pathPrefix && <span className="text-faint"> · {s.pathPrefix}</span>} · {s.defaultBranch}
                        {s.tokenLast4 && <span className="text-faint"> · {t("own token …{last4}", { last4: s.tokenLast4 })}</span>}
                      </span>
                      <code className="hidden shrink-0 rounded bg-elevated px-1.5 py-0.5 text-2xs text-faint sm:inline">service:{s.name}</code>
                      {canEdit && (
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={t("Remove {name}", { name: s.name })}
                          disabled={!!busy}
                          onClick={() => {
                            if (window.confirm(t("Remove the service {name} and its dependencies? Pull requests already read stay.", { name: s.name })))
                              void work(`rm-${s.id}`, () => servicesApi.remove(projectId, s.id), t("Service removed"));
                          }}
                        >
                          {busy === `rm-${s.id}` ? <Loader2 className="animate-spin" /> : <Trash2 />}
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-2xs text-faint">{t("Link tests to a service with the tag service:<name> (or a tag that is exactly its name).")}</p>

              {adding && (
                <form onSubmit={addService} className="grid gap-3 rounded-lg border border-border p-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="grid gap-1.5">
                      <Label htmlFor="svc-name">{t("Name")}</Label>
                      <Input id="svc-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="payment" autoFocus aria-invalid={!!name && !validName} />
                      {!!name && !validName && <p className="text-2xs text-fail">{t("Lower-case letters, digits, \".\", \"_\" or \"-\".")}</p>}
                    </div>
                    <div className="grid gap-1.5">
                      <Label htmlFor="svc-folder">{t("Folder (monorepo, optional)")}</Label>
                      <Input id="svc-folder" value={folder} onChange={(e) => setFolder(e.target.value)} placeholder="services/payment" />
                    </div>
                  </div>
                  <SourceRepoPicker
                    workspaceId={workspaceId}
                    value={repo}
                    onChange={setRepo}
                    manualHint={t("Leave the token empty to use the CI connection's token or your workspace's GitHub account.")}
                  />
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setAdding(false)}>
                      {t("Cancel")}
                    </Button>
                    <Button type="submit" size="sm" disabled={busy === "add" || !validName || !repo.owner.trim() || !repo.name.trim()}>
                      {busy === "add" && <Loader2 className="animate-spin" />} {t("Add service")}
                    </Button>
                  </div>
                </form>
              )}
            </section>

            {/* ── dependencies ── */}
            {services.length > 1 && (
              <section className="grid gap-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">{t("Dependencies")} <span className="font-normal text-faint">({graph.dependencies.length})</span></h3>
                  {canEdit && (
                    <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void suggest()} title={t("Reads the package.json of each service")}>
                      {busy === "suggest" ? <Loader2 className="animate-spin" /> : <Sparkles />} {t("Suggest from package.json")}
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{t("An arrow goes from a service to the one it depends on. A change to a service flags the tests of every service that depends on it.")}</p>
                <ServiceGraph services={services} dependencies={graph.dependencies} />

                {suggested && (
                  <div className="grid gap-1.5 rounded-lg border border-ai-border bg-ai-soft/40 p-3 text-sm">
                    {!suggested.items.length ? (
                      <p className="text-xs text-muted-foreground">{t("Nothing new found in the package.json files.")}</p>
                    ) : (
                      suggested.items.map((x) => (
                        <div key={`${x.fromServiceId}>${x.toServiceId}`} className="flex items-center gap-2">
                          <span className="min-w-0 flex-1 truncate text-xs">{x.reason}</span>
                          {canEdit && (
                            <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void addDependency({ fromServiceId: x.fromServiceId, toServiceId: x.toServiceId, kind: x.kind }, `sg-${x.fromServiceId}`)}>
                              <Plus /> {t("Add")}
                            </Button>
                          )}
                        </div>
                      ))
                    )}
                    {!!suggested.unreadable.length && <p className="text-2xs text-faint">{t("Could not read: {names}", { names: suggested.unreadable.join(", ") })}</p>}
                  </div>
                )}

                {!!graph.dependencies.length && (
                  <ul className="divide-y divide-border rounded-lg border border-border">
                    {graph.dependencies.map((d) => (
                      <li key={d.id} className="flex items-center gap-2 px-3 py-1.5 text-sm">
                        <span className="font-mono text-xs">{nameOf(d.fromServiceId)}</span>
                        <ArrowRight className="size-3.5 text-faint" />
                        <span className="font-mono text-xs">{nameOf(d.toServiceId)}</span>
                        <span className="flex-1 truncate text-2xs text-faint">{t(KIND_HINT[d.kind])}</span>
                        {canEdit && (
                          <Button size="icon-sm" variant="ghost" aria-label={t("Remove dependency")} disabled={!!busy} onClick={() => void work(`rd-${d.id}`, () => servicesApi.removeDependency(projectId, d.id))}>
                            {busy === `rd-${d.id}` ? <Loader2 className="animate-spin" /> : <Trash2 />}
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {canEdit && (
                  <form
                    className="flex flex-wrap items-end gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!from || !to || from === to) return;
                      void addDependency({ fromServiceId: from, toServiceId: to, kind }).then((ok) => ok && setFrom(""));
                    }}
                  >
                    <ServicePick label={t("Service")} value={from} onChange={setFrom} services={services} />
                    <div className="grid gap-1.5">
                      <Label>{t("Depends on it by")}</Label>
                      <Select value={kind} onValueChange={(v) => setKind(v as DependencyKind)}>
                        <SelectTrigger className="w-36">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {DEPENDENCY_KINDS.map((k) => (
                            <SelectItem key={k} value={k}>
                              {t(k)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <ServicePick label={t("On")} value={to} onChange={setTo} services={services.filter((s) => s.id !== from)} />
                    <Button type="submit" size="sm" disabled={!from || !to || from === to || busy === "dep"}>
                      {busy === "dep" ? <Loader2 className="animate-spin" /> : <Plus />} {t("Add dependency")}
                    </Button>
                  </form>
                )}
              </section>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ServicePick({ label, value, onChange, services }: { label: string; value: string; onChange: (id: string) => void; services: { id: string; name: string }[] }) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-40">
          <SelectValue placeholder={t("Pick a service")} />
        </SelectTrigger>
        <SelectContent>
          {services.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

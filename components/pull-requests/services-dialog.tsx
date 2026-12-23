"use client";
/**
 * The services of the application PR Impact reads: one per repository (microservices), or one per folder of a
 * shared repository (monorepo), and who depends on whom. Admins change it; everyone else reads it.
 */
import { confirmAction } from "@/lib/confirm";
import * as React from "react";
import { toast } from "sonner";
import { ArrowRight, Loader2, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SourceRepoPicker, type SourceRepoValue } from "@/components/settings/source-repo-picker";
import { ServiceGraph } from "@/components/pull-requests/service-graph";
import { errorMessage } from "@/lib/api/client";
import { type DependencySuggestion, type ProjectService, type ServiceGraph as Graph, servicesApi } from "@/lib/api/services.api";
import { t } from "@/lib/i18n";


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
  const [editing, setEditing] = React.useState<string | null>(null);
  const [name, setName] = React.useState("");
  const [folder, setFolder] = React.useState("");
  const [repo, setRepo] = React.useState<SourceRepoValue>(emptyRepo);
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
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
      t("Repository added"),
    );
    if (ok) {
      setAdding(false);
      setName("");
      setFolder("");
      setRepo(emptyRepo);
    }
  };

  const addDependency = async (body: { fromServiceId: string; toServiceId: string }, key = "dep") => {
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
          <DialogTitle>{t("Repositories")}</DialogTitle>
          <DialogDescription>
            {t("Add every repository of your application (for a monorepo, one entry per folder). PR Impact reads the pull requests of all of them, and follows the dependencies to the repositories a change can break.")}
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
                <h3 className="text-sm font-semibold">{t("Repositories")} <span className="font-normal text-faint">({services.length})</span></h3>
                {canEdit && !adding && (
                  <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
                    <Plus /> {t("Add repository")}
                  </Button>
                )}
              </div>
              {!services.length && (
                <p className="rounded-lg border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">
                  {graph.testsRepo
                    ? t("No repository added yet: PR Impact reads {repo}, your tests repository. Add the repositories of your application to read them instead.", { repo: graph.testsRepo })
                    : t("No repository yet. Add the repository of your application to read its pull requests.")}
                </p>
              )}
              {!!services.length && (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {services.map((s) =>
                    editing === s.id ? (
                      <li key={s.id} className="px-3 py-3">
                        <EditRepository
                          service={s}
                          presets={graph.contractPresets}
                          busy={busy === `ed-${s.id}`}
                          onCancel={() => setEditing(null)}
                          onSave={(body) =>
                            void work(`ed-${s.id}`, () => servicesApi.update(projectId, s.id, body), t("Repository saved")).then((ok) => ok && setEditing(null))
                          }
                        />
                      </li>
                    ) : (
                    <li key={s.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                      <span className="w-32 shrink-0 truncate font-mono text-xs font-medium">{s.name}</span>
                      <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                        {s.repoOwner}/{s.repoName}
                        {s.pathPrefix && <span className="text-faint"> · {s.pathPrefix}</span>} · {s.defaultBranch}
                        {s.tokenLast4 && <span className="text-faint"> · {t("own token …{last4}", { last4: s.tokenLast4 })}</span>}
                        {s.contractPaths.length > 0 && <span className="text-faint"> · {t("{n} contract paths", { n: s.contractPaths.length })}</span>}
                      </span>
                      <code className="hidden shrink-0 rounded bg-elevated px-1.5 py-0.5 text-2xs text-faint sm:inline">repo:{s.name}</code>
                      {canEdit && (
                        <Button size="icon-sm" variant="ghost" aria-label={t("Edit {name}", { name: s.name })} disabled={!!busy} onClick={() => setEditing(s.id)}>
                          <Pencil />
                        </Button>
                      )}
                      {canEdit && (
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={t("Remove {name}", { name: s.name })}
                          disabled={!!busy}
                          onClick={() => {
                            const links = graph.dependencies.filter((d) => d.fromServiceId === s.id || d.toServiceId === s.id).length;
                            const ask = links
                              ? t("Remove the repository {name}? Its {n} dependencies are removed too, and you would have to declare them again. To change its folder, branch or token, use Edit instead.", { name: s.name, n: links })
                              : t("Remove the repository {name}? Pull requests already read stay.", { name: s.name });
                            void confirmAction({ title: ask, confirmLabel: t("Remove"), tone: "danger" }).then((ok) => ok &&
                              work(`rm-${s.id}`, () => servicesApi.remove(projectId, s.id), t("Repository removed")));
                          }}
                        >
                          {busy === `rm-${s.id}` ? <Loader2 className="animate-spin" /> : <Trash2 />}
                        </Button>
                      )}
                    </li>
                    ),
                  )}
                </ul>
              )}
              <p className="text-2xs text-faint">{t("Link tests to a repository with the tag repo:<name> (or a tag that is exactly its name).")}</p>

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
                      {busy === "add" && <Loader2 className="animate-spin" />} {t("Add repository")}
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
                    <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void suggest()} title={t("Reads the package.json of each repository")}>
                      {busy === "suggest" ? <Loader2 className="animate-spin" /> : <Sparkles />} {t("Suggest from package.json")}
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{t("An arrow goes from a repository to the one it depends on. A change to a repository flags the tests of every repository that depends on it.")}</p>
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
                            <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void addDependency({ fromServiceId: x.fromServiceId, toServiceId: x.toServiceId }, `sg-${x.fromServiceId}`)}>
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
                        <span className="flex-1 truncate text-2xs text-faint">{t("depends on it")}</span>
                        {canEdit && (
                          <Button size="icon-sm" variant="ghost" aria-label={t("Remove dependency")} disabled={!!busy} onClick={() => void confirmAction({ title: t("Remove the dependency {from} → {to}?", { from: nameOf(d.fromServiceId), to: nameOf(d.toServiceId) }), confirmLabel: t("Remove"), tone: "danger" }).then((ok) => ok && work(`rd-${d.id}`, () => servicesApi.removeDependency(projectId, d.id)))}>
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
                      void addDependency({ fromServiceId: from, toServiceId: to }).then((ok) => ok && setFrom(""));
                    }}
                  >
                    <ServicePick label={t("Repository")} value={from} onChange={setFrom} services={services} />
                    <ServicePick label={t("Depends on")} value={to} onChange={setTo} services={services.filter((s) => s.id !== from)} />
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
          <SelectValue placeholder={t("Pick a repository")} />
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

/** Changes a repository in place, so its dependencies stay. The repository itself (owner/name) is fixed. */
const PRESET_LABEL: Record<string, string> = { nestjs: "NestJS", nextjs: "Next.js", express: "Express", spring: "Spring", dotnet: ".NET" };

function EditRepository({
  service,
  presets,
  busy,
  onCancel,
  onSave,
}: {
  service: ProjectService;
  presets: Record<string, string[]>;
  busy: boolean;
  onCancel: () => void;
  onSave: (body: { name?: string; pathPrefix?: string; defaultBranch?: string; token?: string; contractPaths?: string[] }) => void;
}) {
  const [contract, setContract] = React.useState(service.contractPaths.join("\n"));
  const paths = contract
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  const addPreset = (list: string[]) => setContract([...new Set([...paths, ...list])].join("\n"));
  const [name, setName] = React.useState(service.name);
  const [folder, setFolder] = React.useState(service.pathPrefix);
  const [branch, setBranch] = React.useState(service.defaultBranch);
  const [token, setToken] = React.useState("");
  const valid = NAME.test(name.trim().toLowerCase()) && !!branch.trim();
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onSave({
          name: name.trim().toLowerCase() !== service.name ? name.trim().toLowerCase() : undefined,
          pathPrefix: folder.trim() !== service.pathPrefix ? folder.trim() : undefined,
          defaultBranch: branch.trim() !== service.defaultBranch ? branch.trim() : undefined,
          token: token.trim() || undefined,
          contractPaths: paths.join("\n") !== service.contractPaths.join("\n") ? paths : undefined,
        });
      }}
    >
      <p className="text-xs text-muted-foreground">
        {service.repoOwner}/{service.repoName}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor={`ed-name-${service.id}`}>{t("Name")}</Label>
          <Input id={`ed-name-${service.id}`} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!NAME.test(name.trim().toLowerCase())} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`ed-folder-${service.id}`}>{t("Folder (monorepo, optional)")}</Label>
          <Input id={`ed-folder-${service.id}`} value={folder} onChange={(e) => setFolder(e.target.value)} placeholder={t("Empty = the whole repository")} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`ed-branch-${service.id}`}>{t("Branch")}</Label>
          <Input id={`ed-branch-${service.id}`} value={branch} onChange={(e) => setBranch(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`ed-token-${service.id}`}>{t("New token (optional)")}</Label>
          <Input id={`ed-token-${service.id}`} type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder={service.tokenLast4 ? `…${service.tokenLast4}` : "ghp_..."} />
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`ed-contract-${service.id}`}>{t("What other repositories rely on (contract paths)")}</Label>
        <textarea
          id={`ed-contract-${service.id}`}
          value={contract}
          onChange={(e) => setContract(e.target.value)}
          rows={3}
          placeholder={"src/**/dto/**\nsrc/modules/security/**"}
          className="w-full rounded-lg border border-input bg-surface px-3 py-2 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-2xs text-faint">{t("Start from")}:</span>
          {Object.entries(presets).map(([k, list]) => (
            <button key={k} type="button" onClick={() => addPreset(list)} className="rounded-full border border-border px-2 py-0.5 text-2xs text-muted-foreground hover:bg-hover hover:text-foreground">
              {PRESET_LABEL[k] ?? k}
            </button>
          ))}
        </div>
        <p className="text-2xs text-faint">{t("One pattern per line, inside the folder. When a pull request changes one of these files, the tests of the repositories that depend on this one are run. OpenAPI, proto and GraphQL files always count.")}</p>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          {t("Cancel")}
        </Button>
        <Button type="submit" size="sm" disabled={busy || !valid}>
          {busy && <Loader2 className="animate-spin" />} {t("Save")}
        </Button>
      </div>
    </form>
  );
}

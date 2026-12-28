"use client";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Bug, Download, Plus } from "lucide-react";
import { NoProject } from "@/components/shared/no-project";
import { useRealtime } from "@/lib/realtime";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PaginationBar } from "@/components/shared/pagination";
import { Avatar, EmptyState, ListSkeleton, PageHeader, SearchInput, Th } from "@/components/shared/primitives";
import { PriorityIndicator } from "@/components/shared/status";
import { bugsApi, type BugItem, type BugPerson, type BugSeverity } from "@/lib/api/bugs.api";
import { errorMessage } from "@/lib/api/client";
import type { WorkspaceMember } from "@/lib/api/workspaces.api";
import { projectMembersApi } from "@/lib/api/projects.api";
import { atLeast } from "@/lib/session";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { getCached, setCached } from "@/lib/cache/swr-cache";
import { t, timeAgo } from "@/lib/i18n";
import { CreateBugDialog } from "./create-bug-dialog";
import { JiraImportDialog } from "./jira-import-dialog";
import { PlanLockedButton, usePlanAllows } from "@/components/shared/plan-lock";
import { BugStatusBadge, SeverityBadge } from "./badges";
import { BUG_SEVERITIES, BUG_STATUSES, RESOLUTION_LABEL, SEVERITY_LABEL, STATUS_LABEL } from "./labels";
import type { Priority } from "@/lib/types";
import { useProjectRole } from "@/lib/projects/use-project-role";

const PAGE_SIZE = 20;
/** what a tester means by "still to do" */
const ACTIVE = "open,in_progress";

const IssueKey = ({ b }: { b: BugItem }) =>
  b.externalIssueKey ? (
    <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-2xs text-primary" title={b.externalProvider === "linear" ? "Linear" : "Jira"}>{b.externalIssueKey}</span>
  ) : null;

const Person = ({ p }: { p: BugPerson | null }) =>
  p ? (
    <span className="flex min-w-0 items-center gap-1.5"><Avatar name={p.name} size={20} /> <span className="truncate">{p.name}</span></span>
  ) : (
    <span className="text-faint">—</span>
  );

export function BugsView() {
  const router = useRouter();
  const params = useSearchParams();
  const openId = params.get("bug");
  const { projects, project, loading: projectsLoading } = useTestProject(params.get("project"));
  const projectId = project?.id ?? null;
  const role = useProjectRole(projectId);
  const canReport = atLeast(role, "member");

  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState(ACTIVE);
  const [severity, setSeverity] = React.useState("all");
  const [assignee, setAssignee] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const [rows, setRows] = React.useState<BugItem[] | null>(null);
  const [total, setTotal] = React.useState(0);
  const [error, setError] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [importing, setImporting] = React.useState(false);
  const jiraAllowed = usePlanAllows("team");
  const [members, setMembers] = React.useState<WorkspaceMember[]>([]);
  const [version, setVersion] = React.useState(0);
  const reload = () => setVersion((v) => v + 1);

  useRealtime("bugs", reload);

  React.useEffect(() => {
    if (projectId) projectMembersApi.assignable(projectId).then(setMembers).catch(() => setMembers([]));
  }, [projectId]);

  React.useEffect(() => setPage(1), [projectId, search, status, severity, assignee]);
  React.useEffect(() => {
    if (!projectId) return;
    let stale = false;
    const cacheKey = `bugs:${projectId}:${search.trim()}:${status}:${severity}:${assignee}:${page}`;
    const cached = getCached<{ data: BugItem[]; total: number }>(cacheKey);
    if (cached) {
      setRows(cached.data);
      setTotal(cached.total);
    } else {
      setRows(null);
    }

    const fetchList = () => {
      bugsApi
        .list(projectId, {
          q: search.trim() || undefined,
          status: status === "all" ? undefined : status,
          severity: severity === "all" ? undefined : (severity as BugSeverity),
          assignee: assignee === "all" ? undefined : assignee,
          page,
          pageSize: PAGE_SIZE,
        })
        .then((res) => {
          if (stale) return;
          setError("");
          setRows(res.data);
          setTotal(res.meta.total);
          setCached(cacheKey, { data: res.data, total: res.meta.total });
        })
        .catch((e) => {
          if (!stale && !cached) setError(errorMessage(e));
        });
    };

    if (!search.trim()) {
      fetchList();
      return () => {
        stale = true;
      };
    }

    const timer = setTimeout(fetchList, 200);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [projectId, search, status, severity, assignee, page, version]);

  React.useEffect(() => {
    if (openId && projectId) {
      router.replace(`/bugs/${openId}?project=${projectId}`);
    }
  }, [openId, projectId, router]);

  const open = (bugId: string | null) => {
    if (!bugId) return;
    router.push(projectId ? `/bugs/${bugId}?project=${projectId}` : `/bugs/${bugId}`);
  };

  // the default view (open and in progress) is not a filter the person chose, so an empty list there says so plainly
  const filtered = !!search.trim() || (status !== "all" && status !== ACTIVE) || severity !== "all" || assignee !== "all";

  return (
    <PageContainer wide>
      <PageHeader
        title={t("Bugs")}
        description={t("Defects found while testing, from report to fix.")}
        actions={
          <>
            {canReport &&
              (jiraAllowed ? (
                <Button variant="secondary" onClick={() => setImporting(true)} disabled={!projectId}><Download /> {t("Import from Jira")}</Button>
              ) : (
                <PlanLockedButton plan="team" variant="secondary"><Download /> {t("Import from Jira")}</PlanLockedButton>
              ))}
            {canReport && <Button onClick={() => setCreating(true)} disabled={!projectId}><Plus /> {t("Report bug")}</Button>}
          </>
        }
      />

      {!projectsLoading && !projects.length ? (
        <NoProject description={t("Bugs belong to a project.")} />
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
            <SearchInput value={search} onChange={setSearch} placeholder={t("Search title or BUG-12")} className="w-full sm:w-72" />
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-full sm:w-52" aria-label={t("Status")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ACTIVE}>{t("Open and in progress")}</SelectItem>
                <SelectItem value="all">{t("All statuses")}</SelectItem>
                {BUG_STATUSES.map((s) => <SelectItem key={s} value={s}>{t(STATUS_LABEL[s])}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={severity} onValueChange={setSeverity}>
              <SelectTrigger className="w-[calc(50%-0.25rem)] sm:w-40" aria-label={t("Severity")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("All severities")}</SelectItem>
                {BUG_SEVERITIES.map((s) => <SelectItem key={s} value={s}>{t(SEVERITY_LABEL[s])}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={assignee} onValueChange={setAssignee}>
              <SelectTrigger className="w-[calc(50%-0.25rem)] sm:w-44" aria-label={t("Assignee")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("Everyone")}</SelectItem>
                <SelectItem value="me">{t("Assigned to me")}</SelectItem>
                <SelectItem value="none">{t("No developer")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {error ? (
            <div className="px-5 py-10 text-center text-sm">
              <p className="text-fail">{error}</p>
              <Button className="mt-3" size="sm" variant="secondary" onClick={reload}>{t("Try again")}</Button>
            </div>
          ) : rows === null ? (
            <ListSkeleton />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={<Bug />}
              title={filtered ? t("No bugs match") : status === ACTIVE ? t("No open bugs") : t("No bugs yet")}
              description={
                filtered
                  ? t("Try another filter.")
                  : status === ACTIVE
                    ? t("Nothing is open or in progress. Report one here, or from a failed test.")
                    : t("Report one here, or from a failed test.")
              }
            />
          ) : (
            <>
            {/* phones: one card per bug instead of a table cut at the side */}
            <ul className="divide-y divide-border md:hidden">
              {rows.map((b) => (
                <li key={b.id}>
                  <button type="button" onClick={() => open(b.id)} className="block w-full px-4 py-3 text-left transition-colors hover:bg-hover/60">
                    <div className="flex items-center gap-2 text-2xs text-muted-foreground">
                      <span className="font-mono">{b.code}</span>
                      <IssueKey b={b} />
                      <span className="ml-auto">{timeAgo(b.updatedAt)}</span>
                    </div>
                    <div className="mt-1 text-sm font-medium">{b.title}</div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <BugStatusBadge status={b.status} />
                      <SeverityBadge severity={b.severity} />
                      {b.assignee && <span className="ml-auto text-xs"><Person p={b.assignee} /></span>}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
            {/* tablets: priority and last update stay on the bug itself, so the title keeps its room */}
            <div className="hidden overflow-x-auto @container md:block">
              <table className="w-full min-w-[42.5rem] table-fixed text-sm">
                <thead className="border-b border-border bg-elevated/40">
                  <tr>
                    <Th className="pl-5">{t("Bug")}</Th>
                    <Th className="w-32">{t("Severity")}</Th>
                    <Th className="hidden w-32 @[980px]:table-cell">{t("Priority")}</Th>
                    <Th className="w-36">{t("Status")}</Th>
                    <Th className="w-36">{t("Developer")}</Th>
                    <Th className="w-14">{t("QA")}</Th>
                    <Th className="hidden w-28 pr-5 text-right @[980px]:table-cell">{t("Updated")}</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((b) => (
                    <tr key={b.id} onClick={() => open(b.id)} className="cursor-pointer transition-colors hover:bg-hover/60">
                      <td className="py-3 pl-5 pr-3">
                        <button className="block max-w-full truncate text-left font-medium hover:underline" title={b.title} onClick={(e) => { e.stopPropagation(); open(b.id); }}>{b.title}</button>
                        <div className="mt-0.5 flex items-center gap-1.5 text-2xs text-faint">
                          <span className="font-mono">{b.code}</span>
                          <IssueKey b={b} />
                          {b.testCaseCode && <><span>·</span><span className="truncate font-mono">{b.testCaseCode}</span></>}
                        </div>
                      </td>
                      <td className="px-3 py-3"><SeverityBadge severity={b.severity} /></td>
                      <td className="hidden px-3 py-3 @[980px]:table-cell"><PriorityIndicator priority={SEVERITY_LABEL[b.priority] as Priority} /></td>
                      <td className="px-3 py-3">
                        <BugStatusBadge status={b.status} />
                        {b.resolution && <div className="mt-1 text-2xs text-faint">{t(RESOLUTION_LABEL[b.resolution])}</div>}
                      </td>
                      <td className="px-3 py-3 text-[0.8125rem]"><Person p={b.assignee} /></td>
                      <td className="px-3 py-3">{b.qaAssignee ? <Tooltip content={b.qaAssignee.name}><span className="inline-flex"><Avatar name={b.qaAssignee.name} color={b.qaAssignee.color} size={22} /></span></Tooltip> : <span className="text-faint">–</span>}</td>
                      <td className="hidden whitespace-nowrap py-3 pl-3 pr-5 text-right text-xs text-muted-foreground @[980px]:table-cell">{timeAgo(b.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
          <PaginationBar page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
        </section>
      )}

      {projectId && (
        <CreateBugDialog open={creating} onOpenChange={setCreating} projectId={projectId} onCreated={reload} />
      )}
      {projectId && jiraAllowed && (
        <JiraImportDialog open={importing} onOpenChange={setImporting} projectId={projectId} onImported={reload} />
      )}
    </PageContainer>
  );
}

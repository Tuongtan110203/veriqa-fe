"use client";

import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminPage, Card, Pager, Pill, RowLink, SearchBox, Table, Td, Toolbar, fmtAgo, fmtDay, fmtNum, useAdminList } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi, type ProjectRow } from "@/lib/api/admin.api";
import { errorMessage } from "@/lib/api/client";
import { confirmDelete } from "@/lib/confirm";
import { t } from "@/lib/i18n";

export default function AdminProjects() {
  const list = useAdminList<ProjectRow>((q) => adminApi.projects(q));
  const remove = async (p: ProjectRow) => {
    if (!(await confirmDelete(`${p.key} ${p.name}`, t("Every test, run, bug and file of the project is deleted. This cannot be undone.")))) return;
    try {
      await adminApi.removeProject(p.id);
      toast.success(t("Project deleted"));
      list.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  return (
    <AdminPage title={t("Projects")} description={t("Every project in every workspace.")}>
      <Card>
        <Toolbar>
          <SearchBox value={list.filters.q} onChange={(v) => list.set("q", v)} placeholder={t("Search by project, key or workspace")} />
        </Toolbar>
        <Table head={[t("Project"), t("Workspace"), t("Test cases"), t("Runs"), t("Bugs"), t("Last run"), t("Created"), ""]} loading={!list.rows} empty={list.rows?.length === 0} error={list.error}>
          {list.rows?.map((p) => (
            <tr key={p.id} className="hover:bg-hover/40">
              <Td>
                <span className="font-mono text-xs text-muted-foreground">{p.key}</span> <span className="font-medium">{p.name}</span> {p.archivedAt && <Pill>{t("Archived")}</Pill>}
              </Td>
              <Td>
                <RowLink href={`/admin/workspaces/${p.workspaceId}`}>{p.workspaceName}</RowLink>
              </Td>
              <Td className="tabular">{fmtNum(p.testCases)}</Td>
              <Td className="tabular">{fmtNum(p.runs)}</Td>
              <Td className="tabular">{fmtNum(p.bugs)}</Td>
              <Td className="text-muted-foreground">{fmtAgo(p.lastRunAt)}</Td>
              <Td className="text-muted-foreground">{fmtDay(p.createdAt)}</Td>
              <Td className="text-right">
                <Button size="icon-xs" variant="ghost" aria-label={t("Delete {name}", { name: p.name })} className="text-fail hover:text-fail" onClick={() => void remove(p)}>
                  <Trash2 />
                </Button>
              </Td>
            </tr>
          ))}
        </Table>
        <Pager page={list.page} pageSize={list.pageSize} total={list.total} more={list.more} loading={list.loading} onPage={list.setPage} onPageSize={list.setPageSize} />
      </Card>
    </AdminPage>
  );
}

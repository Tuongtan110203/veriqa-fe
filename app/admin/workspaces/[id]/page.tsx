"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { Ban, Loader2, RotateCcw, Save, Trash2, UserMinus } from "lucide-react";
import { toast } from "sonner";
import { ActivityFeed } from "@/components/admin/activity-feed";
import { WorkspaceLimits } from "@/components/admin/workspace-limits";
import { AdminPage, Card, Facts, FilterSelect, Loading, PLANS, PersonCell, Pill, RowLink, Table, Td, fmtDate, fmtDay, fmtNum, fmtUsd, fmtVnd, planColor, statusColor, useAdminItem } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/api/admin.api";
import { errorMessage } from "@/lib/api/client";
import { confirmAction, confirmDelete, confirmWithText } from "@/lib/confirm";
import { t } from "@/lib/i18n";

export default function AdminWorkspaceDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { item: w, setItem, error } = useAdminItem(() => adminApi.workspace(id), [id]);
  const [busy, setBusy] = React.useState("");
  const [plan, setPlan] = React.useState({ plan: "free", cycle: "monthly", expiresAt: "" });

  React.useEffect(() => {
    if (w) setPlan({ plan: w.plan, cycle: w.planCycle ?? "monthly", expiresAt: w.planExpiresAt ? w.planExpiresAt.slice(0, 10) : "" });
  }, [w]);

  if (error) return <AdminPage title={t("Workspace")} back={{ href: "/admin/workspaces", label: t("Workspaces") }}><p className="text-sm text-fail">{error}</p></AdminPage>;
  if (!w) return <Loading />;

  const run = async (name: string, work: () => Promise<unknown>, done: string) => {
    setBusy(name);
    try {
      const next = await work();
      if (next && typeof next === "object") setItem(next as typeof w);
      toast.success(done);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };
  const suspend = async () => {
    const reason = await confirmWithText({ title: t("Suspend {name}?", { name: w.name }), description: t("Its members cannot open it until you restore it. Nothing is deleted."), confirmLabel: t("Suspend"), tone: "danger", input: { label: t("Reason (shown in the log)") } });
    if (reason === null) return;
    await run("suspend", () => adminApi.suspend(w.id, reason || undefined), t("Workspace suspended"));
  };
  const savePlan = async () => {
    if (!(await confirmAction({ title: t("Set the plan of {name} to {plan}?", { name: w.name, plan: plan.plan }), description: t("No payment is taken; the plan changes at once."), confirmLabel: t("Save"), tone: "default" }))) return;
    await run(
      "plan",
      () => adminApi.setPlan(w.id, { plan: plan.plan, ...(plan.plan === "free" ? {} : { cycle: plan.cycle, expiresAt: plan.expiresAt ? new Date(plan.expiresAt).toISOString() : undefined }) }),
      t("Plan updated"),
    );
  };
  /** Moves the end date on from the later of today and the current end. */
  const extend = (days: number) =>
    setPlan((p) => {
      const base = new Date(Math.max(Date.now(), p.expiresAt ? new Date(p.expiresAt).getTime() : 0));
      base.setDate(base.getDate() + days);
      return { ...p, expiresAt: base.toLocaleDateString("en-CA") };
    });
  const remove = async () => {
    if (!(await confirmDelete(w.name, t("Every project, test, run, bug and file in it is deleted for all {n} members. This cannot be undone.", { n: w.members.length })))) return;
    setBusy("delete");
    try {
      await adminApi.removeWorkspace(w.id);
      toast.success(t("Workspace deleted"));
      router.replace("/admin/workspaces");
    } catch (e) {
      toast.error(errorMessage(e));
      setBusy("");
    }
  };
  const removeProject = async (p: { id: string; key: string; name: string }) => {
    if (!(await confirmDelete(`${p.key} ${p.name}`, t("Every test, run, bug and file of the project is deleted. This cannot be undone.")))) return;
    await run("project", async () => {
      await adminApi.removeProject(p.id);
      return adminApi.workspace(w.id);
    }, t("Project deleted"));
  };

  return (
    <AdminPage
      back={{ href: "/admin/workspaces", label: t("Workspaces") }}
      title={
        <span className="inline-flex items-center gap-2">
          {w.name} <Pill color={planColor(w.plan)}>{w.plan}</Pill> {w.suspendedAt && <Pill color="red">{t("Suspended")}</Pill>}
        </span>
      }
      description={w.slug}
      actions={
        <>
          {w.suspendedAt ? (
            <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void run("restore", () => adminApi.restore(w.id), t("Workspace restored"))}>
              <RotateCcw /> {t("Restore")}
            </Button>
          ) : (
            <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void suspend()}>
              <Ban /> {t("Suspend")}
            </Button>
          )}
          <Button size="sm" variant="destructive" disabled={!!busy} onClick={() => void remove()}>
            <Trash2 /> {t("Delete")}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title={t("Workspace")} className="lg:col-span-2">
          <Facts
            items={[
              [t("Created"), fmtDate(w.createdAt)],
              [t("Suspended"), w.suspendedAt ? `${fmtDate(w.suspendedAt)}${w.suspendedReason ? ` · ${w.suspendedReason}` : ""}` : t("No")],
              [t("Test runs"), fmtNum(w.runs)],
              [t("Bugs"), fmtNum(w.bugs)],
              [t("AI calls this month"), fmtNum(w.aiJobsMonth)],
              [t("AI cost this month"), fmtUsd(w.aiCostMonthUsd)],
              [t("SSO domain"), w.ssoDomain ?? "—"],
              [t("AI model"), w.aiModel ?? t("platform default")],
            ]}
          />
        </Card>
        <Card title={t("Plan")}>
          <div className="grid gap-3 p-4 text-sm">
            <label className="grid gap-1">
              <span className="text-muted-foreground">{t("Plan")}</span>
              <FilterSelect label={t("Plan")} value={plan.plan} onChange={(v) => setPlan((p) => ({ ...p, plan: v }))} options={PLANS} />
            </label>
            {plan.plan !== "free" && (
              <>
                <label className="grid gap-1">
                  <span className="text-muted-foreground">{t("Billing cycle")}</span>
                  <FilterSelect label={t("Billing cycle")} value={plan.cycle} onChange={(v) => setPlan((p) => ({ ...p, cycle: v }))} options={[["monthly", t("Monthly")], ["annual", t("Yearly")]]} />
                </label>
                <label className="grid gap-1">
                  <span className="text-muted-foreground">{t("Ends on (empty = no end)")}</span>
                  <input type="date" value={plan.expiresAt} onChange={(e) => setPlan((p) => ({ ...p, expiresAt: e.target.value }))} className="h-9 rounded-lg border border-border bg-surface px-2.5 outline-none focus:border-primary" />
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">{t("Give extra")}</span>
                  {(
                    [
                      [7, t("+7 days")],
                      [30, t("+1 month")],
                      [365, t("+1 year")],
                    ] as const
                  ).map(([d, l]) => (
                    <button key={d} type="button" onClick={() => extend(d)} className="h-7 rounded-md border border-border px-2 text-xs font-semibold text-muted-foreground transition hover:border-primary hover:text-primary">
                      {l}
                    </button>
                  ))}
                </div>
              </>
            )}
            <Button size="sm" disabled={!!busy} onClick={() => void savePlan()}>
              {busy === "plan" ? <Loader2 className="animate-spin" /> : <Save />} {t("Save plan")}
            </Button>
          </div>
        </Card>
      </div>

      <div className="mt-4">
        <WorkspaceLimits w={w} onSaved={setItem} />
      </div>

      <Card title={t("Members ({n})", { n: w.members.length })} className="mt-4">
        <Table head={[t("Member"), t("Role"), t("Joined"), ""]} loading={false} empty={w.members.length === 0}>
          {w.members.map((m) => (
            <tr key={m.id}>
              <Td>
                <PersonCell href={`/admin/users/${m.id}`} name={m.name} email={m.email} extra={m.lockedAt ? <Pill color="red">{t("Locked")}</Pill> : undefined} />
              </Td>
              <Td>
                <FilterSelect
                  label={t("Role")}
                  value={m.role}
                  onChange={(role) => void run("role", () => adminApi.setMemberRole(w.id, m.id, role), t("Role changed"))}
                  options={[["owner", t("Owner")], ["admin", t("Admin")], ["member", t("Member")], ["viewer", t("Viewer")]]}
                />
              </Td>
              <Td className="text-muted-foreground">{fmtDay(m.joinedAt)}</Td>
              <Td className="text-right">
                <Button
                  size="icon-xs"
                  variant="ghost"
                  aria-label={t("Remove {name}", { name: m.name })}
                  className="text-fail hover:text-fail"
                  disabled={!!busy}
                  onClick={() =>
                    void confirmAction({ title: t("Remove {name} from {workspace}?", { name: m.name, workspace: w.name }), description: t("They lose access to every project in it."), confirmLabel: t("Remove"), tone: "danger" }).then(async (ok) => {
                      if (ok) await run("remove", () => adminApi.removeMember(w.id, m.id), t("Member removed"));
                    })
                  }
                >
                  <UserMinus />
                </Button>
              </Td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card title={t("Projects ({n})", { n: w.projects.length })} className="mt-4">
        <Table head={[t("Project"), t("Test cases"), t("Runs"), t("Bugs"), t("Last run"), ""]} loading={false} empty={w.projects.length === 0}>
          {w.projects.map((p) => (
            <tr key={p.id}>
              <Td>
                <span className="font-mono text-xs text-muted-foreground">{p.key}</span> <span className="font-medium">{p.name}</span> {p.archivedAt && <Pill>{t("Archived")}</Pill>}
              </Td>
              <Td className="tabular">{fmtNum(p.testCases)}</Td>
              <Td className="tabular">{fmtNum(p.runs)}</Td>
              <Td className="tabular">{fmtNum(p.bugs)}</Td>
              <Td className="text-muted-foreground">{fmtDay(p.lastRunAt)}</Td>
              <Td className="text-right">
                <Button size="icon-xs" variant="ghost" aria-label={t("Delete {name}", { name: p.name })} className="text-fail hover:text-fail" disabled={!!busy} onClick={() => void removeProject(p)}>
                  <Trash2 />
                </Button>
              </Td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card title={t("Payments")} className="mt-4">
        <Table head={[t("Order"), t("Plan"), t("Amount"), t("Status"), t("Paid"), t("Created")]} loading={false} empty={w.orders.length === 0}>
          {w.orders.map((o) => (
            <tr key={o.id}>
              <Td className="font-mono text-xs">{o.orderCode}</Td>
              <Td>
                {o.plan} · {o.cycle}
              </Td>
              <Td className="tabular">{fmtVnd(o.amountVnd)}</Td>
              <Td>
                <Pill color={statusColor(o.status)}>{o.status}</Pill>
              </Td>
              <Td className="text-muted-foreground">{fmtDate(o.paidAt)}</Td>
              <Td className="text-muted-foreground">{fmtDate(o.createdAt)}</Td>
            </tr>
          ))}
        </Table>
      </Card>
      <Card title={t("Activity")} description={t("Everything done in this workspace, newest first")} className="mt-4">
        <ActivityFeed workspaceId={w.id} />
      </Card>
    </AdminPage>
  );
}

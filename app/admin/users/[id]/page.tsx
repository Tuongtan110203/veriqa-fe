"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { Eye, KeyRound, Lock, LogOut, ShieldCheck, ShieldOff, Trash2, Unlock } from "lucide-react";
import { toast } from "sonner";
import { ActivityFeed } from "@/components/admin/activity-feed";
import { AdminActions } from "@/components/admin/admin-actions";
import { useAdmin } from "@/components/admin/admin-shell";
import { AdminPage, Avatar, Card, Facts, Loading, Pill, Presence, RowLink, Table, Td, fmtAgo, fmtDate, fmtNum, planColor, useAdminItem } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi, type UserDetail } from "@/lib/api/admin.api";
import { errorMessage } from "@/lib/api/client";
import { confirmAction, confirmDelete, confirmWithText } from "@/lib/confirm";
import { t } from "@/lib/i18n";

export default function AdminUserDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const me = useAdmin();
  const { item: u, setItem, error } = useAdminItem(() => adminApi.user(id), [id]);
  const [busy, setBusy] = React.useState("");

  const act = async (name: string, work: () => Promise<UserDetail | void>, done: string) => {
    setBusy(name);
    try {
      const next = await work();
      if (next) setItem(next);
      toast.success(done);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  if (error) return <AdminPage title={t("User")} back={{ href: "/admin/users", label: t("Users") }}><p className="text-sm text-fail">{error}</p></AdminPage>;
  if (!u) return <Loading />;
  const self = me?.id === u.id;

  const lock = async () => {
    const reason = await confirmWithText({ title: t("Lock {email}?", { email: u.email }), description: t("They are signed out everywhere and cannot sign in until unlocked."), confirmLabel: t("Lock"), tone: "danger", input: { label: t("Reason (kept in the log)") } });
    if (reason === null) return;
    await act("lock", () => adminApi.lock(u.id, reason || undefined), t("Account locked"));
  };
  const impersonate = async () => {
    if (!(await confirmAction({ title: t("View Veriqa as {email}?", { email: u.email }), description: t("Opens the product in a new tab, signed in as this person for one hour. Everything you do there is done as them and logged as yours."), confirmLabel: t("Open"), tone: "default" }))) return;
    setBusy("view");
    try {
      const { url } = await adminApi.impersonate(u.id);
      window.open(url, "_blank", "noopener");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };
  const remove = async () => {
    if (!(await confirmDelete(u.email, t("The account and the workspaces only this person is in are deleted with all their data. This cannot be undone.")))) return;
    setBusy("delete");
    try {
      await adminApi.removeUser(u.id);
      toast.success(t("Account deleted"));
      router.replace("/admin/users");
    } catch (e) {
      toast.error(errorMessage(e));
      setBusy("");
    }
  };

  return (
    <AdminPage
      back={{ href: "/admin/users", label: t("Users") }}
      title={
        <span className="flex items-center gap-4">
          <Avatar name={u.name || u.email} size="lg" />
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              {u.name}
              {u.isAdmin && <Pill color="violet">{t("Admin")}</Pill>}
              {u.lockedAt ? <Pill color="red">{t("Locked")}</Pill> : <Pill color="green">{t("Active")}</Pill>}
            </span>
            <span className="block truncate text-[0.9375rem] font-normal tracking-normal text-muted-foreground">{u.email}</span>
          </span>
        </span>
      }
      actions={
        !self && (
          <>
            <Button size="sm" variant="secondary" disabled={!!busy || !!u.lockedAt} onClick={() => void impersonate()}>
              <Eye /> {t("View as user")}
            </Button>
            <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void act("signout", () => adminApi.signOut(u.id), t("Signed out everywhere"))}>
              <LogOut /> {t("Sign out everywhere")}
            </Button>
            {u.lockedAt ? (
              <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void act("unlock", () => adminApi.unlock(u.id), t("Account unlocked"))}>
                <Unlock /> {t("Unlock")}
              </Button>
            ) : (
              <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void lock()}>
                <Lock /> {t("Lock")}
              </Button>
            )}
            <Button
              size="sm"
              variant="secondary"
              disabled={!!busy}
              onClick={() =>
                void confirmAction({
                  title: u.isAdmin ? t("Remove admin rights from {email}?", { email: u.email }) : t("Make {email} an admin?", { email: u.email }),
                  description: u.isAdmin ? undefined : t("They can then see and change everything on this site."),
                  confirmLabel: u.isAdmin ? t("Remove") : t("Make admin"),
                  tone: "danger",
                }).then(async (ok) => {
                  if (ok) await act("admin", () => adminApi.setAdmin(u.id, !u.isAdmin), u.isAdmin ? t("No longer an admin") : t("Now an admin"));
                })
              }
            >
              {u.isAdmin ? <ShieldOff /> : <ShieldCheck />} {u.isAdmin ? t("Remove admin") : t("Make admin")}
            </Button>
            {u.mfaEnabledAt && (
              <Button
                size="sm"
                variant="secondary"
                disabled={!!busy}
                onClick={() =>
                  void confirmAction({ title: t("Reset two-step sign-in for {email}?", { email: u.email }), description: t("For a lost phone: they are signed out of the admin site and set up a new authenticator at the next sign-in."), confirmLabel: t("Reset"), tone: "danger" }).then(async (ok) => {
                    if (ok) await act("mfa", () => adminApi.resetMfa(u.id), t("Two-step sign-in reset"));
                  })
                }
              >
                <KeyRound /> {t("Reset 2FA")}
              </Button>
            )}
            <Button size="sm" variant="destructive" disabled={!!busy} onClick={() => void remove()}>
              <Trash2 /> {t("Delete")}
            </Button>
          </>
        )
      }
    >
      <div className="grid gap-4">
        <Card title={t("Account")}>
          <Facts
            items={[
              [t("Status"), u.lockedAt ? <Pill color="red">{t("Locked")}</Pill> : <Pill color="green">{t("Active")}</Pill>],
              [t("Lock reason"), u.lockedReason || "—"],
              [t("Admin"), u.isAdmin ? t("Yes") : t("No")],
              [t("Two-step sign-in"), u.mfaEnabledAt ? <Pill color="green">{t("On · {n} recovery codes left", { n: u.recoveryCodesLeft })}</Pill> : u.isAdmin ? <Pill color="amber">{t("Set up at next sign-in")}</Pill> : "—"],
              [t("Email verified"), u.emailVerifiedAt ? fmtDate(u.emailVerifiedAt) : t("No")],
              [t("Sign-in methods"), [u.hasPassword ? t("Password") : null, ...u.providers].filter(Boolean).join(", ") || "—"],
              [t("Signed-in devices"), fmtNum(u.activeSessions)],
              [t("Online"), <Presence key="p" lastSeenAt={u.lastSeenAt} />],
              [t("Last sign-in"), fmtAgo(u.lastSignInAt)],
              [t("Joined"), fmtDate(u.createdAt)],
              [t("Language · time zone"), `${u.locale ?? "—"} · ${u.timezone ?? t("browser")}`],
            ]}
          />
        </Card>
        <Card title={t("Workspaces ({n})", { n: u.workspaces.length })}>
          <Table head={[t("Workspace"), t("Role"), t("Plan"), t("Members"), t("Joined")]} loading={false} empty={u.workspaces.length === 0}>
            {u.workspaces.map((w) => (
              <tr key={w.id}>
                <Td>
                  <RowLink href={`/admin/workspaces/${w.id}`}>{w.name}</RowLink> {w.suspendedAt && <Pill color="red">{t("Suspended")}</Pill>}
                </Td>
                <Td className="capitalize">{t(w.role)}</Td>
                <Td>
                  <Pill color={planColor(w.plan)}>{w.plan}</Pill>
                </Td>
                <Td className="tabular">{fmtNum(w.members)}</Td>
                <Td className="text-muted-foreground">{fmtDate(w.joinedAt)}</Td>
              </tr>
            ))}
          </Table>
        </Card>
        {u.isAdmin && (
          <Card title={t("On the admin site")} description={t("Sign-ins and every change this admin made here, newest first")}>
            <AdminActions adminId={u.id} />
          </Card>
        )}
        <Card title={t("Activity")} description={t("Everything this person did in the product, newest first")}>
          <ActivityFeed actorUserId={u.id} />
        </Card>
      </div>
    </AdminPage>
  );
}

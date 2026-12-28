"use client";
/** "Monitored website": the pages Veriqa opens itself, the test account it signs in with, and "Check now". */
import { confirmAction } from "@/lib/confirm";
import * as React from "react";
import { toast } from "sonner";
import { CheckCheck, ChevronDown, Globe, KeyRound, Loader2, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/controls";
import { PaginationBar } from "@/components/shared/pagination";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { usePoll } from "@/lib/ai/use-ai-status";
import { errorMessage, isApiError } from "@/lib/api/client";
import { siteApi, type SiteCheck, type ScheduleEvery, type SiteSettings, type SiteTarget, type TargetBody } from "@/lib/api/visual.api";
import { t, timeAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const WIDTHS = [{ label: "Desktop", width: 1366 }, { label: "Tablet", width: 768 }, { label: "Mobile", width: 390 }];

const PAGE_SIZE = 10;

const EVERY_LABEL: Record<ScheduleEvery, string> = { off: "Off", hourly: "Every hour", daily: "Every day", weekly: "Every week" };

export function SitePanel({ projectId, canEdit, isAdmin, onReview }: { projectId: string; canEdit: boolean; isAdmin: boolean; onReview: () => void }) {
  const [site, setSite] = React.useState<SiteSettings | null>(null);
  const [check, setCheck] = React.useState<SiteCheck | null>(null);
  const [editing, setEditing] = React.useState<SiteTarget | "new" | null>(null);
  const [starting, setStarting] = React.useState(false);
  const [approving, setApproving] = React.useState(false);
  const [page, setPage] = React.useState(1);

  const load = React.useCallback(async () => {
    try {
      const s = await siteApi.get(projectId);
      setSite(s);
      setCheck(s.lastCheckId ? await siteApi.check(projectId, s.lastCheckId) : null);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }, [projectId]);
  React.useEffect(() => {
    setSite(null);
    setCheck(null);
    setPage(1);
    void load();
  }, [load]);

  const running = check?.status === "running";
  usePoll(
    running,
    async () => {
      if (check) setCheck(await siteApi.check(projectId, check.id).catch(() => check));
    },
    1500,
  );

  const start = async () => {
    setStarting(true);
    try {
      setCheck(await siteApi.startCheck(projectId));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setStarting(false);
    }
  };

  const approveNew = async () => {
    if (!check) return;
    setApproving(true);
    try {
      setCheck(await siteApi.approveNew(projectId, check.id));
      toast.success(t("These pages are now the baseline"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setApproving(false);
    }
  };

  const mutate = async (work: () => Promise<SiteSettings>) => {
    try {
      setSite(await work());
      return true;
    } catch (e) {
      toast.error(isApiError(e) && Object.values(e.fields)[0] ? String(Object.values(e.fields)[0]) : errorMessage(e));
      return false;
    }
  };

  if (!site) return <p className="py-16 text-center text-sm text-muted-foreground">{t("Loading…")}</p>;

  const o = check?.outcomes;
  const needReview = (o?.changed ?? 0) + (o?.new ?? 0);
  const total = site.targets.length;
  const tooManyForHourly = total > site.limits.hourlyTargets;
  // removing the last page of the list steps back by itself
  const shownPage = Math.min(page, Math.max(1, Math.ceil(total / PAGE_SIZE)));

  return (
    <div className="grid gap-4">
      {/* check now */}
      <section className="rounded-xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-60 flex-1">
            <h2 className="font-semibold">{t("Website checks")}</h2>
            <p className="text-sm text-muted-foreground">{t("Veriqa opens your website, signs in, captures each page below and compares it with the approved one.")}</p>
          </div>
          {canEdit && (
            <Button onClick={() => void start()} disabled={starting || running || !site.targets.length}>
              {starting || running ? <Loader2 className="animate-spin" /> : <Play />} {running ? t("Checking {done}/{total}…", { done: check!.done, total: check!.total }) : t("Check now")}
            </Button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3 text-sm">
          <span className="text-muted-foreground">{t("Check automatically")}</span>
          <Select value={site.schedule?.every ?? "off"} onValueChange={(v) => void mutate(() => siteApi.schedule(projectId, v as ScheduleEvery))} disabled={!canEdit}>
            <SelectTrigger className="w-40" aria-label={t("Check automatically")}><SelectValue /></SelectTrigger>
            <SelectContent>
              {(["off", "hourly", "daily", "weekly"] as const).map((v) => <SelectItem key={v} value={v} disabled={v === "hourly" && tooManyForHourly}>{t(EVERY_LABEL[v])}</SelectItem>)}
            </SelectContent>
          </Select>
          {site.schedule && <span className="text-xs text-faint">{t("Next: {time}", { time: new Date(site.schedule.nextRunAt).toLocaleString() })}</span>}
          {canEdit && tooManyForHourly && <span className="text-xs text-faint">{t("Every hour works with up to {n} pages.", { n: site.limits.hourlyTargets })}</span>}
        </div>
        {check && !running && (
          <div className="mt-3 grid gap-2 border-t border-border pt-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-faint">{t("Last check")} · {timeAgo(check.finishedAt ?? check.startedAt)}</span>
              {check.status === "failed" ? (
                <span className="rounded-tag border border-fail/30 px-2 text-2xs text-fail">{t("Failed")}</span>
              ) : (
                <>
                  <Chip n={o?.changed ?? 0} label={t("Changed")} cls="border-flaky/40 text-flaky" />
                  <Chip n={o?.new ?? 0} label={t("New")} cls="border-run/30 text-run" />
                  <Chip n={o?.passed ?? 0} label={t("Passed")} cls="border-pass/30 text-pass" />
                  <Chip n={check.errors.length} label={t("Errors")} cls="border-fail/30 text-fail" />
                </>
              )}
            </div>
            {check.error && <p className="text-fail" role="alert">{check.error}</p>}
            {check.errors.length > 0 && (
              <ul className="grid max-h-48 gap-1 overflow-y-auto" tabIndex={0} aria-label={t("Errors")}>
                {check.errors.map((e) => (
                  <li key={e.page} className="text-fail"><b className="font-medium">{e.page}</b>: {t(e.message)}</li>
                ))}
              </ul>
            )}
            {check.status === "done" && (
              <div className="flex flex-wrap gap-2">
                {needReview > 0 && <Button size="xs" onClick={onReview}>{t("Review {n}", { n: needReview })}</Button>}
                {canEdit && (o?.new ?? 0) > 0 && (
                  <Button size="xs" variant="secondary" disabled={approving} onClick={() => void approveNew()}>
                    {approving ? <Loader2 className="animate-spin" /> : <CheckCheck />} {t("Approve {n} new as baseline", { n: o!.new })}
                  </Button>
                )}
                {needReview === 0 && !check.errors.length && <span className="text-pass">{t("Everything looks the same as the approved pages.")}</span>}
              </div>
            )}
          </div>
        )}
      </section>

      {/* pages */}
      <section className="rounded-xl border border-border bg-surface">
        <div className="flex min-h-14 items-center gap-2 border-b border-border px-4 py-3">
          <Globe className="size-4 text-muted-foreground" />
          <h2 className="flex-1 text-[0.9375rem] font-semibold">{t("Pages to watch")} <span className="font-normal text-faint">({total}/{site.limits.targets})</span></h2>
          {canEdit && <Button size="xs" disabled={total >= site.limits.targets} onClick={() => setEditing("new")}><Plus /> {t("Add page")}</Button>}
        </div>
        {!site.targets.length ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t("No pages yet. Add the pages of your website you want to keep an eye on.")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {site.targets.slice((shownPage - 1) * PAGE_SIZE, shownPage * PAGE_SIZE).map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{p.name}</div>
                  <div className="truncate font-mono text-2xs text-faint">{p.url}</div>
                </div>
                <span className="whitespace-nowrap text-xs text-muted-foreground">{p.width}px · {p.fullPage ? t("Full page") : t("Screen only")}{!p.signedIn && ` · ${t("Signed out")}`}</span>
                {canEdit && (
                  <>
                    <Button size="icon-xs" variant="ghost" aria-label={t("Edit {name}", { name: p.name })} onClick={() => setEditing(p)}><Pencil /></Button>
                    <Button size="icon-xs" variant="ghost" aria-label={t("Delete {name}", { name: p.name })} className="hover:text-fail" onClick={() => void confirmAction({ title: t("Stop watching {name}?", { name: p.name }), description: t("Its baselines and history are removed."), confirmLabel: t("Remove"), tone: "danger" }).then((ok) => ok && mutate(() => siteApi.removeTarget(projectId, p.id)))}><Trash2 /></Button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
        <PaginationBar page={shownPage} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} className="rounded-b-xl" />
      </section>

      <LoginCard projectId={projectId} site={site} isAdmin={isAdmin} onSaved={setSite} />

      {editing && (
        <TargetDialog
          target={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSave={async (body) => {
            const ok = await mutate(() => (editing === "new" ? siteApi.addTarget(projectId, body) : siteApi.updateTarget(projectId, editing.id, body)));
            if (!ok) return;
            // a new page goes to the end of the list: show it
            if (editing === "new") setPage(Math.ceil((total + 1) / PAGE_SIZE));
            setEditing(null);
          }}
          hint={site.allowsPrivateHosts ? t("This server may open localhost addresses (development).") : null}
        />
      )}
    </div>
  );
}

const Chip = ({ n, label, cls }: { n: number; label: string; cls: string }) =>
  n > 0 ? <span className={cn("inline-flex h-5 items-center rounded-tag border px-2 text-2xs", cls)}>{n} {t(label)}</span> : null;

function LoginCard({ projectId, site, isAdmin, onSaved }: { projectId: string; site: SiteSettings; isAdmin: boolean; onSaved: (s: SiteSettings) => void }) {
  const l = site.login;
  const [form, setForm] = React.useState({ loginUrl: l?.loginUrl ?? "", username: l?.username ?? "", password: "", usernameSelector: l?.usernameSelector ?? "", passwordSelector: l?.passwordSelector ?? "", submitSelector: l?.submitSelector ?? "" });
  const [advanced, setAdvanced] = React.useState(!!(l?.usernameSelector || l?.passwordSelector || l?.submitSelector));
  const [busy, setBusy] = React.useState(false);
  const [testing, setTesting] = React.useState(false);
  const [test, setTest] = React.useState<{ ok: boolean; message: string } | null>(null);
  const [error, setError] = React.useState("");
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onSaved(await siteApi.saveLogin(projectId, { loginUrl: form.loginUrl, username: form.username, password: form.password || undefined, usernameSelector: form.usernameSelector || null, passwordSelector: form.passwordSelector || null, submitSelector: form.submitSelector || null }));
      setForm((f) => ({ ...f, password: "" }));
      toast.success(t("Sign-in saved"));
    } catch (err) {
      setError(isApiError(err) && Object.values(err.fields)[0] ? String(Object.values(err.fields)[0]) : errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const tryIt = async () => {
    setTesting(true);
    setTest(null);
    try {
      await siteApi.testLogin(projectId);
      setTest({ ok: true, message: t("Signed in successfully.") });
    } catch (e) {
      setTest({ ok: false, message: errorMessage(e) });
    } finally {
      setTesting(false);
    }
  };

  return (
    <section className="rounded-xl border border-border bg-surface">
      <div className="flex min-h-14 items-center gap-2 border-b border-border px-4 py-3">
        <KeyRound className="size-4 text-muted-foreground" />
        <h2 className="flex-1 text-[0.9375rem] font-semibold">{t("Sign-in")} <span className="font-normal text-faint">· {t("only if your pages need it")}</span></h2>
        {l && isAdmin && (
          <Button size="xs" variant="ghost" className="text-fail hover:text-fail" onClick={() => void confirmAction({ title: t("Forget the saved account?"), description: t("Pages behind the login are captured signed out until you save one again."), confirmLabel: t("Forget"), tone: "danger" }).then(async (ok) => {
            if (!ok) return;
            await siteApi.removeLogin(projectId);
            onSaved(await siteApi.get(projectId));
            setForm((f) => ({ ...f, loginUrl: "", username: "", password: "" }));
          })}>
            {t("Remove")}
          </Button>
        )}
      </div>
      <form onSubmit={save} className="grid gap-3 p-4 sm:grid-cols-2">
        <p className="text-xs text-muted-foreground sm:col-span-2">{t("Use a test account with the least access. Veriqa signs in with it before every check; the password is stored encrypted and is never shown again.")}</p>
        <Field id="login-url" label={t("Sign-in page address")} className="sm:col-span-2"><Input id="login-url" value={form.loginUrl} onChange={set("loginUrl")} placeholder="https://app.example.com/login" disabled={!isAdmin} required /></Field>
        <Field id="login-user" label={t("User name or email")}><Input id="login-user" value={form.username} onChange={set("username")} autoComplete="off" disabled={!isAdmin} required /></Field>
        <Field id="login-pass" label={t("Password")}><Input id="login-pass" type="password" value={form.password} onChange={set("password")} autoComplete="new-password" placeholder={l?.hasPassword ? t("Saved — type to change") : ""} disabled={!isAdmin} required={!l} /></Field>
        <div className="sm:col-span-2">
          <button type="button" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground" onClick={() => setAdvanced((a) => !a)} aria-expanded={advanced}>
            <ChevronDown className={cn("size-3.5 transition", !advanced && "-rotate-90")} /> {t("Field selectors (when it cannot find them)")}
          </button>
          {advanced && (
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              <Field id="sel-user" label={t("User field")}><Input id="sel-user" value={form.usernameSelector} onChange={set("usernameSelector")} placeholder="#email" className="font-mono text-xs" disabled={!isAdmin} /></Field>
              <Field id="sel-pass" label={t("Password field")}><Input id="sel-pass" value={form.passwordSelector} onChange={set("passwordSelector")} placeholder="#password" className="font-mono text-xs" disabled={!isAdmin} /></Field>
              <Field id="sel-submit" label={t("Sign-in button")}><Input id="sel-submit" value={form.submitSelector} onChange={set("submitSelector")} placeholder="button[type=submit]" className="font-mono text-xs" disabled={!isAdmin} /></Field>
            </div>
          )}
        </div>
        {error && <p className="text-xs text-fail sm:col-span-2" role="alert">{error}</p>}
        <div className="flex items-center gap-3 sm:col-span-2">
          <Button type="submit" size="sm" disabled={!isAdmin || busy}>{busy && <Loader2 className="animate-spin" />} {t("Save sign-in")}</Button>
          {l && isAdmin && (
            <Button type="button" size="sm" variant="secondary" onClick={() => void tryIt()} disabled={testing || busy}>
              {testing && <Loader2 className="animate-spin" />} {t("Test sign-in")}
            </Button>
          )}
          {!isAdmin && <span className="text-xs text-faint">{t("Only admins can change the sign-in.")}</span>}
        </div>
        {test && (
          <p className={cn("text-sm sm:col-span-2", test.ok ? "text-pass" : "text-fail")} role={test.ok ? "status" : "alert"}>{test.message}</p>
        )}
      </form>
    </section>
  );
}

function TargetDialog({ target, hint, onClose, onSave }: { target: SiteTarget | null; hint: string | null; onClose: () => void; onSave: (body: TargetBody) => Promise<void> }) {
  const [name, setName] = React.useState(target?.name ?? "");
  const [url, setUrl] = React.useState(target?.url ?? "");
  const [width, setWidth] = React.useState(target?.width ?? 1366);
  const [fullPage, setFullPage] = React.useState(target?.fullPage ?? true);
  const [signedIn, setSignedIn] = React.useState(target?.signedIn ?? true);
  const [waitMs, setWaitMs] = React.useState(target?.waitMs ?? 1000);
  const [busy, setBusy] = React.useState(false);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{target ? t("Edit page") : t("Add page")}</DialogTitle>
          <DialogDescription>{t("The name identifies the page: its approved image and ignored areas follow it.")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={async (e) => { e.preventDefault(); setBusy(true); await onSave({ name: name.trim(), url: url.trim(), width, fullPage, signedIn, waitMs }); setBusy(false); }}>
          <div className="grid gap-3 p-5">
            <Field id="t-name" label={t("Name")}><Input id="t-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Dashboard" maxLength={100} required autoFocus /></Field>
            <Field id="t-url" label={t("Address")}><Input id="t-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://app.example.com/dashboard" required /></Field>
            {hint && <p className="-mt-1 text-2xs text-faint">{hint}</p>}
            <div className="grid gap-1.5">
              <Label htmlFor="t-width">{t("Screen width")}</Label>
              <div className="flex flex-wrap items-center gap-2">
                {WIDTHS.map((w) => (
                  <Button key={w.width} type="button" size="xs" variant={width === w.width ? "default" : "secondary"} onClick={() => setWidth(w.width)}>{t(w.label)} {w.width}</Button>
                ))}
                <Input id="t-width" type="number" min={320} max={3840} value={width} onChange={(e) => setWidth(Number(e.target.value))} className="h-7 w-24 text-xs" />
              </div>
              <div role="radiogroup" aria-label={t("How much of the page to capture")} className="flex flex-wrap items-center gap-2">
                {[{ label: "Full page", full: true }, { label: "Screen only", full: false }].map((a) => (
                  <Button key={a.label} type="button" role="radio" aria-checked={fullPage === a.full} size="xs" variant={fullPage === a.full ? "default" : "secondary"} onClick={() => setFullPage(a.full)}>{t(a.label)}</Button>
                ))}
              </div>
              <p className="text-2xs text-faint">{fullPage ? t("Everything on the page in one long image, also what scrolls inside a panel.") : t("The screenshot stops at the first screen (900 px high).")}</p>
            </div>
            <Field id="t-wait" label={t("Extra wait after loading (ms)")}><Input id="t-wait" type="number" min={0} max={15000} step={100} value={waitMs} onChange={(e) => setWaitMs(Number(e.target.value))} /></Field>
            <label className="flex cursor-pointer items-start gap-2.5 text-sm">
              <Checkbox checked={signedIn} onCheckedChange={(v) => setSignedIn(!!v)} className="mt-0.5" />
              <span>{t("Capture it signed in")}<span className="block text-2xs text-faint">{t("Untick for pages a visitor sees before signing in, like the login page.")}</span></span>
            </label>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>{t("Cancel")}</Button>
            <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />} {t("Save")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ id, label, className, children }: { id: string; label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

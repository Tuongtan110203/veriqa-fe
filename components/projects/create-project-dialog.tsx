"use client";
import * as React from "react";
import { Check, Globe, ImagePlus, Loader2, Server, Smartphone, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { membersApi, type WorkspaceMember } from "@/lib/api/workspaces.api";
import { type ApiEnvironment, type ApiProject, projectAvatarSrc, projectsApi } from "@/lib/api/projects.api";
import { errorMessage, isApiError } from "@/lib/api/client";
import { useAuthed } from "@/lib/session";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

const templates = [
  { id: "web", label: "Web application", desc: "Playwright browser tests", icon: Globe, stack: ["Playwright"] },
  { id: "api", label: "REST / GraphQL API", desc: "Request-level contract tests", icon: Server, stack: ["Playwright API"] },
  { id: "mobile", label: "Mobile web", desc: "Device emulation profiles", icon: Smartphone, stack: ["Playwright", "Mobile web"] },
];

export const ENV_OPTIONS: { value: ApiEnvironment; label: string }[] = [
  { value: "development", label: "Development" },
  { value: "staging", label: "Staging" },
  { value: "uat", label: "UAT" },
  { value: "production", label: "Production" },
];

const KEY_RE = /^[A-Z][A-Z0-9]{1,9}$/;
type Errors = Partial<Record<"name" | "key" | "url" | "description" | "avatar" | "form", string>>;
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

/** Create a project, or edit one when `project` is given. */
export function CreateProjectDialog({
  open,
  onOpenChange,
  existingKeys,
  project,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  existingKeys: string[];
  project?: ApiProject | null;
  onSaved: (p: ApiProject, mode: "create" | "edit") => void;
}) {
  const { user, workspace } = useAuthed();
  const editing = !!project;
  const [name, setName] = React.useState("");
  const [key, setKey] = React.useState("");
  const [keyTouched, setKeyTouched] = React.useState(false);
  const [desc, setDesc] = React.useState("");
  const [env, setEnv] = React.useState<ApiEnvironment>("staging");
  const [url, setUrl] = React.useState("");
  const [template, setTemplate] = React.useState("web");
  const [ownerId, setOwnerId] = React.useState(user.id);
  const [members, setMembers] = React.useState<WorkspaceMember[]>([]);
  const [avatarFile, setAvatarFile] = React.useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null);
  const [avatarRemoved, setAvatarRemoved] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [errors, setErrors] = React.useState<Errors>({});
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setErrors({});
    setTemplate("web");
    setName(project?.name ?? "");
    setKey(project?.key ?? "");
    setKeyTouched(editing);
    setDesc(project?.description ?? "");
    setEnv(project?.defaultEnvironment ?? "staging");
    setUrl(project?.appUrl ?? "");
    setOwnerId(project?.owner?.id ?? user.id);
    setAvatarFile(null);
    setAvatarRemoved(false);
    setAvatarPreview((prev) => {
      if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
      return projectAvatarSrc(project?.avatarUrl) ?? null;
    });
    if (workspace) {
      membersApi.list(workspace.id).then(setMembers).catch(() => setMembers([]));
    }
  }, [open, project, editing, user.id, workspace]);

  React.useEffect(() => {
    if (!keyTouched) {
      const k = name.split(/\s+/).filter(Boolean).map((w) => w[0]).join("").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
      setKey(k.length >= 2 ? k : name.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 3));
    }
  }, [name, keyTouched]);

  const validate = (): Errors => {
    const e: Errors = {};
    if (!editing && !avatarFile) e.avatar = t("Please upload a project image.");
    if (name.trim().length < 2) e.name = "Project name must be at least 2 characters.";
    if (!KEY_RE.test(key)) e.key = "2–10 letters or digits, starting with a letter.";
    else if (key !== project?.key && existingKeys.includes(key)) e.key = `Key “${key}” is already used by another project.`;
    if (url && !/^https?:\/\/[\w.-]+(:\d+)?(\/.*)?$/.test(url)) e.url = "Enter a valid URL starting with http:// or https://";
    return e;
  };

  React.useEffect(() => {
    return () => {
      if (avatarPreview && avatarPreview.startsWith("blob:")) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  const onPickAvatar = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (!file) return;
    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setErrors((x) => ({ ...x, avatar: "Upload a PNG, JPG, WEBP, or GIF image." }));
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setErrors((x) => ({ ...x, avatar: "Image must be 5 MB or smaller." }));
      return;
    }
    if (avatarPreview && avatarPreview.startsWith("blob:")) {
      URL.revokeObjectURL(avatarPreview);
    }
    setAvatarFile(file);
    setAvatarRemoved(false);
    setAvatarPreview(URL.createObjectURL(file));
    setErrors((x) => ({ ...x, avatar: undefined }));
  };

  const onClearAvatar = () => {
    if (avatarPreview && avatarPreview.startsWith("blob:")) {
      URL.revokeObjectURL(avatarPreview);
    }
    setAvatarFile(null);
    setAvatarPreview(null);
    setAvatarRemoved(true);
    setErrors((x) => ({ ...x, avatar: undefined }));
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length || !workspace) return;
    setSubmitting(true);
    const body = {
      key,
      name: name.trim(),
      description: desc.trim() || undefined,
      defaultEnvironment: env,
      appUrl: url.trim() || undefined,
      ownerId,
    };
    try {
      let saved = editing
        ? await projectsApi.update(project!.id, body)
        : await projectsApi.create(workspace.id, { ...body, stack: templates.find((t) => t.id === template)?.stack });
      if (avatarFile) {
        saved = await projectsApi.uploadAvatar(saved.id, avatarFile);
      } else if (editing && avatarRemoved && project?.avatarUrl) {
        saved = await projectsApi.removeAvatar(saved.id);
      }
      onSaved(saved, editing ? "edit" : "create");
      onOpenChange(false);
    } catch (err) {
      if (isApiError(err, "PROJECT_KEY_TAKEN")) setErrors({ key: err.message });
      else if (isApiError(err, "VALIDATION_FAILED")) {
        const f = err.fields;
        setErrors({ name: f.name, key: f.key, url: f.appUrl, description: f.description, form: f.ownerId ?? f.defaultEnvironment });
      } else setErrors({ form: errorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const field = (label: string, err?: string, hint?: string, children?: React.ReactNode, required?: boolean) => (
    <div className="grid gap-1.5">
      <Label>
        {label} {required && <span className="text-fail">*</span>}
      </Label>
      {children}
      {err ? <p className="text-xs text-fail">{err}</p> : hint ? <p className="text-xs text-faint">{hint}</p> : null}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[560px]">
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>{editing ? t("Edit {0}", { 0: String(project!.name) }) : t("Create project")}</DialogTitle>
            <DialogDescription>{t("Projects group requirements, test cases, scripts and executions.")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 p-5">
            {errors.form && <p role="alert" className="rounded-md border border-fail/30 bg-fail/10 px-3 py-2 text-xs text-fail">{errors.form}</p>}
            <div className="flex items-center gap-4 rounded-lg border border-border bg-elevated/40 p-3">
              <div
                className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border font-mono text-xs font-bold text-white"
                style={{ background: avatarPreview ? "transparent" : project?.color ?? "#6366f1" }}
              >
                {avatarPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarPreview} alt={name || t("Project image")} className="size-full object-cover" />
                ) : (
                  (key || "PR").slice(0, 4)
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <Label>
                  {t("Project image")} {!editing && <span className="text-fail">*</span>}
                </Label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={onPickAvatar}
                  />
                  <Button type="button" size="xs" variant="secondary" onClick={() => fileInputRef.current?.click()}>
                    <ImagePlus /> {avatarPreview ? t("Change image") : t("Upload image")}
                  </Button>
                  {avatarPreview && (
                    <Button type="button" size="xs" variant="ghost" onClick={onClearAvatar} className="text-muted-foreground hover:text-fail">
                      <Trash2 />{" "}{t("Remove")}
                    </Button>
                  )}
                </div>
                {errors.avatar ? (
                  <p className="text-xs text-fail">{errors.avatar}</p>
                ) : (
                  <p className="text-2xs text-faint">{t("PNG, JPG, WEBP or GIF up to 5 MB.")}</p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-[1fr_130px] gap-3">
              {field(
                "Project name",
                errors.name,
                undefined,
                <Input
                  autoFocus
                  value={name}
                  aria-invalid={!!errors.name}
                  onChange={(e) => { setName(e.target.value); if (errors.name) setErrors((x) => ({ ...x, name: undefined })); }}
                  placeholder={t("e.g. VinaPay Merchant Portal")}
                />,
                true
              )}
              {field(
                "Key",
                errors.key,
                "Used in IDs",
                <Input
                  value={key}
                  aria-invalid={!!errors.key}
                  onChange={(e) => { setKeyTouched(true); setKey(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10)); if (errors.key) setErrors((x) => ({ ...x, key: undefined })); }}
                  className="font-mono"
                  placeholder="VMP"
                />,
                true
              )}
            </div>

            {field("Description", errors.description, undefined, <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={500} placeholder={t("What does this product do? AI uses this as context when generating tests.")} className="min-h-16" />)}

            {!editing && (
              <div className="grid gap-1.5">
                <Label>{t("Template")}</Label>
                <div className="grid grid-cols-3 gap-2">
                  {templates.map((tpl) => (
                    <button
                      type="button"
                      key={tpl.id}
                      onClick={() => setTemplate(tpl.id)}
                      className={cn(
                        "relative flex flex-col items-start gap-2 rounded-md border p-3 text-left transition",
                        template === tpl.id ? "border-foreground/60 bg-elevated" : "border-border hover:border-border-strong hover:bg-hover"
                      )}
                    >
                      <tpl.icon className="size-4 text-muted-foreground" />
                      <span>
                        <span className="block text-xs font-medium">{t(tpl.label)}</span>
                        <span className="block text-2xs text-faint">{t(tpl.desc)}</span>
                      </span>
                      {template === tpl.id && (
                        <span className="absolute right-2 top-2 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <Check className="size-2.5" strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              {field(
                "Default environment",
                undefined,
                undefined,
                <Select value={env} onValueChange={(v) => setEnv(v as ApiEnvironment)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ENV_OPTIONS.map((e) => <SelectItem key={e.value} value={e.value}>{t(e.label)}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
              {field(
                "Base URL",
                errors.url,
                undefined,
                <Input value={url} aria-invalid={!!errors.url} onChange={(e) => { setUrl(e.target.value); if (errors.url) setErrors((x) => ({ ...x, url: undefined })); }} placeholder="https://staging.example.vn" className="font-mono text-xs" />
              )}
            </div>

            {field(
              "Owner",
              undefined,
              "Accountable for this project. Must be a workspace member.",
              <Select value={ownerId} onValueChange={setOwnerId}>
                <SelectTrigger><SelectValue placeholder={user.name} /></SelectTrigger>
                <SelectContent>
                  {(members.length ? members : [{ userId: user.id, name: user.name } as WorkspaceMember]).map((m) => (
                    <SelectItem key={m.userId} value={m.userId}>
                      {m.name}{m.userId === user.id ? t(" (you)") : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>{t("Cancel")}</Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="animate-spin" />}
              {submitting ? (editing ? "Saving…" : "Creating…") : editing ? t("Save changes") : t("Create project")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

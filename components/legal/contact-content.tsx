"use client";
import * as React from "react";
import Link from "next/link";
import {
  Activity,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  LifeBuoy,
  LockKeyhole,
  Mail,
  Send,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { PublicPage } from "@/components/legal/public-page";
import { healthApi } from "@/lib/api/health.api";
import { usePreferences, t } from "@/lib/i18n";
import { LEGAL } from "@/lib/legal";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

type TopicId = "support" | "security" | "privacy" | "enterprise";

export function ContactContent() {
  const { locale } = usePreferences();
  const { user } = useSession();
  const isVi = locale === "vi";

  const [topic, setTopic] = React.useState<TopicId>("support");
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [workspace, setWorkspace] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [attachHealth, setAttachHealth] = React.useState(true);
  const [touched, setTouched] = React.useState<{ name?: boolean; email?: boolean; message?: boolean }>({});
  const [submittedText, setSubmittedText] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [copiedEmail, setCopiedEmail] = React.useState<string | null>(null);
  const [copiedDraft, setCopiedDraft] = React.useState(false);

  React.useEffect(() => {
    if (user) {
      setName((v) => v || user.name || "");
      setEmail((v) => v || user.email || "");
    }
  }, [user]);

  const channels: {
    id: TopicId;
    title: string;
    desc: string;
    email: string;
    sla: string;
    Icon: typeof LifeBuoy;
  }[] = [
    {
      id: "support",
      title: isVi ? "Hỗ trợ kỹ thuật & Báo lỗi" : "Technical Support & Bugs",
      desc: isVi
        ? "Lỗi Playwright reporter, kết nối GitHub CI, AI job hoặc sự cố workspace."
        : "Playwright reporter setup, GitHub CI sync, AI jobs, or workspace troubleshooting.",
      email: LEGAL.supportEmail,
      sla: isVi ? "Phản hồi trong 1 ngày làm việc" : "Reply within 1 business day",
      Icon: LifeBuoy,
    },
    {
      id: "security",
      title: isVi ? "Báo cáo lỗ hổng bảo mật" : "Security Disclosure",
      desc: isVi
        ? "Phát hiện lỗ hổng xác thực, RBAC, token hoặc rò rỉ dữ liệu? Báo trực tiếp cho đội bảo mật."
        : "Found an auth, RBAC, or token security issue? Reach our security engineering team directly.",
      email: LEGAL.securityEmail,
      sla: isVi ? "Ưu tiên xử lý khẩn" : "Priority triage",
      Icon: ShieldAlert,
    },
    {
      id: "privacy",
      title: isVi ? "Quyền riêng tư & Dữ liệu" : "Privacy & Data Rights",
      desc: isVi
        ? "Yêu cầu trích xuất, chỉnh sửa hoặc xóa dữ liệu theo Nghị định 13/2023 & GDPR."
        : "Data export, correction, or deletion requests under Decree 13/2023/ND-CP & GDPR.",
      email: LEGAL.privacyEmail,
      sla: isVi ? "Theo thời hạn luật định" : "Handled per statutory timeline",
      Icon: LockKeyhole,
    },
    {
      id: "enterprise",
      title: isVi ? "Tư vấn triển khai & Doanh nghiệp" : "Enterprise & Demo",
      desc: isVi
        ? "Triển khai on-prem/VPC, SSO SAML, hoặc tư vấn quy trình QA cho team lớn."
        : "Custom deployment, SSO setup, or onboarding guidance for larger QA organisations.",
      email: LEGAL.contactEmail,
      sla: isVi ? "Phản hồi trong 24 giờ" : "Reply within 24 hours",
      Icon: Building2,
    },
  ];

  const activeChannel = channels.find((c) => c.id === topic) ?? channels[0];

  const errors = {
    name: !name.trim() ? (isVi ? "Vui lòng nhập tên của bạn." : "Please enter your name.") : "",
    email: !email.trim()
      ? isVi
        ? "Vui lòng nhập email liên hệ."
        : "Please enter your email address."
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ? isVi
          ? "Email chưa đúng định dạng."
          : "Please enter a valid email address."
        : "",
    message:
      message.trim().length < 10
        ? isVi
          ? "Vui lòng mô tả nội dung ít nhất 10 ký tự."
          : "Please share at least 10 characters so we can help."
        : "",
  };

  const copyText = async (val: string, kind: "email" | "draft") => {
    try {
      await navigator.clipboard.writeText(val);
      if (kind === "email") {
        setCopiedEmail(val);
        window.setTimeout(() => setCopiedEmail(null), 1600);
      } else {
        setCopiedDraft(true);
        window.setTimeout(() => setCopiedDraft(false), 1800);
      }
    } catch {
      /* ignore */
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, email: true, message: true });
    if (errors.name || errors.email || errors.message) return;

    setSubmitting(true);
    let diagBlock = "";
    if (attachHealth) {
      try {
        const h = await healthApi.get();
        diagBlock = `\n\n--- Diagnostics ---\nAPI: ${h.status} (v${h.version}, uptime ${h.uptimeS}s)\nDB: ${h.checks.database.status} (${h.checks.database.latencyMs ?? "—"}ms)\nEmail: ${h.checks.email.delivery}`;
      } catch {
        diagBlock = `\n\n--- Diagnostics ---\nAPI /health unreachable from browser`;
      }
    }

    const body = [
      `Topic: ${activeChannel.title}`,
      `From: ${name.trim()} <${email.trim()}>`,
      workspace.trim() ? `Workspace: ${workspace.trim()}` : null,
      "",
      message.trim(),
      diagBlock,
    ]
      .filter((x) => x !== null)
      .join("\n");

    setSubmittedText(body);
    setSubmitting(false);

    const subject = encodeURIComponent(`[Veriqa · ${activeChannel.id}] Inquiry from ${name.trim()}`);
    const mailtoBody = encodeURIComponent(body);
    window.location.href = `mailto:${activeChannel.email}?subject=${subject}&body=${mailtoBody}`;
  };

  return (
    <PublicPage
      eyebrow={isVi ? "Kết nối cùng đội ngũ" : "Get in touch"}
      title={isVi ? "Liên hệ Veriqa" : "Contact Veriqa"}
      description={
        isVi
          ? "Chọn đúng kênh kỹ thuật, bảo mật, quyền riêng tư hoặc gửi trực tiếp yêu cầu kèm snapshot chẩn đoán hệ thống."
          : "Reach the right engineering, security, or privacy mailbox directly — or compose a pre-formatted diagnostic inquiry below."
      }
      meta={
        <>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1">
            <Mail className="size-3.5 text-primary" aria-hidden="true" />
            {LEGAL.supportEmail}
          </span>
          <Link
            href="/status"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 transition hover:border-border-strong hover:text-foreground"
          >
            <Activity className="size-3.5 text-pass" aria-hidden="true" />
            {isVi ? "Kiểm tra trạng thái hệ thống" : "Check live system status"}
          </Link>
        </>
      }
    >
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* Left: Routing Channels */}
        <section aria-labelledby="channels-heading" className="space-y-4">
          <div>
            <h2 id="channels-heading" className="text-lg font-semibold text-foreground">
              {isVi ? "Kênh tiếp nhận theo chuyên môn" : "Direct routing by topic"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {isVi
                ? "Bấm chọn một kênh để gán người nhận cho biểu mẫu bên cạnh, hoặc sao chép nhanh địa chỉ email."
                : "Select a channel to route the form on the right, or copy an address directly."}
            </p>
          </div>

          <div className="grid gap-3">
            {channels.map((c) => {
              const selected = c.id === topic;
              return (
                <div
                  key={c.id}
                  className={cn(
                    "rounded-2xl border p-4 transition-colors",
                    selected ? "border-primary bg-primary/[0.04]" : "border-border bg-surface hover:border-border-strong",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setTopic(c.id)}
                      aria-pressed={selected}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl",
                          selected ? "bg-primary text-primary-foreground" : "bg-elevated text-primary",
                        )}
                      >
                        <c.Icon className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">{c.title}</span>
                          {selected && <Badge variant="ai">{isVi ? "Đang chọn" : "Selected"}</Badge>}
                        </div>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">{c.desc}</p>
                      </div>
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-3 text-xs">
                    <div className="flex items-center gap-2">
                      <a href={`mailto:${c.email}`} className="font-mono font-medium text-primary hover:underline">
                        {c.email}
                      </a>
                      <button
                        type="button"
                        onClick={() => void copyText(c.email, "email")}
                        aria-label={t("Copy {0}", { 0: c.email })}
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-elevated px-2 text-2xs text-muted-foreground hover:text-foreground"
                      >
                        {copiedEmail === c.email ? (
                          <Check className="size-3 text-pass" aria-hidden="true" />
                        ) : (
                          <Copy className="size-3" aria-hidden="true" />
                        )}
                        {copiedEmail === c.email ? (isVi ? "Đã chép" : "Copied") : isVi ? "Chép" : "Copy"}
                      </button>
                    </div>
                    <span className="text-faint">{c.sla}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Interactive Inquiry Form */}
        <section aria-labelledby="form-heading" className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <h2 id="form-heading" className="text-lg font-semibold text-foreground">
                {isVi ? "Gửi tin nhắn trực tiếp" : "Send us a message"}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {isVi ? "Người nhận: " : "Routing to: "}
                <span className="font-mono text-foreground">{activeChannel.email}</span>
              </p>
            </div>
            <Badge variant="outline">{activeChannel.title}</Badge>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-5 space-y-4">
            <div>
              <label htmlFor="contact-name" className="mb-1.5 block text-sm font-medium text-foreground">
                {isVi ? "Họ và tên" : "Your name"} <span className="text-fail" aria-hidden="true">*</span>
              </label>
              <Input
                id="contact-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                aria-invalid={Boolean(touched.name && errors.name)}
                aria-describedby={touched.name && errors.name ? "contact-name-err" : undefined}
                placeholder={isVi ? "Nguyễn Văn A" : "Jane Doe"}
              />
              {touched.name && errors.name && (
                <p id="contact-name-err" role="alert" className="mt-1 text-xs text-fail">
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="contact-email" className="mb-1.5 block text-sm font-medium text-foreground">
                {isVi ? "Email liên hệ" : "Work email"} <span className="text-fail" aria-hidden="true">*</span>
              </label>
              <Input
                id="contact-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                aria-invalid={Boolean(touched.email && errors.email)}
                aria-describedby={touched.email && errors.email ? "contact-email-err" : undefined}
                placeholder="you@company.com"
              />
              {touched.email && errors.email && (
                <p id="contact-email-err" role="alert" className="mt-1 text-xs text-fail">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="contact-ws" className="mb-1.5 block text-sm font-medium text-foreground">
                {isVi ? "Workspace hoặc Project (tùy chọn)" : "Workspace or Project (optional)"}
              </label>
              <Input
                id="contact-ws"
                type="text"
                value={workspace}
                onChange={(e) => setWorkspace(e.target.value)}
                placeholder={isVi ? "VD: Aurora Labs / VinaPay Wallet" : "e.g. Aurora Labs / VinaPay Wallet"}
              />
            </div>

            <div>
              <label htmlFor="contact-msg" className="mb-1.5 block text-sm font-medium text-foreground">
                {isVi ? "Nội dung chi tiết" : "How can we help?"} <span className="text-fail" aria-hidden="true">*</span>
              </label>
              <textarea
                id="contact-msg"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, message: true }))}
                aria-invalid={Boolean(touched.message && errors.message)}
                aria-describedby={touched.message && errors.message ? "contact-msg-err" : undefined}
                placeholder={
                  isVi
                    ? "Mô tả vấn đề, các bước tái hiện hoặc câu hỏi của đội ngũ bạn..."
                    : "Describe your question, reproduction steps, or requirements..."
                }
                className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground placeholder:text-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
              {touched.message && errors.message && (
                <p id="contact-msg-err" role="alert" className="mt-1 text-xs text-fail">
                  {errors.message}
                </p>
              )}
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-elevated/50 p-3 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={attachHealth}
                onChange={(e) => setAttachHealth(e.target.checked)}
                className="mt-0.5 size-4 rounded border-input accent-primary"
              />
              <span>
                {isVi
                  ? "Đính kèm nhanh snapshot trạng thái API & PostgreSQL (/health) để đội kỹ thuật kiểm tra nhanh hơn."
                  : "Attach a live /health snapshot (API version & DB latency) so engineers can triage faster."}
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
                <Send className="size-4" aria-hidden="true" />
                {submitting
                  ? isVi
                    ? "Đang chuẩn bị..."
                    : "Preparing..."
                  : isVi
                    ? "Mở Email & Gửi yêu cầu"
                    : "Open Email & Send"}
              </Button>
            </div>
          </form>

          {submittedText && (
            <div
              role="status"
              aria-live="polite"
              className="anim-fade-up mt-5 rounded-xl border border-pass/30 bg-pass/[0.06] p-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2 font-semibold text-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-pass" aria-hidden="true" />
                  {isVi
                    ? "Đã tạo bản nháp gửi tới " + activeChannel.email
                    : "Draft prepared for " + activeChannel.email}
                </span>
                <button
                  type="button"
                  onClick={() => void copyText(submittedText, "draft")}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-surface px-2.5 text-2xs font-medium text-foreground hover:bg-hover"
                >
                  {copiedDraft ? <Check className="size-3 text-pass" aria-hidden="true" /> : <Copy className="size-3" aria-hidden="true" />}
                  {copiedDraft ? (isVi ? "Đã chép nội dung" : "Copied") : isVi ? "Chép nội dung" : "Copy message"}
                </button>
              </div>
              <pre className="mt-2.5 max-h-40 overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-surface p-3 font-mono text-2xs leading-5 text-muted-foreground">
                {submittedText}
              </pre>
            </div>
          )}
        </section>
      </div>
    </PublicPage>
  );
}

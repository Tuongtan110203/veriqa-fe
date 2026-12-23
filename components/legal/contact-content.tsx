"use client";
import * as React from "react";
import Link from "next/link";
import { BookOpen, Briefcase, Check, CheckCircle2, Clock, Copy, CreditCard, Headset, LifeBuoy, Loader2, LockKeyhole, Mail, MessageSquare, Send, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { PublicPage } from "@/components/legal/public-page";
import { ApiError, errorMessage } from "@/lib/api/client";
import { type ContactTopic, contactApi } from "@/lib/api/contact.api";
import { usePreferences } from "@/lib/i18n";
import { LEGAL } from "@/lib/legal";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

const TOPICS: { id: ContactTopic; icon: React.ComponentType<{ className?: string }>; en: string; vi: string }[] = [
  { id: "sales", icon: Briefcase, en: "Sales & demo", vi: "Tư vấn & demo" },
  { id: "support", icon: LifeBuoy, en: "Product support", vi: "Hỗ trợ sản phẩm" },
  { id: "billing", icon: CreditCard, en: "Billing", vi: "Thanh toán" },
  { id: "security", icon: ShieldAlert, en: "Security report", vi: "Báo cáo bảo mật" },
  { id: "privacy", icon: LockKeyhole, en: "Privacy & data", vi: "Quyền riêng tư" },
  { id: "other", icon: MessageSquare, en: "Something else", vi: "Vấn đề khác" },
];

export function ContactContent() {
  const { locale } = usePreferences();
  const { user } = useSession();
  const vi = locale === "vi";
  const L = (en: string, viText: string) => (vi ? viText : en);

  const [topic, setTopic] = React.useState<ContactTopic>("sales");
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [website, setWebsite] = React.useState(""); // a field people never see; bots fill it in
  const [touched, setTouched] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (user) {
      setName((v) => v || user.name || "");
      setEmail((v) => v || user.email || "");
    }
  }, [user]);

  const errors = {
    name: name.trim().length < 2 ? L("Please enter your name.", "Vui lòng nhập tên của bạn.") : "",
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? L("Please enter a valid email address.", "Vui lòng nhập email hợp lệ.") : "",
    message: message.trim().length < 10 ? L("Tell us a little more (at least 10 characters).", "Hãy mô tả thêm một chút (ít nhất 10 ký tự).") : "",
  };
  const invalid = !!(errors.name || errors.email || errors.message);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setError("");
    if (invalid) return;
    setBusy(true);
    try {
      await contactApi.send({ topic, name: name.trim(), email: email.trim(), company: company.trim() || undefined, message: message.trim(), locale: vi ? "vi" : "en", website: website || undefined });
      setSentTo(email.trim());
      setMessage("");
    } catch (err) {
      setError(err instanceof ApiError && err.status === 429 ? L("You have sent several messages already — please wait a little or email us directly.", "Bạn đã gửi khá nhiều tin nhắn — vui lòng chờ một lúc hoặc email trực tiếp cho chúng tôi.") : errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const copyEmail = () => {
    void navigator.clipboard.writeText(LEGAL.contactEmail).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  const help = [
    { icon: Briefcase, title: L("Sales & demos", "Tư vấn & demo"), text: L("A walkthrough for your team, plans for larger organisations, or a custom setup.", "Demo cho đội của bạn, gói cho tổ chức lớn hoặc cấu hình riêng.") },
    { icon: LifeBuoy, title: L("Product support", "Hỗ trợ sản phẩm"), text: L("Something not working, a question about a feature, help connecting GitHub or Playwright.", "Có gì đó không chạy, câu hỏi về tính năng, cần giúp kết nối GitHub hoặc Playwright.") },
    { icon: ShieldAlert, title: L("Security & privacy", "Bảo mật & quyền riêng tư"), text: L("Report a vulnerability privately, or ask us to export or delete your data.", "Báo lỗ hổng bảo mật một cách kín đáo, hoặc yêu cầu xuất / xoá dữ liệu.") },
  ];

  return (
    <PublicPage
      eyebrow={L("Contact", "Liên hệ")}
      title={L("Talk to the Veriqa team", "Trò chuyện với đội ngũ Veriqa")}
      description={L(
        "Questions about Veriqa, a demo for your team, or help with your workspace — a real person reads every message and replies within one business day.",
        "Câu hỏi về Veriqa, demo cho đội của bạn hay cần hỗ trợ workspace — mỗi tin nhắn đều có người thật đọc và trả lời trong vòng một ngày làm việc.",
      )}
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12">
        {/* what we can help with */}
        <aside className="grid content-start gap-4">
          {help.map((h) => (
            <div key={h.title} className="flex gap-4 rounded-2xl border border-border bg-surface p-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <h.icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[15px] font-semibold">{h.title}</p>
                <p className="mt-1 text-[13.5px] leading-6 text-muted-foreground">{h.text}</p>
              </div>
            </div>
          ))}

          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-faint">{L("Prefer email?", "Thích gửi email hơn?")}</p>
            <div className="mt-2 flex items-center gap-2">
              <Mail className="size-4 text-primary" aria-hidden="true" />
              <a href={`mailto:${LEGAL.contactEmail}`} className="font-semibold text-foreground hover:text-primary">
                {LEGAL.contactEmail}
              </a>
              <button onClick={copyEmail} aria-label={L("Copy the address", "Sao chép địa chỉ")} className="ml-auto rounded-md p-1.5 text-faint transition hover:bg-elevated hover:text-foreground">
                {copied ? <Check className="size-4 text-pass" /> : <Copy className="size-4" />}
              </button>
            </div>
            <p className="mt-3 flex items-center gap-2 text-[13px] text-muted-foreground">
              <Clock className="size-4" aria-hidden="true" /> {L("Reply within one business day (Mon–Fri, Vietnam time)", "Trả lời trong một ngày làm việc (thứ Hai–thứ Sáu, giờ Việt Nam)")}
            </p>
          </div>

          <div className="rounded-2xl border border-primary/20 bg-primary/[0.04] p-5">
            <p className="flex items-center gap-2 text-[14px] font-semibold">
              <Headset className="size-4 text-primary" aria-hidden="true" /> {L("Already using Veriqa?", "Đang dùng Veriqa?")}
            </p>
            <p className="mt-1.5 text-[13.5px] leading-6 text-muted-foreground">
              {L("Open Ask AI in the app — it knows your workspace, and a Veriqa expert joins the chat when the AI cannot answer.", "Mở Ask AI trong ứng dụng — trợ lý hiểu workspace của bạn, và chuyên gia Veriqa sẽ vào trả lời khi AI không trả lời được.")}
            </p>
            <div className="mt-3 flex flex-wrap gap-3 text-[13px] font-medium">
              <Link href="/docs" className="inline-flex items-center gap-1.5 text-primary hover:underline">
                <BookOpen className="size-4" aria-hidden="true" /> {L("Documentation", "Tài liệu")}
              </Link>
              <Link href="/status" className="inline-flex items-center gap-1.5 text-primary hover:underline">
                <CheckCircle2 className="size-4" aria-hidden="true" /> {L("System status", "Trạng thái hệ thống")}
              </Link>
            </div>
          </div>
        </aside>

        {/* the form */}
        <section className="rounded-3xl border border-border bg-surface p-6 shadow-[0_24px_60px_-34px_rgb(79_70_229/0.35)] sm:p-8">
          {sentTo ? (
            <div className="flex min-h-[460px] flex-col items-center justify-center text-center" role="status">
              <span className="grid size-14 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-600">
                <CheckCircle2 className="size-7" aria-hidden="true" />
              </span>
              <h2 className="mt-5 text-[22px] font-bold tracking-[-0.02em]">{L("Message sent", "Đã gửi tin nhắn")}</h2>
              <p className="mt-2 max-w-sm text-[14.5px] leading-6 text-muted-foreground">
                {L(`We will reply to ${sentTo} within one business day. A copy of your message is on its way to your inbox.`, `Chúng tôi sẽ trả lời tới ${sentTo} trong vòng một ngày làm việc. Một bản sao tin nhắn đã được gửi vào hộp thư của bạn.`)}
              </p>
              <Button variant="secondary" className="mt-6" onClick={() => setSentTo(null)}>
                {L("Send another message", "Gửi tin nhắn khác")}
              </Button>
            </div>
          ) : (
            <form onSubmit={(e) => void submit(e)} noValidate>
              <h2 className="text-[20px] font-bold tracking-[-0.02em]">{L("Send us a message", "Gửi tin nhắn cho chúng tôi")}</h2>
              <p className="mt-1 text-[13.5px] text-muted-foreground">{L("Fields marked * are required.", "Các ô có dấu * là bắt buộc.")}</p>

              <fieldset className="mt-6">
                <legend className="text-[13px] font-medium">{L("What is it about? *", "Bạn cần gì? *")}</legend>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {TOPICS.map((tp) => (
                    <button
                      key={tp.id}
                      type="button"
                      aria-pressed={topic === tp.id}
                      onClick={() => setTopic(tp.id)}
                      className={cn("flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-[13px] font-medium transition", topic === tp.id ? "border-primary bg-primary/[0.06] text-primary ring-4 ring-primary/10" : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground")}
                    >
                      <tp.icon className="size-4 shrink-0" aria-hidden="true" /> {vi ? tp.vi : tp.en}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="c-name">{L("Your name *", "Họ tên *")}</Label>
                  <Input id="c-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} aria-invalid={touched && !!errors.name} placeholder={L("Lan Nguyen", "Nguyễn Văn Lan")} />
                  {touched && errors.name && <p className="text-xs text-fail">{errors.name}</p>}
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="c-email">{L("Work email *", "Email công việc *")}</Label>
                  <Input id="c-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} aria-invalid={touched && !!errors.email} placeholder="you@company.com" />
                  {touched && errors.email && <p className="text-xs text-fail">{errors.email}</p>}
                </div>
              </div>
              <div className="mt-4 grid gap-1.5">
                <Label htmlFor="c-company">{L("Company or team", "Công ty hoặc đội")}</Label>
                <Input id="c-company" autoComplete="organization" value={company} onChange={(e) => setCompany(e.target.value)} maxLength={120} placeholder={L("Optional", "Không bắt buộc")} />
              </div>
              <div className="mt-4 grid gap-1.5">
                <div className="flex items-baseline justify-between">
                  <Label htmlFor="c-message">{L("How can we help? *", "Chúng tôi giúp được gì? *")}</Label>
                  <span className="text-[11px] tabular text-faint">{message.length}/5000</span>
                </div>
                <Textarea
                  id="c-message"
                  rows={6}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={5000}
                  aria-invalid={touched && !!errors.message}
                  placeholder={topic === "support" ? L("What did you do, what happened, and what did you expect?", "Bạn đã làm gì, điều gì xảy ra, và bạn mong đợi điều gì?") : L("Tell us about your team and what you are looking for.", "Kể cho chúng tôi về đội của bạn và điều bạn đang tìm.")}
                  className="resize-y"
                />
                {touched && errors.message && <p className="text-xs text-fail">{errors.message}</p>}
              </div>
              {/* a field people never see: bots fill it in and their message is dropped */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <label>
                  Website
                  <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                </label>
              </div>

              {error && (
                <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
                  {error}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <p className="max-w-xs text-[12px] leading-5 text-faint">
                  {L("We use your details only to answer you. See our ", "Thông tin của bạn chỉ dùng để trả lời. Xem ")}
                  <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
                    {L("Privacy Policy", "Chính sách bảo mật")}
                  </Link>
                  .
                </p>
                <Button type="submit" size="lg" disabled={busy}>
                  {busy ? <Loader2 className="animate-spin" /> : <Send />} {L("Send message", "Gửi tin nhắn")}
                </Button>
              </div>
            </form>
          )}
        </section>
      </div>
    </PublicPage>
  );
}

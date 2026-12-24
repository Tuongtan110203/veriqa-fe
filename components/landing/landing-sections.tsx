"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Bot, Check, FileSpreadsheet, FileText, GitBranch, History, KeyRound, Lock, MessageSquare, PlayCircle, QrCode, ShieldCheck, Sparkles, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/* Copy for the three sections, written once per language. */
const COPY = {
  en: {
    integrations: { title: "Works with the tools your team already uses", items: ["Playwright", "GitHub", "Slack", "Notion", "Excel / CSV", "MCP · Claude & Cursor", "VietQR"] },
    pricing: {
      eyebrow: "Pricing",
      title: "One price for the whole workspace",
      subtitle: "Unlimited editors and viewers on every paid plan. Pay monthly, or yearly and get two months free.",
      monthly: "Monthly",
      yearly: "Yearly",
      save: "2 months free",
      perMonth: "/ month",
      billedYearly: "{x} billed yearly",
      free: "Free forever",
      custom: "Custom",
      popular: "Most popular",
      start: "Start free",
      choose: "Choose {plan}",
      trial: "Try Business free for 14 days",
      contact: "Talk to us",
      plans: {
        free: { name: "Free", pitch: "For trying Veriqa on one project.", points: ["1 project · 300 test cases", "Up to 3 editors", "Manual runs, bugs, Playwright reporter", "10 AI turns a month", "1 GB storage"] },
        team: { name: "Team", pitch: "For QA teams shipping every week.", points: ["10 projects · 5,000 test cases", "Unlimited editors and viewers", "GitHub, Slack, Notion, MCP", "Automation scripts & PR Impact", "500 AI turns a month · 20 GB"] },
        business: { name: "Business", pitch: "For teams that automate at scale.", points: ["Unlimited projects and test cases", "Self-healing locators", "Visual regression & AI Explorer", "Roles per project", "2,000 AI turns a month · 100 GB"] },
        enterprise: { name: "Enterprise", pitch: "For organisations with their own needs.", points: ["Unlimited AI turns", "Single sign-on (SSO)", "Custom limits and data retention", "Contract and invoicing", "Dedicated support"] },
      },
    },
    trust: {
      eyebrow: "Security & trust",
      title: "Built to be trusted with your releases",
      items: [
        { title: "Private by default", text: "A workspace is visible only to its members. Roles go from owner to viewer, down to each project." },
        { title: "Encrypted secrets", text: "Tokens, passwords and integration keys are stored encrypted; passwords are never kept in plain text." },
        { title: "Everything is recorded", text: "Every change — a test edited, a run completed, a member removed — lands in an activity log." },
        { title: "Your data stays yours", text: "Export test cases to Excel any time. Ask us and we export or delete everything about you." },
      ],
    },
  },
  vi: {
    integrations: { title: "Làm việc cùng những công cụ đội bạn đang dùng", items: ["Playwright", "GitHub", "Slack", "Notion", "Excel / CSV", "MCP · Claude & Cursor", "VietQR"] },
    pricing: {
      eyebrow: "Bảng giá",
      title: "Một mức giá cho cả workspace",
      subtitle: "Không giới hạn người sửa và người xem ở mọi gói trả phí. Trả theo tháng, hoặc theo năm để được tặng 2 tháng.",
      monthly: "Theo tháng",
      yearly: "Theo năm",
      save: "Tặng 2 tháng",
      perMonth: "/ tháng",
      billedYearly: "Thanh toán {x} mỗi năm",
      free: "Miễn phí mãi mãi",
      custom: "Theo nhu cầu",
      popular: "Phổ biến nhất",
      start: "Bắt đầu miễn phí",
      choose: "Chọn {plan}",
      trial: "Dùng thử Business miễn phí 14 ngày",
      contact: "Liên hệ",
      plans: {
        free: { name: "Free", pitch: "Để dùng thử Veriqa trên một project.", points: ["1 project · 300 test case", "Tối đa 3 người sửa", "Chạy tay, bug, Playwright reporter", "10 lượt AI mỗi tháng", "1 GB lưu trữ"] },
        team: { name: "Team", pitch: "Cho đội QA phát hành mỗi tuần.", points: ["10 project · 5.000 test case", "Không giới hạn người sửa và người xem", "GitHub, Slack, Notion, MCP", "Automation script & PR Impact", "500 lượt AI mỗi tháng · 20 GB"] },
        business: { name: "Business", pitch: "Cho đội tự động hoá ở quy mô lớn.", points: ["Không giới hạn project và test case", "Tự sửa locator (Self-healing)", "Kiểm thử giao diện & AI Explorer", "Phân quyền theo từng project", "2.000 lượt AI mỗi tháng · 100 GB"] },
        enterprise: { name: "Enterprise", pitch: "Cho tổ chức có yêu cầu riêng.", points: ["Không giới hạn lượt AI", "Đăng nhập một lần (SSO)", "Giới hạn và thời gian lưu tuỳ chỉnh", "Hợp đồng và hoá đơn", "Hỗ trợ riêng"] },
      },
    },
    trust: {
      eyebrow: "Bảo mật & tin cậy",
      title: "Đủ tin cậy để giao phó bản phát hành của bạn",
      items: [
        { title: "Riêng tư từ đầu", text: "Workspace chỉ thành viên mới thấy. Vai trò từ chủ sở hữu tới người xem, phân tới từng project." },
        { title: "Bí mật được mã hoá", text: "Token, mật khẩu và khoá tích hợp đều được mã hoá; mật khẩu không bao giờ lưu dạng chữ thường." },
        { title: "Mọi thao tác đều được ghi lại", text: "Mỗi thay đổi — sửa một test, hoàn tất một lần chạy, gỡ một thành viên — đều vào nhật ký hoạt động." },
        { title: "Dữ liệu là của bạn", text: "Xuất test case ra Excel bất cứ lúc nào. Yêu cầu là chúng tôi xuất hoặc xoá toàn bộ dữ liệu của bạn." },
      ],
    },
  },
} as const;

const INTEGRATION_ICONS = [PlayCircle, GitBranch, MessageSquare, FileText, FileSpreadsheet, Bot, QrCode];
const TRUST_ICONS = [Lock, KeyRound, History, ShieldCheck];
const fmt = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");
const vnd = (n: number) => `${n.toLocaleString("vi-VN")} ₫`;

function SectionHead({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <div className="reveal mx-auto max-w-2xl text-center">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/[0.06] px-3 py-1 text-xs font-semibold text-primary">
        <Sparkles className="size-3.5" aria-hidden="true" /> {eyebrow}
      </span>
      <h2 className="mt-4 text-balance text-[28px] font-bold leading-tight tracking-[-0.025em] sm:text-[36px]">{title}</h2>
      {subtitle && <p className="mt-3 text-pretty text-[15px] leading-7 text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

export function Integrations({ locale }: { locale: Locale }) {
  const c = COPY[locale === "vi" ? "vi" : "en"].integrations;
  return (
    <section className="border-y border-border bg-surface/50 py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="text-center text-[13px] font-medium text-muted-foreground">{c.title}</p>
        {/* one strip that scrolls forever: the list twice, the copy hidden from screen readers */}
        <div className="marquee mt-5 overflow-hidden">
          <div className="marquee-track">
            {[0, 1].map((copy) => (
              <ul key={copy} className={cn("flex shrink-0 items-center gap-2.5 pr-2.5", copy === 1 && "marquee-dup")} aria-hidden={copy === 1 || undefined}>
                {c.items.map((name, i) => {
                  const Icon = INTEGRATION_ICONS[i];
                  return (
                    <li key={name} className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground/80 shadow-xs">
                      <Icon className="size-4 text-primary" aria-hidden="true" /> {name}
                    </li>
                  );
                })}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const PRICES = { free: 0, team: 29_000, business: 59_000 } as const;

export function Pricing({ locale, signedIn }: { locale: Locale; signedIn: boolean }) {
  const c = COPY[locale === "vi" ? "vi" : "en"].pricing;
  const [yearly, setYearly] = React.useState(false);
  const plans = (["free", "team", "business", "enterprise"] as const).map((id) => ({ id, ...c.plans[id] }));
  const cta = signedIn ? "/settings?tab=billing" : "/register";
  return (
    <section id="pricing" className="scroll-mt-20 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHead eyebrow={c.eyebrow} title={c.title} subtitle={c.subtitle} />
        <div className="mt-8 flex justify-center">
          <div role="radiogroup" aria-label={c.eyebrow} className="inline-flex items-center rounded-full border border-border bg-surface p-1 shadow-xs">
            {[
              [false, c.monthly],
              [true, c.yearly],
            ].map(([v, l]) => (
              <button
                key={String(v)}
                role="radio"
                aria-checked={yearly === v}
                onClick={() => setYearly(v as boolean)}
                className={cn("inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition", yearly === v ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground")}
              >
                {l as string}
                {v && <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold", yearly ? "bg-white/20 text-white" : "bg-pass/15 text-pass")}>{c.save}</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="reveal-stagger mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((p) => {
            const featured = p.id === "business";
            const monthly = p.id === "enterprise" ? null : PRICES[p.id];
            const shown = monthly === null ? null : yearly ? Math.round((monthly * 10) / 12) : monthly;
            return (
              <div key={p.id} className={cn("spotlight relative flex flex-col rounded-2xl border bg-surface p-6 transition", featured ? "border-primary shadow-[0_24px_48px_-24px_rgb(79_70_229/0.45)] ring-4 ring-primary/10" : "border-border hover:border-border-strong")}>
                {featured && <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-white">{c.popular}</span>}
                <p className="text-lg font-bold">{p.name}</p>
                <p className="mt-1 min-h-10 text-[13px] leading-5 text-muted-foreground">{p.pitch}</p>
                <div className="mt-5 flex items-baseline gap-1">
                  <span className="text-[32px] font-bold tracking-[-0.03em] tabular">{shown === null ? c.custom : vnd(shown)}</span>
                  {shown !== null && shown > 0 && <span className="text-sm text-muted-foreground">{c.perMonth}</span>}
                </div>
                <p className="mt-1 h-5 text-xs text-faint">{monthly === 0 ? c.free : yearly && monthly ? fmt(c.billedYearly, { x: vnd(monthly * 10) }) : ""}</p>
                <div className="mt-5">
                  {p.id === "enterprise" ? (
                    <Button asChild variant="secondary" className="w-full">
                      <Link href="/contact">{c.contact}</Link>
                    </Button>
                  ) : (
                    <Button asChild variant={featured ? "default" : "secondary"} className="w-full">
                      <Link href={cta}>
                        {p.id === "free" ? c.start : fmt(c.choose, { plan: p.name })} <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  )}
                  {featured && <p className="mt-2 text-center text-xs font-medium text-primary">{c.trial}</p>}
                </div>
                <ul className="mt-6 grid gap-2.5 border-t border-border pt-5 text-[13.5px]">
                  {p.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 size-4 shrink-0 text-pass" strokeWidth={2.5} aria-hidden="true" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Trust({ locale }: { locale: Locale }) {
  const c = COPY[locale === "vi" ? "vi" : "en"].trust;
  return (
    <section className="border-y border-border bg-surface/40 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHead eyebrow={c.eyebrow} title={c.title} />
        <div className="reveal-stagger mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {c.items.map((it, i) => {
            const Icon = TRUST_ICONS[i];
            return (
              <div key={it.title} className="spotlight rounded-2xl border border-border bg-surface p-6 transition-colors hover:border-border-strong">
                <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <p className="mt-4 text-[15px] font-semibold">{it.title}</p>
                <p className="mt-1.5 text-[13.5px] leading-6 text-muted-foreground">{it.text}</p>
              </div>
            );
          })}
        </div>
        <p className="mt-8 flex items-center justify-center gap-2 text-[13px] text-muted-foreground">
          <Users className="size-4 text-primary" aria-hidden="true" />
          {locale === "vi" ? "Được xây dựng tại Việt Nam, cho đội QA ở mọi nơi." : "Built in Vietnam, for QA teams everywhere."}
        </p>
      </div>
    </section>
  );
}

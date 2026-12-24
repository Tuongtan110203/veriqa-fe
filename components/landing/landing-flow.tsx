"use client";
import { FileText, GitPullRequest, Microscope, PlayCircle, Sparkles } from "lucide-react";
import type { Locale } from "@/lib/i18n";

const ICONS = [FileText, Sparkles, PlayCircle, Microscope, GitPullRequest];

const COPY = {
  en: {
    eyebrow: "How it works",
    title: "From requirement to release, in one place",
    subtitle: "Every step hands its work to the next, so nothing is copied between tools and nothing is lost on the way.",
    steps: [
      { title: "Requirement", text: "Upload a PDF, Word file or Notion page. AI pulls out the acceptance criteria and the risks." },
      { title: "Test cases", text: "AI writes review-ready cases with steps and test data. You keep the ones you want." },
      { title: "Run", text: "Run by hand with evidence and comments, or stream Playwright results from CI." },
      { title: "Understand failures", text: "Failures are grouped by root cause and explained; flaky tests are quarantined." },
      { title: "Release", text: "PR Impact picks the tests a change needs; test plans show Go or No-Go." },
    ],
  },
  vi: {
    eyebrow: "Cách hoạt động",
    title: "Từ yêu cầu đến phát hành, trong một nơi",
    subtitle: "Mỗi bước chuyển kết quả cho bước sau, nên không phải chép qua lại giữa các công cụ và không thất lạc gì dọc đường.",
    steps: [
      { title: "Yêu cầu", text: "Tải lên PDF, Word hoặc trang Notion. AI rút ra tiêu chí chấp nhận và các rủi ro." },
      { title: "Test case", text: "AI viết test case có sẵn bước và dữ liệu test. Bạn giữ lại những case cần dùng." },
      { title: "Chạy test", text: "Chạy tay kèm bằng chứng và bình luận, hoặc gửi kết quả Playwright từ CI về." },
      { title: "Hiểu lỗi", text: "Lỗi được gom theo nguyên nhân gốc và giải thích; test chập chờn được cách ly." },
      { title: "Phát hành", text: "PR Impact chọn đúng test cho từng thay đổi; kế hoạch kiểm thử báo Go hay No-Go." },
    ],
  },
} as const;

/**
 * Five steps along one line. When the section comes into view (LandingPage adds .is-in) the line
 * draws itself from left to right and each step lights up as the line reaches it.
 */
export function HowItWorks({ locale }: { locale: Locale }) {
  const c = COPY[locale === "vi" ? "vi" : "en"];
  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="reveal mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/[0.06] px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="size-3.5" aria-hidden="true" /> {c.eyebrow}
          </span>
          <h2 className="mt-4 text-balance text-[28px] font-bold leading-tight tracking-[-0.025em] sm:text-[38px]">{c.title}</h2>
          <p className="mt-3 text-pretty text-[15px] leading-7 text-muted-foreground">{c.subtitle}</p>
        </div>

        <div className="reveal-trigger relative mt-14">
          {/* the line behind the dots (desktop) */}
          <div className="pointer-events-none absolute inset-x-[10%] top-[23px] hidden h-0.5 rounded-full bg-border lg:block" aria-hidden="true">
            <div className="flow-line h-full w-full bg-primary" />
          </div>
          <ol className="relative grid gap-8 lg:grid-cols-5 lg:gap-6">
            {c.steps.map((s, i) => {
              const Icon = ICONS[i];
              return (
                <li key={s.title} className="flow-step flex gap-4 lg:flex-col lg:items-center lg:text-center">
                  <span className="flow-dot relative grid size-12 shrink-0 place-items-center rounded-full border border-border">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">0{i + 1}</span>
                    <span className="mt-1 block text-[16px] font-semibold">{s.title}</span>
                    <span className="mt-1.5 block text-[13.5px] leading-6 text-muted-foreground">{s.text}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

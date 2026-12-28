import * as React from "react";
import {
  Bug,
  Check,
  CheckCircle2,
  Eye,
  FileText,
  GitBranch,
  GitPullRequest,
  ListChecks,
  type LucideIcon,
  Microscope,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { LogoMark } from "@/components/shared/logo";
import { cn } from "@/lib/utils";
import { type Locale, t } from "@/lib/i18n";

/* A picture of the product at four moments of one release, in the look of the real app. It is an illustration
   (hidden from screen readers); whoever shows it says next to it what the moment is. */

export const PRODUCT_COPY = {
  en: {
    tabs: ["Write the tests", "Run them", "Find the cause", "Check the pull request"],
    says: [
      "The AI reads a requirement and writes test cases for it. You keep the ones you want.",
      "Manual and CI results come together in one run.",
      "Failures that share a cause become one problem, explained with evidence.",
      "Every pull request shows its risk, the tests to run and the tests that are missing.",
    ],
    gen: {
      file: "Vouchers and checkout total",
      doc: ["A signed-in customer can apply one platform voucher and one shop voucher to an order.", "The total is rounded down to the nearest đồng after all discounts.", "An expired voucher is refused with a clear message."],
      found: "3 acceptance criteria",
      title: "Generated test cases",
      ready: "5 ready to review",
      writing: "Writing…",
      accept: "Accept all",
      cases: [
        ["Platform and shop voucher on one order", "Happy path", 1],
        ["Two platform vouchers are refused", "Negative", 1],
        ["Total ending in .5 is rounded down", "Boundary", 2],
        ["Voucher that expires while paying", "Edge case", 3],
        ["Expired voucher shows the reason", "Negative", 3],
      ] as [string, string, number][],
    },
    run: {
      facts: "Automated · main · 2 browsers",
      passRate: "pass rate",
      passed: "Passed",
      failed: "Failed",
      left: "Running",
      error: "Expected 90,000 ₫, received 90,001 ₫",
      rows: [
        ["Platform and shop voucher on one order", "4.2s", true],
        ["Total ending in .5 is rounded down", "3.8s", false],
        ["Pay with a saved card", "6.1s", true],
        ["Expired voucher shows the reason", "2.9s", true],
        ["Two platform vouchers are refused", "3.1s", true],
        ["Refund goes back to the same card", "7.4s", true],
        ["Cash on delivery up to 20M ₫", "4.7s", true],
      ] as [string, string, boolean][],
    },
    cause: {
      list: [
        ["Order total is 1 ₫ too high with two vouchers", "Product bug", "4 failures"],
        ["Staging refuses connections during deploys", "Environment", "2 failures"],
        ["“Pay now” was renamed to “Pay securely”", "Locator", "1 failure"],
      ] as [string, string, string][],
      head: "AI root cause",
      sure: "91% confident",
      why: "The discount is rounded once per voucher instead of once per order, so two vouchers add 1 ₫.",
      evidence: "Evidence",
      points: ["All 4 failures differ by exactly 1 ₫", "Tests with one voucher still pass", "Started with commit 4f2c1ab"],
      report: "Report bug",
    },
    pr: {
      title: "Round the total once per order",
      facts: "shop-api · 6 files changed",
      risk: "risk",
      run: "Tests to run",
      missing: "Missing tests",
      repos: "Repositories affected",
      changes: "What this pull request changes",
      rows: [
        ["Total is rounded after all vouchers", "2 tests", true],
        ["Refund uses the same rounding", "No test yet", false],
        ["Invoice shows the discount per voucher", "1 test", true],
      ] as [string, string, boolean][],
      proposed: "Proposed test",
      proposal: "Refund of an order with two vouchers returns the amount paid",
      add: "Add test",
    },
  },
  vi: {
    tabs: ["Viết test", "Chạy test", "Tìm nguyên nhân", "Kiểm tra pull request"],
    says: [
      "AI đọc yêu cầu và viết test case cho yêu cầu đó. Bạn giữ lại những case mình muốn.",
      "Kết quả chạy tay và chạy CI nằm chung trong một lần chạy.",
      "Các lỗi cùng nguyên nhân gộp thành một vấn đề, giải thích kèm bằng chứng.",
      "Mỗi pull request có điểm rủi ro, danh sách test cần chạy và test còn thiếu.",
    ],
    gen: {
      file: "Voucher và tổng tiền thanh toán",
      doc: ["Khách đã đăng nhập được dùng một voucher sàn và một voucher shop cho mỗi đơn.", "Tổng tiền được làm tròn xuống đồng gần nhất sau khi trừ hết giảm giá.", "Voucher hết hạn bị từ chối kèm thông báo rõ ràng."],
      found: "3 tiêu chí nghiệm thu",
      title: "Test case AI viết",
      ready: "5 case chờ duyệt",
      writing: "Đang viết…",
      accept: "Nhận tất cả",
      cases: [
        ["Voucher sàn và voucher shop trên một đơn", "Luồng chính", 1],
        ["Từ chối hai voucher sàn cùng lúc", "Phủ định", 1],
        ["Tổng tiền lẻ .5 được làm tròn xuống", "Giá trị biên", 2],
        ["Voucher hết hạn giữa lúc thanh toán", "Tình huống lạ", 3],
        ["Voucher hết hạn hiện rõ lý do", "Phủ định", 3],
      ] as [string, string, number][],
    },
    run: {
      facts: "Tự động · main · 2 trình duyệt",
      passRate: "tỉ lệ đạt",
      passed: "Đạt",
      failed: "Lỗi",
      left: "Đang chạy",
      error: "Mong đợi 90.000 ₫, nhận được 90.001 ₫",
      rows: [
        ["Voucher sàn và voucher shop trên một đơn", "4.2s", true],
        ["Tổng tiền lẻ .5 được làm tròn xuống", "3.8s", false],
        ["Thanh toán bằng thẻ đã lưu", "6.1s", true],
        ["Voucher hết hạn hiện rõ lý do", "2.9s", true],
        ["Từ chối hai voucher sàn cùng lúc", "3.1s", true],
        ["Hoàn tiền về đúng thẻ đã trả", "7.4s", true],
        ["Thu hộ (COD) tới 20 triệu ₫", "4.7s", true],
      ] as [string, string, boolean][],
    },
    cause: {
      list: [
        ["Tổng tiền dư 1 ₫ khi dùng hai voucher", "Lỗi sản phẩm", "4 lỗi"],
        ["Staging từ chối kết nối lúc deploy", "Môi trường", "2 lỗi"],
        ["Nút “Pay now” đổi tên thành “Pay securely”", "Locator", "1 lỗi"],
      ] as [string, string, string][],
      head: "Nguyên nhân gốc do AI tìm",
      sure: "Chắc chắn 91%",
      why: "Giảm giá bị làm tròn theo từng voucher thay vì một lần cho cả đơn, nên dùng hai voucher là dư 1 ₫.",
      evidence: "Bằng chứng",
      points: ["Cả 4 lỗi đều lệch đúng 1 ₫", "Test dùng một voucher vẫn đạt", "Bắt đầu từ commit 4f2c1ab"],
      report: "Báo bug",
    },
    pr: {
      title: "Làm tròn tổng tiền một lần cho cả đơn",
      facts: "shop-api · 6 file thay đổi",
      risk: "rủi ro",
      run: "Test cần chạy",
      missing: "Test còn thiếu",
      repos: "Repo bị ảnh hưởng",
      changes: "Pull request này thay đổi gì",
      rows: [
        ["Tổng tiền làm tròn sau khi trừ mọi voucher", "2 test", true],
        ["Hoàn tiền dùng cùng cách làm tròn", "Chưa có test", false],
        ["Hoá đơn ghi giảm giá theo từng voucher", "1 test", true],
      ] as [string, string, boolean][],
      proposed: "Test AI đề xuất",
      proposal: "Hoàn tiền đơn dùng hai voucher trả lại đúng số đã thanh toán",
      add: "Thêm test",
    },
  },
};
type Copy = (typeof PRODUCT_COPY)["en"];

/** Which section of the product each moment happens in. */
const NAV: { label: string; icon: LucideIcon; scene?: number }[] = [
  { label: "Requirements", icon: FileText, scene: 0 },
  { label: "Test Cases", icon: ListChecks },
  { label: "Test Executions", icon: PlayCircle, scene: 1 },
  { label: "Bugs", icon: Bug },
  { label: "PR Impact Analysis", icon: GitPullRequest, scene: 3 },
  { label: "Self-Healing", icon: ShieldCheck },
  { label: "AI Failure Analysis", icon: Microscope, scene: 2 },
  { label: "Visual Regression", icon: Eye },
];

/** `ms` is how long the moment has been playing; leave it out for the finished picture. */
export function ProductWindow({ scene, locale, ms = 1e9, className }: { scene: number; locale: Locale; ms?: number; className?: string }) {
  const c = PRODUCT_COPY[locale === "vi" ? "vi" : "en"];
  const Scene = [GenScene, RunScene, CauseScene, PrScene][scene];
  return (
    <div aria-hidden className={cn("flex overflow-hidden rounded-2xl border border-border-strong bg-sidebar text-[0.8125rem] text-foreground", className)}>
      <aside className="hidden w-[12.25rem] shrink-0 flex-col gap-0.5 p-3 md:flex">
        <div className="mb-3 flex items-center gap-2 px-1.5 text-sm font-semibold">
          <LogoMark className="size-6" /> Veriqa
        </div>
        {NAV.map((n) => (
          <div
            key={n.label}
            className={cn(
              "flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-xs transition-colors duration-300",
              n.scene === scene ? "bg-surface font-semibold text-foreground shadow-xs" : "text-muted-foreground",
            )}
          >
            <n.icon className={cn("size-4 shrink-0", n.scene === scene && "text-primary dark:text-ring")} strokeWidth={1.75} />
            <span className="truncate">{t(n.label)}</span>
          </div>
        ))}
      </aside>
      <div className="min-w-0 flex-1 md:py-2 md:pr-2">
        <div key={scene} className="h-full overflow-hidden bg-background p-4 sm:p-5 md:rounded-xl md:border md:border-border">
          <Scene ms={ms} c={c} />
        </div>
      </div>
    </div>
  );
}

/** Keeps its place from the start and appears at `at`, so nothing on the picture jumps. */
function Appear({ at, ms, className, children }: { at: number; ms: number; className?: string; children: React.ReactNode }) {
  return <div className={cn("transition duration-500 ease-out", ms >= at ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0", className)}>{children}</div>;
}

function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-xl border border-border bg-surface", className)}>{children}</div>;
}

const FakeButton = ({ primary, children }: { primary?: boolean; children: React.ReactNode }) => (
  <span className={cn("inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium", primary ? "bg-primary text-primary-foreground" : "border border-border-strong bg-surface")}>
    {children}
  </span>
);

function GenScene({ ms, c }: { ms: number; c: Copy }) {
  const g = c.gen;
  const done = ms >= 4200;
  return (
    <div className="grid h-full gap-4 lg:grid-cols-[0.82fr_1fr]">
      <Card className="hidden flex-col p-5 lg:flex">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <FileText className="size-4 text-fail" strokeWidth={1.75} /> SRS_Checkout_v3.pdf
        </div>
        <p className="mt-3 text-base font-semibold leading-6">{g.file}</p>
        <div className="mt-4 grid gap-3 text-[0.8125rem] leading-6 text-muted-foreground">
          {g.doc.map((line, i) => (
            <p key={line} className="flex gap-2.5">
              <span className={cn("mt-1 grid size-4 shrink-0 place-items-center rounded text-[0.625rem] font-semibold transition-colors duration-500", ms >= 400 + i * 350 ? "bg-primary text-primary-foreground" : "bg-elevated")}>{i + 1}</span>
              <span className={cn("rounded transition-colors duration-500", ms >= 400 + i * 350 && "text-foreground")}>{line}</span>
            </p>
          ))}
        </div>
        <Appear at={1500} ms={ms} className="mt-auto flex items-center gap-2 pt-4 text-xs font-medium text-pass">
          <CheckCircle2 className="size-4" /> {g.found}
        </Appear>
      </Card>
      <Card className="flex min-w-0 flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <p className="truncate font-semibold">{g.title}</p>
            <p className="text-xs text-muted-foreground">{done ? g.ready : g.writing}</p>
          </div>
          <FakeButton primary>
            <Check className="size-3.5" /> {g.accept}
          </FakeButton>
        </div>
        <div className="flex-1 divide-y divide-border">
          {g.cases.map(([title, kind, ac], i) => (
            <Appear key={title} at={1700 + i * 500} ms={ms} className="flex items-center gap-3 px-4 py-3">
              <Sparkles className="size-4 shrink-0 text-primary dark:text-ring" strokeWidth={1.75} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {kind} · AC-{ac}
                </p>
              </div>
              <span className="grid size-6 shrink-0 place-items-center rounded-md border border-border-strong text-pass">
                <Check className="size-3.5" />
              </span>
            </Appear>
          ))}
        </div>
      </Card>
    </div>
  );
}

function RunScene({ ms, c }: { ms: number; c: Copy }) {
  const r = c.run;
  const TOTAL = 28;
  const finished = Math.round(Math.min(1, Math.max(0.2, ms / 3600)) * TOTAL);
  const failed = finished > 14 ? 4 : finished > 8 ? 2 : 0;
  const passed = finished - failed;
  const rate = Math.round((passed / finished) * 100);
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold tracking-[-0.01em]">Regression #245</p>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
            <GitBranch className="size-3.5 shrink-0" /> {r.facts}
          </p>
        </div>
        <FakeButton>
          <Bug className="size-3.5" /> {c.cause.report}
        </FakeButton>
      </div>
      <Card className="flex items-center gap-5 p-4">
        <div className="relative size-[4.5rem] shrink-0">
          <svg viewBox="0 0 42 42" className="size-full -rotate-90">
            <circle cx="21" cy="21" r="18" fill="none" stroke="var(--elevated)" strokeWidth="4" />
            <circle cx="21" cy="21" r="18" fill="none" stroke="var(--chart-pass)" strokeWidth="4" strokeLinecap="round" pathLength={100} strokeDasharray={`${rate} 100`} className="transition-[stroke-dasharray] duration-300" />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-[0.9375rem] font-semibold tabular">{rate}%</div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-elevated">
            <span className="bg-[var(--chart-pass)] transition-[width] duration-200" style={{ width: `${(passed / TOTAL) * 100}%` }} />
            <span className="bg-[var(--chart-fail)] transition-[width] duration-200" style={{ width: `${(failed / TOTAL) * 100}%` }} />
          </div>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
            <span><b className="text-sm font-semibold text-pass tabular">{passed}</b> {r.passed}</span>
            <span><b className="text-sm font-semibold text-fail tabular">{failed}</b> {r.failed}</span>
            {finished < TOTAL && <span><b className="text-sm font-semibold text-foreground tabular">{TOTAL - finished}</b> {r.left}</span>}
          </div>
        </div>
      </Card>
      <Card className="min-h-0 flex-1 divide-y divide-border overflow-hidden">
        {r.rows.map(([name, time, ok], i) => (
          <Appear key={name} at={500 + i * 700} ms={ms} className="px-4 py-2.5">
            <div className="flex items-center gap-3">
              {ok ? <CheckCircle2 className="size-4 shrink-0 text-pass" /> : <XCircle className="size-4 shrink-0 text-fail" />}
              <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
              <span className="text-xs text-faint tabular">{time}</span>
            </div>
            {!ok && <p className="ml-7 mt-1.5 truncate rounded-md bg-fail/8 px-2.5 py-1.5 font-mono text-xs text-fail">{r.error}</p>}
          </Appear>
        ))}
      </Card>
    </div>
  );
}

function CauseScene({ ms, c }: { ms: number; c: Copy }) {
  const x = c.cause;
  return (
    <div className="grid h-full gap-4 lg:grid-cols-[0.78fr_1fr]">
      <Card className="hidden divide-y divide-border self-start overflow-hidden lg:block">
        {x.list.map(([title, kind, n], i) => (
          <Appear key={title} at={200 + i * 300} ms={ms} className={cn("px-4 py-3.5", i === 0 && "bg-primary-soft/60")}>
            <p className="font-medium leading-5">{title}</p>
            <p className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
              <span className={cn("rounded-full px-2 py-0.5 font-medium", i === 0 ? "bg-fail/10 text-fail" : "bg-warn/10 text-warn")}>{kind}</span> {n}
            </p>
          </Appear>
        ))}
      </Card>
      <Card className="flex min-w-0 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-base font-semibold leading-6">{x.list[0][0]}</p>
          <FakeButton primary>
            <Bug className="size-3.5" /> {x.report}
          </FakeButton>
        </div>
        <Appear at={1300} ms={ms} className="mt-4 rounded-lg border border-ai-border bg-primary-soft/50 p-4 dark:border-border-strong">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-primary dark:text-ring">
              <Sparkles className="size-4" /> {x.head}
            </span>
            <span className="text-xs text-muted-foreground">{x.sure}</span>
          </div>
          <p className="mt-2 leading-6">{x.why}</p>
        </Appear>
        <p className="mt-5 text-xs font-semibold">{x.evidence}</p>
        <div className="mt-2.5 grid gap-2.5">
          {x.points.map((p, i) => (
            <Appear key={p} at={2100 + i * 400} ms={ms} className="flex items-center gap-2.5 text-muted-foreground">
              <CheckCircle2 className="size-4 shrink-0 text-pass" /> {p}
            </Appear>
          ))}
        </div>
      </Card>
    </div>
  );
}

function PrScene({ ms, c }: { ms: number; c: Copy }) {
  const p = c.pr;
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold tracking-[-0.01em]">
            <span className="font-normal text-faint">#214</span> {p.title}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <GitPullRequest className="size-3.5" /> {p.facts}
          </p>
        </div>
        <span className="flex shrink-0 items-baseline gap-1.5 rounded-lg bg-warn/10 px-3 py-1 text-xs text-warn">
          <b className="text-lg font-semibold tabular">58</b> {p.risk}
        </span>
      </div>
      <Card className="grid grid-cols-3 divide-x divide-border">
        {([[p.run, 3], [p.missing, 1], [p.repos, 2]] as const).map(([label, n], i) => (
          <Appear key={label} at={300 + i * 250} ms={ms} className="px-4 py-3">
            <p className="text-xl font-semibold tabular">{n}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
          </Appear>
        ))}
      </Card>
      <Card className="min-h-0 flex-1 overflow-hidden">
        <p className="border-b border-border px-4 py-2.5 text-xs font-semibold">{p.changes}</p>
        <div className="divide-y divide-border">
          {p.rows.map(([title, state, ok], i) => (
            <Appear key={title} at={1200 + i * 400} ms={ms} className="flex items-center gap-3 px-4 py-2.5">
              {ok ? <CheckCircle2 className="size-4 shrink-0 text-pass" /> : <span className="size-4 shrink-0 rounded-full border-2 border-dashed border-warn" />}
              <span className="min-w-0 flex-1 truncate font-medium">{title}</span>
              <span className={cn("shrink-0 text-xs", ok ? "text-muted-foreground" : "font-medium text-warn")}>{state}</span>
            </Appear>
          ))}
        </div>
        <Appear at={2700} ms={ms} className="m-3 flex items-center gap-3 rounded-lg border border-ai-border bg-primary-soft/50 px-3.5 py-2.5 dark:border-border-strong">
          <Sparkles className="size-4 shrink-0 text-primary dark:text-ring" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-primary dark:text-ring">{p.proposed}</p>
            <p className="mt-0.5 line-clamp-2">{p.proposal}</p>
          </div>
          <FakeButton primary>{p.add}</FakeButton>
        </Appear>
      </Card>
    </div>
  );
}

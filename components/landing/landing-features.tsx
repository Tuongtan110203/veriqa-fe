"use client";

import * as React from "react";
import {
  Bot,
  Bug,
  Camera,
  BarChart3,
  Check,
  CheckCircle2,
  ClipboardList,
  Code2,
  CalendarClock,
  FileDown,
  Languages,
  FolderKanban,
  Images,
  KeyRound,
  Layers,
  Plug,
  CircleAlert,
  Compass,
  FileText,
  GitPullRequest,
  Headset,
  ListChecks,
  type LucideIcon,
  MessageSquare,
  Minus,
  PlayCircle,
  ScanEye,
  ShieldCheck,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { ExplorerScene, FailureScene, HealingScene, VisualScene } from "./agent-scenes";
import { cn } from "@/lib/utils";

/* ─────────────── copy (written once per language) ─────────────── */

const COPY = {
  en: {
    pillars: {
      eyebrow: "One platform, the whole testing life cycle",
      title: "From the first requirement to the last release",
      subtitle: "Veriqa replaces the spreadsheet, the separate test tool, the CI tab and the bug tracker with one place your whole team works in.",
      items: [
        {
          tag: "Plan",
          title: "Requirements in, reviewed test cases out",
          text: "Upload a PDF, Word or Markdown spec — or import it from Notion. The AI lists the acceptance criteria, writes the test cases, and keeps every case linked to the requirement it proves.",
          points: ["Suites, tags, shared steps and test plans", "Import from Excel or CSV; full edit history", "Traceability from requirement to result"],
        },
        {
          tag: "Run",
          title: "Manual runs and CI results, side by side",
          text: "Testers run step by step with screenshots, notes and comments. Playwright runs from GitHub CI land next to them through the Veriqa reporter — with steps, traces and screenshots.",
          points: ["Pass, fail, blocked, retest — per step and per case", "Start your GitHub workflow from Veriqa", "Run reports as PDF or Excel"],
        },
        {
          tag: "Analyse",
          title: "Know why it failed, not just that it failed",
          text: "Veriqa groups failures that share a cause, and the AI explains the likely root cause with the evidence it used. Flaky tests are detected, explained and quarantined, so they no longer hide the real failures.",
          points: ["Failure clusters with AI root cause", "Flaky score and one-click quarantine", "Dashboards for pass rate and trends"],
        },
        {
          tag: "Protect",
          title: "See what a pull request puts at risk — before you merge",
          text: "PR Impact reads the diff across your repositories, lists the tests to run, proposes the ones that are missing and posts a status on GitHub. Broken locators are fixed by pull request, and screenshots are compared for visual changes.",
          points: ["Risk score and tests to run for every PR", "Self-healing locators, delivered as a PR", "Visual regression with approve / reject"],
        },
        {
          tag: "Collaborate",
          title: "Bugs, alerts and an assistant your team actually uses",
          text: "Report a bug from a failed test with the evidence already attached. Failed runs ping Slack. Ask the assistant anything about your tests — and when it cannot answer, a Veriqa expert joins the chat.",
          points: ["Built-in bug tracking with QA and developer owners", "Slack alerts and an MCP server for Claude & Cursor", "Workspace roles, and roles per project on Business"],
        },
      ],
    },
    agents: {
      eyebrow: "AI agents",
      title: "Eight AI agents that take the busywork off your QA team",
      subtitle: "Each one does a job a tester used to do by hand — and every AI turn is included in your plan.",
      featured: [
        {
          title: "AI Explorer",
          plan: "Business",
          text: "Give it a URL and a goal. It opens your site in a real browser, tries the forms and flows like a tester, and brings back what broke.",
          points: ["Screenshots of every step it took", "Findings become bugs in one click", "Stays on your site and never clicks “delete”"],
        },
        {
          title: "Self-Healing",
          plan: "Business",
          text: "The UI changed and a locator no longer matches. It reads the page as it was at the failure, finds the element again and sends the one-line fix.",
          points: ["Delivered as a pull request you review", "Checked against the page, with a confidence", "Real bugs are never healed away"],
        },
        {
          title: "AI Failure Analysis",
          plan: "",
          text: "Failed tests are grouped by cause as soon as CI finishes, and each group gets a root cause, the evidence and the fix. It also explains why a test is flaky.",
          points: ["Fifty red tests become a few problems to solve", "Flaky tests quarantined, with an owner", "Tells you when a fixed failure comes back"],
        },
        {
          title: "Visual Regression",
          plan: "Business",
          text: "Compares screenshots from your tests, or of your live website, with the version you approved — and tells changed content from content that only moved.",
          points: ["Side by side, overlay and diff views", "Labels each area: bug, intentional or noise", "Checks your website hourly, daily or weekly"],
        },
      ],
      more: "And four more, for the rest of the work",
      items: [
        { title: "AI Test Generator", text: "Writes test cases from your requirements, edge cases and boundaries included.", plan: "" },
        { title: "Automation Scripts", text: "Turns test cases into Playwright specs that follow your repo, and opens the pull request.", plan: "Team" },
        { title: "PR Impact Analysis", text: "Reads every pull request, lists the tests to run and proposes the ones that are missing.", plan: "Team" },
        { title: "AI Assistant", text: "Answers questions about your tests and runs — and hands over to a Veriqa expert when unsure.", plan: "" },
      ],
    },
    compare: {
      eyebrow: "Before and after",
      title: "What changes when your team moves to Veriqa",
      without: "Spreadsheets and scattered tools",
      with: "With Veriqa",
      rows: [
        ["Test cases live in Excel, out of date after a week", "Cases with history, linked to requirements and results"],
        ["Manual and CI results in different places", "One report for manual runs and Playwright CI"],
        ["Someone reads every red CI run by hand", "Failures grouped, root cause suggested by AI"],
        ["Nobody knows what a pull request breaks", "Tests to run and missing tests listed on each PR"],
        ["Flaky tests hide the real failures", "Flaky tests explained, quarantined and given an owner"],
        ["Bugs copied by hand into another tool", "Bug created from the failed test, evidence attached"],
      ],
    },
  },
  vi: {
    pillars: {
      eyebrow: "Một nền tảng cho cả vòng đời kiểm thử",
      title: "Từ yêu cầu đầu tiên đến bản phát hành cuối cùng",
      subtitle: "Veriqa thay cho bảng tính, công cụ test riêng, tab CI và hệ thống quản lý bug — một nơi duy nhất cả đội cùng làm việc.",
      items: [
        {
          tag: "Lập kế hoạch",
          title: "Đưa tài liệu yêu cầu vào, nhận test case đã review",
          text: "Tải lên tài liệu PDF, Word, Markdown — hoặc nhập từ Notion. AI liệt kê tiêu chí nghiệm thu, viết test case và giữ liên kết từng case với yêu cầu mà nó chứng minh.",
          points: ["Suite, tag, bước dùng chung và test plan", "Nhập từ Excel hoặc CSV; lưu toàn bộ lịch sử sửa", "Truy vết từ yêu cầu tới kết quả"],
        },
        {
          tag: "Chạy test",
          title: "Kết quả chạy tay và CI nằm cạnh nhau",
          text: "Tester chạy từng bước kèm ảnh chụp, ghi chú và bình luận. Các lần chạy Playwright từ GitHub CI về cùng chỗ qua Veriqa reporter — có đủ các bước, trace và ảnh chụp.",
          points: ["Đạt, lỗi, bị chặn, chạy lại — theo bước và theo case", "Kích hoạt GitHub workflow ngay trong Veriqa", "Xuất báo cáo PDF hoặc Excel"],
        },
        {
          tag: "Phân tích",
          title: "Biết vì sao lỗi, không chỉ biết là có lỗi",
          text: "Veriqa gom các lỗi chung nguyên nhân, AI giải thích nguyên nhân gốc kèm bằng chứng đã dùng. Test chập chờn được phát hiện, giải thích và cách ly để không che mất lỗi thật.",
          points: ["Nhóm lỗi kèm nguyên nhân gốc từ AI", "Điểm chập chờn và cách ly một chạm", "Dashboard tỉ lệ đạt và xu hướng"],
        },
        {
          tag: "Bảo vệ bản phát hành",
          title: "Biết pull request đe doạ những gì — trước khi merge",
          text: "PR Impact đọc thay đổi trên các repository, liệt kê test cần chạy, đề xuất test còn thiếu và gắn trạng thái lên GitHub. Locator hỏng được sửa bằng pull request, ảnh chụp được so sánh để bắt thay đổi giao diện.",
          points: ["Điểm rủi ro và test cần chạy cho mỗi PR", "Tự sửa locator, gửi dưới dạng PR", "Kiểm thử giao diện với duyệt / từ chối"],
        },
        {
          tag: "Phối hợp",
          title: "Bug, cảnh báo và trợ lý mà cả đội thật sự dùng",
          text: "Báo bug từ test lỗi với bằng chứng đính kèm sẵn. Lần chạy lỗi báo về Slack. Hỏi trợ lý bất cứ điều gì về test của bạn — khi AI không trả lời được, chuyên gia Veriqa sẽ vào trả lời.",
          points: ["Quản lý bug sẵn có, có người sửa và người kiểm", "Cảnh báo Slack và MCP server cho Claude & Cursor", "Phân quyền workspace, và theo từng project ở gói Business"],
        },
      ],
    },
    agents: {
      eyebrow: "AI agent",
      title: "Tám AI agent gánh việc tay chân cho đội QA",
      subtitle: "Mỗi agent làm một việc tester từng làm thủ công — và mọi lượt AI đều nằm trong gói của bạn.",
      featured: [
        {
          title: "AI Explorer",
          plan: "Business",
          text: "Đưa một URL và mục tiêu. Agent mở website bằng trình duyệt thật, thử form và luồng như tester, rồi mang về những chỗ bị hỏng.",
          points: ["Ảnh chụp từng bước agent đã đi", "Biến phát hiện thành bug bằng một cú bấm", "Chỉ ở trong site của bạn, không bấm “xoá”"],
        },
        {
          title: "Self-Healing",
          plan: "Business",
          text: "Giao diện đổi, locator không còn khớp. Agent đọc lại trang đúng lúc lỗi, tìm ra phần tử và gửi bản sửa chỉ một dòng.",
          points: ["Gửi dưới dạng pull request để bạn duyệt", "Đối chiếu với trang, kèm độ tin cậy", "Không bao giờ “chữa” che mất bug thật"],
        },
        {
          title: "AI Failure Analysis",
          plan: "",
          text: "CI vừa xong là test lỗi được gom theo nguyên nhân; mỗi nhóm có nguyên nhân gốc, bằng chứng và cách sửa. Agent cũng giải thích vì sao test chập chờn.",
          points: ["Năm mươi test đỏ còn vài vấn đề cần xử lý", "Cách ly test chập chờn, có người phụ trách", "Báo ngay khi lỗi đã sửa quay trở lại"],
        },
        {
          title: "Visual Regression",
          plan: "Business",
          text: "So sánh ảnh chụp từ test, hoặc từ website đang chạy, với bản đã duyệt — và phân biệt nội dung đã đổi với nội dung chỉ dời chỗ.",
          points: ["Xem cạnh nhau, chồng lớp hoặc phần khác biệt", "Gắn nhãn từng vùng: bug, có chủ đích hay nhiễu", "Kiểm tra website theo giờ, ngày hoặc tuần"],
        },
      ],
      more: "Và bốn agent nữa cho phần việc còn lại",
      items: [
        { title: "AI Test Generator", text: "Viết test case từ tài liệu yêu cầu, kể cả trường hợp biên.", plan: "" },
        { title: "Automation Scripts", text: "Chuyển test case thành Playwright spec theo đúng cấu trúc repo và mở pull request.", plan: "Team" },
        { title: "PR Impact Analysis", text: "Đọc từng pull request, liệt kê test cần chạy và đề xuất test còn thiếu.", plan: "Team" },
        { title: "AI Assistant", text: "Trả lời câu hỏi về test và lần chạy — chuyển cho chuyên gia Veriqa khi không chắc.", plan: "" },
      ],
    },
    compare: {
      eyebrow: "Trước và sau",
      title: "Điều gì thay đổi khi đội bạn chuyển sang Veriqa",
      without: "Bảng tính và công cụ rời rạc",
      with: "Với Veriqa",
      rows: [
        ["Test case nằm trong Excel, một tuần là lỗi thời", "Test case có lịch sử, liên kết với yêu cầu và kết quả"],
        ["Kết quả chạy tay và CI mỗi nơi một kiểu", "Một báo cáo cho cả chạy tay và Playwright CI"],
        ["Có người phải đọc từng lần CI đỏ bằng tay", "Lỗi được gom nhóm, AI gợi ý nguyên nhân gốc"],
        ["Không ai biết pull request sẽ làm hỏng gì", "Mỗi PR có danh sách test cần chạy và test còn thiếu"],
        ["Test chập chờn che mất lỗi thật", "Test chập chờn được giải thích, cách ly và có người phụ trách"],
        ["Bug phải chép tay sang công cụ khác", "Tạo bug ngay từ test lỗi, bằng chứng đính kèm sẵn"],
      ],
    },
  },
} as const;

/** Every module in the product, grouped as in its sidebar; plan = the lowest plan that has it. */
const CATALOG = {
  en: {
    eyebrow: "Everything in Veriqa",
    title: "Every tool, in one workspace",
    subtitle: "The same modules you see in the product's sidebar. Free covers the basics; Team and Business add automation and the AI agents.",
    groups: [
      { name: "Design", items: [["Requirements", "Upload or import specs; AI lists the acceptance criteria", ""], ["Test Cases", "Suites, tags, steps, history, Excel import and export", ""], ["Shared Steps", "Write a login once, reuse it in every case", ""], ["AI Test Generator", "Test cases written from your requirements", ""], ["Automation Scripts", "Playwright specs generated and opened as a PR", "Team"]] },
      { name: "Run", items: [["Test Executions", "Manual runs step by step, CI runs side by side", ""], ["Any test tool", "Cypress, Jest, pytest, JUnit… through JUnit XML", ""], ["Schedules & test report", "Tests at night, what broke by email or Slack in the morning", "Team"], ["Test Plans", "Group cases for a release, a sprint or a smoke test", ""], ["Bugs", "Built-in tracking from the failed test, evidence attached", ""], ["PR Impact Analysis", "Tests to run and tests missing for each pull request", "Team"], ["Reports & Analytics", "Pass rate, trends, PDF and Excel reports", ""]] },
      { name: "AI agents", items: [["AI Failure Analysis", "Failures grouped, root cause explained, flaky tests quarantined", ""], ["Self-Healing", "Broken locators fixed by pull request", "Business"], ["Visual Regression", "Screenshots compared with the approved baseline", "Business"], ["AI Explorer", "An agent that explores your site and reports bugs", "Business"], ["AI Assistant", "Ask anything about your tests — experts on hand", ""]] },
      { name: "Platform", items: [["Integrations", "GitHub, Slack, Notion, Testomat.io, Jira & Linear", "Team"], ["MCP Server", "Use Veriqa from Claude, Cursor and other AI tools", "Team"], ["Roles & permissions", "Owner, admin, member, viewer — per project on Business", ""], ["API tokens", "Send CI results with the Playwright reporter, automate with the API", ""], ["English & Tiếng Việt", "Each person picks their language and time zone", ""]] },
    ],
  },
  vi: {
    eyebrow: "Mọi tính năng trong Veriqa",
    title: "Mọi công cụ, trong một workspace",
    subtitle: "Đúng các module bạn thấy ở menu sản phẩm. Gói Free có đủ phần cơ bản; Team và Business thêm tự động hoá và các AI agent.",
    groups: [
      { name: "Thiết kế", items: [["Requirements", "Tải lên hoặc nhập tài liệu; AI liệt kê tiêu chí nghiệm thu", ""], ["Test Cases", "Suite, tag, các bước, lịch sử, nhập và xuất Excel", ""], ["Shared Steps", "Viết bước đăng nhập một lần, dùng lại ở mọi case", ""], ["AI Test Generator", "Test case viết từ tài liệu yêu cầu", ""], ["Automation Scripts", "Sinh Playwright spec và mở thành PR", "Team"]] },
      { name: "Chạy", items: [["Test Executions", "Chạy tay từng bước, chạy CI nằm cạnh nhau", ""], ["Mọi công cụ test", "Cypress, Jest, pytest, JUnit… qua file JUnit XML", ""], ["Hẹn giờ & báo cáo test", "Đêm tự chạy test, sáng nhận email hoặc Slack xem gì hỏng", "Team"], ["Test Plans", "Gom case cho một bản phát hành, sprint hay smoke test", ""], ["Bugs", "Quản lý bug ngay từ test lỗi, bằng chứng đính kèm", ""], ["PR Impact Analysis", "Test cần chạy và test còn thiếu cho mỗi pull request", "Team"], ["Reports & Analytics", "Tỉ lệ đạt, xu hướng, báo cáo PDF và Excel", ""]] },
      { name: "AI agent", items: [["AI Failure Analysis", "Gom nhóm lỗi, giải thích nguyên nhân, cách ly test chập chờn", ""], ["Self-Healing", "Locator hỏng được sửa bằng pull request", "Business"], ["Visual Regression", "So sánh ảnh chụp với bản đã duyệt", "Business"], ["AI Explorer", "Agent tự khám phá website và báo bug", "Business"], ["AI Assistant", "Hỏi gì về test cũng được — có chuyên gia hỗ trợ", ""]] },
      { name: "Nền tảng", items: [["Tích hợp", "GitHub, Slack, Notion, Testomat.io, Jira & Linear", "Team"], ["MCP Server", "Dùng Veriqa từ Claude, Cursor và công cụ AI khác", "Team"], ["Phân quyền", "Chủ sở hữu, admin, thành viên, người xem — theo từng project ở gói Business", ""], ["API token", "Gửi kết quả CI bằng Playwright reporter, tự động hoá qua API", ""], ["Tiếng Việt & English", "Mỗi người chọn ngôn ngữ và múi giờ riêng", ""]] },
    ],
  },
} as const;
const CATALOG_ICONS: LucideIcon[][] = [
  [FileText, ClipboardList, Layers, Wand2, Code2],
  [PlayCircle, FileDown, CalendarClock, FolderKanban, Bug, GitPullRequest, BarChart3],
  [Sparkles, ScanEye, Images, Compass, Bot],
  [Plug, MessageSquare, ShieldCheck, KeyRound, Languages],
];

const PILLAR_ICONS: LucideIcon[] = [FileText, PlayCircle, Sparkles, GitPullRequest, MessageSquare];
const AGENT_ICONS: LucideIcon[] = [Wand2, Code2, GitPullRequest, Bot];
const FEATURED = [
  { icon: Compass, Scene: ExplorerScene },
  { icon: ScanEye, Scene: HealingScene },
  { icon: Sparkles, Scene: FailureScene },
  { icon: Images, Scene: VisualScene },
];
const copyOf = (locale: Locale) => COPY[locale === "vi" ? "vi" : "en"];

/* ─────────────── small UI pieces for the illustrations ─────────────── */

const Frame = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("relative overflow-hidden rounded-2xl border border-border bg-surface p-4 shadow-[0_24px_60px_-30px_rgb(79_70_229/0.35)] sm:p-5", className)}>{children}</div>
);
const Chip = ({ children, tone = "gray" }: { children: React.ReactNode; tone?: "pass" | "fail" | "warn" | "gray" | "primary" }) => (
  <span
    className={cn(
      "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.6875rem] font-semibold",
      tone === "pass" && "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
      tone === "fail" && "bg-rose-500/10 text-rose-700 dark:text-rose-300",
      tone === "warn" && "bg-amber-500/10 text-amber-700 dark:text-amber-300",
      tone === "primary" && "bg-primary/10 text-primary",
      tone === "gray" && "bg-elevated text-muted-foreground",
    )}
  >
    {children}
  </span>
);
const Code = ({ children }: { children: React.ReactNode }) => <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[0.6875rem] font-semibold text-primary">{children}</span>;

function PlanVisual({ vi }: { vi: boolean }) {
  return (
    <Frame>
      <div className="flex items-center gap-2.5 rounded-xl border border-border bg-background/60 px-3 py-2.5">
        <span className="grid size-8 place-items-center rounded-lg bg-rose-500/10 text-rose-600">
          <FileText className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.8125rem] font-semibold">SRS_Checkout_v3.pdf</p>
          <p className="text-[0.6875rem] text-muted-foreground">{vi ? "12 trang · đã phân tích" : "12 pages · analysed"}</p>
        </div>
        <Chip tone="primary">
          <Sparkles className="size-3" /> AI
        </Chip>
      </div>
      <p className="mb-2 mt-4 text-[0.6875rem] font-semibold uppercase tracking-wider text-faint">{vi ? "Tiêu chí nghiệm thu" : "Acceptance criteria"}</p>
      <ul className="grid gap-2">
        {[
          ["AC-1", vi ? "Bắt buộc OTP khi chuyển trên 10 triệu ₫" : "Ask for OTP above 10,000,000 ₫", 3],
          ["AC-2", vi ? "Không hỏi OTP ở đúng mức 10 triệu ₫" : "No OTP at exactly 10,000,000 ₫", 2],
          ["AC-3", vi ? "Từ chối mã QR bị sửa" : "Reject a tampered QR code", 2],
        ].map(([code, text, n]) => (
          <li key={code} className="flex items-center gap-2.5 rounded-lg border border-border/70 px-3 py-2 text-[0.78125rem]">
            <Code>{code}</Code>
            <span className="min-w-0 flex-1 truncate">{text}</span>
            <Chip tone="pass">
              <ListChecks className="size-3" /> {n}
            </Chip>
          </li>
        ))}
      </ul>
      <div className="mt-4 rounded-xl border border-primary/25 bg-primary/[0.04] p-3">
        <p className="flex items-center gap-2 text-[0.78125rem] font-semibold">
          <Code>PAY-41</Code> {vi ? "Chuyển 10.000.001 ₫ yêu cầu OTP" : "Transfer of 10,000,001 ₫ asks for OTP"}
        </p>
        <ol className="mt-2 grid gap-1 pl-1 text-[0.75rem] text-muted-foreground">
          <li>1. {vi ? "Mở màn hình chuyển tiền" : "Open the transfer screen"}</li>
          <li>2. {vi ? "Nhập 10.000.001 ₫ và xác nhận" : "Enter 10,000,001 ₫ and confirm"}</li>
          <li className="font-medium text-foreground">→ {vi ? "Màn hình OTP hiện ra" : "The OTP screen appears"}</li>
        </ol>
      </div>
    </Frame>
  );
}

function RunVisual({ vi }: { vi: boolean }) {
  const rows: [string, string, "pass" | "fail" | "warn"][] = [
    ["PAY-38", vi ? "Thanh toán bằng thẻ đã lưu" : "Pay with a saved card", "pass"],
    ["PAY-41", vi ? "OTP trên 10 triệu ₫" : "OTP above 10,000,000 ₫", "fail"],
    ["PAY-44", vi ? "Mã giảm giá hết hạn" : "Expired discount code", "pass"],
    ["PAY-47", vi ? "Hoàn tiền một phần" : "Partial refund", "warn"],
  ];
  return (
    <Frame>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[0.8125rem] font-semibold">{vi ? "Release 2.4 · Regression" : "Release 2.4 · Regression"}</p>
          <p className="text-[0.6875rem] text-muted-foreground">{vi ? "Chạy tay + CI · 48 test" : "Manual + CI · 48 tests"}</p>
        </div>
        <span className="text-[1.375rem] font-bold tabular text-emerald-600">92%</span>
      </div>
      <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-elevated">
        <span className="bg-emerald-500" style={{ width: "88%" }} />
        <span className="bg-rose-500" style={{ width: "8%" }} />
        <span className="bg-amber-500" style={{ width: "4%" }} />
      </div>
      <ul className="mt-4 grid gap-2">
        {rows.map(([code, title, s]) => (
          <li key={code} className="flex items-center gap-2.5 rounded-lg border border-border/70 px-3 py-2 text-[0.78125rem]">
            {s === "pass" ? <CheckCircle2 className="size-4 text-emerald-500" /> : s === "fail" ? <CircleAlert className="size-4 text-rose-500" /> : <Minus className="size-4 text-amber-500" />}
            <Code>{code}</Code>
            <span className="min-w-0 flex-1 truncate">{title}</span>
            {s === "fail" && (
              <span className="flex items-center gap-1 text-[0.6875rem] text-muted-foreground">
                <Camera className="size-3.5" /> 2
              </span>
            )}
            <Chip tone={s}>{s === "pass" ? (vi ? "Đạt" : "Passed") : s === "fail" ? (vi ? "Lỗi" : "Failed") : vi ? "Chạy lại" : "Retest"}</Chip>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center gap-2 rounded-lg bg-elevated/60 px-3 py-2 text-[0.71875rem] text-muted-foreground">
        <PlayCircle className="size-3.5 text-primary" /> {vi ? "GitHub Actions · Playwright · 3 trình duyệt" : "GitHub Actions · Playwright · 3 browsers"}
        <span className="ml-auto font-semibold text-emerald-600">● {vi ? "đang chạy" : "running"}</span>
      </div>
    </Frame>
  );
}

function AnalyseVisual({ vi }: { vi: boolean }) {
  return (
    <Frame>
      <div className="flex items-center gap-2">
        <Chip tone="fail">
          <CircleAlert className="size-3" /> {vi ? "6 test lỗi" : "6 failed tests"}
        </Chip>
        <span className="text-[0.6875rem] text-muted-foreground">→</span>
        <Chip tone="primary">{vi ? "1 nguyên nhân" : "1 cause"}</Chip>
      </div>
      <div className="mt-3 rounded-xl border border-border bg-background/60 p-3.5">
        <p className="font-mono text-[0.71875rem] text-rose-600">TimeoutError: waiting for getByRole(&apos;button&apos;, {"{"} name: &apos;Pay&apos; {"}"})</p>
        <div className="mt-3 rounded-lg border border-primary/25 bg-primary/[0.04] p-3">
          <p className="flex items-center gap-1.5 text-[0.75rem] font-semibold text-primary">
            <Sparkles className="size-3.5" /> {vi ? "Nguyên nhân gốc · độ tin cậy 91%" : "Root cause · 91% confident"}
          </p>
          <p className="mt-1 text-[0.78125rem] leading-5">{vi ? "Nút “Thanh toán” đổi thành “Xác nhận thanh toán” trong bản 2.4.0; các test vẫn tìm tên cũ." : "The “Pay” button was renamed “Confirm payment” in 2.4.0; the tests still look for the old name."}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-border/70 p-3">
          <p className="text-[0.6875rem] text-muted-foreground">{vi ? "Test chập chờn" : "Flaky tests"}</p>
          <p className="mt-0.5 flex items-baseline gap-2 text-lg font-bold">
            3 <Chip tone="warn">{vi ? "đã cách ly" : "quarantined"}</Chip>
          </p>
        </div>
        <div className="rounded-xl border border-border/70 p-3">
          <p className="text-[0.6875rem] text-muted-foreground">{vi ? "Tỉ lệ đạt 30 ngày" : "Pass rate, 30 days"}</p>
          <div className="mt-1 flex h-7 items-end gap-0.5">
            {[60, 72, 68, 80, 77, 85, 88, 84, 90, 93].map((h, i) => (
              <span key={i} className="flex-1 rounded-sm bg-emerald-500/80" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
      </div>
    </Frame>
  );
}

function ProtectVisual({ vi }: { vi: boolean }) {
  return (
    <Frame>
      <div className="flex items-start gap-3">
        <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
          <GitPullRequest className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.8125rem] font-semibold">#214 {vi ? "Thêm ô mã giảm giá ở checkout" : "Add a discount field to checkout"}</p>
          <p className="text-[0.6875rem] text-muted-foreground">shop-web · shop-api · {vi ? "18 file thay đổi" : "18 files changed"}</p>
        </div>
        <div className="text-right">
          <p className="text-[1.375rem] font-bold leading-none tabular text-amber-600">72</p>
          <p className="text-[0.625rem] font-semibold uppercase tracking-wider text-faint">{vi ? "rủi ro" : "risk"}</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        {[
          [vi ? "Test cần chạy" : "Tests to run", "8"],
          [vi ? "Thiếu test" : "Missing tests", "2"],
          [vi ? "Repo bị ảnh hưởng" : "Repos affected", "2"],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-border/70 px-2 py-2.5">
            <p className="text-lg font-bold tabular">{v}</p>
            <p className="text-[0.6875rem] text-muted-foreground">{k}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-xl border border-dashed border-primary/40 bg-primary/[0.03] p-3">
        <p className="flex items-center gap-1.5 text-[0.75rem] font-semibold text-primary">
          <Sparkles className="size-3.5" /> {vi ? "Đề xuất test mới" : "Proposed test"}
        </p>
        <p className="mt-1 text-[0.78125rem]">{vi ? "Mã giảm giá hết hạn hiện thông báo “Mã đã hết hạn”" : "An expired code shows “This code has expired”"}</p>
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-lg border border-border/70 px-3 py-2 text-[0.75rem]">
        <CheckCircle2 className="size-4 text-emerald-500" />
        <span className="font-mono">veriqa/impact</span>
        <span className="text-muted-foreground">— {vi ? "8 test cần chạy, 2 test đề xuất" : "8 tests to run, 2 proposed"}</span>
      </div>
      <div className="mt-2 flex items-center gap-2 rounded-lg border border-border/70 px-3 py-2 text-[0.75rem]">
        <ScanEye className="size-4 text-primary" />
        <span className="min-w-0 flex-1 truncate font-mono text-[0.6875rem]">
          <span className="text-rose-500 line-through">locator(&apos;#pay-btn&apos;)</span> → <span className="text-emerald-600">getByRole(&apos;button&apos;, …)</span>
        </span>
        <Chip tone="primary">PR #215</Chip>
      </div>
    </Frame>
  );
}

function CollaborateVisual({ vi }: { vi: boolean }) {
  return (
    <Frame>
      <div className="rounded-xl border border-border bg-background/60 p-3">
        <div className="flex items-center gap-2">
          <Bug className="size-4 text-rose-500" />
          <Code>BUG-12</Code>
          <span className="min-w-0 flex-1 truncate text-[0.78125rem] font-semibold">{vi ? "Không hỏi OTP với giao dịch 10.000.001 ₫" : "No OTP asked for a 10,000,001 ₫ transfer"}</span>
          <Chip tone="fail">{vi ? "Cao" : "High"}</Chip>
        </div>
        <p className="mt-2 text-[0.71875rem] text-muted-foreground">{vi ? "Từ PAY-41 · 2 ảnh chụp · trace · người sửa: Minh · QA: Lan" : "From PAY-41 · 2 screenshots · trace · fix: Minh · QA: Lan"}</p>
      </div>
      <div className="mt-3 rounded-xl border border-border bg-background/60 p-3">
        <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold text-muted-foreground">
          <MessageSquare className="size-3.5" /> Slack · #qa-alerts
        </p>
        <p className="mt-1.5 text-[0.78125rem]">
          <span className="font-semibold">Veriqa</span> · {vi ? "Release 2.4 lỗi 4/48 test" : "Release 2.4 failed 4 of 48 tests"} — <span className="text-primary">{vi ? "Xem lần chạy" : "Open the run"}</span>
        </p>
      </div>
      <div className="mt-3 grid gap-2">
        <div className="ml-8 rounded-2xl rounded-tr-sm bg-elevated px-3 py-2 text-[0.78125rem]">{vi ? "Test nào đang chập chờn trong project Payments?" : "Which tests are flaky in Payments?"}</div>
        <div className="mr-8 flex gap-2">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
            <Bot className="size-3.5" />
          </span>
          <div className="rounded-2xl rounded-tl-sm border border-border px-3 py-2 text-[0.78125rem]">
            {vi ? "3 test: PAY-47, PAY-52 và PAY-60 — PAY-47 lỗi 4/10 lần gần nhất." : "Three: PAY-47, PAY-52 and PAY-60 — PAY-47 failed 4 of its last 10 runs."}
          </div>
        </div>
        <p className="flex items-center gap-1.5 pl-8 text-[0.6875rem] text-muted-foreground">
          <Headset className="size-3.5" /> {vi ? "AI không chắc? Một chuyên gia Veriqa sẽ trả lời." : "Not sure? A Veriqa expert answers instead."}
        </p>
      </div>
    </Frame>
  );
}

const VISUALS = [PlanVisual, RunVisual, AnalyseVisual, ProtectVisual, CollaborateVisual];

/* ─────────────── sections ─────────────── */

function Head({ eyebrow, title, subtitle, dark }: { eyebrow: string; title: string; subtitle?: string; dark?: boolean }) {
  return (
    <div className="reveal mx-auto max-w-2xl text-center">
      <p className={cn("text-sm font-semibold", dark ? "text-blue-300" : "text-primary dark:text-ring")}>{eyebrow}</p>
      <h2 className="mt-4 text-balance text-[1.75rem] font-bold leading-tight tracking-[-0.025em] sm:text-[2.375rem]">{title}</h2>
      {subtitle && <p className={cn("mt-3 text-pretty text-[0.9375rem] leading-7", dark ? "text-slate-200/75" : "text-muted-foreground")}>{subtitle}</p>}
    </div>
  );
}

/** The five things Veriqa does, along the testing life cycle: text on one side, a picture of it on the other. */
export function FeaturePillars({ locale }: { locale: Locale }) {
  const c = copyOf(locale).pillars;
  const vi = locale === "vi";
  return (
    <section id="features" className="scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Head eyebrow={c.eyebrow} title={c.title} subtitle={c.subtitle} />
        <div className="mt-16 grid gap-20 sm:gap-24">
          {c.items.map((it, i) => {
            const Icon = PILLAR_ICONS[i];
            const Visual = VISUALS[i];
            return (
              <div key={it.tag} className="reveal grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
                <div className={cn(i % 2 === 1 && "lg:order-2")}>
                  <span className="inline-flex items-center gap-2 text-[0.8125rem] font-semibold text-primary">
                    <span className="grid size-8 place-items-center rounded-lg bg-primary text-white">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="text-faint">0{i + 1}</span> {it.tag}
                  </span>
                  <h3 className="mt-4 text-balance text-[1.5rem] font-bold leading-tight tracking-[-0.02em] sm:text-[1.875rem]">{it.title}</h3>
                  <p className="mt-3 text-[0.9375rem] leading-7 text-muted-foreground">{it.text}</p>
                  <ul className="mt-5 grid gap-2.5">
                    {it.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5 text-[0.875rem]">
                        <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-pass/10 text-pass">
                          <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                        </span>
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className={cn("relative", i % 2 === 1 && "lg:order-1")}>
                  <div className="pointer-events-none absolute -inset-6 hidden rounded-[32px] bg-primary/[0.05] sm:block" aria-hidden="true" />
                  <div className="relative">
                    <Visual vi={vi} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** The AI agents, on a dark band: four shown at work, the others as cards. */
export function AiAgents({ locale }: { locale: Locale }) {
  const c = copyOf(locale).agents;
  return (
    <section id="agents" className="scroll-mt-20 bg-[#101828] py-20 text-white sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Head eyebrow={c.eyebrow} title={c.title} subtitle={c.subtitle} dark />
        <div className="reveal-stagger mt-12 grid gap-4 lg:grid-cols-2">
          {c.featured.map((it, i) => {
            const { icon: Icon, Scene } = FEATURED[i];
            return (
              <article key={it.title} className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5">
                <Scene vi={locale === "vi"} />
                <div className="mt-5 flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-blue-300">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="min-w-0 flex-1 text-[1.1875rem] font-semibold tracking-tight">{it.title}</h3>
                  <span className="rounded-full border border-white/15 px-2 py-0.5 text-[0.65625rem] font-semibold text-slate-200/80">{it.plan || (locale === "vi" ? "Mọi gói" : "Every plan")}</span>
                </div>
                <p className="mt-3 text-[0.875rem] leading-6 text-slate-200/80">{it.text}</p>
                <ul className="mt-4 grid gap-2">
                  {it.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 text-[0.84375rem] leading-5">
                      <Check className="mt-0.5 size-4 shrink-0 text-emerald-400" strokeWidth={2.5} aria-hidden="true" /> {pt}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
        <p className="mt-12 text-center text-[0.9375rem] font-semibold text-slate-200">{c.more}</p>
        <div className="reveal-stagger mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {c.items.map((it, i) => {
            const Icon = AGENT_ICONS[i];
            return (
              <div key={it.title} className="spotlight rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition hover:border-white/20 hover:bg-white/[0.07]">
                <span className="flex items-start justify-between">
                  <span className="grid size-11 place-items-center rounded-xl bg-white/10 text-blue-300">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  {it.plan && <span className="rounded-full border border-white/15 px-2 py-0.5 text-[0.65625rem] font-semibold text-slate-200/80">{it.plan}</span>}
                </span>
                <p className="mt-4 text-[1rem] font-semibold">{it.title}</p>
                <p className="mt-1.5 text-[0.84375rem] leading-6 text-slate-200/70">{it.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Before and after: how the work changes. */
export function Compare({ locale }: { locale: Locale }) {
  const c = copyOf(locale).compare;
  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <Head eyebrow={c.eyebrow} title={c.title} />
        <div className="reveal mt-12 overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="grid grid-cols-2 border-b border-border bg-elevated/40 text-[0.8125rem] font-semibold">
            <p className="flex items-center gap-2 px-5 py-3.5 text-muted-foreground">
              <X className="size-4 text-rose-500" aria-hidden="true" /> {c.without}
            </p>
            <p className="flex items-center gap-2 border-l border-border px-5 py-3.5 text-primary">
              <ShieldCheck className="size-4" aria-hidden="true" /> {c.with}
            </p>
          </div>
          {c.rows.map(([a, b]) => (
            <div key={a} className="grid grid-cols-2 border-b border-border/70 text-[0.875rem] last:border-0">
              <p className="px-5 py-4 text-muted-foreground">{a}</p>
              <p className="flex items-start gap-2.5 border-l border-border bg-primary/[0.025] px-5 py-4 font-medium">
                <Check className="mt-0.5 size-4 shrink-0 text-emerald-500" strokeWidth={2.5} aria-hidden="true" /> {b}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Every module of the product, grouped like its sidebar, with the plan that has it. */
export function FeatureCatalog({ locale }: { locale: Locale }) {
  const c = CATALOG[locale === "vi" ? "vi" : "en"];
  return (
    <section className="border-b border-border bg-surface/40 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Head eyebrow={c.eyebrow} title={c.title} subtitle={c.subtitle} />
        <div className="reveal mt-12 grid gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-2 xl:grid-cols-4">
          {c.groups.map((g, gi) => (
            <div key={g.name} className="bg-surface p-6">
              <p className="text-[0.9375rem] font-semibold">{g.name}</p>
              <ul className="mt-5 grid gap-5">
                {g.items.map(([name, text, plan], i) => {
                  const Icon = CATALOG_ICONS[gi][i];
                  return (
                    <li key={name} className="flex gap-3">
                      <Icon className="mt-px size-[1.125rem] shrink-0 text-primary dark:text-ring" strokeWidth={1.75} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2 text-[0.84375rem] font-semibold">
                          <span className="min-w-0">{name}</span>
                          {plan && <span className="shrink-0 text-[0.6875rem] font-medium text-faint">{plan}</span>}
                        </span>
                        <span className="mt-0.5 block text-[0.78125rem] leading-5 text-muted-foreground">{text}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

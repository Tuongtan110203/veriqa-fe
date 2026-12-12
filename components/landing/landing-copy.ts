import type { Locale } from "@/lib/i18n";

export const LANDING_COPY = {
  en: {
    nav: {
      features: "Features",
      workflow: "Workflow",
      sandbox: "Live Preview",
      faq: "FAQ",
      signIn: "Sign in",
      startFree: "Start free",
      openDashboard: "Open Dashboard",
      toggleTheme: "Toggle color theme",
      openMenu: "Open navigation menu",
      closeMenu: "Close navigation menu",
    },
    hero: {
      eyebrow: "AI-Powered QA Engineering Platform · Playwright + MCP",
      titleStart: "Ship with",
      titleAccent: "verified",
      titleEnd: "quality — from spec to green CI.",
      subtitle:
        "Turn SRS documents into review-ready test cases, run Playwright across your GitHub PRs, and pinpoint real root causes instead of flaky noise.",
      primaryCta: "Start free workspace",
      primaryCtaAuthed: "Open your workspace",
      secondaryCta: "Explore live preview",
      signInLink: "Already have an account?",
      trustItems: [
        "No credit card required",
        "Playwright & GitHub CI ready",
        "Bilingual EN / VI workspace",
      ],
      chipTop: "Locator auto-healed",
      chipBottom: "PR #1185 · 38 specs · CI −92%",
      pauseDemo: "Pause demo animation",
      playDemo: "Play demo animation",
      tabs: [
        { id: "gen", label: "Requirement → AI Cases" },
        { id: "code", label: "Playwright Code" },
        { id: "run", label: "CI Run & Root Cause" },
      ],
    },
    metrics: [
      { value: 10, suffix: "×", label: "Faster spec-to-test authoring" },
      { value: 94, suffix: "%", label: "Self-healed flaky locators" },
      { value: 4, suffix: "x", label: "Faster failure triage on PRs" },
      { value: 99, suffix: ".9%", label: "Trace & evidence retention" },
    ],
    bento: {
      eyebrow: "Platform capabilities",
      title: "Everything a modern QA team needs in one calm workspace",
      subtitle:
        "Lazy-loaded on scroll with zero layout shift — inspect every module live right below.",
      cards: {
        req: {
          tag: "AI Requirements",
          title: "SRS & PRD → Acceptance Criteria & Test Cases",
          desc: "Upload Markdown, PDF, or DOCX specs. Click any criterion below to see its linked coverage.",
          criteria: [
            { code: "AC-01", text: "Require OTP step-up for transfers above 10,000,000 ₫", count: 3 },
            { code: "AC-02", text: "Skip OTP at exact 10,000,000 ₫ boundary", count: 2 },
            { code: "AC-03", text: "Reject tampered VietQR signature with QR-403", count: 2 },
          ],
        },
        runner: {
          tag: "Playwright CI",
          title: "Live execution telemetry",
          desc: "Pass, fail, and flaky signals paired with icon + label and full trace capture.",
          passed: "Passed",
          flaky: "Flaky",
          failed: "Failed",
        },
        rca: {
          tag: "AI Root-Cause",
          title: "Cluster 4 failures into 1 diagnosis",
          desc: "Separates confirmed trace evidence from hypotheses so engineers fix the real bug fast.",
          badge: "94% confidence",
          hypothesis: "risk-service /step-up returned HTTP 500 after v4.2.0 deploy",
        },
        heal: {
          tag: "Self-Healing",
          title: "Resilient locators before CI breaks",
          desc: "Toggle between the broken CSS selector and Veriqa's semantic role replacement.",
          broken: "Broken",
          healed: "Healed",
        },
        github: {
          tag: "GitHub Sync",
          title: "PR impact & one-click dispatch",
          desc: "Connect repo workflows, inspect branch runs, and trigger targeted smoke suites directly.",
          status: "Checks passed",
        },
        mcp: {
          tag: "Team & MCP",
          title: "Built for QA Leads, SDETs, and AI Agents",
          desc: "Granular workspace roles, API tokens, and MCP integration for Claude / Cursor / Antigravity.",
        },
      },
    },
    workflow: {
      eyebrow: "How Veriqa works",
      title: "Three steps from requirement doc to self-healing release",
      subtitle:
        "Switch tabs below to preview live workspace modules — each tab uses progressive skeleton loading for snappy responsiveness.",
      replaySkeleton: "Preview lazy skeleton",
      steps: [
        {
          step: "01",
          title: "Ingest specs & requirements",
          desc: "Drop in a PRD, SRS, or Notion doc. Veriqa extracts numbered acceptance criteria and identifies edge-case risks.",
        },
        {
          step: "02",
          title: "Generate & run Playwright suites",
          desc: "Review AI-drafted steps, export clean TypeScript Playwright specs, or dispatch CI workflows straight from Veriqa.",
        },
        {
          step: "03",
          title: "Diagnose failures & heal locators",
          desc: "Clustered root-cause analysis and resilient locator suggestions keep PR pipelines green without manual babysitting.",
        },
      ],
      tabs: [
        { id: "cases", label: "Test Cases" },
        { id: "executions", label: "Executions" },
        { id: "healing", label: "Self-Healing" },
        { id: "analytics", label: "Analytics" },
      ],
    },
    social: {
      eyebrow: "Trusted workflow",
      title: "Designed for speed, calm focus, and zero eye strain",
      testimonials: [
        {
          quote:
            "Turning a 15-page payment SRS into structured boundary cases used to take two days. Now our QA team reviews AI drafts in 20 minutes.",
          name: "Linh Nguyen",
          role: "QA Lead · Aurora Labs",
          initials: "LN",
          color: "#8b7cf6",
        },
        {
          quote:
            "Grouping four broken checkout tests into a single backend 500 hypothesis saved us hours of digging through Playwright traces.",
          name: "Bao Tran",
          role: "Automation Engineer · VinaTech",
          initials: "BT",
          color: "#3987e5",
        },
        {
          quote:
            "Every team member—from Manual QA to Engineering Manager—finally shares one source of truth for releases and flaky trends.",
          name: "Sarah Chen",
          role: "Engineering Manager · Aurora Labs",
          initials: "SC",
          color: "#d55181",
        },
      ],
      faqTitle: "Frequently asked questions",
      faqs: [
        {
          q: "Does Veriqa work with existing Playwright repositories?",
          a: "Yes. Connect your GitHub repository or drop in our Playwright reporter to stream test runs, traces, and screenshots into Veriqa without rewriting existing suites.",
        },
        {
          q: "How does lazy skeleton loading work on this page and inside the app?",
          a: "Heavy below-the-fold sections use Next.js dynamic code splitting paired with IntersectionObserver and fixed-height shimmer skeletons so initial page paint stays instant with zero layout shift.",
        },
        {
          q: "Can we switch between English and Vietnamese?",
          a: "Yes — Veriqa supports full EN / VI localization across authentication, workspaces, test management, and this landing page.",
        },
        {
          q: "Are animations safe for users who prefer reduced motion?",
          a: "Completely. All motion uses GPU-composited transform and opacity only, pauses automatically offscreen or in background tabs, and disables gracefully when prefers-reduced-motion is enabled.",
        },
      ],
      cta: {
        badge: "Ready to ship calmer releases?",
        title: "Start verifying your next release in under 2 minutes.",
        desc: "Create a free workspace, seed sample projects, or connect your Playwright repo today.",
        primary: "Create free account",
        primaryAuthed: "Go to Dashboard",
        secondary: "Check system status",
      },
    },
    footer: {
      rights: "© 2026 Veriqa · AI-Powered QA Engineering Platform",
      terms: "Terms",
      privacy: "Privacy",
      status: "Status",
      contact: "Contact",
      login: "Sign in",
    },
  },
  vi: {
    nav: {
      features: "Tính năng",
      workflow: "Quy trình",
      sandbox: "Xem thử trực tiếp",
      faq: "Hỏi đáp",
      signIn: "Đăng nhập",
      startFree: "Dùng miễn phí",
      openDashboard: "Mở Dashboard",
      toggleTheme: "Đổi giao diện Sáng/Tối",
      openMenu: "Mở menu điều hướng",
      closeMenu: "Đóng menu điều hướng",
    },
    hero: {
      eyebrow: "Nền tảng QA Engineering tích hợp AI · Playwright + MCP",
      titleStart: "Phát hành với chất lượng",
      titleAccent: "được kiểm chứng",
      titleEnd: "— từ SRS tới CI xanh.",
      subtitle:
        "Chuyển tài liệu yêu cầu thành test case sẵn sàng review, chạy Playwright trực tiếp trên GitHub PR và tìm đúng nguyên nhân gốc thay vì mò lỗi rời rạc.",
      primaryCta: "Tạo workspace miễn phí",
      primaryCtaAuthed: "Vào workspace của bạn",
      secondaryCta: "Xem demo tương tác",
      signInLink: "Đã có tài khoản?",
      trustItems: [
        "Không cần thẻ tín dụng",
        "Hỗ trợ Playwright & GitHub CI",
        "Hỗ trợ song ngữ VI / EN",
      ],
      chipTop: "Tự sửa locator",
      chipBottom: "PR #1185 · 38 specs · CI −92%",
      pauseDemo: "Tạm dừng hiệu ứng demo",
      playDemo: "Chạy tiếp hiệu ứng demo",
      tabs: [
        { id: "gen", label: "Yêu cầu → AI Cases" },
        { id: "code", label: "Code Playwright" },
        { id: "run", label: "Chạy CI & Phân tích" },
      ],
    },
    metrics: [
      { value: 10, suffix: "×", label: "Nhanh hơn từ spec tới test case" },
      { value: 94, suffix: "%", label: "Tỉ lệ tự vá locator bị vỡ" },
      { value: 4, suffix: "x", label: "Rút ngắn thời gian dò lỗi PR" },
      { value: 99, suffix: ".9%", label: "Lưu trữ trace & bằng chứng chạy" },
    ],
    bento: {
      eyebrow: "Năng lực nền tảng",
      title: "Mọi công cụ QA hiện đại trong một không gian dịu mắt, mạch lạc",
      subtitle:
        "Tải lười theo cuộn trang với khung xương giữ chỗ chống giật layout (CLS = 0) — bấm tương tác trực tiếp ngay bên dưới.",
      cards: {
        req: {
          tag: "AI Requirements",
          title: "SRS & PRD → Tiêu chí nghiệm thu & Test Cases",
          desc: "Tải lên Markdown, PDF hoặc DOCX. Bấm từng tiêu chí để xem độ phủ test case tương ứng.",
          criteria: [
            { code: "AC-01", text: "Bắt buộc OTP khi chuyển khoản trên 10.000.000 ₫", count: 3 },
            { code: "AC-02", text: "Bỏ qua OTP tại đúng ngưỡng biên 10.000.000 ₫", count: 2 },
            { code: "AC-03", text: "Từ chối mã VietQR bị chỉnh sửa với mã QR-403", count: 2 },
          ],
        },
        runner: {
          tag: "Playwright CI",
          title: "Theo dõi chạy kiểm thử trực tiếp",
          desc: "Trạng thái Passed, Flaky, Failed luôn đi kèm icon + nhãn rõ ràng và trace đầy đủ.",
          passed: "Đạt",
          flaky: "Chập chờn",
          failed: "Lỗi",
        },
        rca: {
          tag: "AI Phân tích lỗi",
          title: "Gom 4 test lỗi về 1 nguyên nhân gốc",
          desc: "Tách bạch bằng chứng từ log/trace và giả thuyết AI để dev sửa đúng chỗ ngay.",
          badge: "Độ tin cậy 94%",
          hypothesis: "risk-service /step-up trả về HTTP 500 sau bản deploy v4.2.0",
        },
        heal: {
          tag: "Self-Healing",
          title: "Tự vá locator trước khi gãy CI",
          desc: "Chuyển đổi để xem cách Veriqa thay thế CSS selector cũ bằng semantic role bền vững.",
          broken: "Bị vỡ",
          healed: "Đã vá",
        },
        github: {
          tag: "Đồng bộ GitHub",
          title: "Theo dõi PR & kích hoạt workflow",
          desc: "Kết nối repo GitHub, xem lịch sử chạy theo nhánh và trigger smoke suite chỉ 1 click.",
          status: "Checks đạt",
        },
        mcp: {
          tag: "Team & MCP",
          title: "Dành cho QA Lead, SDET và AI Assistant",
          desc: "Phân quyền workspace chặt chẽ, API token và kết nối MCP cho Claude / Cursor / Antigravity.",
        },
      },
    },
    workflow: {
      eyebrow: "Cách Veriqa vận hành",
      title: "3 bước từ tài liệu yêu cầu đến release xanh mượt",
      subtitle:
        "Chuyển các tab bên dưới để xem trước từng màn hình — mỗi lần chuyển tab sẽ hiển thị skeleton shimmer rồi bung dữ liệu mượt mà.",
      replaySkeleton: "Xem lại hiệu ứng skeleton",
      steps: [
        {
          step: "01",
          title: "Nạp tài liệu đặc tả & yêu cầu",
          desc: "Tải PRD, SRS hoặc tài liệu Notion. Veriqa tự tách tiêu chí nghiệm thu và cảnh báo các điểm rủi ro biên.",
        },
        {
          step: "02",
          title: "Sinh test case & chạy Playwright",
          desc: "Review các bước do AI tạo, xuất mã TypeScript Playwright sạch hoặc trigger GitHub Actions trực tiếp.",
        },
        {
          step: "03",
          title: "Chẩn đoán lỗi & tự vá locator",
          desc: "Gom nhóm nguyên nhân lỗi và gợi ý locator bền vững giúp pipeline PR luôn ổn định.",
        },
      ],
      tabs: [
        { id: "cases", label: "Test Cases" },
        { id: "executions", label: "Lần chạy CI" },
        { id: "healing", label: "Self-Healing" },
        { id: "analytics", label: "Thống kê" },
      ],
    },
    social: {
      eyebrow: "Trải nghiệm thực tế",
      title: "Thiết kế cho tốc độ cao, tập trung sâu và không mỏi mắt",
      testimonials: [
        {
          quote:
            "Chuyển file SRS thanh toán 15 trang thành bộ test biên từng mất 2 ngày. Giờ team QA chỉ cần 20 phút review bản nháp AI.",
          name: "Linh Nguyen",
          role: "QA Lead · Aurora Labs",
          initials: "LN",
          color: "#8b7cf6",
        },
        {
          quote:
            "Việc gom 4 test thanh toán lỗi về đúng 1 giả thuyết HTTP 500 ở backend giúp team tiết kiệm hàng giờ mở trace.",
          name: "Bao Tran",
          role: "Automation Engineer · VinaTech",
          initials: "BT",
          color: "#3987e5",
        },
        {
          quote:
            "Từ Manual QA đến Engineering Manager đều nhìn chung một nguồn sự thật về chất lượng release và xu hướng flaky.",
          name: "Sarah Chen",
          role: "Engineering Manager · Aurora Labs",
          initials: "SC",
          color: "#d55181",
        },
      ],
      faqTitle: "Câu hỏi thường gặp",
      faqs: [
        {
          q: "Veriqa có tích hợp được với repo Playwright sẵn có không?",
          a: "Có. Chỉ cần kết nối GitHub repository hoặc gắn Playwright reporter của Veriqa là log chạy, trace và screenshot tự động đồng bộ về workspace.",
        },
        {
          q: "Cơ chế lazy loading skeleton trên trang này hoạt động thế nào?",
          a: "Các phân khu bên dưới được tách bundle qua Next.js dynamic() kết hợp IntersectionObserver và khung xương .skeleton cố định chiều cao, giúp trang tải tức thì mà không bị giật bố cục (CLS = 0).",
        },
        {
          q: "Có hỗ trợ chuyển đổi Tiếng Việt và Tiếng Anh không?",
          a: "Có — Veriqa hỗ trợ song ngữ VI / EN xuyên suốt từ màn hình đăng nhập, dashboard quản lý test cho tới landing page này.",
        },
        {
          q: "Hiệu ứng animation có thân thiện với người nhạy cảm chuyển động không?",
          a: "Hoàn toàn thân thiện. Mọi chuyển động chỉ dùng transform/opacity trên GPU, tự tạm dừng khi cuộn ra ngoài khung nhìn hoặc chuyển tab, và tắt mượt khi bật prefers-reduced-motion.",
        },
      ],
      cta: {
        badge: "Sẵn sàng nâng cấp quy trình QA?",
        title: "Bắt đầu kiểm thử bản phát hành tiếp theo trong chưa đầy 2 phút.",
        desc: "Tạo workspace miễn phí, trải nghiệm dữ liệu mẫu hoặc kết nối repo Playwright ngay hôm nay.",
        primary: "Tạo tài khoản miễn phí",
        primaryAuthed: "Vào Dashboard ngay",
        secondary: "Xem trạng thái hệ thống",
      },
    },
    footer: {
      rights: "© 2026 Veriqa · Nền tảng QA Engineering tích hợp AI",
      terms: "Điều khoản",
      privacy: "Bảo mật",
      status: "Trạng thái",
      contact: "Liên hệ",
      login: "Đăng nhập",
    },
  },
} as const;

export function getLandingCopy(locale: Locale) {
  return LANDING_COPY[locale] ?? LANDING_COPY.en;
}

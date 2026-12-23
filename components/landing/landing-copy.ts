import type { Locale } from "@/lib/i18n";

export const LANDING_COPY = {
  en: {
    nav: {
      features: "Features",
      workflow: "Workflow",
      sandbox: "Live Preview",
      pricing: "Pricing",
      docs: "Docs",
      faq: "FAQ",
      signIn: "Sign in",
      startFree: "Start free",
      openDashboard: "Open Dashboard",
      toggleTheme: "Toggle color theme",
      openMenu: "Open navigation menu",
      closeMenu: "Close navigation menu",
    },
    hero: {
      eyebrow: "The AI test management platform for QA teams",
      titleStart: "Ship with",
      titleAccent: "verified",
      titleEnd: "quality — from spec to green CI.",
      subtitle:
        "Veriqa turns requirement documents into reviewed test cases, brings manual runs and Playwright CI results into one place, and tells you which tests a pull request puts at risk — so every release ships with evidence, not hope.",
      primaryCta: "Start free workspace",
      primaryCtaAuthed: "Open your workspace",
      secondaryCta: "See how it works",
      signInLink: "Already have an account?",
      trustItems: [
        "Free plan, no card needed",
        "14-day Business trial",
        "English & Vietnamese",
      ],
      chipTop: "Locator auto-healed",
      chipBottom: "PR #1185 · 38 specs",
      pauseDemo: "Pause demo animation",
      playDemo: "Play demo animation",
      tabs: [
        { id: "gen", label: "Requirement → AI Cases" },
        { id: "code", label: "Playwright Code" },
        { id: "run", label: "CI Run & Root Cause" },
      ],
    },
    bento: {
      eyebrow: "Platform capabilities",
      title: "Everything a QA team needs, in one calm workspace",
      subtitle:
        "From the first requirement to the last green run: plan, generate, run, analyse and fix — without switching tools.",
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
      title: "Three steps from requirement to a release you can trust",
      subtitle:
        "This is the real workspace your team gets. Switch the tabs to look around.",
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
      faqTitle: "Frequently asked questions",
      faqs: [
        {
          q: "Does Veriqa work with our existing Playwright tests?",
          a: "Yes. Add the Veriqa reporter (one npm package) to your Playwright config and every CI run streams its results, steps, screenshots and traces into Veriqa. Nothing in your tests has to be rewritten.",
        },
        {
          q: "Do we still need manual testing?",
          a: "Veriqa is built for both. Testers run manual test runs step by step with evidence and comments, and automated results from CI land next to them in the same reports.",
        },
        {
          q: "How does the AI work, and what does it cost?",
          a: "AI writes test cases from your requirements, analyses failures and reviews pull requests. Each plan includes a number of AI turns a month (10 on Free, 500 on Team, 2,000 on Business) — there is no separate AI bill.",
        },
        {
          q: "Is our data safe?",
          a: "Every workspace is private to its members, with roles down to each project. Tokens and passwords are stored encrypted, every change is written to an activity log, and you can ask us to export or delete your data at any time.",
        },
        {
          q: "How do we pay, and can we cancel?",
          a: "Pay monthly or yearly by bank transfer (VietQR) — a year costs ten months. There is no contract: if you stop paying, the workspace returns to the Free plan and keeps its data.",
        },
        {
          q: "Can we use Veriqa in Vietnamese?",
          a: "Yes. The whole product and its documentation are in Vietnamese and English; each person picks their own language and time zone.",
        },
      ],
      cta: {
        badge: "Free to start",
        title: "Make your next release the one you are sure about.",
        desc: "Create a workspace in two minutes. Bring your test cases from Excel, or let the AI write the first ones from your requirements.",
        primary: "Create free workspace",
        primaryAuthed: "Go to Dashboard",
        secondary: "Talk to us",
      },
    },
    footer: {
      rights: "© 2026 Veriqa. All rights reserved.",
      tagline: "AI test management for QA teams — from requirement to release.",
      product: "Product",
      resources: "Resources",
      company: "Company",
      docs: "Documentation",
      pricing: "Pricing",
      features: "Features",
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
      pricing: "Bảng giá",
      docs: "Tài liệu",
      faq: "Hỏi đáp",
      signIn: "Đăng nhập",
      startFree: "Dùng miễn phí",
      openDashboard: "Mở Dashboard",
      toggleTheme: "Đổi giao diện Sáng/Tối",
      openMenu: "Mở menu điều hướng",
      closeMenu: "Đóng menu điều hướng",
    },
    hero: {
      eyebrow: "Nền tảng quản lý kiểm thử có AI cho đội QA",
      titleStart: "Phát hành",
      titleAccent: "có kiểm chứng",
      titleEnd: "— từ yêu cầu tới CI xanh.",
      subtitle:
        "Veriqa biến tài liệu yêu cầu thành test case đã được review, gom kết quả chạy tay và Playwright CI về một chỗ, và cho biết pull request nào đang đe doạ test nào — để mỗi bản phát hành đều có bằng chứng, không phải hy vọng.",
      primaryCta: "Tạo workspace miễn phí",
      primaryCtaAuthed: "Vào workspace của bạn",
      secondaryCta: "Xem cách hoạt động",
      signInLink: "Đã có tài khoản?",
      trustItems: [
        "Gói miễn phí, không cần thẻ",
        "Dùng thử Business 14 ngày",
        "Tiếng Việt & tiếng Anh",
      ],
      chipTop: "Tự sửa locator",
      chipBottom: "PR #1185 · 38 specs",
      pauseDemo: "Tạm dừng hiệu ứng demo",
      playDemo: "Chạy tiếp hiệu ứng demo",
      tabs: [
        { id: "gen", label: "Yêu cầu → AI Cases" },
        { id: "code", label: "Code Playwright" },
        { id: "run", label: "Chạy CI & Phân tích" },
      ],
    },
    bento: {
      eyebrow: "Năng lực nền tảng",
      title: "Mọi thứ đội QA cần, trong một không gian làm việc gọn gàng",
      subtitle:
        "Từ yêu cầu đầu tiên đến lần chạy xanh cuối cùng: lập kế hoạch, sinh test, chạy, phân tích và sửa — không phải đổi công cụ.",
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
      title: "3 bước từ yêu cầu đến bản phát hành đáng tin",
      subtitle:
        "Đây là không gian làm việc thật mà đội bạn sẽ dùng. Chuyển tab để xem thử.",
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
      faqTitle: "Câu hỏi thường gặp",
      faqs: [
        {
          q: "Veriqa có dùng được với bộ test Playwright sẵn có không?",
          a: "Có. Thêm Veriqa reporter (một gói npm) vào cấu hình Playwright là mỗi lần chạy CI sẽ gửi kết quả, các bước, ảnh chụp và trace về Veriqa. Không phải viết lại test nào.",
        },
        {
          q: "Vẫn cần kiểm thử thủ công chứ?",
          a: "Veriqa làm cho cả hai. Tester chạy test thủ công từng bước, kèm bằng chứng và bình luận; kết quả tự động từ CI nằm cạnh đó trong cùng một báo cáo.",
        },
        {
          q: "AI hoạt động thế nào và tốn bao nhiêu?",
          a: "AI viết test case từ tài liệu yêu cầu, phân tích lỗi và review pull request. Mỗi gói có sẵn số lượt AI mỗi tháng (Free 10, Team 500, Business 2.000) — không có hoá đơn AI riêng.",
        },
        {
          q: "Dữ liệu của chúng tôi có an toàn không?",
          a: "Mỗi workspace chỉ thành viên mới thấy, phân quyền tới từng project. Token và mật khẩu được mã hoá, mọi thay đổi đều được ghi nhật ký, và bạn có thể yêu cầu xuất hoặc xoá dữ liệu bất cứ lúc nào.",
        },
        {
          q: "Thanh toán thế nào, có huỷ được không?",
          a: "Trả theo tháng hoặc theo năm bằng chuyển khoản (VietQR) — trả năm chỉ tính 10 tháng. Không ràng buộc hợp đồng: ngừng trả thì workspace về gói Free và vẫn giữ dữ liệu.",
        },
        {
          q: "Có dùng Veriqa bằng tiếng Việt được không?",
          a: "Có. Toàn bộ sản phẩm và tài liệu hướng dẫn đều có tiếng Việt và tiếng Anh; mỗi người tự chọn ngôn ngữ và múi giờ của mình.",
        },
      ],
      cta: {
        badge: "Bắt đầu miễn phí",
        title: "Để bản phát hành tới là bản bạn yên tâm nhất.",
        desc: "Tạo workspace trong hai phút. Nhập test case từ Excel, hoặc để AI viết những case đầu tiên từ tài liệu yêu cầu.",
        primary: "Tạo workspace miễn phí",
        primaryAuthed: "Vào Dashboard ngay",
        secondary: "Liên hệ chúng tôi",
      },
    },
    footer: {
      rights: "© 2026 Veriqa. Bảo lưu mọi quyền.",
      tagline: "Quản lý kiểm thử có AI cho đội QA — từ yêu cầu đến phát hành.",
      product: "Sản phẩm",
      resources: "Tài nguyên",
      company: "Công ty",
      docs: "Tài liệu",
      pricing: "Bảng giá",
      features: "Tính năng",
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

export type PortalDocBlock =
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "p"; text: string }
  | { type: "callout"; tone: "info" | "tip" | "warn"; title: string; text: string }
  | { type: "list"; items: string[] }
  | { type: "code"; lang?: string; filename?: string; code: string };

export interface PortalDocArticle {
  id: string;
  cat: string;
  title: string;
  desc: string;
  blocks: PortalDocBlock[];
}

export const PORTAL_ARTICLES: Record<"en" | "vi", PortalDocArticle[]> = {
  en: [
    {
      id: "getting-started",
      cat: "Getting Started",
      title: "Getting Started with Veriqa",
      desc: "Set up your Workspace, select a Project, and ship your first AI-powered test suite in minutes.",
      blocks: [
        { type: "h2", text: "1. Workspace & Project Hierarchy" },
        {
          type: "p",
          text: "Veriqa organizes QA around two top-level entities: Workspaces (your company or team) and Projects (each product, app, or service under test). After signing in, you land on the Projects hub where you can switch Workspaces and pick the Project you want to work on.",
        },
        {
          type: "callout",
          tone: "info",
          title: "Project-scoped Settings & IDs",
          text: "Once you select a Project, every view—Dashboard, Requirements, Test Cases, Executions, Bugs, Templates, Continuous Integration, and Custom Statuses—automatically scopes to that active Project.",
        },
        { type: "h2", text: "2. Upload Requirements & Generate Test Cases" },
        {
          type: "list",
          items: [
            "Navigate to Requirements → Upload Document (PDF, DOCX, TXT, or Markdown up to 20 MB).",
            "Run AI Analysis to extract structured acceptance criteria, edge cases, and risk areas.",
            "Open AI Test Generator, select scenario kinds (Positive, Negative, Boundary, Security) and depth, then review and accept the generated cases into your Suites.",
          ],
        },
        { type: "h2", text: "3. Run Tests & Collect CI Reports" },
        {
          type: "p",
          text: "Execute tests manually via Test Executions or stream automated Playwright results from CI using your Project ID and API Token.",
        },
      ],
    },
    {
      id: "projects-hub",
      cat: "Getting Started",
      title: "Workspaces, Projects & Roles",
      desc: "Manage multi-workspace teams, role permissions, and project configuration.",
      blocks: [
        { type: "h2", text: "Workspace Switcher" },
        {
          type: "p",
          text: "You can belong to multiple Workspaces (e.g., Personal, Company Staging, Production Org). Use the Workspace selector on the Projects hub or in the bottom-left Sidebar to switch context cleanly.",
        },
        { type: "h2", text: "Roles & Access Control" },
        {
          type: "list",
          items: [
            "Owner / Admin: Manage workspace billing, members, GitHub/Notion/Slack integrations, and delete projects.",
            "Member: Create and edit requirements, test cases, templates, custom statuses, runs, and bugs.",
            "Viewer: Read-only access to dashboards, test suites, execution reports, and shared links.",
          ],
        },
      ],
    },
    {
      id: "templates-and-statuses",
      cat: "Project Settings",
      title: "Custom Statuses",
      desc: "Customize test run outcome tags grouped under Passed, Failed, and Skipped.",
      blocks: [
        { type: "h2", text: "Custom Statuses" },
        {
          type: "p",
          text: "Under Settings → Custom statuses, customize sub-reason tags grouped under Passed (e.g., Expected behaviour, Minor issue), Failed (e.g., Expected error, Known issue, Dependent defect), and Skipped (e.g., Blocked, Obsolete, Not ready).",
        },
      ],
    },
    {
      id: "requirements-and-ai",
      cat: "Authoring & AI",
      title: "Requirements & AI Test Generator",
      desc: "Turn PRDs, Notion specs, and documents into traceable acceptance criteria and test cases.",
      blocks: [
        { type: "h2", text: "Supported Sources" },
        {
          type: "p",
          text: "Upload PDF, DOCX, TXT, or Markdown files directly, or import pages from your connected Notion workspace.",
        },
        { type: "h2", text: "Importing from Notion" },
        {
          type: "list",
          items: [
            "Notion API only exposes pages explicitly shared with the Veriqa integration.",
            "On any Notion page, click ··· (top right) → Connections → add Veriqa, then click Refresh in Veriqa.",
            "Tip: Share one parent page (e.g., Product Specs) once — every new child page created inside it inherits access automatically.",
          ],
        },
        { type: "h2", text: "Best Practices for AI Analysis" },
        {
          type: "list",
          items: [
            "State one rule per sentence with explicit numeric limits (min/max lengths, timeouts, currency formats).",
            "Describe error states and expected user-facing validation messages.",
            "Split massive specs by feature module for sharper acceptance criteria and higher traceability accuracy.",
          ],
        },
      ],
    },
    {
      id: "ci-reporter",
      cat: "Automation & CI/CD",
      title: "Continuous Integration & Playwright Reporter",
      desc: "Send automated Playwright test runs to Veriqa and trigger CI workflows from the UI.",
      blocks: [
        { type: "h2", text: "1. Install the Playwright Reporter" },
        {
          type: "code",
          lang: "bash",
          filename: "Terminal",
          code: "npm install -D @veriqa-digiex/playwright-reporter",
        },
        { type: "h2", text: "2. Configure playwright.config.ts" },
        {
          type: "code",
          lang: "typescript",
          filename: "playwright.config.ts",
          code: `import { defineConfig } from '@playwright/test';

export default defineConfig({
  use: { screenshot: 'on', trace: 'retain-on-failure' },
  reporter: [
    ['list'],
    [
      '@veriqa-digiex/playwright-reporter',
      {
        apiUrl: process.env.VERIQA_API_URL || 'https://api.veriqa.io',
        apiToken: process.env.VERIQA_API_TOKEN,
        projectId: process.env.VERIQA_PROJECT_ID,
        environment: process.env.VERIQA_ENVIRONMENT || 'staging',
      },
    ],
  ],
});`,
        },
        {
          type: "p",
          text: "Note: Pass apiUrl, apiToken, projectId, and environment in the reporter options (or provide them via environment variables) so Playwright streams results to your Veriqa project.",
        },
        { type: "h2", text: "3. Set Environment Variables" },
        {
          type: "p",
          text: "Copy your active Project ID from Settings → API & integrations and create an API Token with runs:write scope.",
        },
        {
          type: "code",
          lang: "dotenv",
          filename: ".env",
          code: `VERIQA_API_URL=https://api.veriqa.io
VERIQA_API_TOKEN=vq_live_...
VERIQA_PROJECT_ID=<your-active-project-id>`,
        },
        { type: "h2", text: "4. Connect GitHub Actions (Optional)" },
        {
          type: "p",
          text: "You do not need to connect CI just to receive run reports. Connect CI under Settings → Continuous integration when you want to trigger workflows directly from Veriqa using --grep test IDs.",
        },
      ],
    },
    {
      id: "failure-analysis",
      cat: "Quality Intelligence",
      title: "Failure Analysis, Self-Healing & Visual Diff",
      desc: "Triage flaky tests, auto-heal broken locators, and review visual regressions.",
      blocks: [
        { type: "h2", text: "AI Failure Triage" },
        {
          type: "p",
          text: "Veriqa groups failing test executions by stack trace similarity and classifies root causes into Product Bug, Test Script / Locator Issue, Flaky Timing, or Environment Error.",
        },
        { type: "h2", text: "Self-Healing Selectors" },
        {
          type: "p",
          text: "When a Playwright selector breaks due to UI refactoring, Veriqa proposes candidate replacement locators with confidence scores so you can approve and patch scripts quickly.",
        },
        { type: "h2", text: "Visual Regression & AI Explorer" },
        {
          type: "p",
          text: "Compare baseline vs actual screenshots with pixel-diff thresholds, or launch AI Explorer to autonomously crawl your staging URL and uncover unreported bugs.",
        },
      ],
    },
    {
      id: "mcp-and-api",
      cat: "Developers & MCP",
      title: "MCP Server & Public API",
      desc: "Connect Cursor, Claude, Antigravity, or custom scripts to your Veriqa workspace.",
      blocks: [
        { type: "h2", text: "Veriqa MCP Server" },
        {
          type: "p",
          text: "Veriqa exposes 27+ MCP tools covering projects, requirements, test cases, executions, bugs, PR impact, and analytics. Generate your MCP configuration snippet directly in Settings → MCP Server.",
        },
        { type: "h2", text: "Real-Time WebSocket Events" },
        {
          type: "p",
          text: "Workspace changes—new projects, requirements, generated test cases, PR impact analyses, and execution updates—broadcast in real time over WebSocket (/ws) without page reloads.",
        },
      ],
    },
  ],
  vi: [
    {
      id: "getting-started",
      cat: "Bắt đầu",
      title: "Bắt đầu với Veriqa",
      desc: "Thiết lập Workspace, chọn Project và tạo bộ test case đầu tiên bằng AI trong vài phút.",
      blocks: [
        { type: "h2", text: "1. Cấu trúc Workspace & Project" },
        {
          type: "p",
          text: "Veriqa tổ chức quy trình QA theo 2 cấp chính: Workspace (công ty / tổ chức của bạn) và Project (từng sản phẩm hoặc dịch vụ cần kiểm thử). Sau khi đăng nhập, bạn vào trang Projects để chọn Workspace và chọn Project muốn làm việc.",
        },
        {
          type: "callout",
          tone: "info",
          title: "Dữ liệu & Cài đặt theo đúng Project đang chọn",
          text: "Khi đã chọn một Project, toàn bộ Dashboard, Requirements, Test Cases, Executions, Bugs, Templates, Continuous Integration và Custom Statuses sẽ hiển thị đúng theo Project đó.",
        },
        { type: "h2", text: "2. Tải Requirement & Tạo Test Case bằng AI" },
        {
          type: "list",
          items: [
            "Vào Requirements → Tải tài liệu lên (PDF, DOCX, TXT hoặc Markdown tối đa 20 MB).",
            "Chạy Phân tích AI để trích xuất tiêu chí nghiệm thu (Acceptance Criteria) và các rủi ro.",
            "Mở AI Test Generator, chọn loại kịch bản (Positive, Negative, Boundary, Security) và độ sâu, sau đó duyệt và chấp nhận test case vào Suite.",
          ],
        },
        { type: "h2", text: "3. Chạy Test & Nhận Báo Cáo CI" },
        {
          type: "p",
          text: "Chạy kiểm thử thủ công tại Test Executions hoặc đẩy kết quả Playwright tự động từ CI bằng Project ID và API Token.",
        },
      ],
    },
    {
      id: "projects-hub",
      cat: "Bắt đầu",
      title: "Workspace, Project & Phân quyền",
      desc: "Quản lý nhiều Workspace, phân quyền thành viên và chuyển đổi nhanh giữa các dự án.",
      blocks: [
        { type: "h2", text: "Chuyển đổi Workspace" },
        {
          type: "p",
          text: "Bạn có thể tham gia nhiều Workspace (ví dụ: Cá nhân, Công ty, Staging). Dùng bộ chọn Workspace ngay tại trang Projects hoặc ở góc dưới Sidebar để chuyển nhanh.",
        },
        { type: "h2", text: "Vai trò & Quyền hạn" },
        {
          type: "list",
          items: [
            "Owner / Admin: Quản lý gói cước, thành viên, tích hợp GitHub/Notion/Slack và xóa project.",
            "Member: Tạo và chỉnh sửa requirements, test cases, templates, custom statuses, runs và bugs.",
            "Viewer: Chỉ xem dashboard, bộ test, kết quả chạy và link chia sẻ.",
          ],
        },
      ],
    },
    {
      id: "templates-and-statuses",
      cat: "Cài đặt Project",
      title: "Custom Statuses",
      desc: "Tùy chỉnh các nhãn trạng thái chi tiết cho kết quả chạy test Passed, Failed và Skipped.",
      blocks: [
        { type: "h2", text: "Custom Statuses" },
        {
          type: "p",
          text: "Trong Settings → Custom statuses, bạn có thể tùy chỉnh các nhãn lý do chi tiết theo 3 nhóm: Passed (ví dụ: Expected behaviour, Minor issue), Failed (Expected error, Known issue, Dependent defect) và Skipped (Blocked, Obsolete, Not ready).",
        },
      ],
    },
    {
      id: "requirements-and-ai",
      cat: "Tạo Test & AI",
      title: "Requirements & AI Test Generator",
      desc: "Biến PRD, spec trên Notion và tài liệu nghiệp vụ thành test case có ma trận truy vết.",
      blocks: [
        { type: "h2", text: "Nguồn tài liệu hỗ trợ" },
        {
          type: "p",
          text: "Hỗ trợ tải trực tiếp file PDF, DOCX, TXT, Markdown hoặc đồng bộ trang tài liệu từ Notion workspace.",
        },
        { type: "h2", text: "Cách kết nối & cấp quyền đọc trang Notion" },
        {
          type: "list",
          items: [
            "Theo cơ chế bảo mật của Notion API, Veriqa chỉ đọc được các trang đã được share quyền cho integration.",
            "Mở trang cần import trên Notion → bấm ··· (góc trên phải) → Connections → chọn Veriqa, sau đó bấm Refresh bên Veriqa.",
            "Mẹo: Share quyền cho 1 trang cha duy nhất (vd: Product Specs) — mọi trang con tạo mới bên trong sẽ tự động thừa kế quyền mà không cần add lại.",
          ],
        },
        { type: "h2", text: "Mẹo viết Requirement để AI phân tích chuẩn" },
        {
          type: "list",
          items: [
            "Viết rõ mỗi quy tắc một câu kèm giới hạn số cụ thể (độ dài tối thiểu/tối đa, timeout, định dạng tiền tệ).",
            "Mô tả rõ trạng thái lỗi và thông báo người dùng cần thấy.",
            "Chia nhỏ tài liệu lớn theo từng tính năng để tiêu chí nghiệm thu sắc nét hơn.",
          ],
        },
      ],
    },
    {
      id: "ci-reporter",
      cat: "Tự động hóa & CI/CD",
      title: "Continuous Integration & Playwright Reporter",
      desc: "Gửi kết quả chạy Playwright lên Veriqa và kích hoạt workflow CI trực tiếp từ giao diện.",
      blocks: [
        { type: "h2", text: "1. Cài đặt Playwright Reporter" },
        {
          type: "code",
          lang: "bash",
          filename: "Terminal",
          code: "npm install -D @veriqa-digiex/playwright-reporter",
        },
        { type: "h2", text: "2. Cấu hình playwright.config.ts" },
        {
          type: "code",
          lang: "typescript",
          filename: "playwright.config.ts",
          code: `import { defineConfig } from '@playwright/test';

export default defineConfig({
  use: { screenshot: 'on', trace: 'retain-on-failure' },
  reporter: [
    ['list'],
    [
      '@veriqa-digiex/playwright-reporter',
      {
        apiUrl: process.env.VERIQA_API_URL || 'https://api.veriqa.io',
        apiToken: process.env.VERIQA_API_TOKEN,
        projectId: process.env.VERIQA_PROJECT_ID,
        environment: process.env.VERIQA_ENVIRONMENT || 'staging',
      },
    ],
  ],
});`,
        },
        {
          type: "p",
          text: "Lưu ý: Truyền đầy đủ apiUrl, apiToken, projectId và environment trong phần cấu hình reporter (hoặc qua biến môi trường ở bước 3) để Playwright gửi kết quả về đúng project trên Veriqa.",
        },
        { type: "h2", text: "3. Cấu hình biến môi trường" },
        {
          type: "p",
          text: "Lấy đúng Project ID của project đang chọn tại Settings → API & integrations và tạo API Token có quyền runs:write.",
        },
        {
          type: "code",
          lang: "dotenv",
          filename: ".env",
          code: `VERIQA_API_URL=https://api.veriqa.io
VERIQA_API_TOKEN=vq_live_...
VERIQA_PROJECT_ID=<id-project-dang-chon>`,
        },
        { type: "h2", text: "4. Kết nối GitHub Actions (Tùy chọn)" },
        {
          type: "p",
          text: "Bạn không bắt buộc phải kết nối CI chỉ để nhận report. Chỉ cần kết nối tại Settings → Continuous integration khi muốn bấm chạy workflow trực tiếp từ Veriqa bằng --grep theo Test ID.",
        },
      ],
    },
    {
      id: "failure-analysis",
      cat: "Phân tích Chất lượng",
      title: "Failure Analysis, Self-Healing & Visual Diff",
      desc: "Phân loại lỗi tự động, tự sửa locator bị gãy và kiểm tra sai lệch giao diện.",
      blocks: [
        { type: "h2", text: "Phân tích lỗi bằng AI" },
        {
          type: "p",
          text: "Veriqa gom nhóm các test fail theo stack trace và tự phân loại nguyên nhân: Product Bug, Locator/Script Issue, Flaky Timing hoặc Environment Error.",
        },
        { type: "h2", text: "Self-Healing Selectors" },
        {
          type: "p",
          text: "Khi UI thay đổi làm gãy selector Playwright, Veriqa đề xuất locator thay thế kèm điểm tin cậy để bạn duyệt và cập nhật nhanh.",
        },
        { type: "h2", text: "Visual Regression & AI Explorer" },
        {
          type: "p",
          text: "So sánh ảnh chụp màn hình baseline/actual hoặc chạy AI Explorer tự động khám phá ứng dụng staging để phát hiện lỗi chưa có test case.",
        },
      ],
    },
    {
      id: "mcp-and-api",
      cat: "Developers & MCP",
      title: "MCP Server & Public API",
      desc: "Kết nối Cursor, Claude, Antigravity hoặc script riêng với workspace Veriqa.",
      blocks: [
        { type: "h2", text: "Veriqa MCP Server" },
        {
          type: "p",
          text: "Veriqa cung cấp hơn 27 công cụ MCP cho projects, requirements, test cases, executions, bugs, PR impact và analytics. Lấy file cấu hình mẫu ngay tại Settings → MCP Server.",
        },
        { type: "h2", text: "Đồng bộ thời gian thực qua WebSocket" },
        {
          type: "p",
          text: "Mọi thay đổi trong workspace—tạo project, phân tích requirement, sinh test case, PR impact hay kết quả chạy—đều được cập nhật tức thì qua WebSocket (/ws) không cần F5.",
        },
      ],
    },
  ],
};

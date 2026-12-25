/**
 * The public Documentation (/docs). Every text is written once as [English, Vietnamese] so both languages keep the
 * same structure and screenshots. Screenshots live in public/docs and their highlight boxes in lib/docs/shots.ts —
 * regenerate both with scripts/docs-screenshots.mjs when a screen changes. Inline **bold** and `code` are rendered.
 */
import type { DocMark } from "@/components/docs/doc-figure";

export type PortalDocBlock =
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "p"; text: string }
  | { type: "callout"; tone: "info" | "tip" | "warn"; title: string; text: string }
  | { type: "list"; items: string[] }
  | { type: "steps"; items: { title: string; text: string }[] }
  | { type: "image"; shot: string; caption?: string; marks?: DocMark[] }
  | { type: "code"; lang?: string; filename?: string; code: string };

export interface PortalDocArticle {
  id: string;
  cat: string;
  title: string;
  desc: string;
  blocks: PortalDocBlock[];
}

type Lang = "en" | "vi";
type T = [string, string];
type Src =
  | { type: "h2" | "h3" | "p"; text: T }
  | { type: "callout"; tone: "info" | "tip" | "warn"; title: T; text: T }
  | { type: "list"; items: T[] }
  | { type: "steps"; items: [T, T][] }
  | { type: "image"; shot: string; caption?: T; marks?: [string, T][] }
  | { type: "code"; lang?: string; filename?: string; code: string };
type SrcArticle = { id: string; cat: T; title: T; desc: T; blocks: Src[] };

// ---- tiny builders, so the articles read like a document ----
const h2 = (en: string, vi: string): Src => ({ type: "h2", text: [en, vi] });
const p = (en: string, vi: string): Src => ({ type: "p", text: [en, vi] });
const list = (...items: T[]): Src => ({ type: "list", items });
const steps = (...items: [T, T][]): Src => ({ type: "steps", items });
const tip = (title: T, text: T): Src => ({ type: "callout", tone: "tip", title, text });
const note = (title: T, text: T): Src => ({ type: "callout", tone: "info", title, text });
const warn = (title: T, text: T): Src => ({ type: "callout", tone: "warn", title, text });
const img = (shot: string, caption: T, ...marks: [string, T][]): Src => ({ type: "image", shot, caption, marks });
const code = (filename: string, lang: string, c: string): Src => ({ type: "code", filename, lang, code: c });

const CAT = {
  start: ["Getting started", "Bắt đầu"] as T,
  design: ["Test design", "Thiết kế test"] as T,
  run: ["Running tests", "Chạy test"] as T,
  ai: ["AI & insights", "AI & phân tích"] as T,
  auto: ["Automation", "Tự động hoá"] as T,
  integ: ["Integrations", "Tích hợp"] as T,
  admin: ["Administration", "Quản trị"] as T,
};

const SRC: SrcArticle[] = [
  // ───────────────────────────── Getting started ─────────────────────────────
  {
    id: "getting-started",
    cat: CAT.start,
    title: ["Getting started with Veriqa", "Bắt đầu với Veriqa"],
    desc: [
      "From sign-up to your first test run in ten minutes: workspace, project, requirement, AI-generated cases, execution.",
      "Từ đăng ký đến lần chạy test đầu tiên trong mười phút: workspace, project, requirement, test case do AI sinh và thực thi.",
    ],
    blocks: [
      p(
        "Veriqa is an AI-assisted test management platform. Requirements, test cases, manual and automated runs, bugs and AI analysis all live in one place, linked to each other.",
        "Veriqa là nền tảng quản lý kiểm thử có AI hỗ trợ. Requirement, test case, các lần chạy thủ công và tự động, bug và phân tích AI nằm chung một chỗ và liên kết với nhau.",
      ),
      h2("How Veriqa is organised", "Cách Veriqa được tổ chức"),
      list(
        ["**Workspace** — your company or team. Members, roles, plan and integrations belong to it.", "**Workspace** — công ty hoặc đội của bạn. Thành viên, vai trò, gói và tích hợp thuộc về workspace."],
        ["**Project** — one product or service under test. Requirements, cases, runs and bugs belong to a project; its key (e.g. `SNC`) prefixes every case code.", "**Project** — một sản phẩm hoặc dịch vụ cần test. Requirement, case, run và bug thuộc về project; mã project (ví dụ `SNC`) đứng đầu mọi mã case."],
        ["**Roles** — owner, admin, member, viewer. See *Roles & permissions*.", "**Vai trò** — owner, admin, member, viewer. Xem bài *Vai trò & quyền*."],
      ),
      h2("Your first ten minutes", "Mười phút đầu tiên"),
      steps(
        [["Create your account", "Tạo tài khoản"], ["Sign up with email (a 6-digit code confirms it) or with Google / Microsoft. Then name your workspace.", "Đăng ký bằng email (xác nhận bằng mã 6 số) hoặc Google / Microsoft, rồi đặt tên workspace."]],
        [["Create a project", "Tạo project"], ["Projects → **Create project**. Pick a short key — it becomes the prefix of every test case code.", "Projects → **Create project**. Chọn mã ngắn — nó sẽ là tiền tố của mọi mã test case."]],
        [["Upload a requirement", "Tải requirement lên"], ["Requirements → **Upload document** (PDF, DOCX, TXT, Markdown ≤ 20 MB), then let the AI analyse it.", "Requirements → **Upload document** (PDF, DOCX, TXT, Markdown ≤ 20 MB), rồi để AI phân tích."]],
        [["Generate test cases", "Sinh test case"], ["AI Test Generator → pick the requirement, scenario kinds and depth → **Generate**. Accept the cases you want.", "AI Test Generator → chọn requirement, loại kịch bản và độ sâu → **Generate**. Chấp nhận các case bạn muốn."]],
        [["Run them", "Chạy test"], ["Test Executions → **New test run**, mark each test, then **Complete run**.", "Test Executions → **New test run**, đánh dấu từng test, rồi **Complete run**."]],
      ),
      img("projects", ["The Projects hub — switch workspace and open or create a project.", "Trang Projects — đổi workspace, mở hoặc tạo project."],
        ["switcher", ["Workspace switcher", "Chọn workspace"]],
        ["create", ["Create a project", "Tạo project"]],
        ["card", ["Open a project", "Mở một project"]],
      ),
      tip(
        ["Invite your team early", "Mời đội sớm"],
        ["Settings → Workspace → Invite. Viewers are free on every plan — invite PMs and stakeholders as viewers.", "Settings → Workspace → Invite. Viewer miễn phí ở mọi gói — hãy mời PM và các bên liên quan làm viewer."],
      ),
      h2("Find your way around", "Làm quen giao diện"),
      list(
        ["**⌘K / Ctrl K** — search test cases, runs, scripts and projects.", "**⌘K / Ctrl K** — tìm test case, run, script và project."],
        ["**Ask AI** (⌘J) — the assistant answers from your live workspace data.", "**Ask AI** (⌘J) — trợ lý trả lời dựa trên dữ liệu thật của workspace."],
        ["The bell shows failed runs, assignments, comments and finished AI jobs.", "Chuông thông báo hiện run lỗi, việc được giao, bình luận và tác vụ AI đã xong."],
        ["A 🔒 **Team** / **Business** badge in the sidebar means your plan does not include that feature yet.", "Huy hiệu 🔒 **Team** / **Business** ở sidebar nghĩa là gói hiện tại chưa có tính năng đó."],
      ),
      img("dashboard", ["The Dashboard — pass rate, recent runs and quick actions for the selected project.", "Dashboard — tỉ lệ pass, các run gần đây và thao tác nhanh của project đang chọn."]),
    ],
  },
  {
    id: "workspaces-projects",
    cat: CAT.start,
    title: ["Workspaces, members & projects", "Workspace, thành viên & project"],
    desc: ["Invite people, switch workspaces and configure each project.", "Mời người, đổi workspace và cấu hình từng project."],
    blocks: [
      h2("Invite members", "Mời thành viên"),
      steps(
        [["Open Settings → Workspace", "Mở Settings → Workspace"], ["Admins and the owner see the Members card with an **Invite** button.", "Admin và owner thấy thẻ Members có nút **Invite**."]],
        [["Enter the email and a role", "Nhập email và vai trò"], ["Admins invite members and viewers; only the owner can invite another admin.", "Admin mời được member và viewer; chỉ owner mời được admin."]],
        [["Share the link if the email does not arrive", "Gửi link nếu email không tới"], ["After inviting, **Copy link** gives you the invitation link once. Company mail filters sometimes hold mail from new senders.", "Sau khi mời, **Copy link** cho bạn link mời (chỉ hiện một lần). Bộ lọc mail công ty đôi khi giữ lại thư từ người gửi mới."]],
      ),
      img("settings-workspace", ["Settings → Workspace: name, logo and members.", "Settings → Workspace: tên, logo và thành viên."], ["invite", ["Invite a member", "Mời thành viên"]]),
      note(["Someone who signs up from an invitation", "Người đăng ký từ link mời"], ["joins your workspace directly with the invited role — the link already proves they own the email.", "vào thẳng workspace với vai trò được mời — link mời đã chứng minh họ sở hữu email."]),
      h2("Projects", "Project"),
      list(
        ["**Create** — member and above. **Archive / Restore** — member and above. **Delete permanently** — admin, after typing the project key.", "**Tạo** — từ member trở lên. **Lưu trữ / Khôi phục** — từ member. **Xoá vĩnh viễn** — admin, sau khi gõ mã project."],
        ["Star a project to keep it first in your list (personal).", "Gắn sao để project luôn đứng đầu danh sách (riêng của bạn)."],
        ["The project picker at the top of each page decides which project that page shows.", "Ô chọn project ở đầu mỗi trang quyết định trang đó hiển thị project nào."],
      ),
      h2("Project settings", "Cấu hình project"),
      list(
        ["**Environments** — production, staging, UAT, development presets used by runs.", "**Environments** — các môi trường production, staging, UAT, development dùng khi tạo run."],
        ["**Custom statuses** — extra reasons under Passed / Failed / Skipped (e.g. *Known issue*, *Blocked by data*).", "**Custom statuses** — lý do phụ dưới Passed / Failed / Skipped (ví dụ *Known issue*, *Blocked by data*)."],
        ["**Continuous integration** (Team) — connect GitHub Actions. See *GitHub Actions*.", "**Continuous integration** (Team) — kết nối GitHub Actions. Xem bài *GitHub Actions*."],
      ),
      img("settings-statuses", ["Settings → Custom statuses.", "Settings → Custom statuses."]),
    ],
  },
  {
    id: "roles",
    cat: CAT.start,
    title: ["Roles & permissions", "Vai trò & quyền"],
    desc: ["What owner, admin, member and viewer can do — and per-project roles.", "Owner, admin, member và viewer làm được gì — và vai trò theo từng project."],
    blocks: [
      p("Every member has exactly one role in a workspace. Higher roles can do everything lower roles can.", "Mỗi thành viên có đúng một vai trò trong workspace. Vai trò cao hơn làm được mọi thứ vai trò thấp hơn làm được."),
      list(
        ["**Viewer** — reads everything: cases, runs, reports, dashboards. Free on every plan.", "**Viewer** — xem mọi thứ: case, run, báo cáo, dashboard. Miễn phí ở mọi gói."],
        ["**Member** — does the testing: writes cases, runs tests, reports bugs, uses AI.", "**Member** — làm test: viết case, chạy test, báo bug, dùng AI."],
        ["**Admin** — runs the workspace: members, integrations, API tokens, billing, CI.", "**Admin** — quản trị workspace: thành viên, tích hợp, API token, billing, CI."],
        ["**Owner** — everything an admin can do, plus deleting the workspace.", "**Owner** — mọi quyền của admin, cộng thêm xoá workspace."],
      ),
      img("settings-roles", ["Settings → Roles: pick a role to see its column; search any action.", "Settings → Roles: chọn một vai trò để xem cột của nó; tìm bất kỳ quyền nào."], ["search", ["Search permissions", "Tìm quyền"]]),
      h2("Rules worth knowing", "Các quy tắc nên biết"),
      list(
        ["People outside the workspace get **404**, never 403 — they cannot even tell a project exists.", "Người ngoài workspace nhận **404**, không phải 403 — họ không thể biết project có tồn tại."],
        ["You can only change the role of someone ranked **below** you, and only to a role below yours.", "Bạn chỉ đổi được vai trò của người **thấp hơn** mình, và chỉ sang vai trò thấp hơn mình."],
        ["A member deletes only runs they started; admins delete any.", "Member chỉ xoá được run mình tạo; admin xoá được mọi run."],
        ["Viewers cannot chat with the AI assistant (it spends the AI budget).", "Viewer không chat được với trợ lý AI (vì tốn ngân sách AI)."],
      ),
      h2("Per-project roles (Business)", "Vai trò theo project (Business)"),
      steps(
        [["Open the project's members", "Mở danh sách thành viên của project"], ["Project overview → Members.", "Tổng quan project → Members."]],
        [["Change a member or viewer", "Đổi vai trò cho member hoặc viewer"], ["Give them another role in this project only — or **None** to hide the project from them.", "Cho họ vai trò khác chỉ trong project này — hoặc **None** để ẩn project với họ."]],
      ),
      note(["Owners and admins", "Owner và admin"], ["always keep full access to every project; per-project roles apply to members and viewers.", "luôn có toàn quyền ở mọi project; vai trò theo project chỉ áp dụng cho member và viewer."]),
    ],
  },
  {
    id: "billing",
    cat: CAT.start,
    title: ["Plans & billing", "Gói & thanh toán"],
    desc: ["Free, Team, Business and Enterprise — limits, features and how to upgrade.", "Free, Team, Business và Enterprise — giới hạn, tính năng và cách nâng cấp."],
    blocks: [
      p(
        "Paid plans have **one flat price for the whole workspace** — not per editor. Team is 29,000 ₫ and Business 59,000 ₫ a month; a year costs 10 months.",
        "Gói trả phí có **một mức giá cố định cho cả workspace** — không tính theo editor. Team 29.000 ₫, Business 59.000 ₫ mỗi tháng; trả theo năm chỉ tính 10 tháng.",
      ),
      list(
        ["**Free** — 1 project, 300 cases, 3 editors, 10 AI turns a month, 1 GB.", "**Free** — 1 project, 300 case, 3 editor, 10 lượt AI mỗi tháng, 1 GB."],
        ["**Team** — 10 projects, 5,000 cases, unlimited editors, 500 AI turns, 20 GB; GitHub, Slack, Notion, MCP, Automation Scripts, PR Impact.", "**Team** — 10 project, 5.000 case, không giới hạn editor, 500 lượt AI, 20 GB; GitHub, Slack, Notion, MCP, Automation Scripts, PR Impact."],
        ["**Business** — unlimited projects and cases, 2,000 AI turns, 100 GB; Self-Healing, Visual Regression, AI Explorer, per-project roles.", "**Business** — không giới hạn project và case, 2.000 lượt AI, 100 GB; Self-Healing, Visual Regression, AI Explorer, vai trò theo project."],
        ["**Enterprise** — SSO, custom limits, contract and dedicated support.", "**Enterprise** — SSO, giới hạn tuỳ chỉnh, hợp đồng và hỗ trợ riêng."],
      ),
      img("settings-billing", ["Settings → Plan & billing: current plan, live usage and plans.", "Settings → Plan & billing: gói hiện tại, mức dùng thực tế và các gói."],
        ["upgrade", ["Jump to the plans", "Tới phần chọn gói"]],
        ["plans", ["Choose a plan", "Chọn gói"]],
      ),
      h2("Upgrade", "Nâng cấp"),
      steps(
        [["Open Settings → Plan & billing", "Mở Settings → Plan & billing"], ["Only admins and the owner can pay.", "Chỉ admin và owner thanh toán được."]],
        [["Pick Monthly or Annual, then Upgrade", "Chọn Theo tháng hoặc Theo năm, rồi Upgrade"], ["A VietQR order is created for 5 minutes.", "Một đơn VietQR được tạo, hiệu lực 5 phút."]],
        [["Scan and transfer", "Quét mã và chuyển khoản"], ["Keep the transfer note (`VQ…`) unchanged. The plan switches on as soon as the bank confirms.", "Giữ nguyên nội dung chuyển khoản (`VQ…`). Gói được bật ngay khi ngân hàng xác nhận."]],
      ),
      h2("Discount codes", "Mã giảm giá"),
      p(
        "Have a code? Under **Choose a plan**, click **Have a discount code?**, type it and press **Apply**. Each plan card shows its price with the code, or says the code does not apply to it. A 100 % code starts the plan straight away, with nothing to pay.",
        "Có mã giảm giá? Ở phần **Choose a plan**, bấm **Bạn có mã giảm giá?**, nhập mã rồi bấm **Áp dụng**. Mỗi thẻ gói hiện giá sau khi giảm, hoặc báo mã không áp dụng cho gói đó. Mã giảm 100 % kích hoạt gói ngay, không phải trả tiền.",
      ),
      note(["Plans do not renew by themselves", "Gói không tự gia hạn"], ["Each order pays for one month or one year. To keep the plan, pay again before it ends — **Extend / Renew** on your current plan adds the time to what is left.", "Mỗi đơn trả cho một tháng hoặc một năm. Muốn giữ gói, hãy thanh toán lại trước khi hết hạn — **Extend / Renew** trên gói hiện tại sẽ cộng thêm vào thời gian còn lại."]),
      note(["Need more than your plan allows?", "Cần nhiều hơn mức gói cho phép?"], ["Contact us: the Veriqa team can raise a single limit (projects, AI turns, storage…) for your workspace without changing the plan. The usage meters in Plan & billing always show your real limits.", "Hãy liên hệ: đội Veriqa có thể nâng riêng một giới hạn (project, lượt AI, dung lượng…) cho workspace của bạn mà không cần đổi gói. Các thanh mức dùng trong Plan & billing luôn hiện đúng giới hạn thật của bạn."]),
      tip(["Try Business for free", "Dùng thử Business miễn phí"], ["A Free workspace can start a 14-day Business trial once, without a card.", "Workspace Free được dùng thử Business 14 ngày một lần, không cần thẻ."]),
      warn(["When a plan ends", "Khi gói hết hạn"], ["the workspace goes back to Free limits. Nothing is deleted, but you cannot add more than the Free limits allow.", "workspace quay về giới hạn của Free. Không mất dữ liệu, nhưng không thêm được quá giới hạn Free."]),
      p("An AI turn is one generation or analysis; an assistant question counts 0.2 and an AI Explorer run 10.", "Một lượt AI là một lần sinh hoặc phân tích; một câu hỏi trợ lý tính 0,2 và một lần AI Explorer tính 10."),
    ],
  },
  {
    id: "account-security",
    cat: CAT.start,
    title: ["Account & security", "Tài khoản & bảo mật"],
    desc: ["Sign-in, sessions, password and your data.", "Đăng nhập, phiên, mật khẩu và dữ liệu của bạn."],
    blocks: [
      list(
        ["**One session per account** — signing in on another device signs the previous one out.", "**Mỗi tài khoản một phiên** — đăng nhập ở máy khác sẽ đăng xuất máy trước."],
        ["**Keep me signed in** keeps you in for 30 days; otherwise 1 day.", "**Keep me signed in** giữ đăng nhập 30 ngày; nếu không là 1 ngày."],
        ["Changing your password signs out every other device.", "Đổi mật khẩu sẽ đăng xuất mọi thiết bị khác."],
        ["Settings → Profile: name, avatar, language (EN / VI), time zone and theme.", "Settings → Profile: tên, ảnh đại diện, ngôn ngữ (EN / VI), múi giờ và giao diện."],
        ["Want a copy of your personal data, or your account deleted? Send a request from the **Contact** page (topic *Privacy & data*); we answer within 30 days.", "Muốn nhận bản sao dữ liệu cá nhân hoặc xoá tài khoản? Gửi yêu cầu ở trang **Liên hệ** (chủ đề *Quyền riêng tư*); chúng tôi xử lý trong vòng 30 ngày."],
      ),
      note(["How sign-in is protected", "Đăng nhập được bảo vệ thế nào"], ["Your session is a signed token in an httpOnly cookie that scripts cannot read; the server also checks it is still active on every request, so sign-out takes effect at once.", "Phiên của bạn là token có chữ ký trong cookie httpOnly mà script không đọc được; server còn kiểm tra phiên còn hiệu lực ở mỗi request, nên đăng xuất có hiệu lực ngay."]),
    ],
  },

  // ───────────────────────────── Test design ─────────────────────────────
  {
    id: "requirements",
    cat: CAT.design,
    title: ["Requirements & AI analysis", "Requirement & phân tích AI"],
    desc: ["Upload specs or import from Notion; get acceptance criteria, risks and traceability.", "Tải spec lên hoặc import từ Notion; nhận tiêu chí chấp nhận, rủi ro và truy vết."],
    blocks: [
      img("requirements", ["Requirements — every document of the project with its coverage.", "Requirements — mọi tài liệu của project kèm độ bao phủ."],
        ["upload", ["Upload a document", "Tải tài liệu lên"]],
        ["notion", ["Import a Notion page", "Import trang Notion"]],
      ),
      h2("Upload and analyse", "Tải lên và phân tích"),
      steps(
        [["Upload document", "Upload document"], ["PDF, DOCX, TXT or Markdown, up to 20 MB. Scanned PDFs (images only) cannot be read.", "PDF, DOCX, TXT hoặc Markdown, tối đa 20 MB. PDF scan (chỉ có ảnh) không đọc được."]],
        [["Analyse", "Phân tích"], ["The AI extracts acceptance criteria, edge cases and risks. It takes about 10 seconds.", "AI trích ra tiêu chí chấp nhận, trường hợp biên và rủi ro. Mất khoảng 10 giây."]],
        [["Review the criteria", "Xem lại tiêu chí"], ["Add a criterion yourself or link existing test cases to it — the coverage column fills in.", "Tự thêm tiêu chí hoặc liên kết test case có sẵn — cột coverage sẽ được cập nhật."]],
      ),
      h2("Write requirements the AI can use", "Viết requirement để AI dùng tốt"),
      list(
        ["One rule per sentence: *“A voucher applies once per order.”*", "Mỗi câu một quy tắc: *“Mỗi đơn chỉ áp dụng một voucher.”*"],
        ["Give limits as numbers — minimum, maximum, lengths, time-outs.", "Ghi giới hạn bằng số — tối thiểu, tối đa, độ dài, thời gian chờ."],
        ["Say what happens when a rule is broken, including the message the user sees.", "Nói rõ chuyện gì xảy ra khi vi phạm quy tắc, kể cả thông báo người dùng thấy."],
        ["List roles and states (order: new → paid → shipped) and which changes are not allowed.", "Liệt kê vai trò và trạng thái (đơn: mới → đã trả → đã giao) và chuyển trạng thái nào bị cấm."],
        ["Split very long documents by feature — answers are sharper.", "Tách tài liệu dài theo tính năng — kết quả chính xác hơn."],
      ),
      warn(["Pictures are not read", "Hình ảnh không được đọc"], ["Rules that only exist in diagrams or screenshots are invisible to the AI. Write them as text.", "Quy tắc chỉ có trong sơ đồ hay ảnh chụp thì AI không thấy. Hãy viết thành chữ."]),
      h2("Import from Notion (Team)", "Import từ Notion (Team)"),
      steps(
        [["Connect Notion", "Kết nối Notion"], ["Settings → API & integrations → Notion: paste an Internal Integration Token (admin).", "Settings → API & integrations → Notion: dán Internal Integration Token (admin)."]],
        [["Share pages with the integration", "Chia sẻ trang cho integration"], ["In Notion: ··· → Connections → add your integration. Sharing one parent page shares all its children.", "Trong Notion: ··· → Connections → thêm integration. Chia sẻ một trang cha là chia sẻ luôn mọi trang con."]],
        [["Import", "Import"], ["Requirements → **Import from Notion**, pick pages, preview, import. **Sync** pulls later edits.", "Requirements → **Import from Notion**, chọn trang, xem trước, import. **Sync** để lấy các chỉnh sửa sau này."]],
      ),
    ],
  },
  {
    id: "test-generator",
    cat: CAT.design,
    title: ["AI Test Generator", "AI Test Generator"],
    desc: ["Turn an analysed requirement into reviewed test cases.", "Biến requirement đã phân tích thành test case đã được duyệt."],
    blocks: [
      img("test-generator", ["AI Test Generator — choose techniques and depth, then generate.", "AI Test Generator — chọn kỹ thuật và độ sâu, rồi sinh."],
        ["kinds", ["Scenario kinds (test techniques)", "Loại kịch bản (kỹ thuật test)"]],
        ["depth", ["Depth: Smoke, Standard or Deep", "Độ sâu: Smoke, Standard hoặc Deep"]],
      ),
      steps(
        [["Pick the requirement", "Chọn requirement"], ["Only analysed requirements can be used.", "Chỉ dùng được requirement đã phân tích."]],
        [["Choose scenario kinds", "Chọn loại kịch bản"], ["Positive, Negative, Boundary (BVA), Equivalence (EP), Decision table, State transition, Error guessing, Security. Fewer kinds = shorter list to review.", "Positive, Negative, Boundary (BVA), Equivalence (EP), Decision table, State transition, Error guessing, Security. Ít loại hơn = danh sách ngắn hơn để duyệt."]],
        [["Choose depth", "Chọn độ sâu"], ["Smoke (critical paths, ~5), Standard (every criterion, ~12), Deep (combinations and edges, up to 100). The number is a ceiling.", "Smoke (luồng chính, ~5), Standard (mọi tiêu chí, ~12), Deep (tổ hợp và biên, tối đa 100). Con số chỉ là trần."]],
        [["Add instructions (optional)", "Thêm chỉ dẫn (tuỳ chọn)"], ["Language, data format (“VND with thousand separators”), test accounts, what to skip.", "Ngôn ngữ, định dạng dữ liệu (“VND có dấu phân cách hàng nghìn”), tài khoản test, phần cần bỏ qua."]],
        [["Generate, then review", "Sinh rồi duyệt"], ["Nothing reaches Test Cases until you **Accept** it. Accepted cases are tagged `ai-generated` and linked to the requirement.", "Không case nào vào Test Cases cho tới khi bạn **Accept**. Case được chấp nhận gắn tag `ai-generated` và liên kết với requirement."]],
      ),
      warn(["Read before you accept", "Đọc trước khi chấp nhận"], ["The AI can invent a rule the document does not state. Generation uses AI turns from your plan.", "AI có thể bịa ra quy tắc không có trong tài liệu. Việc sinh test dùng lượt AI của gói."]),
    ],
  },
  {
    id: "test-cases",
    cat: CAT.design,
    title: ["Test cases & suites", "Test case & suite"],
    desc: ["Write, organise, import, export and track every change.", "Viết, sắp xếp, import, export và theo dõi mọi thay đổi."],
    blocks: [
      img("test-cases", ["Test Cases — suites on the left, cases on the right.", "Test Cases — suite bên trái, case bên phải."],
        ["create", ["Create a test case", "Tạo test case"]],
        ["import", ["Import CSV / Excel", "Import CSV / Excel"]],
        ["suites", ["New suite", "Suite mới"]],
        ["generate", ["Generate with AI", "Sinh bằng AI"]],
      ),
      h2("Create a case", "Tạo case"),
      steps(
        [["Create test case", "Create test case"], ["Title, suite, priority, type, preconditions and steps (action · data · expected).", "Tiêu đề, suite, độ ưu tiên, loại, điều kiện tiên quyết và các bước (thao tác · dữ liệu · kết quả mong đợi)."]],
        [["Tag it", "Gắn tag"], ["Tags such as `@regression` help filter and pick cases for a run.", "Tag như `@regression` giúp lọc và chọn case khi tạo run."]],
        [["Reuse steps", "Dùng lại bước"], ["Insert a Shared Step for flows repeated in many cases (sign-in, checkout).", "Chèn Shared Step cho các luồng lặp lại ở nhiều case (đăng nhập, thanh toán)."]],
      ),
      h2("Organise", "Sắp xếp"),
      list(
        ["Suites can be nested. Deleting a suite keeps its cases (they become unassigned).", "Suite lồng nhau được. Xoá suite vẫn giữ case (chúng thành không thuộc suite nào)."],
        ["Switch between **Suites** and **Table** view; Table filters, sorts and bulk-edits.", "Chuyển giữa chế độ **Suites** và **Table**; Table hỗ trợ lọc, sắp xếp và sửa hàng loạt."],
        ["Deleted cases can be restored.", "Case đã xoá có thể khôi phục."],
      ),
      h2("Edit history", "Lịch sử chỉnh sửa"),
      p("Open a case → **History**. Every real change is a version with who and when, and the exact old → new value of each field — including each step that was added, removed or edited.", "Mở một case → **History**. Mỗi thay đổi thật là một phiên bản kèm người sửa, thời điểm và giá trị cũ → mới của từng trường — kể cả từng bước được thêm, xoá hay sửa."),
      img("case-history", ["History shows the old value struck through and the new one after the arrow.", "History hiện giá trị cũ gạch ngang và giá trị mới sau mũi tên."],
        ["tab", ["History tab", "Tab History"]],
        ["diff", ["What changed, old → new", "Thay đổi gì, cũ → mới"]],
      ),
      tip(["Undo a change", "Hoàn tác"], ["**Restore** on an older version brings the case back to it (as a new version, so nothing is lost).", "**Restore** ở phiên bản cũ đưa case về trạng thái đó (tạo thành phiên bản mới, không mất gì)."]),
      h2("Import & export", "Import & export"),
      list(
        ["**Import** CSV or Excel (≤ 1,000 rows). It is all-or-nothing: one invalid row and nothing is imported.", "**Import** CSV hoặc Excel (≤ 1.000 dòng). Hoặc tất cả, hoặc không: một dòng lỗi thì không dòng nào được import."],
        ["**Export** to Excel, CSV or Markdown with steps and expected results.", "**Export** ra Excel, CSV hoặc Markdown kèm các bước và kết quả mong đợi."],
      ),
    ],
  },
  {
    id: "shared-steps-plans",
    cat: CAT.design,
    title: ["Shared steps & test plans", "Shared steps & test plan"],
    desc: ["Reuse common flows and track release readiness.", "Dùng lại các luồng chung và theo dõi độ sẵn sàng phát hành."],
    blocks: [
      h2("Shared steps", "Shared steps"),
      p("A shared step is a reusable block of steps (for example *Sign in as customer*). Edit it once and every case that uses it changes.", "Shared step là khối bước dùng lại được (ví dụ *Đăng nhập bằng tài khoản khách*). Sửa một lần, mọi case dùng nó đều thay đổi."),
      img("shared-steps", ["Shared Steps.", "Shared Steps."], ["create", ["New shared step", "Tạo shared step"]]),
      h2("Test plans", "Test plan"),
      p("A test plan groups the runs of a release and shows its readiness: how much is executed, passed and still open.", "Test plan gom các run của một bản phát hành và cho biết độ sẵn sàng: đã chạy bao nhiêu, pass bao nhiêu, còn mở bao nhiêu."),
      img("test-plans", ["Test Plans.", "Test Plans."], ["create", ["New test plan", "Tạo test plan"]]),
    ],
  },

  // ───────────────────────────── Running tests ─────────────────────────────
  {
    id: "manual-runs",
    cat: CAT.run,
    title: ["Manual test runs", "Chạy test thủ công"],
    desc: ["Execute cases step by step, attach evidence, complete, reopen — every action is logged.", "Thực thi case từng bước, đính kèm bằng chứng, hoàn thành, mở lại — mọi thao tác đều được ghi lại."],
    blocks: [
      img("executions", ["Test Executions — manual and automated runs of the project.", "Test Executions — các run thủ công và tự động của project."],
        ["create", ["Start a manual run", "Tạo run thủ công"]],
        ["ci", ["Connect CI for automated runs", "Kết nối CI cho run tự động"]],
      ),
      h2("Start a run", "Tạo run"),
      steps(
        [["New test run", "New test run"], ["Pick cases, suites or all; an environment; optionally a build and a tester to assign.", "Chọn case, suite hoặc tất cả; môi trường; tuỳ chọn build và người được giao."]],
        [["Snapshot", "Ảnh chụp nội dung"], ["The run copies each case as it is now — editing the case later does not change the run.", "Run sao chép nội dung case tại thời điểm tạo — sửa case sau đó không làm đổi run."]],
      ),
      h2("Execute", "Thực thi"),
      steps(
        [["Mark each step", "Đánh dấu từng bước"], ["Passed, Failed, Blocked, Retest or Skipped. A failed step fails the case; all steps done passes it.", "Passed, Failed, Blocked, Retest hoặc Skipped. Một bước lỗi thì case lỗi; xong hết các bước thì case pass."]],
        [["Add evidence", "Thêm bằng chứng"], ["Write the actual result, attach screenshots or videos (≤ 25 MB each, 20 per test), and comment.", "Ghi kết quả thực tế, đính kèm ảnh hoặc video (≤ 25 MB mỗi file, 20 file mỗi test) và bình luận."]],
        [["Report a bug", "Báo bug"], ["From a failed test, **Report bug** fills in title, steps up to the failure, and copies the evidence.", "Từ test lỗi, **Report bug** điền sẵn tiêu đề, các bước tới chỗ lỗi và sao chép bằng chứng."]],
        [["Complete run", "Complete run"], ["The run becomes read-only: *Failed* if anything failed or is blocked, otherwise *Passed*.", "Run chuyển sang chỉ đọc: *Failed* nếu có test lỗi hoặc bị chặn, ngược lại là *Passed*."]],
      ),
      img("run", ["A run: tests on the left, the selected test on the right.", "Một run: danh sách test bên trái, test đang chọn bên phải."],
        ["activity", ["Activity log", "Nhật ký hoạt động"]],
        ["complete", ["Complete the run", "Hoàn thành run"]],
      ),
      h2("Activity log — who did what", "Nhật ký hoạt động — ai làm gì"),
      p("**Activity** lists every change on the run with who, when and the old → new value: status changes, assignments, actual results, step results, files, comments, edits of the run details, complete and **reopen**.", "**Activity** liệt kê mọi thay đổi trên run kèm ai, khi nào và giá trị cũ → mới: đổi trạng thái, giao việc, kết quả thực tế, kết quả từng bước, file, bình luận, sửa thông tin run, complete và **reopen**."),
      img("run-activity", ["Run activity: reopen and every later change are recorded.", "Run activity: lần reopen và mọi thay đổi sau đó đều được ghi lại."], ["reopen", ["Who reopened the run", "Ai đã mở lại run"]]),
      h2("Reopen, rerun, share", "Mở lại, chạy lại, chia sẻ"),
      list(
        ["**Reopen** a completed run to change results again — it is logged.", "**Reopen** run đã hoàn thành để sửa kết quả — có ghi log."],
        ["**Rerun failed / blocked** copies those tests into a new run.", "**Rerun failed / blocked** sao chép các test đó sang một run mới."],
        ["**Export** a PDF or Excel report, or **Share** a read-only link.", "**Export** báo cáo PDF hoặc Excel, hoặc **Share** link chỉ đọc."],
      ),
      tip(["Keyboard", "Phím tắt"], ["Turn on **Auto-advance** to jump to the next untested test after marking one.", "Bật **Auto-advance** để tự chuyển sang test chưa chạy tiếp theo sau khi đánh dấu."]),
    ],
  },
  {
    id: "ci-reporter",
    cat: CAT.run,
    title: ["Playwright reporter & API tokens", "Playwright reporter & API token"],
    desc: ["Send automated Playwright results to Veriqa from any CI.", "Gửi kết quả Playwright tự động về Veriqa từ bất kỳ CI nào."],
    blocks: [
      steps(
        [["Create an API token", "Tạo API token"], ["Settings → API & integrations → **Create** (admin). Copy it — it is shown only once.", "Settings → API & integrations → **Create** (admin). Sao chép ngay — token chỉ hiện một lần."]],
        [["Install the reporter", "Cài reporter"], ["In your test repository.", "Trong repo chứa test."]],
        [["Add it to playwright.config.ts", "Thêm vào playwright.config.ts"], ["Screenshots and traces are uploaded with each result.", "Ảnh chụp và trace được tải lên cùng kết quả."]],
        [["Give your CI the three secrets", "Cấp cho CI ba biến bí mật"], ["The API address must be reachable from the CI runner.", "Địa chỉ API phải truy cập được từ máy chạy CI."]],
        [["Tag test titles with the case code", "Gắn mã case vào tên test"], ["`@SNC2210` in a title links the result to that case and updates its last result.", "`@SNC2210` trong tên test sẽ liên kết kết quả với case đó và cập nhật kết quả gần nhất."]],
      ),
      img("settings-api", ["Settings → API & integrations.", "Settings → API & integrations."], ["create", ["Create an API token", "Tạo API token"]]),
      code("Terminal", "bash", "npm install -D @veriqa-digiex/playwright-reporter"),
      code("playwright.config.ts", "typescript", `export default defineConfig({
  use: { screenshot: 'on', trace: 'retain-on-failure' },
  reporter: [['list'], ['@veriqa-digiex/playwright-reporter']],
});`),
      code(".env / CI secrets", "dotenv", `VERIQA_API_URL=https://<your Veriqa API>
VERIQA_API_TOKEN=vq_live_...
VERIQA_PROJECT_ID=<project id>`),
      code("checkout.spec.ts", "typescript", "test('applies a shop voucher @SNC2210', async ({ page }) => { /* ... */ });"),
      warn(["Keep the token secret", "Giữ bí mật token"], ["Store it as a CI secret, never in the repository. Revoke it in Settings if it leaks.", "Lưu dưới dạng secret của CI, không bao giờ commit vào repo. Thu hồi trong Settings nếu bị lộ."]),
      h2("Optional: coverage for PR Impact", "Tuỳ chọn: coverage cho PR Impact"),
      p("Attach `veriqa-coverage.json` to a test with the source files it ran, and PR Impact picks tests by the files they really execute.", "Đính kèm `veriqa-coverage.json` vào test với danh sách file nguồn nó chạy qua, PR Impact sẽ chọn test theo file mà test thực sự chạy."),
      code("in a test", "typescript", `await testInfo.attach('veriqa-coverage.json', {
  body: JSON.stringify(['src/payments/fee.ts']),
  contentType: 'application/json',
});`),
    ],
  },
  {
    id: "github-actions",
    cat: CAT.run,
    title: ["GitHub Actions (Team)", "GitHub Actions (Team)"],
    desc: ["Trigger your workflow from Veriqa and see its runs.", "Chạy workflow từ Veriqa và xem các lần chạy."],
    blocks: [
      p("You do not need this to receive results — the reporter is enough. Connect GitHub when you want to start runs from Veriqa, or use Automation Scripts, PR Impact and Self-Healing.", "Bạn không cần bước này để nhận kết quả — reporter là đủ. Hãy kết nối GitHub khi muốn chạy test từ Veriqa, hoặc dùng Automation Scripts, PR Impact và Self-Healing."),
      steps(
        [["Connect the workspace's GitHub", "Kết nối GitHub cho workspace"], ["Settings → Continuous integration: sign in with GitHub or paste a token (admin).", "Settings → Continuous integration: đăng nhập GitHub hoặc dán token (admin)."]],
        [["Pick repository, workflow and branch", "Chọn repo, workflow và nhánh"], ["Veriqa lists them for you.", "Veriqa liệt kê sẵn cho bạn."]],
        [["Add the Veriqa workflow (optional)", "Thêm workflow của Veriqa (tuỳ chọn)"], ["**Set up workflow** opens a pull request with a ready GitHub Actions file. It needs a `workflow_dispatch` input named `spec`.", "**Set up workflow** mở pull request chứa file GitHub Actions có sẵn. Workflow cần input `workflow_dispatch` tên `spec`."]],
        [["Run on GitHub CI", "Run on GitHub CI"], ["From Test Executions, start the workflow and watch the run arrive.", "Từ Test Executions, chạy workflow và xem kết quả đổ về."]],
      ),
      img("settings-ci", ["Settings → Continuous integration.", "Settings → Continuous integration."]),
      note(["Code and tests in different repositories?", "Code và test ở hai repo khác nhau?"], ["The repository here is your tests repository. Add the repositories of your application as *Services* on the PR Impact page; tests still run from the tests repository's default branch.", "Repo ở đây là repo test. Thêm các repo của ứng dụng thành *Services* ở trang PR Impact; test vẫn chạy từ nhánh mặc định của repo test."]),
    ],
  },
  {
    id: "bugs",
    cat: CAT.run,
    title: ["Bugs", "Bug"],
    desc: ["Built-in bug tracking linked to the failing test.", "Theo dõi bug có sẵn, liên kết với test bị lỗi."],
    blocks: [
      img("bugs", ["Bugs of the project.", "Bug của project."], ["create", ["Report a bug", "Báo bug"]]),
      steps(
        [["Report", "Báo"], ["From a failed test, a failure cluster, or **Report bug** here. Steps, expected and actual results are pre-filled.", "Từ test lỗi, từ cụm lỗi, hoặc **Report bug** ở đây. Các bước, kết quả mong đợi và thực tế được điền sẵn."]],
        [["Triage", "Phân loại"], ["Set severity and priority, the developer who fixes it and the QA who verifies it.", "Đặt mức nghiêm trọng, độ ưu tiên, developer sửa và QA kiểm tra lại."]],
        [["Resolve", "Giải quyết"], ["Resolved, closed or rejected with a resolution; reopening clears it.", "Resolved, closed hoặc rejected kèm lý do; mở lại sẽ xoá lý do đó."]],
      ),
      tip(["Evidence is kept", "Bằng chứng được giữ"], ["A bug keeps its own copy of the test's files, so deleting the run does not remove them.", "Bug giữ bản sao riêng các file của test, nên xoá run không làm mất chúng."]),
    ],
  },

  // ───────────────────────────── AI & insights ─────────────────────────────
  {
    id: "failure-analysis",
    cat: CAT.ai,
    title: ["Failure analysis & flaky tests", "Phân tích lỗi & test chập chờn"],
    desc: ["Group failures, let AI classify the cause, quarantine flaky tests.", "Gom nhóm lỗi, để AI phân loại nguyên nhân, cách ly test chập chờn."],
    blocks: [
      img("failure-analysis", ["AI Failure Analysis.", "AI Failure Analysis."], ["tabs", ["Flaky & Quarantine", "Flaky & Quarantine"]]),
      steps(
        [["Failures are grouped by themselves", "Lỗi tự được gom nhóm"], ["When a CI run finishes with failures, Veriqa groups them by root cause: the same or a very similar error thrown in the same place. Only the last attempt of a retried test counts; one that passed on retry is flaky, not a failure.", "Khi run CI kết thúc có lỗi, Veriqa tự gom theo nguyên nhân gốc: cùng lỗi hoặc lỗi rất giống nhau, ném ra ở cùng chỗ. Test chạy lại chỉ tính lượt cuối; test pass khi chạy lại là flaky, không phải lỗi."]],
        [["Ask the AI", "Nhờ AI giải thích"], ["On the run, **Analyze failures** (or **Explain N with AI**) explains up to 5 groups per press. The AI reads the error, the steps, the page snapshot and screenshot, and each test's recent history with branch and commit. An admin can turn on **Automation → Explain new groups with AI** to have this done when CI finishes (one AI turn per group).", "Trên run, **Analyze failures** (hoặc **Explain N with AI**) giải thích tối đa 5 nhóm mỗi lần bấm. AI đọc thông báo lỗi, các bước, snapshot trang và ảnh chụp, cùng lịch sử gần đây của từng test kèm nhánh và commit. Admin có thể bật **Automation → Explain new groups with AI** để việc này tự chạy khi CI xong (mỗi nhóm một lượt AI)."]],
        [["Classify a cluster", "Phân loại một cụm"], ["The AI says: product bug, test script issue, environment, flaky / timing, or test data — with evidence and hypotheses.", "AI cho biết: lỗi sản phẩm, lỗi script test, môi trường, chập chờn / thời gian, hoặc dữ liệu test — kèm bằng chứng và giả thuyết."]],
        [["Confirm or correct", "Xác nhận hoặc sửa"], ["**Yes** confirms; **Reclassify** corrects. Both are recorded as a person's decision.", "**Yes** để xác nhận; **Reclassify** để sửa. Cả hai được ghi là quyết định của người."]],
      ),
      list(
        ["**Regressed**: a group marked Resolved that fails again is reopened, and whoever resolved or owns it is told. An Ignored group stays ignored.", "**Regressed**: nhóm đã Resolved mà lỗi lại thì tự mở lại, người đã xử lý hoặc đang phụ trách được báo. Nhóm đã Ignore thì giữ nguyên."],
        ["**Known issue · BUG-n**: a bug reported from the group is still open, so nobody needs to investigate it again.", "**Known issue · BUG-n**: đã có bug báo từ nhóm này và chưa đóng, khỏi phải điều tra lại."],
        ["**Likely fixed**: its tests passed in 3 runs since it last failed; check and mark it Resolved.", "**Likely fixed**: test của nhóm đã pass 3 run từ lần lỗi cuối; kiểm tra rồi đánh dấu Resolved."],
        ["If you reclassify a group, the AI keeps your class when it analyzes it again.", "Nếu bạn phân loại lại một nhóm, AI giữ nguyên lựa chọn của bạn khi phân tích lại."],
      ),
      warn(["The percentage is not a probability", "Phần trăm không phải xác suất"], ["It is how sure the model says it is. Check the evidence before acting.", "Đó là mức tự tin model tự nói. Hãy xem bằng chứng trước khi hành động."]),
      h2("Flaky tests", "Test chập chờn"),
      p("Flaky scores come from recent pass ↔ fail changes, without AI. Quarantine a flaky test so it stops failing the build while you fix it.", "Điểm flaky tính từ số lần đổi pass ↔ fail gần đây, không dùng AI. Quarantine test chập chờn để nó không làm đỏ build trong lúc sửa."),
    ],
  },
  {
    id: "assistant",
    cat: CAT.ai,
    title: ["AI assistant", "Trợ lý AI"],
    desc: ["Ask questions about your workspace in plain language.", "Hỏi về workspace bằng ngôn ngữ tự nhiên."],
    blocks: [
      img("assistant", ["The assistant answers from live workspace data.", "Trợ lý trả lời dựa trên dữ liệu thật của workspace."]),
      list(
        ["Open it with **Ask AI** or ⌘J. Ask *“Why did the latest run fail?”* or *“Where are our coverage gaps?”*.", "Mở bằng **Ask AI** hoặc ⌘J. Hỏi *“Vì sao run gần nhất lỗi?”* hoặc *“Chỗ nào còn thiếu coverage?”*."],
        ["Rate answers 👍 / 👎 — admins see the ratings in Settings → Workspace.", "Đánh giá câu trả lời 👍 / 👎 — admin xem đánh giá ở Settings → Workspace."],
        ["Each question costs 0.2 AI turns. Members and above can chat.", "Mỗi câu hỏi tốn 0,2 lượt AI. Từ member trở lên mới chat được."],
      ),
      h2("When the AI does not know: a Veriqa expert answers", "Khi AI không biết: chuyên gia Veriqa trả lời"),
      list(
        ["The assistant never guesses: when it cannot find the answer, it says so and asks the Veriqa team for you. You can also click **Not what you need? Ask a Veriqa expert** under any answer.", "Trợ lý không đoán bừa: khi không tìm được câu trả lời, nó nói rõ và chuyển câu hỏi cho đội Veriqa. Bạn cũng có thể bấm **Ask a Veriqa expert** dưới bất kỳ câu trả lời nào."],
        ["A banner shows that an expert has been asked. Their reply appears in the same chat, marked **Veriqa expert**, and you get a notification.", "Một dải thông báo cho biết đã có chuyên gia được hỏi. Câu trả lời hiện ngay trong khung chat, có nhãn **Veriqa expert**, và bạn nhận được thông báo."],
        ["While the expert is in the chat the AI stays quiet, so you talk to a person. When they hand the chat back, the assistant answers again.", "Khi chuyên gia đang trong cuộc trò chuyện, AI im lặng để bạn nói chuyện với người thật. Khi chuyên gia trả lại, trợ lý tiếp tục trả lời."],
      ),
      note(["The assistant learns", "Trợ lý học thêm"], ["An expert can teach the assistant their answer, so the next person who asks gets it straight away — without anything that identifies you.", "Chuyên gia có thể dạy lại câu trả lời cho trợ lý, để người hỏi sau nhận được ngay — không kèm thông tin định danh của bạn."]),
      warn(["Verify before acting", "Kiểm chứng trước khi làm"], ["Answers can be wrong. Follow the links to the runs and cases they mention.", "Câu trả lời có thể sai. Hãy mở các run và case được nhắc tới để kiểm tra."]),
    ],
  },
  {
    id: "analytics",
    cat: CAT.ai,
    title: ["Dashboard & analytics", "Dashboard & phân tích"],
    desc: ["Pass rate, trends, failing and flaky tests, and quality per suite.", "Tỉ lệ pass, xu hướng, test hay lỗi, test chập chờn và chất lượng từng suite."],
    blocks: [
      img("analytics", ["Reports & Analytics of the project chosen in the sidebar.", "Reports & Analytics của project đang chọn ở sidebar."], ["export", ["Export as CSV", "Xuất CSV"]]),
      list(
        ["Pick a window from 1 day to 90 days; every day is shown, days without runs are empty.", "Chọn khoảng từ 1 đến 90 ngày; mọi ngày đều hiện, ngày không có run để trống."],
        ["Compare manual and automated runs, and see test cases, automation and pass rate per suite, weakest first.", "So sánh run thủ công và tự động, xem số test case, tỉ lệ tự động hoá và tỉ lệ pass theo suite, suite yếu nhất đứng đầu."],
        ["The most failing and most flaky tests show where to look first.", "Các test lỗi nhiều nhất và chập chờn nhiều nhất cho biết nên xem chỗ nào trước."],
      ),
    ],
  },

  // ───────────────────────────── Automation ─────────────────────────────
  {
    id: "automation-scripts",
    cat: CAT.auto,
    title: ["Automation Scripts (Team)", "Automation Scripts (Team)"],
    desc: ["Generate Playwright specs from test cases and open a pull request.", "Sinh spec Playwright từ test case và mở pull request."],
    blocks: [
      img("automation", ["Automation Scripts.", "Automation Scripts."], ["generate", ["Generate with AI", "Sinh bằng AI"]]),
      steps(
        [["Generate with AI", "Generate with AI"], ["Pick up to 10 cases. With GitHub connected, the AI follows your config, example specs, page objects and fixtures.", "Chọn tối đa 10 case. Khi đã kết nối GitHub, AI làm theo config, spec mẫu, page object và fixture của bạn."]],
        [["Review the code", "Xem lại code"], ["Read the *check this* notes — they list what the AI assumed. Edit in the built-in editor.", "Đọc ghi chú *check this* — chúng liệt kê những gì AI giả định. Sửa trong trình soạn thảo có sẵn."]],
        [["Approve and open a PR", "Duyệt và mở PR"], ["Veriqa opens a pull request and never merges it. It refuses to overwrite a file changed since generation.", "Veriqa mở pull request và không bao giờ tự merge. Nó từ chối ghi đè file đã đổi sau lúc sinh."]],
        [["Run", "Chạy"], ["Starts your workflow for that spec. When the PR is merged, linked cases become *automated*.", "Chạy workflow cho spec đó. Khi PR được merge, các case liên kết chuyển thành *automated*."]],
      ),
      code("Each test title carries the case code", "typescript", "test('applies a shop voucher @SNC2210', async ({ page }) => { /* ... */ });"),
      warn(["Your code goes to the AI provider", "Code của bạn được gửi cho nhà cung cấp AI"], ["Do not use a free AI tier that trains on your data for a private repository.", "Đừng dùng gói AI miễn phí có huấn luyện trên dữ liệu của bạn cho repo riêng tư."]),
    ],
  },
  {
    id: "pr-impact",
    cat: CAT.auto,
    title: ["PR Impact Analysis (Team)", "PR Impact Analysis (Team)"],
    desc: ["Know which tests a pull request affects and what is missing.", "Biết pull request ảnh hưởng tới test nào và còn thiếu gì."],
    blocks: [
      img("pull-requests", ["Pull requests of the connected repository.", "Pull request của repo đã kết nối."], ["sync", ["Sync pull requests (connect GitHub first)", "Đồng bộ pull request (kết nối GitHub trước)"]]),
      steps(
        [["Sync pull requests", "Đồng bộ pull request"], ["Or set up the GitHub webhook (admin) so new PRs arrive by themselves.", "Hoặc cài webhook GitHub (admin) để PR mới tự về."]],
        [["Analyze", "Analyze"], ["The AI reads the diff, lists the behaviours that changed, the tests that cover each, and **proposes test cases** for what nothing covers. Risk 0–100 with reasons.", "AI đọc diff, liệt kê hành vi thay đổi, các test bao phủ từng hành vi, và **đề xuất test case** cho phần chưa có test. Rủi ro 0–100 kèm lý do."]],
        [["Act", "Hành động"], ["**Add** a proposed test as a draft case, **Run N tests** on CI, **Comment on PR**, or **Mark on GitHub** as a commit status.", "**Add** test đề xuất thành case nháp, **Run N tests** trên CI, **Comment on PR**, hoặc **Mark on GitHub** thành commit status."]],
      ),
      tip(["Drafts and the commit status", "PR nháp và commit status"], ["Auto-analyze skips **draft** pull requests and analyzes them when they are marked ready for review. The `veriqa/impact` check is green and says what is left to review; turn on **Hold the merge until reviewed** (Auto-analyze, admin) to keep it pending instead — it only blocks a merge when branch protection requires the check.", "Auto-analyze bỏ qua pull request **nháp** và phân tích khi chúng được đánh dấu sẵn sàng review. Check `veriqa/impact` luôn xanh và ghi rõ việc còn phải review; bật **Giữ merge cho đến khi review xong** (Auto-analyze, admin) để check ở trạng thái chờ — chỉ chặn merge khi branch protection bắt buộc check này."]),
      tip(["Measured beats guessed", "Đo được tốt hơn đoán"], ["Tests that attach `veriqa-coverage.json` are matched by the files they really run. See *Playwright reporter*.", "Test có đính kèm `veriqa-coverage.json` được khớp theo file chúng thực sự chạy. Xem bài *Playwright reporter*."]),
      h2("Several repositories (microservices, monorepo)", "Nhiều repo (microservice, monorepo)"),
      steps(
        [["Add each repository (admin)", "Thêm từng repo (admin)"], ["**Repositories → Add repository**: a short name and the repository; for a monorepo, one entry per folder. PR Impact then reads the pull requests of every repository listed.", "**Repositories → Add repository**: đặt tên ngắn và chọn repo; với monorepo thì mỗi thư mục một mục. PR Impact sẽ đọc pull request của mọi repo đã khai báo."]],
        [["Declare who depends on whom", "Khai báo repo nào phụ thuộc repo nào"], ["*web* depends on *order*, *order* depends on *payment*… **Suggest from package.json** finds the ones your packages already show.", "*web* phụ thuộc *order*, *order* phụ thuộc *payment*… **Suggest from package.json** tìm các quan hệ mà package đã thể hiện sẵn."]],
        [["Tag the tests", "Gắn tag cho test"], ["Tag a test case `repo:payment` to link it to that repository.", "Gắn tag `repo:payment` cho test case để liên kết với repo đó."]],
      ),
      p("When a pull request changes a repository, its tests and the tests of every repository that depends on it (up to three steps away) are listed as related. When the change touches a contract file (OpenAPI, proto, GraphQL), the tests of the repositories that depend on it directly become likely affected.", "Khi pull request thay đổi một repo, test của repo đó và của mọi repo phụ thuộc vào nó (tối đa ba bước) được liệt kê là liên quan. Khi thay đổi chạm vào file contract (OpenAPI, proto, GraphQL), test của các repo phụ thuộc trực tiếp được coi là có khả năng bị ảnh hưởng."),
      code("veriqa-coverage.json with several repositories", "json", '{ "repos": { "acme/payment-svc": ["src/charge.ts"], "order": ["src/place-order.ts"] } }'),
    ],
  },
  {
    id: "self-healing",
    cat: CAT.auto,
    title: ["Self-Healing locators (Business)", "Self-Healing locator (Business)"],
    desc: ["Fix broken selectors from CI failures with one reviewed pull request.", "Sửa selector hỏng từ lỗi CI bằng một pull request đã duyệt."],
    blocks: [
      img("self-healing", ["Self-Healing.", "Self-Healing."], ["scan", ["Scan recent CI failures", "Quét lỗi CI gần đây"]]),
      steps(
        [["Scan CI failures", "Scan CI failures"], ["Veriqa reads failed CI results from the last 14 days whose error is a missing locator.", "Veriqa đọc kết quả CI lỗi trong 14 ngày gần nhất có lỗi do thiếu locator."]],
        [["Review candidates", "Xem các ứng viên"], ["Each suggestion is one `getBy…` / `locator(…)` call, checked against the page snapshot, with a confidence.", "Mỗi đề xuất là một lời gọi `getBy…` / `locator(…)`, đã đối chiếu với snapshot trang, kèm độ tin cậy."]],
        [["Approve", "Duyệt"], ["Creates a branch, a one-line commit and a pull request — never merged by Veriqa. **Verify** reruns that spec on the PR branch.", "Tạo nhánh, commit một dòng và pull request — Veriqa không tự merge. **Verify** chạy lại spec đó trên nhánh PR."]],
      ),
      list(
        ["**Policy** (admin): off, suggest only, or auto-apply above a confidence.", "**Policy** (admin): tắt, chỉ gợi ý, hoặc tự áp dụng khi vượt ngưỡng tin cậy."],
        ["Turn on auto-scan to scan whenever a CI run fails.", "Bật auto-scan để tự quét mỗi khi có run CI lỗi."],
      ),
    ],
  },
  {
    id: "visual-regression",
    cat: CAT.auto,
    title: ["Visual Regression (Business)", "Visual Regression (Business)"],
    desc: ["Compare screenshots with an approved baseline — from CI or from your website.", "So sánh ảnh chụp với baseline đã duyệt — từ CI hoặc từ website của bạn."],
    blocks: [
      img("visual-regression", ["Visual Regression: review queue and monitored website.", "Visual Regression: hàng chờ duyệt và website theo dõi."], ["explain", ["Let the AI label the changes", "Để AI gắn nhãn thay đổi"]], ["approve", ["Decide", "Quyết định"]], ["site", ["Monitored website", "Website theo dõi"]]),
      h2("From your Playwright tests", "Từ test Playwright"),
      code("in a test", "typescript", "await testInfo.attach('checkout.visual.png', { body: await page.screenshot(), contentType: 'image/png' });"),
      p("Any attachment named `<name>.visual.png` is compared with the approved baseline for the same name, browser and width.", "Mọi file đính kèm tên `<name>.visual.png` được so với baseline đã duyệt cùng tên, trình duyệt và độ rộng."),
      h2("Review what changed", "Duyệt thay đổi"),
      steps(
        [["Open **To review**", "Mở **To review**"], ["New screenshots, and ones that differ from their baseline, wait here, grouped by run.", "Ảnh mới và ảnh khác baseline chờ ở đây, gom theo lần chạy."]],
        [["Compare", "So sánh"], ["**Side by side**, **Overlay** (drag the slider) or **Diff**: red is content that changed, amber is content that only moved, with how many pixels.", "**Side by side**, **Overlay** (kéo thanh trượt) hoặc **Diff**: đỏ là nội dung đã đổi, vàng là nội dung chỉ bị dịch chỗ, kèm số pixel."]],
        [["Explain with AI (optional)", "Explain with AI (tuỳ chọn)"], ["Every changed area gets a label — **Bug**, **Intentional** or **Noise** — and a reason. Point at a row to see its area on the screenshot.", "Mỗi vùng thay đổi được gắn nhãn **Bug**, **Intentional** (có chủ đích) hoặc **Noise** (nhiễu) kèm lý do. Rê chuột vào một dòng để thấy vùng đó trên ảnh."]],
        [["Decide", "Quyết định"], ["**Approve** makes the screenshot the new baseline. **Reject** keeps the old one. **Report bug** creates a bug with the screenshots attached and rejects the screenshot for you. **Ignore an area** hides dates, ads and other content that always changes.", "**Approve** lấy ảnh này làm baseline mới. **Reject** giữ baseline cũ. **Report bug** tạo bug kèm sẵn ảnh chụp và tự chuyển ảnh sang Rejected. **Ignore an area** bỏ qua ngày giờ, quảng cáo và nội dung luôn thay đổi."]],
      ),
      h2("Monitor your website", "Theo dõi website"),
      steps(
        [["Add pages", "Thêm trang"], ["Monitored website → add the URLs to watch.", "Monitored website → thêm URL cần theo dõi."]],
        [["Save a test account (admin)", "Lưu tài khoản test (admin)"], ["Veriqa signs in before capturing; the password is stored encrypted.", "Veriqa đăng nhập trước khi chụp; mật khẩu được lưu mã hoá."]],
        [["Check now or schedule", "Kiểm tra ngay hoặc đặt lịch"], ["Hourly, daily or weekly.", "Hằng giờ, hằng ngày hoặc hằng tuần."]],
        [["Review", "Duyệt"], ["Changes appear in the same review list, under **Website check**.", "Thay đổi hiện trong cùng danh sách duyệt, dưới tên **Website check**."]],
      ),
    ],
  },
  {
    id: "ai-explorer",
    cat: CAT.auto,
    title: ["AI Explorer (Business)", "AI Explorer (Business)"],
    desc: ["Let an AI agent walk your staging site and report what breaks.", "Để AI agent tự đi qua site staging và báo những gì hỏng."],
    blocks: [
      img("ai-explorer", ["AI Explorer.", "AI Explorer."], ["start", ["Start exploring", "Bắt đầu khám phá"]]),
      steps(
        [["New exploration", "New exploration"], ["Give the start URL, an optional test account, a goal, and limits (steps, minutes).", "Nhập URL bắt đầu, tài khoản test (tuỳ chọn), mục tiêu và giới hạn (số bước, số phút)."]],
        [["Watch it", "Theo dõi"], ["Each step shows a screenshot and what the AI did. **Stop** at any time.", "Mỗi bước có ảnh chụp và việc AI đã làm. Bấm **Stop** bất cứ lúc nào."]],
        [["Use the findings", "Dùng kết quả"], ["Turn a finding into a bug, or a walked flow into a draft test case, in one click.", "Biến một phát hiện thành bug, hoặc luồng đã đi thành test case nháp, chỉ bằng một cú bấm."]],
      ),
      warn(["Guardrails", "Rào chắn an toàn"], ["The explorer stays on the same site, never clicks unnamed controls or words like *delete*, answers DELETE requests with 403 and dismisses confirm dialogs. Still, point it at staging, not production.", "Explorer chỉ ở trong cùng site, không bấm nút không tên hay chữ như *delete*, trả 403 cho request DELETE và đóng hộp xác nhận. Dù vậy, hãy cho nó chạy trên staging, không phải production."]),
      note(["Cost", "Chi phí"], ["One exploration counts as 10 AI turns.", "Mỗi lần khám phá tính 10 lượt AI."]),
    ],
  },

  // ───────────────────────────── Integrations ─────────────────────────────
  {
    id: "slack-jira",
    cat: CAT.integ,
    title: ["Slack, Jira & Linear (Team)", "Slack, Jira & Linear (Team)"],
    desc: ["Get alerts in Slack, push bugs to your tracker and import bugs from Jira.", "Nhận cảnh báo trên Slack, đẩy bug sang công cụ theo dõi và import bug từ Jira."],
    blocks: [
      h2("Slack", "Slack"),
      steps(
        [["Create an Incoming Webhook", "Tạo Incoming Webhook"], ["In Slack, add the Incoming Webhooks app to a channel and copy the `hooks.slack.com` URL.", "Trong Slack, thêm app Incoming Webhooks vào một kênh và sao chép URL `hooks.slack.com`."]],
        [["Paste it in Veriqa", "Dán vào Veriqa"], ["Settings → API & integrations → Slack (admin) → **Send test**.", "Settings → API & integrations → Slack (admin) → **Send test**."]],
      ),
      p("A failed run (manual or CI) posts a message. Slack errors never fail the run.", "Mỗi run lỗi (thủ công hoặc CI) sẽ gửi tin nhắn. Lỗi Slack không làm run bị lỗi."),
      h2("Jira & Linear", "Jira & Linear"),
      p("Settings → Jira & Linear (admin): connect a project so bugs can be sent to your tracker with a link back to Veriqa.", "Settings → Jira & Linear (admin): kết nối một project để gửi bug sang công cụ theo dõi kèm link về Veriqa."),
      list(
        ["**Jira Site URL**: use only your site origin, e.g. `https://company.atlassian.net` (without `/jira/...`).", "**Jira Site URL**: chỉ nhập domain gốc, vd `https://company.atlassian.net` (không kèm `/jira/...`)."],
        ["**Project Key**: the prefix in issue keys or project URL, e.g. `KAN` in `KAN-12` or `/projects/KAN/`.", "**Project Key**: phần tiền tố trong mã issue hoặc URL dự án, vd `KAN` trong `KAN-12` hoặc `/projects/KAN/`."],
        ["**Atlassian Email & API Token**: create an API token in your Atlassian account (**Security → Create and manage API tokens**).", "**Atlassian Email & API Token**: tạo API token trong tài khoản Atlassian (**Security → Create and manage API tokens**)."],
      ),
      warn(
        ["Jira requires the Bug issue type", "Jira cần có Issue Type tên Bug"],
        [
          "Veriqa pushes bugs to Jira using issue type `Bug`. Some Jira projects (especially new Kanban/List templates) only include `Task`, `Epic`, or `Subtask` by default. Before pushing, open **Project settings → Work types (or Issue types) → Add** and make sure an issue type named exactly `Bug` is added — otherwise Jira returns `Specify a valid issue type`.",
          "Veriqa đẩy bug sang Jira với issue type là `Bug`. Một số project Jira (nhất là template Kanban/List mới tạo) mặc định chỉ có `Task`, `Epic`, `Subtask`. Trước khi push, hãy vào **Project settings → Work types (hoặc Issue types) → Add** và thêm issue type tên đúng là `Bug` — nếu thiếu, Jira sẽ báo lỗi `Specify a valid issue type`.",
        ],
      ),
      h2("Import bugs from Jira", "Import bug từ Jira"),
      steps(
        [["Open the list", "Mở danh sách"], ["Bugs → **Import from Jira** lists the issues of the connected Jira project: bugs that are not done by default; filter by status or type, or search words or a key.", "Bugs → **Import from Jira** liệt kê issue của project Jira đã kết nối: mặc định là bug chưa xong; lọc theo trạng thái, loại, hoặc tìm theo từ khoá hay mã issue."]],
        [["Pick and import", "Chọn và import"], ["Tick the issues and press **Import**. Each becomes a bug with its comments (shown with the Jira writer's name) and files (images, videos, PDF, text, logs, ZIP; up to 25 MB, 20 per bug).", "Tick các issue rồi bấm **Import**. Mỗi issue thành một bug kèm bình luận (hiện tên người viết bên Jira) và file đính kèm (ảnh, video, PDF, text, log, ZIP; tối đa 25 MB, 20 file mỗi bug)."]],
        [["Keep it current", "Cập nhật"], ["On the bug, **Sync from Jira** pulls the latest title, description, status and priority, and only the comments and files not copied yet. Importing the same issue again does the same — never a second bug.", "Trên bug, **Sync from Jira** kéo tiêu đề, mô tả, trạng thái, độ ưu tiên mới nhất, cùng các bình luận và file chưa có. Import lại cùng issue cũng vậy — không bao giờ tạo bug thứ hai."]],
      ),
      list(
        ["**Status**: To do → Open, In progress → In progress, Done → Closed (fixed); *Won't do*, *Duplicate*, *Cannot reproduce* → Rejected.", "**Trạng thái**: To do → Open, In progress → In progress, Done → Closed (fixed); *Won't do*, *Duplicate*, *Cannot reproduce* → Rejected."],
        ["**Priority**: Highest → Critical, High → High, Medium → Medium, Low/Lowest → Low. Severity starts from the priority.", "**Độ ưu tiên**: Highest → Critical, High → High, Medium → Medium, Low/Lowest → Low. Mức nghiêm trọng lấy theo độ ưu tiên."],
        ["**Assignee**: matched by email with a workspace member; Jira often hides emails, then the bug stays unassigned.", "**Người được giao**: khớp theo email với thành viên workspace; Jira hay ẩn email, khi đó bug để trống người giao."],
        ["**Description**: headings *Steps to reproduce*, *Expected* and *Actual* fill those fields of the bug.", "**Mô tả**: các tiêu đề *Steps to reproduce*, *Expected*, *Actual* được tách vào đúng trường của bug."],
      ),
    ],
  },
  {
    id: "mcp",
    cat: CAT.integ,
    title: ["MCP Server for AI agents (Team)", "MCP Server cho AI agent (Team)"],
    desc: ["Let Claude, Cursor and other MCP clients read and act on your tests.", "Cho Claude, Cursor và các MCP client khác đọc và thao tác trên test của bạn."],
    blocks: [
      img("settings-mcp", ["Settings → MCP Server.", "Settings → MCP Server."], ["toggle", ["Turn the server on", "Bật server"]]),
      steps(
        [["Turn it on (admin)", "Bật lên (admin)"], ["Choose the highest permission: read, run (also calls AI and CI) or write. Switch off whole tools, or open a tool and switch off single commands (for example `tests.delete`).", "Chọn quyền cao nhất: read, run (gọi được AI và CI) hoặc write. Tắt cả tool, hoặc mở tool ra và tắt từng lệnh (ví dụ `tests.delete`)."]],
        [["Create a token", "Tạo token"], ["Settings → API & integrations, with an `mcp:read`, `mcp:run` or `mcp:write` scope. Claude (web & desktop) needs no token: add a custom connector with the server URL and approve the sign-in.", "Settings → API & integrations, với scope `mcp:read`, `mcp:run` hoặc `mcp:write`. Claude (web & desktop) không cần token: thêm custom connector với URL máy chủ rồi đồng ý đăng nhập."]],
        [["Add Veriqa to your client", "Thêm Veriqa vào client"], ["Copy the config snippet shown on the page into your MCP client.", "Sao chép đoạn cấu hình trên trang vào MCP client của bạn."]],
      ),
      list(
        ["One tool per kind of data — `projects`, `suites`, `tests`, `tags`, `runs`, `results`, `requirements`, `bugs`, `failures`, `scripts`, `healing`, `visual`, `pull_requests`, `explorations` — each with commands such as `list`, `get`, `create`, `update`, `delete`.", "Mỗi loại dữ liệu là một tool — `projects`, `suites`, `tests`, `tags`, `runs`, `results`, `requirements`, `bugs`, `failures`, `scripts`, `healing`, `visual`, `pull_requests`, `explorations` — mỗi tool có các lệnh như `list`, `get`, `create`, `update`, `delete`."],
        ["The assistant names things the way you do: project key `PAY`, test `PAY-12`, run `12`, bug `BUG-4`, suite by name, people by email.", "Trợ lý gọi tên giống bạn: key dự án `PAY`, test `PAY-12`, run `12`, bug `BUG-4`, suite theo tên, người theo email."],
        ["It can run a manual test run end to end: create the run, mark each test or step, comment, complete.", "Trợ lý chạy được trọn một run thủ công: tạo run, đánh kết quả từng test hoặc từng bước, bình luận, hoàn tất."],
        ["Lists take `count: true` with `group_by` for totals, e.g. open bugs per severity.", "Các lệnh list nhận `count: true` và `group_by` để đếm, ví dụ số bug đang mở theo mức độ."],
      ),
      note(["Effective permission", "Quyền thực tế"], ["The lowest of: the workspace setting, the token scope, and the token creator's current role. Every call is logged under *Activity*.", "Là mức thấp nhất trong: cấu hình workspace, scope của token và vai trò hiện tại của người tạo token. Mọi lệnh gọi được ghi ở *Activity*."]),
    ],
  },
  {
    id: "notifications",
    cat: CAT.integ,
    title: ["Notifications", "Thông báo"],
    desc: ["Choose what you are told about, in the app or by email.", "Chọn điều bạn muốn được báo, trong app hoặc qua email."],
    blocks: [
      img("settings-notifications", ["Settings → Notifications.", "Settings → Notifications."]),
      list(
        ["You are notified of failed runs, tests or bugs assigned to you, comments, resolved bugs, finished AI jobs and role changes.", "Bạn được báo khi run lỗi, có test hoặc bug được giao, có bình luận, bug được giải quyết, tác vụ AI xong và khi đổi vai trò."],
        ["Email is off by default — turn it on per event.", "Email tắt mặc định — bật theo từng loại sự kiện."],
        ["A red number in the sidebar is how many items of that section are still waiting, in the selected project. Point at it to see what it counts; it goes down as you handle them.", "Số màu đỏ ở sidebar là số mục còn chờ xử lý của phần đó, trong project đang chọn. Rê chuột vào để xem số đó đếm gì; xử lý xong thì số giảm."],
        ["Messages from the Veriqa team (planned maintenance, news) appear in a bar at the top of the app. Close one with × — it does not come back on that device.", "Thông báo từ đội Veriqa (lịch bảo trì, tin mới) hiện trong một dải ở đầu ứng dụng. Bấm × để đóng — thông báo đó không hiện lại trên thiết bị này."],
      ),
    ],
  },
];

function build(lang: Lang): PortalDocArticle[] {
  const i = lang === "en" ? 0 : 1;
  return SRC.map((a) => ({
    id: a.id,
    cat: a.cat[i],
    title: a.title[i],
    desc: a.desc[i],
    blocks: a.blocks.map((b): PortalDocBlock => {
      switch (b.type) {
        case "h2":
        case "h3":
        case "p":
          return { type: b.type, text: b.text[i] };
        case "callout":
          return { type: "callout", tone: b.tone, title: b.title[i], text: b.text[i] };
        case "list":
          return { type: "list", items: b.items.map((x) => x[i]) };
        case "steps":
          return { type: "steps", items: b.items.map(([title, text]) => ({ title: title[i], text: text[i] })) };
        case "image":
          return { type: "image", shot: b.shot, caption: b.caption?.[i], marks: b.marks?.map(([box, label]) => ({ box, label: label[i] })) };
        default:
          return b;
      }
    }),
  }));
}

export const PORTAL_ARTICLES: Record<Lang, PortalDocArticle[]> = { en: build("en"), vi: build("vi") };

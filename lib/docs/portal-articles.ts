/**
 * The public Documentation (/docs). Every text is written once as [English, Vietnamese] so both languages keep the
 * same structure and screenshots. Screenshots live in public/docs and their highlight boxes in lib/docs/shots.ts —
 * regenerate both with scripts/docs-screenshots.mjs when a screen changes. Inline **bold** and `code` are rendered.
 */
import { CAT, code, h2, img, list, note, p, steps, table, tip, warn, type Lang, type PortalDocArticle, type PortalDocBlock, type SrcArticle } from "./blocks";
import { ALL_FEATURES, ENVIRONMENTS, FLAKY_TESTS, IMPORT_EXPORT, JUNIT_IMPORT, PERSONAL, REPORTS, SCHEDULES } from "./portal-articles-more";

export type { DocFeature, PortalDocArticle, PortalDocBlock } from "./blocks";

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
      h2("Where to go next", "Đọc gì tiếp theo"),
      table(
        [["You want to…", "Bạn muốn…"], ["Read", "Đọc bài"]],
        [["See everything the platform does", "Xem nền tảng làm được những gì"], ["*Everything Veriqa can do*", "*Tất cả tính năng của Veriqa*"]],
        [["Bring your existing test cases", "Đưa test case đang có sang"], ["*Import & export test cases*", "*Import & export test case*"]],
        [["See Playwright results next to manual ones", "Xem kết quả Playwright cạnh kết quả chạy tay"], ["*Playwright reporter & API tokens*", "*Playwright reporter & API token*"]],
        [["Understand a red CI run quickly", "Hiểu nhanh một lần CI đỏ"], ["*Failure analysis*, *Flaky tests & quarantine*", "*Phân tích lỗi*, *Test chập chờn & cách ly*"]],
        [["Decide whether a release can go out", "Quyết định có phát hành được không"], ["*Shared steps & test plans*", "*Shared steps & test plan*"]],
      ),
    ],
  },
  ALL_FEATURES,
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
      h2("One workspace or several?", "Một hay nhiều workspace?"),
      p("Members, plan and integrations are per workspace. Use one workspace for a company and a project per product. Use separate workspaces only when people must not see each other at all — an agency with several clients, for example.", "Thành viên, gói và tích hợp tính theo workspace. Hãy dùng một workspace cho cả công ty và mỗi sản phẩm một project. Chỉ tách workspace khi các bên tuyệt đối không được thấy nhau — ví dụ agency có nhiều khách hàng."),
      list(
        ["Switch workspace from the menu at the top of the sidebar or on the Projects page.", "Đổi workspace từ menu đầu thanh bên hoặc ở trang Projects."],
        ["Settings → Workspace holds the name, logo, members and open invitations. An invitation is valid for 7 days; inviting again sends a new link.", "Settings → Workspace chứa tên, logo, thành viên và lời mời đang chờ. Lời mời có hiệu lực 7 ngày; mời lại sẽ gửi link mới."],
        ["Anyone except the owner can leave a workspace. Only the owner can delete it, and that removes every project in it for good.", "Ai cũng rời workspace được, trừ owner. Chỉ owner xoá được workspace, và mọi project trong đó mất vĩnh viễn."],
      ),
      h2("Projects", "Project"),
      list(
        ["**Create, edit, archive, restore** — admin and owner. **Delete permanently** — the same, after typing the project key.", "**Tạo, sửa, lưu trữ, khôi phục** — admin và owner. **Xoá vĩnh viễn** — cũng vậy, sau khi gõ mã project."],
        ["Archiving hides a project from the active list and keeps all its data; switch the list to **Archived** to bring it back.", "Lưu trữ ẩn project khỏi danh sách và giữ nguyên dữ liệu; chuyển danh sách sang **Archived** để khôi phục."],
        ["Give a project an image so people recognise it at a glance.", "Đặt ảnh cho project để mọi người nhận ra ngay."],
        ["Star a project to keep it first in your list (personal).", "Gắn sao để project luôn đứng đầu danh sách (riêng của bạn)."],
        ["The project chosen in the sidebar decides what every page shows; it is remembered per workspace.", "Project chọn ở thanh bên quyết định mọi trang hiển thị gì; lựa chọn được nhớ theo từng workspace."],
      ),
      h2("Project settings", "Cấu hình project"),
      list(
        ["**Environments** and **Custom statuses** — see *Environments & custom statuses*.", "**Environments** và **Custom statuses** — xem bài *Môi trường & trạng thái tuỳ chỉnh*."],
        ["**Jira & Linear** (Team) — where bugs of this project are sent. See *Slack, Jira & Linear*.", "**Jira & Linear** (Team) — nơi gửi bug của project này. Xem bài *Slack, Jira & Linear*."],
        ["**Continuous integration** (Team) — connect GitHub Actions. See *GitHub Actions*.", "**Continuous integration** (Team) — kết nối GitHub Actions. Xem bài *GitHub Actions*."],
      ),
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
      table(
        [["Action", "Hành động"], ["Viewer", "Viewer"], ["Member", "Member"], ["Admin", "Admin"], ["Owner", "Owner"]],
        [["Read everything, download reports", "Xem mọi thứ, tải báo cáo"], ["✓", "✓"], ["✓", "✓"], ["✓", "✓"], ["✓", "✓"]],
        [["Write cases, run tests, report bugs", "Viết case, chạy test, báo bug"], ["—", "—"], ["✓", "✓"], ["✓", "✓"], ["✓", "✓"]],
        [["Use AI (generation, analysis, assistant)", "Dùng AI (sinh test, phân tích, trợ lý)"], ["—", "—"], ["✓", "✓"], ["✓", "✓"], ["✓", "✓"]],
        [["Create, archive and delete projects", "Tạo, lưu trữ, xoá project"], ["—", "—"], ["—", "—"], ["✓", "✓"], ["✓", "✓"]],
        [["Invite people, change roles", "Mời người, đổi vai trò"], ["—", "—"], ["—", "—"], ["✓", "✓"], ["✓", "✓"]],
        [["Integrations, API tokens, CI, billing", "Tích hợp, API token, CI, thanh toán"], ["—", "—"], ["—", "—"], ["✓", "✓"], ["✓", "✓"]],
        [["Make someone an admin, delete the workspace", "Phong admin, xoá workspace"], ["—", "—"], ["—", "—"], ["—", "—"], ["✓", "✓"]],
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
        ["**Team** — 10 projects, 5,000 cases, unlimited editors, 500 AI turns, 20 GB; GitHub, Slack, Notion, MCP, scheduled runs and the test report, Automation Scripts, PR Impact.", "**Team** — 10 project, 5.000 case, không giới hạn editor, 500 lượt AI, 20 GB; GitHub, Slack, Notion, MCP, hẹn giờ chạy test và báo cáo, Automation Scripts, PR Impact."],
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
      h2("What an AI turn is", "Một lượt AI là gì"),
      table(
        [["Action", "Thao tác"], ["AI turns", "Lượt AI"]],
        [["Analyse a requirement, generate test cases, write a script", "Phân tích requirement, sinh test case, viết script"], ["1 each", "1 mỗi lần"]],
        [["Explain a failure group, find the cause of a flaky test", "Giải thích một nhóm lỗi, tìm nguyên nhân test chập chờn"], ["1 each", "1 mỗi lần"]],
        [["Analyse a pull request, suggest a locator, explain visual changes", "Phân tích pull request, gợi ý locator, giải thích thay đổi giao diện"], ["1 each", "1 mỗi lần"]],
        [["Ask the assistant", "Hỏi trợ lý"], ["0.2", "0,2"]],
        [["One AI Explorer run", "Một lần chạy AI Explorer"], ["10", "10"]],
      ),
      p("Turns are shared by the whole workspace and start again each month. Admins are told at 80 % and when they are used up; everything that does not need AI keeps working.", "Lượt AI dùng chung cho cả workspace và tính lại mỗi tháng. Admin được báo khi dùng tới 80 % và khi hết lượt; những phần không cần AI vẫn hoạt động bình thường."),
    ],
  },
  {
    id: "account-security",
    cat: CAT.start,
    title: ["Account & security", "Tài khoản & bảo mật"],
    desc: ["Sign-in, sessions, password and your data.", "Đăng nhập, phiên, mật khẩu và dữ liệu của bạn."],
    blocks: [
      h2("Signing in", "Đăng nhập"),
      p("Use your email and password, or **Google** / **Microsoft**. The first time, a new email is confirmed with a 6-digit code that is valid for 10 minutes. If you sign in with Google or Microsoft and already have an account with the same verified email, both lead to the same account.", "Dùng email và mật khẩu, hoặc **Google** / **Microsoft**. Lần đầu, email mới được xác nhận bằng mã 6 số có hiệu lực 10 phút. Nếu bạn đăng nhập bằng Google hoặc Microsoft và đã có tài khoản cùng email đã xác minh, cả hai cách đều vào cùng một tài khoản."),
      list(
        ["**One session per account** — signing in on another device signs the previous one out.", "**Mỗi tài khoản một phiên** — đăng nhập ở máy khác sẽ đăng xuất máy trước."],
        ["**Keep me signed in** keeps you in for 30 days; otherwise 1 day.", "**Keep me signed in** giữ đăng nhập 30 ngày; nếu không là 1 ngày."],
        ["Changing your password signs out every other device.", "Đổi mật khẩu sẽ đăng xuất mọi thiết bị khác."],
        ["Forgot it? **Forgot password** on the sign-in page emails a link that works once, for 30 minutes.", "Quên mật khẩu? **Forgot password** ở trang đăng nhập gửi một link dùng một lần, có hiệu lực 30 phút."],
        ["A password needs 8 characters or more, mixing at least two of: upper and lower case, numbers, symbols.", "Mật khẩu cần từ 8 ký tự, gồm ít nhất hai trong ba loại: chữ hoa và thường, số, ký hiệu."],
        ["Want a copy of your personal data, or your account deleted? Send a request from the **Contact** page (topic *Privacy & data*); we answer within 30 days.", "Muốn nhận bản sao dữ liệu cá nhân hoặc xoá tài khoản? Gửi yêu cầu ở trang **Liên hệ** (chủ đề *Quyền riêng tư*); chúng tôi xử lý trong vòng 30 ngày."],
      ),
      h2("How your data is protected", "Dữ liệu của bạn được bảo vệ thế nào"),
      list(
        ["Keys you save (GitHub, Notion, Slack, Jira, test accounts) are encrypted and never shown again in full.", "Các khoá bạn lưu (GitHub, Notion, Slack, Jira, tài khoản test) được mã hoá và không bao giờ hiện lại đầy đủ."],
        ["Screenshots and files are private: every download checks that you belong to the workspace.", "Ảnh chụp và file là riêng tư: mỗi lần tải đều kiểm tra bạn có thuộc workspace không."],
        ["People outside a workspace cannot tell that it exists.", "Người ngoài workspace không thể biết workspace đó có tồn tại."],
        ["What each AI feature sends to the AI provider is described in its guide. Values that look like passwords in your repository files are masked first.", "Mỗi tính năng AI gửi gì cho nhà cung cấp AI được ghi trong bài hướng dẫn của nó. Giá trị giống mật khẩu trong file repo được che trước khi gửi."],
      ),
      note(["How sign-in is protected", "Đăng nhập được bảo vệ thế nào"], ["Your session is a signed token in an httpOnly cookie that scripts cannot read; the server also checks it is still active on every request, so sign-out takes effect at once.", "Phiên của bạn là token có chữ ký trong cookie httpOnly mà script không đọc được; server còn kiểm tra phiên còn hiệu lực ở mỗi request, nên đăng xuất có hiệu lực ngay."]),
    ],
  },

  PERSONAL,

  // ───────────────────────────── Test design ─────────────────────────────
  {
    id: "requirements",
    cat: CAT.design,
    title: ["Requirements & AI analysis", "Requirement & phân tích AI"],
    desc: ["Upload specs or import from Notion; get acceptance criteria, risks and traceability.", "Tải spec lên hoặc import từ Notion; nhận tiêu chí nghiệm thu, rủi ro và truy vết."],
    blocks: [
      img("requirements", ["Requirements — every document of the project with its coverage.", "Requirements — mọi tài liệu của project kèm độ bao phủ."],
        ["upload", ["Upload a document", "Tải tài liệu lên"]],
        ["notion", ["Import a Notion page", "Import trang Notion"]],
      ),
      h2("Upload and analyse", "Tải lên và phân tích"),
      steps(
        [["Upload document", "Upload document"], ["PDF, DOCX, TXT or Markdown, up to 20 MB. Scanned PDFs (images only) cannot be read.", "PDF, DOCX, TXT hoặc Markdown, tối đa 20 MB. PDF scan (chỉ có ảnh) không đọc được."]],
        [["Analyse", "Phân tích"], ["The AI extracts acceptance criteria, edge cases and risks. It takes about 10 seconds.", "AI trích ra tiêu chí nghiệm thu, trường hợp biên và rủi ro. Mất khoảng 10 giây."]],
        [["Review the criteria", "Xem lại tiêu chí"], ["Add a criterion yourself or link existing test cases to it — the coverage column fills in.", "Tự thêm tiêu chí hoặc liên kết test case có sẵn — cột coverage sẽ được cập nhật."]],
      ),
      h2("What you get", "Bạn nhận được gì"),
      table(
        [["Part", "Phần"], ["What it is for", "Dùng để"]],
        [["**Acceptance criteria**", "**Tiêu chí nghiệm thu**"], ["One checkable rule each. Tests link to them, so you know exactly which rule has no test.", "Mỗi tiêu chí là một quy tắc kiểm tra được. Test liên kết vào đó, nên bạn biết chính xác quy tắc nào chưa có test."]],
        [["**Risks**", "**Rủi ro**"], ["Gaps and contradictions the AI noticed. Turn one into a criterion with a click.", "Chỗ thiếu và mâu thuẫn AI phát hiện. Biến thành tiêu chí chỉ bằng một cú bấm."]],
        [["**Traceability**", "**Truy vết**"], ["Each criterion with its tests and their latest result; export it as CSV for an audit.", "Từng tiêu chí cùng test và kết quả mới nhất; xuất CSV để kiểm toán."]],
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
      p("**Sync** never overwrites blindly: it shows the old and new text side by side and proposes criteria only for what changed. Existing criteria and their linked tests stay. Veriqa only reads Notion — it never changes your pages.", "**Sync** không ghi đè mù quáng: nó hiện nội dung cũ và mới cạnh nhau, và chỉ đề xuất tiêu chí cho phần đã đổi. Tiêu chí cũ và test đã liên kết được giữ. Veriqa chỉ đọc Notion — không bao giờ sửa trang của bạn."),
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
      h2("Which technique for what", "Chọn kỹ thuật nào"),
      table(
        [["Kind", "Loại"], ["Finds", "Tìm ra"], ["Example", "Ví dụ"]],
        [["Positive", "Positive"], ["The main path works", "Luồng chính chạy đúng"], ["Pay with a valid card", "Thanh toán bằng thẻ hợp lệ"]],
        [["Negative", "Negative"], ["Wrong input is refused with a clear message", "Dữ liệu sai bị từ chối, thông báo rõ"], ["Expired card", "Thẻ hết hạn"]],
        [["Boundary (BVA)", "Boundary (BVA)"], ["Mistakes at the edge of a limit", "Lỗi ở sát giới hạn"], ["9,999,999 / 10,000,000 / 10,000,001 ₫", "9.999.999 / 10.000.000 / 10.000.001 ₫"]],
        [["Equivalence (EP)", "Equivalence (EP)"], ["One test per group of similar values", "Mỗi nhóm giá trị giống nhau một test"], ["Gold, silver, no membership", "Hạng vàng, bạc, chưa là hội viên"]],
        [["Decision table", "Decision table"], ["Rules that combine", "Quy tắc kết hợp với nhau"], ["Voucher × member × minimum order", "Voucher × hội viên × đơn tối thiểu"]],
        [["State transition", "State transition"], ["Moves between states that must not happen", "Chuyển trạng thái không được phép"], ["Cancel an order already shipped", "Huỷ đơn đã giao"]],
        [["Error guessing", "Error guessing"], ["What experience says goes wrong", "Lỗi hay gặp theo kinh nghiệm"], ["Double click on Pay", "Bấm Thanh toán hai lần"]],
        [["Security", "Security"], ["Access and input that should be blocked", "Truy cập và dữ liệu phải bị chặn"], ["Open somebody else's order by its ID", "Mở đơn của người khác bằng ID"]],
      ),
      h2("Review quickly", "Duyệt nhanh"),
      list(
        ["Open a case to read its steps before deciding; accept or reject one, or select several.", "Mở case để đọc các bước trước khi quyết định; chấp nhận hoặc từ chối từng case, hoặc chọn nhiều case."],
        ["A rejected case can be brought back while the generation is still open.", "Case đã từ chối vẫn khôi phục được khi lần sinh còn mở."],
        ["The number in the sidebar is how many generated cases still wait for a decision.", "Con số ở thanh bên là số case AI sinh còn chờ quyết định."],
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
        ["**Suites** shows the whole project as one tree. Click a folder or suite to open it, and a test to read it beside the tree.", "**Suites** hiện cả dự án thành một cây. Bấm vào folder hoặc suite để mở ra, bấm vào test để đọc nội dung ngay bên cạnh cây."],
        ["The search box looks through the whole project, for suites and tests alike.", "Ô tìm kiếm tìm trong cả dự án, cả suite lẫn test."],
        ["The **…** menu of a folder or suite adds, renames, moves or deletes it. Deleting a suite also deletes its sub-suites and moves the cases in them to the archive.", "Menu **…** của folder hoặc suite dùng để thêm, đổi tên, di chuyển hoặc xoá. Xoá suite sẽ xoá cả suite con và chuyển các case bên trong vào kho lưu trữ."],
        ["**Table** filters, sorts and bulk-edits.", "**Table** hỗ trợ lọc, sắp xếp và sửa hàng loạt."],
        ["Change a test between **Automated** and **Manual** from the label under its title, or for many tests at once with **Automation** in the bar of **Table**. Manual tests are left out of GitHub CI runs of a suite or tag.", "Đổi test giữa **Automated** và **Manual** ở nhãn dưới tiêu đề, hoặc đổi nhiều test một lúc bằng nút **Automation** trên thanh của **Table**. Test Manual không chạy trên GitHub CI theo suite hoặc tag."],
        ["**Archive** lists deleted cases. They are in no count or report; restore one or all, or delete them for good.", "**Archive** liệt kê case đã xoá. Chúng không nằm trong số liệu hay báo cáo nào; khôi phục từng case, tất cả, hoặc xoá hẳn."],
        ["**Tags** lists every tag of the project. Click one to see its tests in any suite; **Run** starts a manual run or a GitHub CI run with exactly those tests. The **…** menu stops suggesting a tag or deletes it.", "**Tags** liệt kê mọi tag của dự án. Bấm một tag để xem các test của nó ở mọi suite; **Run** tạo run thủ công hoặc chạy GitHub CI với đúng những test đó. Menu **…** dùng để thôi gợi ý hoặc xoá tag."],
        ["Statuses *Draft → In review → Active → Deprecated* show what is ready to run. Deprecated cases are left out of new runs.", "Trạng thái *Draft → In review → Active → Deprecated* cho biết case nào sẵn sàng chạy. Case Deprecated không vào run mới."],
      ),
      h2("Classic steps or BDD", "Bước thường hoặc BDD"),
      p("A case is written either as **Classic** steps (action, data, expected result) or as a **BDD** scenario in Gherkin (`Given` / `When` / `Then`). Switch on the Description tab. Classic steps can be marked one by one during a manual run.", "Một case được viết dạng **Classic** (thao tác, dữ liệu, kết quả mong đợi) hoặc kịch bản **BDD** bằng Gherkin (`Given` / `When` / `Then`). Chuyển đổi ở tab Description. Bước dạng Classic đánh dấu được từng bước khi chạy thủ công."),
      h2("Everything about one case", "Mọi thứ về một case"),
      table(
        [["Tab", "Tab"], ["Shows", "Cho biết"]],
        [["Description", "Description"], ["Steps, preconditions, tags and properties", "Các bước, điều kiện tiên quyết, tag và thuộc tính"]],
        [["Runs", "Runs"], ["Its results across runs, newest first", "Kết quả qua các run, mới nhất trước"]],
        [["Traceability", "Traceability"], ["Requirements and criteria it covers", "Requirement và tiêu chí mà case bao phủ"]],
        [["Code", "Code"], ["The Playwright script that automates it, or a button to generate one", "Script Playwright tự động hoá case, hoặc nút để sinh script"]],
        [["History", "History"], ["Every version, with restore", "Mọi phiên bản, có thể khôi phục"]],
      ),
      h2("Edit history", "Lịch sử chỉnh sửa"),
      p("Open a case → **History**. Every real change is a version with who and when, and the exact old → new value of each field — including each step that was added, removed or edited.", "Mở một case → **History**. Mỗi thay đổi thật là một phiên bản kèm người sửa, thời điểm và giá trị cũ → mới của từng trường — kể cả từng bước được thêm, xoá hay sửa."),
      img("case-history", ["History shows the old value struck through and the new one after the arrow.", "History hiện giá trị cũ gạch ngang và giá trị mới sau mũi tên."],
        ["tab", ["History tab", "Tab History"]],
        ["diff", ["What changed, old → new", "Thay đổi gì, cũ → mới"]],
      ),
      tip(["Undo a change", "Hoàn tác"], ["**Restore** on an older version brings the case back to it (as a new version, so nothing is lost).", "**Restore** ở phiên bản cũ đưa case về trạng thái đó (tạo thành phiên bản mới, không mất gì)."]),
      p("To bring cases in from a file or from Testomat.io, or to take them out, see *Import & export test cases*.", "Để đưa case vào từ file hoặc Testomat.io, hoặc lấy ra, xem bài *Import & export test case*."),
    ],
  },
  IMPORT_EXPORT,
  {
    id: "shared-steps-plans",
    cat: CAT.design,
    title: ["Shared steps & test plans", "Shared steps & test plan"],
    desc: ["Reuse common flows and track release readiness.", "Dùng lại các luồng chung và theo dõi độ sẵn sàng phát hành."],
    blocks: [
      h2("Shared steps", "Shared steps"),
      p("A shared step is a reusable block of steps (for example *Sign in as customer*). Write it once and insert it into new cases instead of typing it again.", "Shared step là khối bước dùng lại được (ví dụ *Đăng nhập bằng tài khoản khách*). Viết một lần rồi chèn vào các case mới, không phải gõ lại."),
      steps(
        [["Create the block", "Tạo khối bước"], ["Shared Steps → **New shared step**: a name and its steps, each with test data and an expected result.", "Shared Steps → **New Shared Step**: đặt tên và nhập các bước, mỗi bước có dữ liệu test và kết quả mong đợi."]],
        [["Insert it", "Chèn vào case"], ["Test Cases → **New test case** → **Insert shared step**. Its steps are added to the case, where you can still adjust them.", "Test Cases → **New test case** → **Insert shared step**. Các bước được thêm vào case và bạn vẫn chỉnh lại được."]],
        [["Keep it up to date", "Giữ cho luôn đúng"], ["Edit the shared step when the flow changes. New cases get the new version; the steps already copied into existing cases do not change.", "Sửa shared step khi luồng thay đổi. Case mới dùng bản mới; các bước đã chép vào case cũ không tự đổi."]],
      ),
      img("shared-steps", ["Shared Steps.", "Shared Steps."], ["create", ["New shared step", "Tạo shared step"]]),
      h2("Test plans", "Test plan"),
      p("A test plan is a milestone such as *v2.4.0* with a due date. Attach the runs that belong to it — manual, CI or both — and it answers one question: can we release?", "Test plan là một cột mốc như *v2.4.0* có ngày đến hạn. Gắn các run thuộc về nó — thủ công, CI hoặc cả hai — và nó trả lời một câu hỏi: phát hành được chưa?"),
      table(
        [["Badge", "Nhãn"], ["When", "Khi nào"]],
        [["**Go · Ready**", "**Go · Ready**"], ["Every executed test of the attached runs passed.", "Mọi test đã chạy trong các run được gắn đều pass."]],
        [["**At risk**", "**At risk**"], ["One or two tests failed, or no run is attached yet.", "Có một hoặc hai test fail, hoặc chưa gắn run nào."]],
        [["**No-Go · Blocked**", "**No-Go · Blocked**"], ["More than two tests failed, or a critical / high bug found by this plan is still open.", "Hơn hai test fail, hoặc còn bug critical / high do plan này tìm ra chưa đóng."]],
      ),
      p("The reason is written under the badge. Active plans with their state also appear on the Overview page.", "Lý do được ghi ngay dưới nhãn. Các plan đang chạy cùng trạng thái cũng hiện ở trang Overview."),
      p("Released? Click the **Active** badge in the Status column and pick **Completed** (or **Archived**). A plan that is not ready asks you to confirm first; pick **Active** to open it again.", "Đã phát hành? Bấm nhãn **Active** ở cột Status rồi chọn **Completed** (hoặc **Archived**). Plan chưa sẵn sàng sẽ hỏi lại trước; chọn **Active** để mở lại."),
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
      h2("What each result means", "Ý nghĩa từng kết quả"),
      table(
        [["Result", "Kết quả"], ["Use it when", "Dùng khi"], ["In the pass rate", "Trong tỉ lệ đạt"]],
        [["Passed", "Passed"], ["It did what the case expects.", "Đúng như case mong đợi."], ["Counts as passed", "Tính là đạt"]],
        [["Failed", "Failed"], ["It did something else.", "Kết quả khác mong đợi."], ["Counts against it", "Tính là không đạt"]],
        [["Blocked", "Blocked"], ["Something else stops you from testing it.", "Có việc khác khiến bạn không test được."], ["Counts against it", "Tính là không đạt"]],
        [["Retest", "Retest"], ["Fixed, and must be tried again.", "Đã sửa, cần thử lại."], ["Not counted", "Không tính"]],
        [["Skipped", "Skipped"], ["Left out on purpose.", "Cố ý bỏ qua."], ["Not counted", "Không tính"]],
        [["Untested", "Untested"], ["Nobody has tried it yet.", "Chưa ai thử."], ["Not counted", "Không tính"]],
      ),
      h2("Testing as a team", "Test theo nhóm"),
      list(
        ["Select tests in the list → **Assign** or **Set status** for many at once. People are told when tests are given to them.", "Chọn nhiều test trong danh sách → **Assign** hoặc **Set status** hàng loạt. Người được giao sẽ nhận thông báo."],
        ["**Assigned to me** shows only your tests; the Overview page lists them for all runs.", "**Assigned to me** chỉ hiện test của bạn; trang Overview liệt kê test của bạn trong mọi run."],
        ["Comments stay open after a run is completed.", "Bình luận vẫn mở sau khi run hoàn thành."],
      ),
      tip(["Keyboard", "Phím tắt"], ["Turn on **Auto-advance** to jump to the next untested test after marking one. Keys `1`–`5` mark the test and `J` / `K` move between tests.", "Bật **Auto-advance** để tự chuyển sang test chưa chạy tiếp theo sau khi đánh dấu. Phím `1`–`5` đánh dấu test, `J` / `K` chuyển giữa các test."]),
    ],
  },
  REPORTS,
  ENVIRONMENTS,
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
      h2("What arrives in Veriqa", "Veriqa nhận được gì"),
      list(
        ["Each test with its status, browser, duration, retries, steps, error and stack trace.", "Từng test kèm trạng thái, trình duyệt, thời lượng, số lần chạy lại, các bước, lỗi và stack trace."],
        ["Screenshots, videos, traces and logs you attach. A file named `<name>.visual.png` also goes to *Visual Regression*.", "Ảnh chụp, video, trace và log bạn đính kèm. File tên `<name>.visual.png` còn được chuyển sang *Visual Regression*."],
        ["Branch, commit and a link to the CI job.", "Nhánh, commit và link tới job CI."],
        ["A test that passes only after a retry is reported as **Flaky**, not as passed.", "Test chỉ pass sau khi chạy lại được báo là **Flaky**, không phải passed."],
      ),
      p("When the run finishes, failed tests are grouped by cause, the last result of every linked case is updated and Slack is told if you connected it.", "Khi run kết thúc, test lỗi được gom theo nguyên nhân, kết quả gần nhất của mọi case liên kết được cập nhật và Slack được báo nếu bạn đã kết nối."),
      h2("Optional: link your Allure report", "Tuỳ chọn: gắn link báo cáo Allure"),
      p("When your workflow publishes an Allure report, send its address after the tests. The run then shows an **Allure report** link next to **CI pipeline**. Veriqa stores only the address: who can open the report is decided where it is published.", "Nếu workflow của bạn đăng báo cáo Allure, hãy gửi địa chỉ của nó sau khi chạy test. Lần chạy sẽ có link **Allure report** cạnh **CI pipeline**. Veriqa chỉ lưu địa chỉ: ai mở được báo cáo là do nơi đăng quyết định."),
      code("GitHub Actions step", "bash", `curl --fail-with-body -X PUT "$VERIQA_API_URL/ingest/projects/$VERIQA_PROJECT_ID/runs/report" \\
  -H "Authorization: Bearer $VERIQA_API_TOKEN" -H "Content-Type: application/json" \\
  -d "{\\"ciUrl\\":\\"$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID\\",\\"reportUrl\\":\\"$REPORT_URL\\"}"`),
      h2("If nothing arrives", "Nếu không thấy kết quả"),
      table(
        [["You see", "Bạn thấy"], ["Check", "Kiểm tra"]],
        [["401 in the CI log", "401 trong log CI"], ["The token was copied completely and is not revoked.", "Token đã được sao chép đủ và chưa bị thu hồi."]],
        [["404 for the project", "404 cho project"], ["`VERIQA_PROJECT_ID` is the ID from Settings, not the project key.", "`VERIQA_PROJECT_ID` là ID trong Settings, không phải mã project."]],
        [["Results arrive but cases stay Untested", "Có kết quả nhưng case vẫn Untested"], ["The title contains the case code with an `@`, exactly as Veriqa shows it.", "Tên test có mã case kèm `@`, đúng như Veriqa hiển thị."]],
        [["Connection refused", "Connection refused"], ["`VERIQA_API_URL` is a public address: a CI machine cannot reach `localhost`.", "`VERIQA_API_URL` phải là địa chỉ công khai: máy CI không vào được `localhost`."]],
      ),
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
        [["Run on GitHub CI", "Run on GitHub CI"], ["From Test Executions, choose suites, folders or single tests, choose a tag (**By tag**, such as `@smoke`; one that is only in your code can be typed), or keep the workflow's default, then pick the branch from the list. A suite and an automated test also have it in their **…** menu, and a tag in **Test Cases → Tags → Run**. Tests are found by `@CODE` in their title or tags, or by their Testomat.io tag or title when imported; choosing suites, tests or a tag needs the `grep` input.", "Từ Test Executions, chọn suite, folder hoặc từng test, chọn một tag (**Theo tag**, ví dụ `@smoke`; tag chỉ có trong code thì gõ vào), hoặc để theo mặc định của workflow, rồi chọn nhánh trong danh sách. Menu **…** của từng suite và từng test tự động cũng có nút này, và từng tag có ở **Test Cases → Tags → Run**. Test được tìm theo `@MÃ` trong tiêu đề hoặc tag, hoặc theo mã hay tên Testomat.io nếu được import; chọn suite, test hoặc tag thì workflow cần input `grep`."]],
      ),
      img("settings-ci", ["Settings → Continuous integration.", "Settings → Continuous integration."]),
      note(["Code and tests in different repositories?", "Code và test ở hai repo khác nhau?"], ["The repository here is your tests repository. Add the repositories of your application as *Services* on the PR Impact page; tests still run from the tests repository's default branch.", "Repo ở đây là repo test. Thêm các repo của ứng dụng thành *Services* ở trang PR Impact; test vẫn chạy từ nhánh mặc định của repo test."]),
    ],
  },
  JUNIT_IMPORT,
  SCHEDULES,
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
      h2("The life of a bug", "Vòng đời của bug"),
      table(
        [["Status", "Trạng thái"], ["Meaning", "Ý nghĩa"], ["Button on the bug", "Nút trên trang bug"]],
        [["Open", "Open"], ["Reported, nobody works on it yet.", "Đã báo, chưa ai xử lý."], ["**Start work**, **Mark resolved**", "**Start work**, **Mark resolved**"]],
        [["In progress", "In progress"], ["The developer is fixing it.", "Developer đang sửa."], ["**Mark resolved**", "**Mark resolved**"]],
        [["Resolved", "Resolved"], ["Fixed; the QA owner is asked to verify.", "Đã sửa; QA phụ trách được báo để kiểm tra lại."], ["**Close bug** or **Reopen**", "**Close bug** hoặc **Reopen**"]],
        [["Closed", "Closed"], ["Verified.", "Đã kiểm tra xong."], ["**Reopen**", "**Reopen**"]],
        [["Rejected", "Rejected"], ["Not a bug, a duplicate or won't be fixed.", "Không phải bug, trùng, hoặc không sửa."], ["**Reopen**", "**Reopen**"]],
      ),
      h2("Severity or priority?", "Severity hay priority?"),
      p("**Severity** is how badly it hurts the user; **priority** is how soon it must be fixed. A typo in the company name is low severity and high priority. Open critical and high-severity bugs found by a test plan block its release.", "**Severity** là mức ảnh hưởng tới người dùng; **priority** là cần sửa sớm đến đâu. Sai chính tả tên công ty là severity thấp nhưng priority cao. Bug critical và high do test plan tìm ra mà chưa đóng sẽ chặn bản phát hành."),
      list(
        ["Screenshots, videos and logs go under **Evidence** (≤ 25 MB each); discussion goes under **Comments**.", "Ảnh chụp, video và log nằm ở **Evidence** (≤ 25 MB mỗi file); trao đổi nằm ở **Comments**."],
        ["**Found in** / **Fixed in** record the versions, so you can tell which release has the fix.", "**Found in** / **Fixed in** ghi phiên bản, để biết bản phát hành nào đã có bản sửa."],
        ["With Jira or Linear connected, push the bug there or import bugs from Jira. See *Slack, Jira & Linear*.", "Khi đã kết nối Jira hoặc Linear, bạn đẩy bug sang đó hoặc import bug từ Jira. Xem bài *Slack, Jira & Linear*."],
      ),
      tip(["Evidence is kept", "Bằng chứng được giữ"], ["A bug keeps its own copy of the test's files, so deleting the run does not remove them.", "Bug giữ bản sao riêng các file của test, nên xoá run không làm mất chúng."]),
    ],
  },

  // ───────────────────────────── AI & insights ─────────────────────────────
  {
    id: "failure-analysis",
    cat: CAT.ai,
    title: ["AI Failure Analysis", "AI Failure Analysis"],
    desc: ["Fifty red tests are usually a few problems. See them as groups, with the cause, the evidence and the fix.", "Năm mươi test đỏ thường chỉ là vài vấn đề. Xem chúng theo nhóm, kèm nguyên nhân, bằng chứng và cách sửa."],
    blocks: [
      img("failure-analysis", ["AI Failure Analysis.", "AI Failure Analysis."], ["tabs", ["Flaky & Quarantine", "Flaky & Quarantine"]]),
      steps(
        [["Failures are grouped by themselves", "Lỗi tự được gom nhóm"], ["When a CI run finishes with failures, Veriqa groups them by root cause: the same or a very similar error thrown in the same place. Only the last attempt of a retried test counts; one that passed on retry is flaky, not a failure.", "Khi run CI kết thúc có lỗi, Veriqa tự gom theo nguyên nhân gốc: cùng lỗi hoặc lỗi rất giống nhau, ném ra ở cùng chỗ. Test chạy lại chỉ tính lượt cuối; test pass khi chạy lại là flaky, không phải lỗi."]],
        [["Ask the AI", "Nhờ AI giải thích"], ["On the run, **Analyze failures** (or **Explain N with AI**) explains up to 5 groups per press. The AI reads the error, the steps, the page snapshot and screenshot, and each test's recent history with branch and commit. An admin can turn on **Automation → Explain new groups with AI** to have this done when CI finishes, and choose how many groups per run (10 unless changed, one AI turn per group).", "Trên run, **Analyze failures** (hoặc **Explain N with AI**) giải thích tối đa 5 nhóm mỗi lần bấm. AI đọc thông báo lỗi, các bước, snapshot trang và ảnh chụp, cùng lịch sử gần đây của từng test kèm nhánh và commit. Admin có thể bật **Automation → Explain new groups with AI** để việc này tự chạy khi CI xong, và chọn số nhóm mỗi run (mặc định 10, mỗi nhóm một lượt AI)."]],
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
      h2("The five classes", "Năm loại nguyên nhân"),
      table(
        [["Class", "Loại"], ["Means", "Nghĩa là"], ["What to do", "Nên làm gì"]],
        [["Product bug", "Product bug"], ["The application is wrong.", "Ứng dụng sai."], ["**Report bug**", "**Report bug**"]],
        [["Test script issue", "Test script issue"], ["The test is wrong or out of date.", "Test sai hoặc đã cũ."], ["Fix the script; for a locator try *Self-Healing*", "Sửa script; nếu là locator hãy thử *Self-Healing*"]],
        [["Environment", "Environment"], ["Server, network or configuration.", "Máy chủ, mạng hoặc cấu hình."], ["Repair it and rerun", "Khắc phục rồi chạy lại"]],
        [["Flaky / timing", "Flaky / timing"], ["Passes and fails without a change.", "Lúc pass lúc fail dù không ai sửa gì."], ["See *Flaky tests & quarantine*", "Xem *Test chập chờn & cách ly*"]],
        [["Test data", "Test data"], ["Data is missing or unexpected.", "Thiếu dữ liệu hoặc dữ liệu bất thường."], ["Prepare the data inside the test", "Chuẩn bị dữ liệu ngay trong test"]],
      ),
      h2("Read a group from top to bottom", "Đọc một nhóm từ trên xuống"),
      list(
        ["**AI root cause analysis** (tinted) is what the AI infers: the most likely cause and other possibilities.", "**AI root cause analysis** (có màu nền) là điều AI suy luận: nguyên nhân khả dĩ nhất và các khả năng khác."],
        ["**Confirmed evidence** is only what was observed: the error, facts from steps and history, the stack trace.", "**Confirmed evidence** chỉ gồm điều đã quan sát được: lỗi, dữ kiện từ các bước và lịch sử, stack trace."],
        ["**Suggested investigation steps** can be ticked; the ticks are shared, so the next person sees what was checked.", "**Suggested investigation steps** tích được từng bước; dấu tích dùng chung, người sau biết đã kiểm tra gì."],
        ["**Related test executions** marks the point between the last pass and the first failure.", "**Related test executions** đánh dấu điểm giữa lần pass cuối và lần fail đầu."],
      ),
      p("Assign a group to a teammate, change its status or filter the list by run, class and *Assigned to me*. The list shows ten groups a page.", "Giao nhóm cho đồng đội, đổi trạng thái hoặc lọc danh sách theo run, loại và *Assigned to me*. Danh sách hiện mười nhóm mỗi trang."),
    ],
  },
  FLAKY_TESTS,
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
      h2("What you can ask", "Bạn có thể hỏi gì"),
      table(
        [["Topic", "Chủ đề"], ["For example", "Ví dụ"]],
        [["Results", "Kết quả"], ["*Why did the latest run fail?* · *Which tests are flaky this week?*", "*Vì sao run gần nhất lỗi?* · *Tuần này test nào chập chờn?*"]],
        [["Coverage", "Độ bao phủ"], ["*Which requirements have no test?*", "*Requirement nào chưa có test?*"]],
        [["Release", "Phát hành"], ["*Summarize this week's quality for my manager.*", "*Tóm tắt chất lượng tuần này để tôi gửi quản lý.*"]],
        [["Using Veriqa", "Cách dùng Veriqa"], ["*How do I connect GitHub?*", "*Làm sao để kết nối GitHub?*"]],
      ),
      h2("It can also do things — after you confirm", "Trợ lý còn làm giúp bạn — sau khi bạn xác nhận"),
      p("Ask it to create a bug, write draft test cases, tag cases or change the status of a failure group. It shows exactly what it is about to do, and nothing happens until you press **Confirm**.", "Bạn có thể nhờ trợ lý tạo bug, viết test case nháp, gắn tag hoặc đổi trạng thái một nhóm lỗi. Nó hiện chính xác việc sắp làm, và không có gì xảy ra cho tới khi bạn bấm **Confirm**."),
      h2("Talk to a Veriqa expert", "Nói chuyện với chuyên gia Veriqa"),
      p("The chat has two sides. **Ask AI** answers from your data; **Veriqa experts** is a conversation with the people behind Veriqa, for questions about the product, your account or your plan. It does not use AI turns.", "Khung chat có hai bên. **Ask AI** trả lời từ dữ liệu của bạn; **Veriqa experts** là cuộc trò chuyện với đội ngũ Veriqa, dành cho câu hỏi về sản phẩm, tài khoản hoặc gói dịch vụ. Bên này không tốn lượt AI."),
      list(
        ["The assistant never guesses: when it cannot find the answer, it says so and asks the Veriqa team for you. You can also click **Not what you need? Ask a Veriqa expert** under an answer; the conversation then moves to the experts' side.", "Trợ lý không đoán bừa: khi không tìm được câu trả lời, nó nói rõ và chuyển câu hỏi cho đội Veriqa. Bạn cũng có thể bấm **Ask a Veriqa expert** dưới câu trả lời; cuộc trò chuyện khi đó chuyển sang bên chuyên gia."],
        ["The reply appears under **Veriqa experts**, with the name of the person who wrote it, and you get a notification. You can close the window meanwhile.", "Câu trả lời hiện ở **Veriqa experts**, kèm tên người trả lời, và bạn nhận được thông báo. Trong lúc chờ, bạn cứ đóng cửa sổ."],
        ["The AI never answers on the experts' side. When a conversation was closed, just write again to go on with it.", "AI không bao giờ trả lời ở bên chuyên gia. Khi cuộc trò chuyện đã đóng, bạn chỉ cần nhắn tiếp để mở lại."],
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
      h2("Overview: what needs you today", "Overview: việc cần bạn hôm nay"),
      list(
        ["**Open bugs** by severity and the newest five.", "**Bug đang mở** theo mức nghiêm trọng và năm bug mới nhất."],
        ["**My work** — tests to run, bugs to fix and bugs to verify.", "**Việc của tôi** — test cần chạy, bug cần sửa và bug cần kiểm tra lại."],
        ["**Most failing tests** in 30 days, **release readiness**, **requirement coverage** and risky pull requests.", "**Test hay lỗi nhất** trong 30 ngày, **độ sẵn sàng phát hành**, **độ bao phủ requirement** và pull request rủi ro."],
      ),
      h2("Reports & Analytics", "Reports & Analytics"),
      img("analytics", ["Reports & Analytics of the project chosen in the sidebar.", "Reports & Analytics của project đang chọn ở sidebar."], ["export", ["Export as CSV", "Xuất CSV"]]),
      list(
        ["Pick a window from 1 day to 90 days; every day is shown, days without runs are empty.", "Chọn khoảng từ 1 đến 90 ngày; mọi ngày đều hiện, ngày không có run để trống."],
        ["Compare manual and automated runs, and see test cases, automation and pass rate per suite, weakest first.", "So sánh run thủ công và tự động, xem số test case, tỉ lệ tự động hoá và tỉ lệ pass theo suite, suite yếu nhất đứng đầu."],
        ["The most failing and most flaky tests show where to look first.", "Các test lỗi nhiều nhất và chập chờn nhiều nhất cho biết nên xem chỗ nào trước."],
      ),
      h2("How the numbers are made", "Các con số được tính thế nào"),
      table(
        [["Number", "Con số"], ["Formula", "Công thức"]],
        [["Pass rate", "Tỉ lệ đạt"], ["passed ÷ (passed + failed + flaky + blocked). Skipped, retest, untested and quarantined results are left out.", "passed ÷ (passed + failed + flaky + blocked). Không tính skipped, retest, chưa chạy và test đang cách ly."]],
        [["Automation", "Tỉ lệ tự động hoá"], ["cases marked automated ÷ all live cases", "case đã tự động ÷ tổng số case đang dùng"]],
        [["Requirement coverage", "Độ bao phủ requirement"], ["criteria with at least one live test ÷ all criteria", "tiêu chí có ít nhất một test đang dùng ÷ tổng số tiêu chí"]],
        [["CI tests not in Test Cases", "Test CI chưa có trong Test Cases"], ["CI tests that match no test case. Click the row to see which ones. Import them from Testomat.io or put the case code in the title; earlier results (90 days) are linked at the next import or CI run", "Test CI không khớp test case nào. Bấm vào dòng để xem gồm test nào. Import từ Testomat.io hoặc gắn mã case vào tên; kết quả cũ (90 ngày) được gắn ở lần import hoặc lần chạy CI kế tiếp"]],
        [["Setup steps", "Bước chuẩn bị"], ["steps in files named *.setup.ts or *.teardown.ts, such as signing in. They stay in the run, but are left out of pass rates and suites", "các bước trong file *.setup.ts hoặc *.teardown.ts, ví dụ đăng nhập. Vẫn hiện trong run nhưng không tính vào tỉ lệ đạt và suite"]],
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
      h2("What happens to a script", "Script đi qua những bước nào"),
      table(
        [["State", "Trạng thái"], ["Meaning", "Ý nghĩa"]],
        [["Draft", "Draft"], ["Written by the AI or edited since the last approval. It cannot be sent yet.", "AI vừa viết hoặc đã sửa sau lần duyệt gần nhất. Chưa gửi đi được."]],
        [["Approved", "Approved"], ["A person read it. It can go into a pull request.", "Đã có người đọc. Có thể đưa vào pull request."]],
        [["Pull request open", "Pull request open"], ["**Run** uses the branch of the pull request. Later edits update the same pull request.", "**Run** chạy trên nhánh của pull request. Sửa thêm sẽ cập nhật cùng pull request đó."]],
        [["Merged", "Merged"], ["The linked cases are marked automated; **Run** uses the main branch.", "Case liên kết được đánh dấu tự động; **Run** chạy trên nhánh chính."]],
      ),
      p("Only test files can be written (`*.spec.ts`, `*.test.ts`, page objects and fixtures) — never your workflows or application code. Without GitHub you can still generate, edit and download the file.", "Chỉ file test được ghi (`*.spec.ts`, `*.test.ts`, page object và fixture) — không bao giờ là workflow hay code ứng dụng. Chưa kết nối GitHub bạn vẫn sinh, sửa và tải file về được."),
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
      h2("Read the result", "Đọc kết quả"),
      table(
        [["Part", "Phần"], ["Tells you", "Cho biết"]],
        [["**Risk 0–100**", "**Rủi ro 0–100**"], ["How careful to be, with every reason listed: size, sensitive areas, untested changes.", "Cần cẩn thận đến đâu, kèm từng lý do: kích thước, khu vực nhạy cảm, thay đổi chưa có test."]],
        [["**What changed**", "**What changed**"], ["The behaviours the pull request changes, in plain words.", "Những hành vi mà pull request thay đổi, diễn đạt dễ hiểu."]],
        [["**Tests**", "**Tests**"], ["Tests to run now, related tests, and proposals for what no test covers.", "Test cần chạy ngay, test liên quan và đề xuất cho phần chưa có test."]],
        [["**Repositories**", "**Repositories**"], ["Which other services the change can reach.", "Thay đổi có thể ảnh hưởng tới service nào khác."]],
        [["**Files**", "**Files**"], ["Every changed file with the tests behind it.", "Từng file thay đổi cùng các test bao phủ."]],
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
      h2("One feature, several pull requests", "Một tính năng, nhiều pull request"),
      p("Pull requests in different repositories that share a branch name or a ticket key such as `PAY-123` are grouped into a **change set** and read together. Veriqa warns when a contract changed without its consumer, or when only one side is merged. You can add or remove a pull request by hand.", "Các pull request ở nhiều repo có cùng tên nhánh hoặc cùng mã ticket như `PAY-123` được gom thành một **change set** và đọc cùng nhau. Veriqa cảnh báo khi contract đổi mà bên dùng chưa đổi, hoặc chỉ một bên được merge. Bạn có thể tự thêm hoặc bớt pull request."),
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
        [["Scan CI failures", "Scan CI failures"], ["Veriqa reads the CI results of the last 14 days for tests that still fail on a missing locator. Each test gets one suggestion, however many runs, retries or browsers it failed in; tests that pass again or whose file was deleted are left out.", "Veriqa đọc kết quả CI trong 14 ngày gần nhất để tìm các test vẫn đang lỗi do thiếu locator. Mỗi test chỉ có một đề xuất, dù lỗi ở bao nhiêu run, lần thử lại hay trình duyệt; test đã pass lại hoặc file đã bị xóa sẽ được bỏ qua."]],
        [["Review candidates", "Xem các ứng viên"], ["Each suggestion is one `getBy…` / `locator(…)` call, checked against the page snapshot, with a confidence.", "Mỗi đề xuất là một lời gọi `getBy…` / `locator(…)`, đã đối chiếu với snapshot trang, kèm độ tin cậy."]],
        [["Approve", "Duyệt"], ["Creates a branch, a one-line commit and a pull request — never merged by Veriqa. **Verify** reruns that spec on the PR branch.", "Tạo nhánh, commit một dòng và pull request — Veriqa không tự merge. **Verify** chạy lại spec đó trên nhánh PR."]],
      ),
      list(
        ["**Policy** (admin): suggest only, open the pull request automatically when the AI is at least 95% sure, or off.", "**Policy** (admin): chỉ gợi ý, tự mở pull request khi AI chắc từ 95%, hoặc tắt."],
        ["Turn on **Scan when CI fails** to scan whenever a CI run fails. It uses AI turns each time.", "Bật **Scan when CI fails** để tự quét mỗi khi có run CI lỗi. Mỗi lần quét tốn lượt AI."],
      ),
      h2("Which policy to choose", "Nên chọn policy nào"),
      table(
        [["Policy", "Policy"], ["What happens", "Điều gì xảy ra"], ["Choose it when", "Chọn khi"]],
        [["Suggest only", "Chỉ gợi ý"], ["You approve each locator; then the pull request opens.", "Bạn duyệt từng locator; sau đó pull request mới mở."], ["You are starting out.", "Mới bắt đầu dùng."]],
        [["Auto pull request", "Tự mở pull request"], ["When the AI is at least 95% sure, the pull request opens by itself and the test runs again on CI. It is never merged by Veriqa.", "Khi AI chắc từ 95% trở lên, pull request tự mở và test chạy lại trên CI. Veriqa không bao giờ tự merge."], ["You trust the suggestions and review in GitHub anyway.", "Bạn đã tin các gợi ý và đằng nào cũng review trên GitHub."]],
        [["Off", "Tắt"], ["No scan.", "Không quét."], ["The repository must not be touched.", "Repo không được phép động vào."]],
      ),
      h2("What makes a good suggestion", "Thế nào là gợi ý tốt"),
      list(
        ["The page snapshot highlights the lines the new locator matches: **one** line is what you want.", "Ảnh trang tô sáng các dòng mà locator mới khớp: **một** dòng là điều bạn cần."],
        ["Confidence drops when the role or text is not on the page, and is capped when no snapshot was saved.", "Độ tin cậy giảm khi role hoặc chữ không có trên trang, và bị giới hạn khi không có ảnh trang."],
        ["If the element is really gone, that is a bug or an old test, not a locator to heal: reject it.", "Nếu phần tử thật sự biến mất thì đó là bug hoặc test đã cũ, không phải locator cần chữa: hãy từ chối."],
      ),
      note(["Playwright 1.51 or newer", "Playwright 1.51 trở lên"], ["attaches the page snapshot to a failed test by itself. With older versions suggestions are less certain.", "tự đính kèm ảnh trang vào test lỗi. Với bản cũ hơn, gợi ý kém chắc chắn hơn."]),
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
      h2("What the labels mean", "Ý nghĩa các nhãn"),
      table(
        [["Label", "Nhãn"], ["Means", "Nghĩa là"], ["Usually", "Thường thì"]],
        [["**Bug**", "**Bug**"], ["One thing looks wrong or changed alone.", "Một chỗ trông sai hoặc thay đổi đơn lẻ."], ["**Report bug**", "**Report bug**"]],
        [["**Intentional**", "**Intentional**"], ["A redesign: several elements changed the same way, or a complete new element.", "Đổi thiết kế: nhiều phần tử đổi giống nhau, hoặc có phần tử mới hoàn chỉnh."], ["**Approve**", "**Approve**"]],
        [["**Noise**", "**Noise**"], ["Dates, ads or anti-aliasing.", "Ngày giờ, quảng cáo hoặc khử răng cưa."], ["**Ignore an area**", "**Ignore an area**"]],
      ),
      p("A label is advice: a screenshot always waits for a person. The queue shows ten screenshots a page and moves to the next one after each decision. Search it by name, test or run number, or open **Filters** to choose a run, browser, screen width or order.", "Nhãn chỉ là gợi ý: ảnh luôn chờ người quyết định. Hàng chờ hiện mười ảnh mỗi trang và tự chuyển sang ảnh kế tiếp sau mỗi quyết định. Tìm theo tên ảnh, tên test hoặc số run, hoặc mở **Filters** để chọn run, trình duyệt, độ rộng màn hình hay thứ tự."),
      tip(["Stable screenshots", "Ảnh chụp ổn định"], ["Capture after the page has settled, with animations off and fixed test data. Each browser and width has its own baseline.", "Chụp khi trang đã ổn định, tắt animation và dùng dữ liệu test cố định. Mỗi trình duyệt và độ rộng có baseline riêng."]),
      h2("Monitor your website", "Theo dõi website"),
      steps(
        [["Add pages", "Thêm trang"], ["Monitored website → add the URLs to watch, up to 200 pages per project. **Full page** puts the whole page in one long image, also what scrolls inside a panel (up to 16,000 px high). **Screen only** takes just the first screen.", "Monitored website → thêm URL cần theo dõi, tối đa 200 trang mỗi project. **Full page** đưa cả trang vào một ảnh dài, kể cả phần cuộn bên trong khung (cao tối đa 16.000 px). **Screen only** chỉ chụp màn hình đầu."]],
        [["Save a test account (admin)", "Lưu tài khoản test (admin)"], ["Veriqa signs in before capturing; the password is stored encrypted.", "Veriqa đăng nhập trước khi chụp; mật khẩu được lưu mã hoá."]],
        [["Check now or schedule", "Kiểm tra ngay hoặc đặt lịch"], ["Hourly (up to 50 pages), daily or weekly. Pages are captured 20 at a time, so a slow page does not stop the others.", "Hằng giờ (tối đa 50 trang), hằng ngày hoặc hằng tuần. Các trang được chụp theo đợt 20 trang nên một trang chậm không làm dừng các trang khác."]],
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
        [["Watch it", "Theo dõi"], ["You see the browser live: the screen, where the AI presses, and what it has done. The sign-in is not shown. **Stop** at any time; afterwards every step keeps its screenshot under **Steps**.", "Bạn xem trình duyệt trực tiếp: màn hình, chỗ AI đang bấm và những gì nó đã làm. Phần đăng nhập không hiện. Bấm **Stop** bất cứ lúc nào; sau đó ảnh từng bước vẫn nằm ở tab **Steps**."]],
        [["Use the findings", "Dùng kết quả"], ["Turn a finding into a bug, or a walked flow into a draft test case, in one click.", "Biến một phát hiện thành bug, hoặc luồng đã đi thành test case nháp, chỉ bằng một cú bấm."]],
      ),
      h2("Write a good goal", "Viết mục tiêu tốt"),
      table(
        [["Instead of", "Thay vì"], ["Write", "Hãy viết"]],
        [["*Test the site*", "*Test website*"], ["*Buy a product as a guest and try invalid addresses and coupon codes*", "*Mua một sản phẩm với tư cách khách và thử địa chỉ, mã giảm giá không hợp lệ*"]],
        [["*Check the forms*", "*Kiểm tra form*"], ["*Sign up, then change the profile: empty fields, long names, wrong phone numbers*", "*Đăng ký rồi sửa hồ sơ: để trống, tên dài, số điện thoại sai*"]],
      ),
      h2("What it reports", "Agent báo những gì"),
      list(
        ["**Bug** — something did not work: seen by the AI, or caught by the browser (a crash, a failed request, a broken page).", "**Bug** — có thứ không hoạt động: do AI thấy, hoặc trình duyệt bắt được (trang lỗi, request thất bại)."],
        ["**Console error** — recorded by the browser, not guessed.", "**Console error** — do trình duyệt ghi lại, không phải đoán."],
        ["**UX**, **Accessibility**, **Performance** — it works, but confuses, shuts people out or is slow.", "**UX**, **Accessibility**, **Performance** — vẫn chạy nhưng gây khó hiểu, khó tiếp cận hoặc chậm."],
        ["**Proposed test cases** — flows it walked from start to end, ready to add as drafts tagged `ai-explorer`.", "**Proposed test cases** — luồng agent đã đi trọn vẹn, thêm được thành case nháp có tag `ai-explorer`."],
      ),
      p("Findings that are not a problem can be dismissed and brought back. One exploration runs at a time per project; you can leave the page, and you are told when it ends.", "Phát hiện không phải vấn đề có thể bỏ qua và khôi phục lại. Mỗi project chạy một lần khám phá tại một thời điểm; bạn có thể rời trang và sẽ được báo khi xong."),
      note(["The test account", "Tài khoản test"], ["is used only for that run. The password is never stored and never sent to the AI.", "chỉ dùng cho lần chạy đó. Mật khẩu không được lưu và không bao giờ gửi cho AI."]),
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
      p("A failed run (manual or CI) posts a message. Switch on **Also send passed runs** under Slack to get passed runs too. When a schedule starts its tests a message comes too, unless you switch off **Also send when a scheduled run starts**; a scheduled run that could not start is always reported. Slack errors never fail the run. The daily *Test report* can go to the same channel.", "Mỗi run lỗi (thủ công hoặc CI) sẽ gửi tin nhắn. Bật **Gửi cả run đạt** ở mục Slack để nhận cả run đạt. Khi lịch bắt đầu chạy test cũng có tin nhắn, trừ khi bạn tắt **Gửi cả khi lịch bắt đầu chạy**; lịch không chạy được thì luôn được báo. Lỗi Slack không làm run bị lỗi. *Báo cáo test* hằng ngày cũng gửi được vào kênh này."),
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
        ["One tool per kind of data — `projects`, `suites`, `tests`, `tags`, `shared_steps`, `environments`, `test_plans`, `run_groups`, `runs`, `results`, `requirements`, `bugs`, `failures`, `scripts`, `healing`, `visual`, `visual_site`, `pull_requests`, `repositories`, `schedules`, `test_report`, `analytics`, `notifications`, `explorations` — each with commands such as `list`, `get`, `create`, `update`, `delete`.", "Mỗi loại dữ liệu là một tool — `projects`, `suites`, `tests`, `tags`, `shared_steps`, `environments`, `test_plans`, `run_groups`, `runs`, `results`, `requirements`, `bugs`, `failures`, `scripts`, `healing`, `visual`, `visual_site`, `pull_requests`, `repositories`, `schedules`, `test_report`, `analytics`, `notifications`, `explorations` — mỗi tool có các lệnh như `list`, `get`, `create`, `update`, `delete`."],
        ["The assistant names things the way you do: project key `PAY`, test `PAY-12`, run `12`, bug `BUG-4`, suite by name, people by email.", "Trợ lý gọi tên giống bạn: key dự án `PAY`, test `PAY-12`, run `12`, bug `BUG-4`, suite theo tên, người theo email."],
        ["It can run a manual test run end to end: create the run, mark each test or step, comment, complete.", "Trợ lý chạy được trọn một run thủ công: tạo run, đánh kết quả từng test hoặc từng bước, bình luận, hoàn tất."],
        ["It can attach evidence to a manual run: `results` `attachments_upload` returns a one-time link per file, valid for 10 minutes, and the assistant sends the file there (≤ 25 MB each, 20 per test). This needs a client that can run commands on your computer, such as Claude Code or Cursor.", "Trợ lý đính kèm được bằng chứng vào run thủ công: `results` `attachments_upload` trả về mỗi file một link dùng một lần, có hiệu lực 10 phút, rồi trợ lý gửi file tới đó (≤ 25 MB mỗi file, 20 file mỗi test). Cần client chạy được lệnh trên máy bạn, như Claude Code hoặc Cursor."],
        ["It sorts things too: folders and suites with `suites`, groups of runs with `run_groups` (`create_from_suites` makes them after your folders).", "Trợ lý sắp xếp được luôn: thư mục và suite bằng `suites`, nhóm run bằng `run_groups` (`create_from_suites` tạo theo thư mục của bạn)."],
        ["What the screens do, it can do — except connecting GitHub, Slack, Notion, Jira or Testomat.io, members and roles, billing, passwords and deleting a project or workspace. After an update of Veriqa, reconnect your client to see new commands.", "Màn hình làm được gì, trợ lý làm được nấy — trừ kết nối GitHub, Slack, Notion, Jira, Testomat.io, thành viên và vai trò, thanh toán, mật khẩu và xoá dự án hoặc workspace. Khi Veriqa cập nhật, hãy kết nối lại client để thấy lệnh mới."],
        ["Lists take `count: true` with `group_by` for totals, e.g. open bugs per severity.", "Các lệnh list nhận `count: true` và `group_by` để đếm, ví dụ số bug đang mở theo mức độ."],
      ),
      h2("Things to ask your AI client", "Có thể nhờ AI client làm gì"),
      list(
        ["*“Which tests failed in the last run of PAY, and why?”*", "*“Run gần nhất của PAY lỗi test nào, vì sao?”*"],
        ["*“Write test cases for this feature and add them to the Checkout suite.”*", "*“Viết test case cho tính năng này và thêm vào suite Checkout.”*"],
        ["*“Create a bug from the failing refund test and assign it to minh@company.com.”*", "*“Tạo bug từ test hoàn tiền đang lỗi và giao cho minh@company.com.”*"],
        ["*“Count open bugs by severity.”*", "*“Đếm bug đang mở theo mức nghiêm trọng.”*"],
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
      table(
        [["Event", "Sự kiện"], ["Who is told", "Ai được báo"]],
        [["A test run failed", "Run bị lỗi"], ["Everyone in the project: manual and CI runs, website checks, visual changes to review", "Mọi người trong project: run thủ công và CI, kiểm tra website, thay đổi giao diện cần duyệt"]],
        [["Something is assigned to you", "Có việc giao cho bạn"], ["The assignee: tests, bugs, failure groups, flaky tests", "Người được giao: test, bug, nhóm lỗi, test chập chờn"]],
        [["News about your test runs", "Tin về run của bạn"], ["The tester and whoever started the run", "Người chạy test và người tạo run"]],
        [["News about your bugs", "Tin về bug của bạn"], ["Reporter, developer and QA: comments, ready to verify, resolved, reopened", "Người báo, developer và QA: bình luận, chờ kiểm tra lại, đã sửa, mở lại"]],
        [["The AI finished its work", "AI đã làm xong"], ["Whoever started it", "Người đã khởi chạy"]],
        [["Workspace changes", "Thay đổi trong workspace"], ["People affected: new projects and members, your role", "Người liên quan: project và thành viên mới, vai trò của bạn"]],
        [["Plan and AI usage", "Gói và lượt AI"], ["Admins and the owner", "Admin và owner"]],
      ),
      list(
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
        case "table":
          return { type: "table", head: b.head.map((x) => x[i]), rows: b.rows.map((r) => r.map((x) => x[i])) };
        case "features":
          return {
            type: "features",
            groups: b.groups.map((g) => ({ name: g.name[i], items: g.items.map((f) => ({ ...f, name: f.name[i], text: f.text[i] })) })),
          };
        case "image":
          return { type: "image", shot: b.shot, caption: b.caption?.[i], marks: b.marks?.map(([box, label]) => ({ box, label: label[i] })) };
        default:
          return b;
      }
    }),
  }));
}

export const PORTAL_ARTICLES: Record<Lang, PortalDocArticle[]> = { en: build("en"), vi: build("vi") };

import { CAT, code, h2, img, list, note, p, steps, table, tip, warn, type SrcArticle } from "./blocks";

/** Every feature of the platform on one page, grouped like the sidebar, each linked to its guide. Add new ones here. */
export const ALL_FEATURES: SrcArticle = {
  id: "all-features",
  cat: CAT.start,
  title: ["Everything Veriqa can do", "Tất cả tính năng của Veriqa"],
  desc: [
    "The whole platform on one page, grouped like the menu. A badge names the plan a feature starts from; without one it is on every plan, Free included.",
    "Toàn bộ nền tảng trên một trang, xếp theo đúng thứ tự menu. Huy hiệu cho biết tính năng có từ gói nào; không có huy hiệu nghĩa là gói nào cũng có, kể cả Free.",
  ],
  blocks: [
    {
      type: "features",
      groups: [
        {
          name: ["Design your tests", "Thiết kế test"],
          items: [
            { article: "requirements", name: ["Requirements", "Requirement"], text: ["Upload PDF, Word, Markdown or text. The AI lists acceptance criteria, edge cases and risks.", "Tải lên PDF, Word, Markdown hoặc text. AI liệt kê tiêu chí nghiệm thu, trường hợp biên và rủi ro."] },
            { article: "requirements", name: ["Traceability matrix", "Ma trận truy vết"], text: ["See which criterion has a test and its latest result; export it as CSV.", "Biết tiêu chí nào đã có test và kết quả mới nhất; xuất ra CSV."] },
            { article: "requirements", name: ["Notion import & sync", "Import & đồng bộ Notion"], text: ["Bring in Notion pages, then review the difference when a page changes.", "Đưa trang Notion vào, rồi xem phần khác biệt mỗi khi trang thay đổi."], plan: "Team" },
            { article: "test-generator", name: ["AI Test Generator", "AI Test Generator"], text: ["Test cases written from a requirement with eight test techniques; you accept or reject each one.", "Test case viết từ requirement theo tám kỹ thuật test; bạn chấp nhận hoặc từ chối từng case."] },
            { article: "test-cases", name: ["Test cases & suites", "Test case & suite"], text: ["One tree of folders, suites and tests; tags you can filter by and run; priorities, classic steps or BDD (Gherkin), archive and full edit history.", "Một cây gồm thư mục, suite và test; tag lọc và chạy được; độ ưu tiên, bước thường hoặc BDD (Gherkin), kho lưu trữ và lịch sử sửa đầy đủ."] },
            { article: "shared-steps-plans", name: ["Shared steps", "Shared steps"], text: ["Write a login or checkout once and reuse it in every case.", "Viết bước đăng nhập hay thanh toán một lần, dùng lại ở mọi case."] },
            { article: "import-export", name: ["Import & export", "Import & export"], text: ["CSV, Excel and Markdown in; Excel, CSV and Markdown out.", "Nhập từ CSV, Excel, Markdown; xuất ra Excel, CSV, Markdown."] },
            { article: "import-export", name: ["Testomat.io import", "Import từ Testomat.io"], text: ["Move suites and cases over with their folders, steps and tags.", "Chuyển suite và case sang, giữ nguyên thư mục, các bước và tag."], plan: "Team" },
          ],
        },
        {
          name: ["Run and release", "Chạy test & phát hành"],
          items: [
            { article: "manual-runs", name: ["Manual test runs", "Chạy test thủ công"], text: ["Step-by-step results, evidence, comments, assignees, keyboard shortcuts and an activity log.", "Kết quả từng bước, bằng chứng, bình luận, người thực hiện, phím tắt và nhật ký hoạt động."] },
            { article: "ci-reporter", name: ["Playwright CI results", "Kết quả Playwright từ CI"], text: ["The reporter sends steps, errors, screenshots, videos and traces from any CI.", "Reporter gửi các bước, lỗi, ảnh chụp, video và trace từ bất kỳ CI nào."] },
            { article: "junit-import", name: ["Results from any test tool", "Kết quả từ mọi công cụ test"], text: ["Cypress, Jest, pytest, JUnit, Selenium… send or upload a JUnit XML file.", "Cypress, Jest, pytest, JUnit, Selenium… gửi hoặc tải lên file JUnit XML."] },
            { article: "schedules", name: ["Scheduled runs", "Hẹn giờ chạy test"], text: ["Start your tests every night, on the days, branch and tag you choose.", "Tự chạy test mỗi đêm, theo ngày, nhánh và tag bạn chọn."], plan: "Team" },
            { article: "schedules", name: ["Test report", "Báo cáo test"], text: ["A summary by email or Slack each morning: new failures, still failing, fixed.", "Bản tóm tắt qua email hoặc Slack mỗi sáng: lỗi mới, vẫn lỗi, đã sửa."], plan: "Team" },
            { article: "github-actions", name: ["Run on GitHub Actions", "Chạy trên GitHub Actions"], text: ["Start your workflow from Veriqa for chosen suites or a tag; a pull request sets it up for you.", "Khởi chạy workflow ngay từ Veriqa cho suite hoặc tag bạn chọn; có pull request cài đặt sẵn cho bạn."], plan: "Team" },
            { article: "environments-statuses", name: ["Environments & custom statuses", "Môi trường & trạng thái tuỳ chỉnh"], text: ["Browser, OS and URL presets, and your own reasons under Passed, Failed and Skipped.", "Cấu hình sẵn trình duyệt, hệ điều hành, URL và lý do riêng dưới Passed, Failed, Skipped."] },
            { article: "shared-steps-plans", name: ["Test plans", "Test plan"], text: ["Group the runs of a release and get a Go / No-Go answer.", "Gom các run của một bản phát hành và nhận câu trả lời Go / No-Go."] },
            { article: "bugs", name: ["Bug tracking", "Quản lý bug"], text: ["Raised from the failed test with steps and evidence filled in; developer and QA owners.", "Báo ngay từ test lỗi, điền sẵn các bước và bằng chứng; có người sửa và người kiểm tra."] },
            { article: "reports-sharing", name: ["Reports & sharing", "Báo cáo & chia sẻ"], text: ["PDF and Excel reports, run folders and a read-only public link.", "Báo cáo PDF và Excel, thư mục run và link công khai chỉ đọc."] },
            { article: "analytics", name: ["Overview & analytics", "Tổng quan & phân tích"], text: ["Pass rate, trends, quality per suite, the tests that fail most and what needs you today.", "Tỉ lệ đạt, xu hướng, chất lượng từng suite, test hay lỗi nhất và việc cần bạn xử lý hôm nay."] },
          ],
        },
        {
          name: ["AI agents", "AI agent"],
          items: [
            { article: "ai-explorer", name: ["AI Explorer", "AI Explorer"], text: ["Walks through your site in a real browser and reports what breaks, with screenshots.", "Tự đi qua website bằng trình duyệt thật và báo chỗ hỏng kèm ảnh chụp."], plan: "Business" },
            { article: "self-healing", name: ["Self-Healing", "Self-Healing"], text: ["Finds the new locator after a UI change and opens the pull request.", "Tìm locator mới sau khi giao diện đổi và mở pull request."], plan: "Business" },
            { article: "failure-analysis", name: ["AI Failure Analysis", "AI Failure Analysis"], text: ["Groups failures by cause; explains the root cause, the evidence and the fix.", "Gom lỗi theo nguyên nhân; giải thích nguyên nhân gốc, bằng chứng và cách sửa."] },
            { article: "flaky-tests", name: ["Flaky tests & quarantine", "Test chập chờn & cách ly"], text: ["Finds unstable tests, says why, gives them an owner and keeps them out of your numbers.", "Tìm test không ổn định, nói rõ vì sao, giao người phụ trách và tách khỏi số liệu."] },
            { article: "visual-regression", name: ["Visual Regression", "Visual Regression"], text: ["Compares screenshots from tests or your live site with the approved version.", "So sánh ảnh chụp từ test hoặc website đang chạy với bản đã duyệt."], plan: "Business" },
            { article: "assistant", name: ["AI Assistant", "Trợ lý AI"], text: ["Answers from your live data, prepares changes you confirm, and calls a Veriqa expert when unsure. You can also write to the experts directly.", "Trả lời từ dữ liệu thật, chuẩn bị thao tác để bạn xác nhận và gọi chuyên gia Veriqa khi không chắc. Bạn cũng có thể nhắn thẳng cho chuyên gia."] },
          ],
        },
        {
          name: ["Automation & pull requests", "Tự động hoá & pull request"],
          items: [
            { article: "automation-scripts", name: ["Automation Scripts", "Automation Scripts"], text: ["Playwright specs written in the style of your repository, reviewed and sent as a pull request.", "Spec Playwright viết theo phong cách repo của bạn, được duyệt rồi gửi thành pull request."], plan: "Team" },
            { article: "pr-impact", name: ["PR Impact Analysis", "PR Impact Analysis"], text: ["Risk score, tests to run and missing tests for each pull request, posted on GitHub.", "Điểm rủi ro, test cần chạy và test còn thiếu cho mỗi pull request, ghi lên GitHub."], plan: "Team" },
            { article: "pr-impact", name: ["Many repositories", "Nhiều repository"], text: ["Declare services and who depends on whom; changes across repositories are read together.", "Khai báo service và quan hệ phụ thuộc; thay đổi ở nhiều repo được đọc cùng nhau."], plan: "Team" },
          ],
        },
        {
          name: ["Connect", "Kết nối"],
          items: [
            { article: "slack-jira", name: ["Slack alerts", "Cảnh báo Slack"], text: ["A message in your channel when a run fails.", "Tin nhắn vào kênh của đội khi có run lỗi."], plan: "Team" },
            { article: "slack-jira", name: ["Jira & Linear", "Jira & Linear"], text: ["Send bugs to your tracker; import and sync bugs from Jira.", "Đẩy bug sang công cụ của bạn; import và đồng bộ bug từ Jira."], plan: "Team" },
            { article: "mcp", name: ["MCP Server", "MCP Server"], text: ["Work with your tests from Claude, Cursor and other AI clients.", "Làm việc với test của bạn từ Claude, Cursor và các AI client khác."], plan: "Team" },
            { article: "ci-reporter", name: ["API tokens", "API token"], text: ["Keys for CI and tools, with scopes, that you can revoke at any time.", "Khoá cho CI và công cụ, có phạm vi quyền, thu hồi được bất cứ lúc nào."] },
            { article: "notifications", name: ["Notifications", "Thông báo"], text: ["In the app or by email, chosen per kind of event.", "Trong app hoặc qua email, chọn theo từng loại sự kiện."] },
          ],
        },
        {
          name: ["Team & account", "Đội & tài khoản"],
          items: [
            { article: "workspaces-projects", name: ["Workspaces & projects", "Workspace & project"], text: ["Separate teams or clients, with logos, stars and an archive.", "Tách từng đội hoặc khách hàng, có logo, gắn sao và lưu trữ."] },
            { article: "roles", name: ["Roles", "Vai trò"], text: ["Owner, admin, member and viewer. Viewers are free.", "Owner, admin, member và viewer. Viewer miễn phí."] },
            { article: "roles", name: ["Roles per project", "Vai trò theo project"], text: ["Another role in one project, or hide a project from someone.", "Vai trò khác trong một project, hoặc ẩn project với một người."], plan: "Business" },
            { article: "account-security", name: ["Sign-in & security", "Đăng nhập & bảo mật"], text: ["Email, Google or Microsoft; one live session per account; encrypted keys.", "Email, Google hoặc Microsoft; mỗi tài khoản một phiên; khoá được mã hoá."] },
            { article: "personal-settings", name: ["Language, theme & shortcuts", "Ngôn ngữ, giao diện & phím tắt"], text: ["English or Vietnamese, light or dark, your time zone and table density.", "Tiếng Việt hoặc tiếng Anh, sáng hoặc tối, múi giờ và độ dày của bảng."] },
            { article: "billing", name: ["Plans & billing", "Gói & thanh toán"], text: ["One flat price per workspace, live usage meters, VietQR and a 14-day Business trial.", "Một giá cố định mỗi workspace, thanh đo mức dùng, VietQR và 14 ngày dùng thử Business."] },
          ],
        },
      ],
    },
    h2("Which plan has what", "Gói nào có gì"),
    table(
      [["", ""], ["Free", "Free"], ["Team", "Team"], ["Business", "Business"], ["Enterprise", "Enterprise"]],
      [["Projects", "Project"], ["1", "1"], ["10", "10"], ["Unlimited", "Không giới hạn"], ["Unlimited", "Không giới hạn"]],
      [["Test cases", "Test case"], ["300", "300"], ["5,000", "5.000"], ["Unlimited", "Không giới hạn"], ["Unlimited", "Không giới hạn"]],
      [["Editors (viewers are free)", "Editor (viewer miễn phí)"], ["3", "3"], ["Unlimited", "Không giới hạn"], ["Unlimited", "Không giới hạn"], ["Unlimited", "Không giới hạn"]],
      [["AI turns a month", "Lượt AI mỗi tháng"], ["10", "10"], ["500", "500"], ["2,000", "2.000"], ["Unlimited", "Không giới hạn"]],
      [["Storage", "Dung lượng"], ["1 GB", "1 GB"], ["20 GB", "20 GB"], ["100 GB", "100 GB"], ["Unlimited", "Không giới hạn"]],
      [["Scripts, PR Impact, integrations, MCP", "Script, PR Impact, tích hợp, MCP"], ["—", "—"], ["✓", "✓"], ["✓", "✓"], ["✓", "✓"]],
      [["Explorer, Self-Healing, Visual Regression, roles per project", "Explorer, Self-Healing, Visual Regression, vai trò theo project"], ["—", "—"], ["—", "—"], ["✓", "✓"], ["✓", "✓"]],
    ),
  ],
};

export const IMPORT_EXPORT: SrcArticle = {
  id: "import-export",
  cat: CAT.design,
  title: ["Import & export test cases", "Import & export test case"],
  desc: ["Move from spreadsheets or Testomat.io, and take your cases out again at any time.", "Chuyển từ bảng tính hoặc Testomat.io sang, và lấy test case ra bất cứ lúc nào."],
  blocks: [
    h2("Import a CSV, Excel or Markdown file", "Import file CSV, Excel hoặc Markdown"),
    p(
      "Any test tool that can export a spreadsheet will do; the file does not need Veriqa's column names. If you start from scratch, download the template in the dialog first.",
      "Công cụ test nào xuất được bảng tính đều dùng được; file không cần đúng tên cột của Veriqa. Nếu làm mới từ đầu, hãy tải file mẫu ngay trong hộp thoại.",
    ),
    steps(
      [["Drop the file", "Thả file vào"], ["Test Cases → **Import** → drop a `.csv`, `.xlsx` or `.md` file (up to 1,000 cases).", "Test Cases → **Import** → thả file `.csv`, `.xlsx` hoặc `.md` (tối đa 1.000 case)."]],
      [["Map the columns", "Ghép cột"], ["Veriqa guesses which column is the title, steps, expected result, priority, tags and suite. Correct what it got wrong; only the title is required.", "Veriqa tự đoán cột nào là tiêu đề, bước, kết quả mong đợi, độ ưu tiên, tag và suite. Sửa chỗ đoán sai; chỉ tiêu đề là bắt buộc."]],
      [["Choose where they go", "Chọn nơi lưu"], ["Into one suite, or into the suites named in the file — missing suites are created.", "Vào một suite, hoặc vào các suite ghi trong file — suite chưa có sẽ được tạo."]],
      [["Decide on duplicates", "Xử lý trùng lặp"], ["Cases with a title you already have can be skipped or imported as copies.", "Case trùng tiêu đề có thể bỏ qua hoặc import thành bản sao."]],
      [["Check and import", "Kiểm tra rồi import"], ["The preview shows how every row will look. All rows are saved in one go: if one is invalid nothing is imported, and the message names the row.", "Bản xem trước cho thấy từng dòng sẽ ra sao. Mọi dòng được lưu cùng lúc: nếu một dòng sai thì không dòng nào được lưu, và thông báo chỉ rõ dòng đó."]],
    ),
    h2("Import from Testomat.io (Team)", "Import từ Testomat.io (Team)"),
    steps(
      [["Connect", "Kết nối"], ["In the Import dialog choose **Testomat.io**, enter the API token and the project ID from your project's URL. The token is saved encrypted for this project, so you enter it once.", "Trong hộp thoại Import chọn **Testomat.io**, nhập API token và project ID lấy từ URL project. Token được lưu mã hoá cho project này nên chỉ cần nhập một lần."]],
      [["Pick suites", "Chọn suite"], ["Veriqa shows the suite tree with the number of cases in each. Tick what you want. Suites you imported before are ticked already, and only cases that are not here yet come in.", "Veriqa hiện cây suite kèm số case trong mỗi suite. Tích chọn phần bạn cần. Suite đã import được tích sẵn, và chỉ những case chưa có mới được import."]],
      [["Import", "Import"], ["Folders, preconditions, steps, expected results, priorities, tags and the automated / manual state come along.", "Thư mục, điều kiện tiên quyết, các bước, kết quả mong đợi, độ ưu tiên, tag và trạng thái tự động / thủ công đều được giữ."]],
    ),
    h2("Export", "Export"),
    list(
      ["**Excel or CSV** — one row per test case with its steps and expected results, for sharing or bulk editing.", "**Excel hoặc CSV** — mỗi test case một dòng kèm các bước và kết quả mong đợi, để chia sẻ hoặc sửa hàng loạt."],
      ["**Markdown** — readable text for a repository or a wiki.", "**Markdown** — văn bản dễ đọc cho repo hoặc wiki."],
      ["What you export is what the list shows: filter by suite, tag or status first to export only a part.", "Bạn xuất đúng những gì danh sách đang hiện: lọc theo suite, tag hoặc trạng thái trước để chỉ xuất một phần."],
      ["Requirements → **Export traceability (CSV)** lists each acceptance criterion with its tests and their latest result.", "Requirements → **Export traceability (CSV)** liệt kê từng tiêu chí cùng các test và kết quả mới nhất."],
    ),
    tip(["Moving a whole team", "Chuyển cả đội sang"], ["Import one suite first and look at the result with the team. Once the mapping is right, import the rest.", "Hãy import thử một suite và cùng đội xem kết quả. Khi ghép cột đã đúng thì import phần còn lại."]),
  ],
};

export const ENVIRONMENTS: SrcArticle = {
  id: "environments-statuses",
  cat: CAT.run,
  title: ["Environments & custom statuses", "Môi trường & trạng thái tuỳ chỉnh"],
  desc: ["Say where a run took place, and why a result is what it is.", "Ghi rõ run chạy ở đâu, và vì sao có kết quả đó."],
  blocks: [
    h2("Environments", "Môi trường"),
    p(
      "Every run belongs to production, staging, UAT or development. A **preset** adds the details — browser, operating system, base URL — so the tester picks “Safari · Staging” instead of typing it each time.",
      "Mỗi run thuộc production, staging, UAT hoặc development. **Preset** thêm phần chi tiết — trình duyệt, hệ điều hành, base URL — để tester chọn “Safari · Staging” thay vì gõ lại mỗi lần.",
    ),
    steps(
      [["Open Settings → Environments", "Mở Settings → Environments"], ["Choose the project the presets are for.", "Chọn project mà preset áp dụng."]],
      [["Add a preset", "Thêm preset"], ["For example *Chrome · Staging*, *Safari · Production*, *Mobile · UAT*.", "Ví dụ *Chrome · Staging*, *Safari · Production*, *Mobile · UAT*."]],
      [["Use it in a run", "Dùng khi tạo run"], ["It appears in **New test run** and on the run, and you can filter the executions list by environment.", "Preset hiện trong **New test run** và trên run; danh sách run lọc được theo môi trường."]],
    ),
    img("settings-environments", ["Settings → Environments.", "Settings → Environments."]),
    h2("Custom statuses", "Trạng thái tuỳ chỉnh"),
    p(
      "Passed, Failed and Skipped rarely tell the whole story. Custom statuses add a reason underneath, without changing how results are counted.",
      "Passed, Failed và Skipped hiếm khi nói hết câu chuyện. Trạng thái tuỳ chỉnh thêm lý do bên dưới mà không đổi cách tính kết quả.",
    ),
    table(
      [["Under", "Thuộc"], ["Examples", "Ví dụ"], ["When it helps", "Khi nào hữu ích"]],
      [["Passed", "Passed"], ["*Passed with remarks*", "*Đạt, có ghi chú*"], ["It works, but somebody should look at the detail.", "Chạy được, nhưng cần có người xem lại chi tiết."]],
      [["Failed", "Failed"], ["*Known issue*, *Regression*", "*Lỗi đã biết*, *Lỗi tái diễn*"], ["Separates new problems from the ones already reported.", "Tách vấn đề mới khỏi vấn đề đã báo."]],
      [["Skipped", "Skipped"], ["*Waiting for data*, *Out of scope*", "*Chờ dữ liệu*, *Ngoài phạm vi*"], ["Explains at the end of a release why a test was not run.", "Giải thích vào cuối đợt phát hành vì sao test không được chạy."]],
    ),
    img("settings-statuses", ["Settings → Custom statuses.", "Settings → Custom statuses."]),
  ],
};

export const REPORTS: SrcArticle = {
  id: "reports-sharing",
  cat: CAT.run,
  title: ["Reports, run folders & sharing", "Báo cáo, thư mục run & chia sẻ"],
  desc: ["Hand results to people inside and outside the team.", "Gửi kết quả cho người trong và ngoài đội."],
  blocks: [
    h2("Export a run", "Xuất báo cáo một run"),
    table(
      [["Format", "Định dạng"], ["What is in it", "Nội dung"], ["Good for", "Dùng khi"]],
      [["**PDF**", "**PDF**"], ["Summary, chart, and each problem with its steps, comments and screenshots.", "Tóm tắt, biểu đồ và từng vấn đề kèm các bước, bình luận, ảnh chụp."], ["Sign-off, clients, management.", "Nghiệm thu, khách hàng, quản lý."]],
      [["**Excel**", "**Excel**"], ["Three sheets: Summary, Results and Steps. Dates use your time zone.", "Ba sheet: Summary, Results và Steps. Ngày giờ theo múi giờ của bạn."], ["Your own calculations and archives.", "Tự tính toán và lưu trữ."]],
      [["**Share link**", "**Link chia sẻ**"], ["A read-only page of the run that opens without an account.", "Trang chỉ đọc của run, mở được không cần tài khoản."], ["Somebody who only needs to look.", "Người chỉ cần xem."]],
    ),
    warn(["A share link is public", "Link chia sẻ là công khai"], ["Anyone who has the link can open the report. Do not share a run whose results contain customer data.", "Ai có link đều mở được báo cáo. Đừng chia sẻ run có kết quả chứa dữ liệu khách hàng."]),
    h2("Keep runs in folders", "Xếp run vào thư mục"),
    p(
      "Test Executions → **Groups** puts runs into folders and sub-folders, for example *Release 2.4 → Regression* and *Release 2.4 → Smoke*. Manual and CI runs have folders of their own. Deleting a folder keeps its runs.",
      "Test Executions → **Groups** xếp run vào thư mục và thư mục con, ví dụ *Release 2.4 → Regression* và *Release 2.4 → Smoke*. Run thủ công và run CI có thư mục riêng. Xoá thư mục vẫn giữ các run.",
    ),
    p(
      "**… → Create groups from test suites** makes them all at once after the folders of Test Cases: tick what should become a group. New CI runs then go into the right group by themselves, and earlier ones can be sorted at the same time. Do it again after adding folders: nothing is made twice.",
      "**… → Tạo nhóm từ test suite** tạo tất cả một lần theo thư mục của Test Cases: tick những mục cần thành nhóm. Sau đó run CI mới tự vào đúng nhóm, và có thể xếp luôn các run cũ. Thêm thư mục xong cứ làm lại: không nhóm nào bị tạo hai lần.",
    ),
    h2("Reports for the whole project", "Báo cáo cho cả project"),
    list(
      ["**Reports & Analytics → Export CSV** — test cases, automation and pass rate, one line per suite.", "**Reports & Analytics → Export CSV** — số test case, tỉ lệ tự động hoá và tỉ lệ đạt, mỗi suite một dòng."],
      ["**Test Plans** — the Go / No-Go state of a release with the runs behind it.", "**Test Plans** — trạng thái Go / No-Go của bản phát hành kèm các run làm căn cứ."],
      ["**Requirements → Export traceability** — proof that every criterion was tested.", "**Requirements → Export traceability** — bằng chứng mọi tiêu chí đã được kiểm thử."],
    ),
  ],
};

export const FLAKY_TESTS: SrcArticle = {
  id: "flaky-tests",
  cat: CAT.ai,
  title: ["Flaky tests & quarantine", "Test chập chờn & cách ly"],
  desc: ["Find the tests that pass and fail without a change, learn why, and keep them out of your numbers while they are fixed.", "Tìm test lúc pass lúc fail dù không ai sửa gì, hiểu vì sao, và tách chúng khỏi số liệu trong lúc sửa."],
  blocks: [
    p(
      "A flaky test costs more than a broken one: people stop trusting red. AI Failure Analysis → **Flaky & Quarantine** collects them, so the failures that remain are worth looking at.",
      "Test chập chờn còn tốn kém hơn test hỏng: mọi người dần không tin vào màu đỏ nữa. AI Failure Analysis → **Flaky & Quarantine** gom chúng lại, để những lỗi còn lại đều đáng xem.",
    ),
    img(
      "flaky-tests",
      ["Flaky & Quarantine — unstable tests on the left; the last runs, the cause and the fix on the right.", "Flaky & Quarantine — test chập chờn bên trái; các run gần nhất, nguyên nhân và cách sửa bên phải."],
      ["assign", ["Give the test an owner", "Giao người phụ trách"]],
      ["quarantine", ["Keep it out of the numbers while it is fixed", "Không tính vào số liệu trong lúc sửa"]],
    ),
    h2("How a test gets on the list", "Vì sao một test vào danh sách"),
    p(
      "Veriqa looks at the last 20 runs of each test. Passing and failing in turns, or passing only after a retry, raises the **flaky score**. No AI is involved, so it costs nothing and gives the same answer every time.",
      "Veriqa xem 20 run gần nhất của từng test. Pass và fail xen kẽ nhau, hoặc chỉ pass sau khi chạy lại, sẽ làm tăng **điểm chập chờn**. Việc này không dùng AI, nên không tốn lượt và luôn cho cùng một kết quả.",
    ),
    list(
      ["The small bars next to a test are its last runs, newest on the right: low = passed, middle = passed after a retry, high = failed.", "Các vạch nhỏ cạnh mỗi test là những run gần nhất, mới nhất ở bên phải: thấp = pass, vừa = pass sau khi chạy lại, cao = fail."],
      ["After **10 clean passes in a row** a test is stable again and leaves the list by itself.", "Sau **10 lần pass liên tiếp không cần chạy lại**, test được coi là ổn định và tự rời danh sách."],
      ["Filters: *Unstable* (still counted), *Quarantined*, *Ready to release*, *Assigned to me*.", "Bộ lọc: *Unstable* (vẫn tính vào kết quả), *Quarantined*, *Ready to release*, *Assigned to me*."],
    ),
    h2("Find out why", "Tìm nguyên nhân"),
    p(
      "Open a test and press **Find the cause with AI** (one AI turn). The AI compares the runs that passed with the ones that failed — commit, browser, environment, duration, error, steps and screenshot — and names one cause with the facts behind it and how to fix it.",
      "Mở test và bấm **Find the cause with AI** (một lượt AI). AI so các run pass với các run fail — commit, trình duyệt, môi trường, thời lượng, lỗi, các bước và ảnh chụp — rồi nêu một nguyên nhân kèm căn cứ và cách sửa.",
    ),
    table(
      [["Cause", "Nguyên nhân"], ["What it looks like", "Dấu hiệu"], ["Usual fix", "Cách sửa thường gặp"]],
      [["Does not wait for the page", "Không chờ trang sẵn sàng"], ["Fails in about a second on a button that is there later.", "Fail sau khoảng một giây ở một nút mà lát sau mới hiện."], ["Wait for a visible result (`expect(…).toBeVisible()`), never a fixed sleep.", "Chờ một kết quả nhìn thấy được (`expect(…).toBeVisible()`), không dùng sleep cố định."]],
      [["Shared data", "Dùng chung dữ liệu"], ["Fails only when tests run in parallel.", "Chỉ fail khi các test chạy song song."], ["Give each test its own account or record.", "Mỗi test dùng tài khoản hoặc bản ghi riêng."]],
      [["Depends on test order", "Phụ thuộc thứ tự chạy"], ["Passes alone, fails in the full suite.", "Chạy riêng thì pass, chạy cả bộ thì fail."], ["Set up everything the test needs inside the test.", "Chuẩn bị mọi thứ test cần ngay trong test."]],
      [["Unstable locator", "Locator không ổn định"], ["“Strict mode violation”, or another element is clicked.", "Báo “strict mode violation”, hoặc bấm nhầm phần tử khác."], ["Use a role and name, or a `data-testid`.", "Dùng role và tên, hoặc `data-testid`."]],
      [["Slow response", "Phản hồi chậm"], ["The failed runs take as long as the time-out.", "Run fail kéo dài đúng bằng thời gian timeout."], ["Wait for that request; make the endpoint faster.", "Chờ đúng request đó; làm endpoint nhanh hơn."]],
      [["One browser or environment", "Một trình duyệt hoặc môi trường"], ["Only WebKit, or only staging, fails.", "Chỉ WebKit, hoặc chỉ staging bị fail."], ["Fix that machine or browser, not the test.", "Sửa máy hoặc trình duyệt đó, không phải test."]],
      [["The application itself", "Chính ứng dụng"], ["The same steps give different results by hand too.", "Làm tay cùng các bước cũng ra kết quả khác nhau."], ["**Report bug** — the test is right.", "**Report bug** — test đúng, ứng dụng sai."]],
    ),
    h2("Give it an owner", "Giao người phụ trách"),
    p(
      "**Assign** puts a teammate in charge and tells them. **Report bug** opens a bug with the newest failing run filled in: steps, error and evidence.",
      "**Assign** giao cho một đồng đội và báo cho họ. **Report bug** mở bug điền sẵn từ run fail mới nhất: các bước, lỗi và bằng chứng.",
    ),
    h2("What quarantine does", "Cách ly có tác dụng gì"),
    table(
      [["In Veriqa", "Trong Veriqa"], ["Quarantined test", "Test bị cách ly"]],
      [["Does it still run?", "Có còn chạy không?"], ["Yes. Its result, screenshots and history are saved as usual.", "Có. Kết quả, ảnh chụp và lịch sử vẫn được lưu như thường."]],
      [["Does a failure fail the run?", "Fail có làm run bị fail không?"], ["No. If only quarantined tests failed, the run is *Passed*.", "Không. Nếu chỉ có test cách ly bị fail, run vẫn là *Passed*."]],
      [["Is it in the pass rate and analytics?", "Có tính vào tỉ lệ đạt và phân tích không?"], ["No. The run shows it separately: “2 in quarantine, not counted”.", "Không. Run hiện riêng: “2 test đang cách ly, không tính”."]],
      [["Does it create a failure group or an alert?", "Có tạo nhóm lỗi hay cảnh báo không?"], ["No.", "Không."]],
    ),
    warn(
      ["The job on GitHub still turns red", "Job trên GitHub vẫn đỏ"],
      [
        "Playwright decides the result of the CI job on the CI machine, before Veriqa gets the results. To keep the job green too, run the quarantined tests in a step of their own that may fail, as below.",
        "Kết quả của job CI do Playwright quyết định ngay trên máy CI, trước khi Veriqa nhận được kết quả. Muốn job cũng xanh, hãy chạy các test bị cách ly ở một bước riêng được phép fail, như dưới đây.",
      ],
    ),
    code(
      ".github/workflows/playwright.yml",
      "yaml",
      `# titles of the unstable tests carry @quarantine
- run: npx playwright test --grep-invert @quarantine
- run: npx playwright test --grep @quarantine
  continue-on-error: true`,
    ),
    h2("Getting out of quarantine", "Ra khỏi cách ly"),
    list(
      ["After 10 clean passes in a row the test is marked **Ready to release** and the person in charge is told. Press **Unquarantine** and it counts again.", "Sau 10 lần pass liên tiếp, test được đánh dấu **Ready to release** và người phụ trách được báo. Bấm **Unquarantine** để test được tính trở lại."],
      ["Quarantine is not a place to forget tests: after 14 days Veriqa reminds the person in charge.", "Cách ly không phải chỗ để quên test: sau 14 ngày Veriqa nhắc người phụ trách."],
      ["The person in charge is the assignee, otherwise whoever quarantined it.", "Người phụ trách là người được giao; nếu chưa giao thì là người đã cách ly test."],
    ),
  ],
};

export const PERSONAL: SrcArticle = {
  id: "personal-settings",
  cat: CAT.start,
  title: ["Language, theme & shortcuts", "Ngôn ngữ, giao diện & phím tắt"],
  desc: ["Make Veriqa comfortable to work in all day.", "Chỉnh Veriqa cho thoải mái khi làm việc cả ngày."],
  blocks: [
    h2("Your preferences", "Tuỳ chọn cá nhân"),
    table(
      [["Setting", "Cài đặt"], ["Where", "Ở đâu"], ["Applies to", "Áp dụng cho"]],
      [["Language — English or Tiếng Việt", "Ngôn ngữ — English hoặc Tiếng Việt"], ["Settings → General", "Settings → General"], ["Your account, on every device", "Tài khoản của bạn, trên mọi thiết bị"]],
      [["Time zone", "Múi giờ"], ["Settings → General", "Settings → General"], ["Dates in the app and in exported reports", "Ngày giờ trong app và trong báo cáo xuất ra"]],
      [["Theme — light, dark or system", "Giao diện — sáng, tối hoặc theo hệ thống"], ["Settings → General", "Settings → General"], ["Your account", "Tài khoản của bạn"]],
      [["Table density — comfortable or compact", "Độ dày bảng — thoáng hoặc gọn"], ["Settings → General", "Settings → General"], ["This device only", "Chỉ thiết bị này"]],
      [["Name and photo", "Tên và ảnh đại diện"], ["Settings → Profile", "Settings → Profile"], ["What teammates see on tests, bugs and comments", "Hiện với đồng đội trên test, bug và bình luận"]],
    ),
    h2("Keyboard shortcuts", "Phím tắt"),
    p("Press `?` anywhere to see this list in the app.", "Bấm `?` ở bất kỳ đâu để xem danh sách này trong app."),
    table(
      [["Key", "Phím"], ["What it does", "Tác dụng"]],
      [["`Ctrl / ⌘` `K`", "`Ctrl / ⌘` `K`"], ["Search tests, runs, scripts, projects and commands", "Tìm test, run, script, project và lệnh"]],
      [["`Ctrl / ⌘` `J`", "`Ctrl / ⌘` `J`"], ["Open the AI assistant", "Mở trợ lý AI"]],
      [["`[`", "`[`"], ["Collapse or expand the sidebar", "Thu gọn hoặc mở rộng thanh bên"]],
      [["`1` `2` `3` `4` `5`", "`1` `2` `3` `4` `5`"], ["In a manual run: Passed, Failed, Blocked, Retest, Skipped", "Trong run thủ công: Passed, Failed, Blocked, Retest, Skipped"]],
      [["`0`", "`0`"], ["Reset the test to Untested", "Đưa test về Untested"]],
      [["`J` / `K`", "`J` / `K`"], ["Next / previous test in a run", "Test tiếp theo / trước đó trong run"]],
    ),
    tip(["Panels remember their width", "Các khung nhớ độ rộng"], ["Drag the line between a list and its detail; double-click it to go back to the default width.", "Kéo đường ngăn giữa danh sách và phần chi tiết; nhấp đúp để về độ rộng mặc định."]),
  ],
};

export const JUNIT_IMPORT: SrcArticle = {
  id: "junit-import",
  cat: CAT.run,
  title: ["Results from any test tool (JUnit XML)", "Kết quả từ mọi công cụ test (JUnit XML)"],
  desc: ["Cypress, Jest, pytest, JUnit, Selenium and others: send their results with one command, or upload the file.", "Cypress, Jest, pytest, JUnit, Selenium và nhiều công cụ khác: gửi kết quả bằng một lệnh, hoặc tải file lên."],
  blocks: [
    p(
      "Almost every test tool can write its results as a **JUnit XML** file. Veriqa reads that file and makes one automated run of it, next to your manual and Playwright runs. It works on every plan.",
      "Gần như công cụ test nào cũng ghi được kết quả ra file **JUnit XML**. Veriqa đọc file đó và tạo thành một run tự động, nằm cạnh các run thủ công và run Playwright. Gói nào cũng dùng được.",
    ),
    h2("Upload a file by hand", "Tải file lên bằng tay"),
    steps(
      [["Open the dialog", "Mở hộp thoại"], ["Test Executions → **…** → **Import results (JUnit XML)** (member or higher).", "Test Executions → **…** → **Import results (JUnit XML)** (từ member trở lên)."]],
      [["Drop the files", "Thả file vào"], ["Several files become one run. Add a branch or an environment if you like.", "Nhiều file gộp thành một run. Có thể ghi thêm nhánh hoặc môi trường."]],
      [["Import", "Import"], ["The run opens at once. Nobody gets a failure alert for a file you uploaded yourself.", "Run mở ra ngay. File bạn tự tải lên không gửi cảnh báo lỗi cho ai."]],
    ),
    h2("Send it from CI", "Gửi từ CI"),
    p(
      "The same dialog → **Send from CI** writes the lines for you: choose the test tool and the CI system, copy, and add an API key as the secret `VERIQA_API_TOKEN`. For pytest on GitHub Actions they look like this:",
      "Cũng ở hộp thoại đó → **Send from CI** viết sẵn cho bạn: chọn công cụ test và hệ thống CI, sao chép, rồi thêm một API key làm secret `VERIQA_API_TOKEN`. Ví dụ với pytest trên GitHub Actions:",
    ),
    code(".github/workflows/tests.yml", "yaml", `- run: pytest --junitxml=results.xml
- name: Send results to Veriqa
  if: always()   # also when tests failed
  env:
    VERIQA_API_TOKEN: \${{ secrets.VERIQA_API_TOKEN }}
    BRANCH: \${{ github.head_ref || github.ref_name }}
  run: |
    curl --fail-with-body "https://<your Veriqa API>/ingest/projects/<project id>/junit" \\
      -H "Authorization: Bearer $VERIQA_API_TOKEN" \\
      --form-string "name=$GITHUB_WORKFLOW #$GITHUB_RUN_NUMBER" \\
      --form-string "branch=$BRANCH" \\
      -F "file=@results.xml"`),
    warn(["Send it also when tests fail", "Nhớ gửi cả khi test lỗi"], ["Without `if: always()` (or `after_script`, `post { always }`) the step is skipped exactly when you need it.", "Thiếu `if: always()` (hoặc `after_script`, `post { always }`) thì bước này bị bỏ qua đúng lúc bạn cần nhất."]),
    h2("Link results to test cases", "Nối kết quả với test case"),
    p(
      "Put the code of the test case in the test's name, for example `refuses an expired card @SNC2210`. In languages without spaces in names, `test_SNC2210_expired_card` works too. The result is linked to that case and updates its last result.",
      "Ghi mã test case vào tên test, ví dụ `refuses an expired card @SNC2210`. Với ngôn ngữ không cho dấu cách trong tên, `test_SNC2210_expired_card` cũng được. Kết quả sẽ nối với case đó và cập nhật kết quả gần nhất.",
    ),
    h2("What Veriqa reads", "Veriqa đọc được gì"),
    list(
      ["Name, suite, file, duration, error message, stack trace and output of every test.", "Tên, suite, file, thời lượng, thông báo lỗi, stack trace và output của từng test."],
      ["A test that failed and then passed when it was repeated (Maven, Gradle, pytest) is **Flaky**.", "Test lỗi rồi pass khi chạy lại (Maven, Gradle, pytest) được tính là **Flaky**."],
      ["Failures are grouped by cause, flaky tests are scored and the report by email counts them, exactly as with Playwright.", "Lỗi được gom theo nguyên nhân, test chập chờn được chấm điểm và báo cáo qua email có tính, y như với Playwright."],
      ["Limits of one upload: 20 MB, 300 files, 5,000 tests.", "Giới hạn mỗi lần gửi: 20 MB, 300 file, 5.000 test."],
    ),
    note(["Using Playwright?", "Bạn dùng Playwright?"], ["Prefer the *Playwright reporter*: it also sends steps, screenshots, videos and traces, which JUnit XML cannot hold.", "Nên dùng *Playwright reporter*: nó còn gửi các bước, ảnh chụp, video và trace, những thứ JUnit XML không chứa được."]),
  ],
};

export const SCHEDULES: SrcArticle = {
  id: "schedules",
  cat: CAT.run,
  title: ["Scheduled runs & test report (Team)", "Hẹn giờ chạy test & báo cáo (Team)"],
  desc: ["Run the automated tests at night and read in the morning what broke.", "Chạy test tự động ban đêm và sáng ra đọc xem có gì hỏng."],
  blocks: [
    h2("Run tests at a set time", "Chạy test theo giờ hẹn"),
    steps(
      [["Connect GitHub", "Kết nối GitHub"], ["A schedule starts the workflow of the connected repository. See *GitHub Actions*.", "Lịch hẹn khởi chạy workflow của repo đã kết nối. Xem bài *GitHub Actions*."]],
      [["Add a schedule", "Thêm lịch"], ["Test Executions → **Schedules & report** → **Add schedule**: time, days of the week and time zone.", "Test Executions → **Schedules & report** → **Add schedule**: giờ, các ngày trong tuần và múi giờ."]],
      [["Narrow it down (optional)", "Thu hẹp phạm vi (tuỳ chọn)"], ["Pick another branch. Under **What to run**, keep the workflow's default, choose **suites and folders** (the automated tests in them when the run starts), or give a tag or name such as `@smoke`. The choice is sent as the workflow input `grep`.", "Chọn nhánh khác. Ở **Chạy gì**, giữ theo workflow, chọn **suite và thư mục** (các test tự động có trong đó lúc chạy), hoặc nhập tag hay tên như `@smoke`. Lựa chọn được gửi qua input `grep` của workflow."]],
    ),
    list(
      ["A project can have up to 10 schedules. Switch one off to pause it, or press **Run now** to try it.", "Mỗi project có tối đa 10 lịch. Tắt công tắc để tạm dừng, hoặc bấm **Run now** để chạy thử."],
      ["If GitHub refuses to start the run, the reason stays on the schedule and the admins are notified.", "Nếu GitHub không cho chạy, lý do được giữ ngay trên lịch và admin nhận thông báo."],
      ["A run that brings no results within three hours is marked **Cancelled**, so it does not wait for ever.", "Run không có kết quả gửi về trong ba giờ sẽ chuyển sang **Cancelled**, không treo mãi."],
    ),
    h2("The report", "Báo cáo"),
    p(
      "**Schedules & report** → **Test report** sends a summary by email, to Slack, or both, at the time you choose. It covers everything since the last report. **Send it** decides whether it also comes when everything passed, or only when something fails.",
      "**Schedules & report** → **Test report** gửi bản tóm tắt qua email, Slack hoặc cả hai, vào giờ bạn chọn. Nội dung tính từ báo cáo trước đến lúc gửi. Mục **Khi nào gửi** quyết định gửi cả khi mọi test đều đạt, hay chỉ khi có lỗi.",
    ),
    table(
      [["Section", "Phần"], ["What it lists", "Liệt kê gì"]],
      [["New failures", "Lỗi mới"], ["Tests that fail now and did not fail the last time they ran before this period.", "Test đang lỗi mà lần chạy trước khoảng này chưa lỗi."]],
      [["Still failing", "Vẫn đang lỗi"], ["Tests that failed before and fail again.", "Test đã lỗi từ trước và vẫn lỗi."]],
      [["Fixed", "Đã sửa xong"], ["Tests that failed before and pass now.", "Test trước đó lỗi, giờ đã pass."]],
      [["Needs a look", "Cần xem"], ["Scheduled runs that could not start or brought no results.", "Lịch hẹn không chạy được hoặc không có kết quả gửi về."]],
    ),
    list(
      ["Only the newest result of each test counts, so a test fixed during the day is not reported as failing.", "Chỉ tính kết quả mới nhất của mỗi test, nên test sửa xong trong ngày không bị báo là đang lỗi."],
      ["Tests in quarantine are left out. Every automated run counts: scheduled, started by a push, or imported.", "Test đang cách ly không được tính. Mọi run tự động đều tính: theo lịch, do push, hoặc nhập từ file."],
      ["Nothing is sent when no test ran and nothing went wrong.", "Không có test nào chạy và cũng không có sự cố thì không gửi gì."],
      ["Everybody gets it in their own language. **Send one to me now** shows you what it looks like.", "Mỗi người nhận theo ngôn ngữ của mình. **Send one to me now** gửi thử cho bạn xem."],
    ),
  ],
};

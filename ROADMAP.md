# Veriqa — Kế hoạch triển khai thật (Phase 2+)

> Prototype UI (Phase 1) đã xong. Kế hoạch dưới đây là để **biến prototype thành sản phẩm chạy thật**, cho **1 người làm**, sắp xếp **từ dễ đến khó**.
> Mỗi giai đoạn đều tạo ra thứ **dùng được ngay**, không phải chờ làm xong hết.
> ⚠️ Chỉ bắt đầu khi bạn duyệt. Ước lượng thời gian là cho 1 người full-time có AI hỗ trợ code (làm bán thời gian thì ×2).

## Nguyên tắc chung

- **Giữ nguyên UI đã duyệt**, chỉ thay dữ liệu giả (`lib/mock-data.ts`) bằng dữ liệu thật, từng màn một.
- **Rẻ trước, mở rộng sau**: chạy trên máy hoặc gói miễn phí; AI dùng API key của bạn (hoặc khách tự gắn key – BYOK).
- **Không tự chạy trình duyệt hộ khách** cho tới giai đoạn cuối: khách chạy Playwright trên CI của họ, Veriqa nhận kết quả.
- Tech stack: Next.js (đang dùng) · Postgres (Supabase hoặc Docker local) · Drizzle ORM · Auth.js · Claude API · Cloudflare R2 (lưu ảnh/trace).

---

## Giai đoạn 0 — Nền móng ⭐ (dễ) · ~1–2 tuần

**Mục tiêu:** có database, đăng nhập, project thật.

- [ ] Khởi tạo git repo, môi trường `.env`, Docker Postgres chạy local
- [ ] Schema lõi: `workspace`, `user`, `member`, `project`, `suite`, `test_case`, `test_step`, `tag`
- [ ] Đăng nhập (email magic link hoặc Google) bằng Auth.js
- [ ] Màn **Projects** + **Settings → Workspace/Profile** đọc/ghi DB thật
- [ ] Seed dữ liệu mẫu (dùng lại mock data hiện có)

**Xong khi:** đăng nhập được, tạo/sửa/xoá project và lưu thật sau khi tải lại trang.
**Chi phí:** 0 ₫ (chạy local).

## Giai đoạn 1 — Quản lý Test Case ⭐ (dễ) · ~2–3 tuần

**Mục tiêu:** dùng Veriqa thay Excel/Testomat cho việc quản lý test hằng ngày — **chưa cần AI**.

- [ ] Suites view: cây suite, thêm/sửa/xoá test, Markdown & BDD (Gherkin), tag, priority
- [ ] Bảng Test Cases: search, filter, sort, bulk actions, phân trang ở server
- [ ] Export CSV/Excel (đã có) + **Import CSV/Excel**
- [ ] Lịch sử chỉnh sửa (ai sửa gì, khi nào)

**Xong khi:** bạn tự quản lý được 100+ test case của một dự án thật.
**Chi phí:** 0 ₫.

## Giai đoạn 2 — Requirement + AI sinh test ⭐⭐ (dễ–vừa) · ~2–3 tuần

**Mục tiêu:** tính năng "wow" đầu tiên, dùng AI thật.

- [ ] Upload PDF/DOCX/TXT/MD → trích text (`pdf-parse`, `mammoth`)
- [ ] Claude phân tích: tóm tắt, acceptance criteria, rủi ro (structured output JSON)
- [ ] **AI Test Generator** thật: sinh scenarios + test cases, Accept/Reject → lưu vào suite
- [ ] Traceability requirement ↔ test case, tính coverage
- [ ] Settings → AI: nhập API key (BYOK), giới hạn chi tiêu/tháng, chọn model rẻ cho việc nhẹ

**Xong khi:** từ 1 file SRS sinh ra test case dùng được, chi phí < 2.000 ₫/lần.
**Chi phí:** tiền API theo lượng dùng (vài chục–vài trăm nghìn ₫/tháng cho 1 người).

## Giai đoạn 3 — Nhận kết quả Playwright ⭐⭐ (vừa) · ~3–4 tuần

**Mục tiêu:** dashboard và executions chạy bằng số liệu thật → **MVP bán thử được**.

- [ ] Gói npm `@veriqa/playwright-reporter`: gửi kết quả, log, screenshot, trace về Veriqa bằng API token
- [ ] API nhận kết quả + lưu file lên R2/Supabase Storage
- [ ] Màn **Executions** + **Execution detail** (results, logs, screenshots, timeline) thật
- [ ] **Overview** + **Reports & Analytics** tính từ dữ liệu thật
- [ ] Mẫu GitHub Actions / GitLab CI để khách copy

**Xong khi:** CI của một dự án thật đẩy kết quả lên Veriqa sau mỗi lần chạy.
**Chi phí:** 0–300k ₫/tháng (lưu trữ file).
🎯 **Mốc quan trọng:** sau giai đoạn này, mời **3–5 team QA dùng thử miễn phí** để lấy phản hồi.

## Giai đoạn 4 — AI Failure Analysis + Flaky ⭐⭐ (vừa) · ~2–3 tuần

- [ ] Khi run fail: gửi error, stack trace, log, lịch sử test cho Claude → phân loại + giả thuyết (tách **bằng chứng** vs **giả thuyết AI**)
- [ ] Gom nhiều lỗi cùng nguyên nhân thành 1 cluster
- [ ] Phát hiện **flaky** bằng thống kê lịch sử (không cần AI) + nút cách ly (quarantine)
- [ ] AI Assistant (⌘J) trả lời thật dựa trên dữ liệu workspace

**Xong khi:** mỗi run fail có phân tích trong < 1 phút.

## Giai đoạn 5 — Tích hợp: Notion, Jira, Testomat, MCP Server ⭐⭐⭐ (vừa) · ~3–4 tuần

- [ ] Import từ **Notion** (Notion API/MCP) vào Requirements, có đồng bộ khi trang đổi
- [ ] Import test từ **Jira (Xray/Zephyr)** và **Testomat** (API/MCP) + map trường + phát hiện trùng
- [ ] Tạo bug sang **Jira**, thông báo **Slack**
- [ ] **Veriqa MCP Server**: bắt đầu với tool chỉ-đọc (`search_test_cases`, `get_execution`, `analyze_failure`), sau đó `run_tests`
- [ ] Màn Settings → MCP Server & Integrations thật

**Xong khi:** dev hỏi được Veriqa ngay trong Claude Code/Cursor.

## Giai đoạn 6 — Automation Scripts ⭐⭐⭐ (vừa–khó) · ~3–4 tuần

- [ ] AI sinh script Playwright từ test case (theo Page Object của repo)
- [ ] GitHub App: đọc repo test, mở Pull Request chứa script mới
- [ ] Trình soạn code (Monaco) + review & approve

## Giai đoạn 7 — PR Impact Analysis ⭐⭐⭐⭐ (khó) · ~3–5 tuần

- [ ] GitHub App webhook: nhận PR, lấy diff
- [ ] Bản 1 (dễ hơn): map file → test bằng tag/đường dẫn + lịch sử fail
- [ ] Bản 2: map bằng **code coverage** thật từ các lần chạy
- [ ] Điểm rủi ro PR + bot comment + check trên GitHub

## Giai đoạn 8 — Self-Healing ⭐⭐⭐⭐ (khó) · ~3–4 tuần

- [ ] Reporter chụp DOM snapshot khi locator fail
- [ ] AI đề xuất locator mới + độ tin cậy
- [ ] Chạy lại để xác minh (qua CI của khách) → mở PR sửa script

## Giai đoạn 9 — Visual Regression AI ⭐⭐⭐⭐ (khó) · ~3–4 tuần

- [ ] Lưu baseline screenshot, so pixel (`pixelmatch`) — phần này dễ
- [ ] AI phân loại vùng khác biệt (regression / chủ đích / nhiễu) — phần này khó
- [ ] Approve baseline, mask vùng động

## Giai đoạn 10 — AI Explorer + chạy test hộ khách ⭐⭐⭐⭐⭐ (khó nhất) · 1–2 tháng

- [ ] Hạ tầng trình duyệt chạy hộ (hosted runners), cách ly an toàn
- [ ] Agent tự khám phá app (vòng lặp AI + Playwright), guardrails, giới hạn thời gian/chi phí
- [ ] Billing & thanh toán (VNPay/MoMo/Stripe), SSO doanh nghiệp

**Chi phí tăng rõ** ở giai đoạn này (server chạy trình duyệt) → chỉ làm khi đã có doanh thu.

---

## Tóm tắt lộ trình

| Giai đoạn | Nội dung | Độ khó | Thời gian | Kết quả |
|---|---|---|---|---|
| 0 | Nền móng: DB, đăng nhập, project | ⭐ | 1–2 tuần | App chạy thật |
| 1 | Quản lý test case | ⭐ | 2–3 tuần | Thay được Excel |
| 2 | Requirement + AI sinh test | ⭐⭐ | 2–3 tuần | Tính năng AI đầu tiên |
| 3 | Nhận kết quả Playwright | ⭐⭐ | 3–4 tuần | **MVP – mời dùng thử** |
| 4 | AI phân tích lỗi + flaky | ⭐⭐ | 2–3 tuần | Khác biệt rõ |
| 5 | Notion/Jira/Testomat + MCP Server | ⭐⭐⭐ | 3–4 tuần | Kết nối hệ sinh thái |
| 6 | AI sinh Playwright script | ⭐⭐⭐ | 3–4 tuần | Tự động hoá |
| 7 | PR Impact Analysis | ⭐⭐⭐⭐ | 3–5 tuần | CI nhanh hơn |
| 8 | Self-Healing | ⭐⭐⭐⭐ | 3–4 tuần | Giảm bảo trì |
| 9 | Visual Regression AI | ⭐⭐⭐⭐ | 3–4 tuần | Bắt lỗi giao diện |
| 10 | AI Explorer + hosted runners | ⭐⭐⭐⭐⭐ | 1–2 tháng | Agent tự test |

**MVP (giai đoạn 0–3): khoảng 2–3 tháng full-time.** Toàn bộ: khoảng 9–12 tháng.

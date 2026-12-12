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

- [x] Khởi tạo git repo, môi trường `.env`, Postgres chạy local
- [x] Schema lõi: `workspace`, `user`, `member`, `project`, `suite`, `test_case`, `test_step`, `tag`
- [x] Đăng nhập — **đã đổi**: tự làm email + mật khẩu, xác thực email bằng OTP, session cookie (không dùng Auth.js; Google/magic link để sau)
- [x] Màn **Projects** + **Settings → Workspace/Profile** đọc/ghi DB thật
- [x] Seed dữ liệu mẫu (dùng lại mock data hiện có)

**Xong khi:** đăng nhập được, tạo/sửa/xoá project và lưu thật sau khi tải lại trang.
**Trạng thái:** ✅ Hoàn thành 2026-11-27.
**Chi phí:** 0 ₫ (chạy local).

## Giai đoạn 1 — Quản lý Test Case ⭐ (dễ) · ~2–3 tuần

**Mục tiêu:** dùng Veriqa thay Excel/Testomat cho việc quản lý test hằng ngày — **chưa cần AI**.

- [x] Suites view: cây suite, thêm/sửa/xoá test, Markdown & BDD (Gherkin), tag, priority
- [x] Bảng Test Cases: search, filter, sort, bulk actions, phân trang ở server
- [x] Export CSV/Excel (đã có) + **Import CSV/Excel**
- [x] Lịch sử chỉnh sửa (ai sửa gì, khi nào)

**Xong khi:** bạn tự quản lý được 100+ test case của một dự án thật.
**Trạng thái:** ✅ Code xong 2026-11-27 (BE + FE). Còn lại: bạn dùng thử với 100+ test case thật.
**Chi phí:** 0 ₫.

## Giai đoạn 2 — Requirement + AI sinh test ⭐⭐ (dễ–vừa) · ~2–3 tuần

**Mục tiêu:** tính năng "wow" đầu tiên, dùng AI thật.

- [x] Upload PDF/DOCX/TXT/MD → trích text (`pdf-parse`, `mammoth`)
- [x] Claude phân tích: tóm tắt, acceptance criteria, rủi ro (structured output JSON)
- [x] **AI Test Generator** thật: sinh scenarios + test cases, Accept/Reject → lưu vào suite
- [x] Traceability requirement ↔ test case, tính coverage
- [x] ~~Settings → AI: nhập API key (BYOK), giới hạn chi tiêu/tháng, chọn model rẻ cho việc nhẹ~~ → **đã đổi**: AI do platform cấu hình trên server (key Anthropic/OpenAI/Gemini, `AI_MODEL`, `AI_MONTHLY_BUDGET_USD` mỗi workspace, `AI_CASES_PER_CALL`); client không chọn gì

**Xong khi:** từ 1 file SRS sinh ra test case dùng được, chi phí < 2.000 ₫/lần.
**Trạng thái:** ✅ Hoàn thành 2026-11-28 (BE + FE, 70 e2e với AI giả lập). Chạy thật với **Gemini 3 Flash**: phân tích 9 s ($0,006) + sinh test 76 s ($0,066) ≈ **1.900 ₫/lần** theo giá trả phí (key free = 0 ₫, nhưng chỉ 20 lượt gọi/ngày). Sinh test chia 2 bước (dàn ý → viết case song song theo lô), tối đa 100 case/lần. Còn lại: bạn đánh giá chất lượng case trên SRS thật của dự án. Notion import để Phase 5.
**Chi phí:** tiền API theo lượng dùng (vài chục–vài trăm nghìn ₫/tháng cho 1 người).

## Giai đoạn 3 — Chạy test: thủ công (3a) + nhận kết quả Playwright (3b) ⭐⭐ (vừa) · ~4–5 tuần

**Mục tiêu:** dashboard và executions chạy bằng số liệu thật → **MVP bán thử được**.

### 3a — Manual Test Run (làm trước)

- [x] Tạo test run: chọn tất cả / theo suite / case đã chọn, môi trường, build, người thực hiện
- [x] Màn thực thi: đánh dấu **từng bước và cả case** — Passed / Failed / Blocked / Skipped / Retest / Untested (phím 1–5, J/K, tự chuyển case)
- [x] Bằng chứng: upload ảnh/video/log (≤ 25 MB, lưu **Cloudflare R2**), kết quả thực tế theo bước và theo case
- [x] Comment trên từng kết quả; giao case cho người test; bulk đổi trạng thái/người test
- [x] Hoàn thành / mở lại run, **Rerun** các case Failed/Blocked/Retest, tab "Runs" trong test case
- [x] Tài khoản Cloudflare R2 + bucket `veriqa` (đã chạy 2026-11-28)
- [x] Xuất báo cáo run: Excel (.xlsx: Summary, Results, Steps) + PDF (bấm là tải file, tạo ngay trên trình duyệt)
- [x] Select all + đổi trạng thái/người test hàng loạt trong run

**Trạng thái 3a:** ✅ Xong 2026-11-28 (BE + FE, 92 e2e, file lưu trên R2).

### 3b — Nhận kết quả Playwright từ CI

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

- [x] Import từ **Notion** (Notion API/MCP) vào Requirements, có đồng bộ khi trang đổi
- [x] ~~Import test từ **Testomat**~~ → **bỏ** (2026-12-11, không cần)
- [x] ~~Tạo bug sang Jira~~ → **đã đổi** (2026-12-11): quản lý bug ngay trong Veriqa; thông báo **Slack** khi run fail
- [x] **Veriqa MCP Server**: bắt đầu với tool chỉ-đọc (`search_test_cases`, `get_execution`, `analyze_failure`), sau đó `run_tests`
- [x] Màn Settings → MCP Server & Integrations thật

**Xong khi:** dev hỏi được Veriqa ngay trong Claude Code/Cursor.

## Giai đoạn 6 — Automation Scripts ⭐⭐⭐ (vừa–khó) · ~3–4 tuần

- [ ] AI sinh script Playwright từ test case (theo Page Object của repo)
- [ ] GitHub App: đọc repo test, mở Pull Request chứa script mới
- [ ] Trình soạn code (Monaco) + review & approve

## Giai đoạn 7 — PR Impact Analysis ⭐⭐⭐⭐ (khó) · ~3–5 tuần

- [ ] GitHub App webhook: nhận PR, lấy diff
- [x] Bản 1 (dễ hơn): map file → test bằng tag/đường dẫn + lịch sử fail
- [ ] Bản 2: map bằng **code coverage** thật từ các lần chạy
- [ ] Điểm rủi ro PR + bot comment + check trên GitHub

## Giai đoạn 8 — Self-Healing ⭐⭐⭐⭐ (khó) · ~3–4 tuần

- [x] Page snapshot khi locator fail (Playwright tự đính kèm `error-context.md`, không cần đổi reporter)
- [x] AI đề xuất locator mới + độ tin cậy (kiểm tra lại với snapshot)
- [x] Mở PR sửa locator + "Verify on CI" (workflow_dispatch trên nhánh PR); chưa có: tự quét khi CI xong

## Giai đoạn 9 — Visual Regression AI ⭐⭐⭐⭐ (khó) · ~3–4 tuần

- [x] Lưu baseline screenshot, so pixel (`pixelmatch`) — phần này dễ
- [x] AI phân loại vùng khác biệt (regression / chủ đích / nhiễu) — phần này khó
- [x] Approve baseline, mask vùng động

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

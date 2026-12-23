"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Check, Clock3, Copy, FileText, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DocumentActions,
  InfoCallout,
  KeyPoints,
  LegalTable,
  Prose,
  PublicPage,
  Section,
} from "@/components/legal/public-page";
import { usePreferences } from "@/lib/i18n";
import { LEGAL } from "@/lib/legal";

export function PrivacyContent() {
  const { locale } = usePreferences();
  const isVi = locale === "vi";
  const [copiedTemplate, setCopiedTemplate] = React.useState(false);

  const sections = isVi
    ? [
        { id: "who", label: "Vai trò kiểm soát & xử lý" },
        { id: "collect", label: "Dữ liệu chúng tôi thu thập" },
        { id: "use", label: "Mục đích & Cơ sở pháp lý" },
        { id: "processors", label: "Bên xử lý dữ liệu (Sub-processors)" },
        { id: "cookies", label: "Cookie & Bộ nhớ trình duyệt" },
        { id: "security", label: "Kiến trúc bảo mật" },
        { id: "retention", label: "Thời hạn lưu trữ & Xóa dữ liệu" },
        { id: "rights", label: "Quyền của bạn (NĐ 13 & GDPR)" },
        { id: "children", label: "Trẻ vị thành niên & Chuyển dữ liệu" },
        { id: "changes", label: "Thay đổi & Liên hệ" },
      ]
    : [
        { id: "who", label: "Controller vs. Processor" },
        { id: "collect", label: "Data Inventory" },
        { id: "use", label: "Purposes & Legal Bases" },
        { id: "processors", label: "Sub-processors" },
        { id: "cookies", label: "Cookies & Local Storage" },
        { id: "security", label: "Security Architecture" },
        { id: "retention", label: "Retention & Deletion" },
        { id: "rights", label: "Your Rights (Decree 13 & GDPR)" },
        { id: "children", label: "Children & Transfers" },
        { id: "changes", label: "Changes & Contact" },
      ];

  const S = Object.fromEntries(sections.map((s, i) => [s.id, { id: s.id, n: i + 1, title: s.label }]));

  const copyRequestTemplate = async () => {
    const template = isVi
      ? `Tiêu đề: Yêu cầu thực hiện quyền dữ liệu cá nhân — Veriqa\n\nKính gửi bộ phận Bảo mật (${LEGAL.privacyEmail}),\nEmail tài khoản của tôi: [nhập email tài khoản]\nLoại yêu cầu: [Trích xuất dữ liệu / Chỉnh sửa / Xóa tài khoản]\nChi tiết bổ sung: [nếu có]`
      : `Subject: Personal Data Rights Request — Veriqa\n\nHello Privacy Team (${LEGAL.privacyEmail}),\nAccount email: [your account email]\nRequest type: [Access & Export / Rectification / Erasure]\nAdditional details: [optional]`;
    try {
      await navigator.clipboard.writeText(template);
      setCopiedTemplate(true);
      window.setTimeout(() => setCopiedTemplate(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <PublicPage
      eyebrow={isVi ? `Quyền riêng tư · ${LEGAL.version}` : `Privacy · ${LEGAL.version}`}
      title={isVi ? "Chính sách bảo mật" : "Privacy Policy"}
      description={
        isVi
          ? `Minh bạch cách ${LEGAL.product} thu thập, mã hóa, lưu trữ và bảo vệ dữ liệu tài khoản cùng tài sản QA của đội ngũ bạn.`
          : `Transparent breakdown of what data ${LEGAL.product} collects, how it is hashed and stored, who processes it, and how you stay in control.`
      }
      meta={
        <>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1">
            <CalendarDays className="size-3.5 text-primary" aria-hidden="true" />
            {isVi ? `Hiệu lực: ${LEGAL.effectiveDateVi}` : `Effective ${LEGAL.effectiveDate}`}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1">
            <Clock3 className="size-3.5 text-primary" aria-hidden="true" />
            {isVi ? "7 phút đọc" : "7 min read"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1">
            <ShieldCheck className="size-3.5 text-pass" aria-hidden="true" />
            {isVi ? "Nghị định 13/2023/NĐ-CP · GDPR" : "Decree 13/2023/ND-CP · GDPR"}
          </span>
        </>
      }
      actions={<DocumentActions locale={locale} />}
      toc={sections}
    >
      <Prose>
        <KeyPoints
          title={isVi ? "Tóm tắt nguyên tắc bảo vệ dữ liệu" : "Privacy in four commitments"}
          points={
            isVi
              ? [
                  <React.Fragment key={0}>
                    Chỉ thu thập dữ liệu tối thiểu để vận hành tài khoản & workspace — <strong>không phục vụ quảng cáo</strong>.
                  </React.Fragment>,
                  <React.Fragment key={1}>
                    <strong>Không bán</strong> dữ liệu cá nhân và tuyệt đối không gắn cookie theo dõi bên thứ ba.
                  </React.Fragment>,
                  <React.Fragment key={2}>
                    Nội dung workspace thuộc về tổ chức của bạn; <strong>không dùng để train AI</strong>.
                  </React.Fragment>,
                  <React.Fragment key={3}>
                    File Excel/CSV import test case được <strong>đọc ngay trên trình duyệt</strong>, không upload file thô lên server.
                  </React.Fragment>,
                ]
              : [
                  <React.Fragment key={0}>
                    We collect only what is needed to run accounts & workspaces — <strong>zero advertising use</strong>.
                  </React.Fragment>,
                  <React.Fragment key={1}>
                    We <strong>never sell</strong> personal data and use zero third-party analytics or ad tracking cookies.
                  </React.Fragment>,
                  <React.Fragment key={2}>
                    Workspace QA content belongs to your organisation and is <strong>never used to train AI models</strong>.
                  </React.Fragment>,
                  <React.Fragment key={3}>
                    Imported Excel/CSV spreadsheets are <strong>parsed locally in your browser</strong>; raw files stay on your device.
                  </React.Fragment>,
                ]
          }
        />

        <Section {...S.who}>
          {isVi ? (
            <p>
              {LEGAL.entity} đóng vai trò là <strong>Bên kiểm soát dữ liệu</strong> đối với thông tin tài khoản và phiên đăng nhập của bạn. Đối với dữ liệu QA do workspace tạo ra (dự án, test case, yêu cầu, trace Playwright), tổ chức/chủ sở hữu workspace là bên quyết định nội dung lưu trữ và chúng tôi xử lý dữ liệu đó theo chỉ dẫn của tổ chức.
            </p>
          ) : (
            <p>
              {LEGAL.entity} acts as the <strong>Data Controller</strong> for account profile and authentication session data. For workspace content (projects, test cases, requirements, Playwright traces), your organisation determines what is stored and we act as a <strong>Data Processor</strong> on its behalf.
            </p>
          )}
        </Section>

        <Section {...S.collect}>
          {isVi ? (
            <>
              <p>Bảng dưới đây liệt kê chính xác các nhóm dữ liệu kỹ thuật được lưu trong hệ thống:</p>
              <LegalTable
                headers={["Nhóm dữ liệu", "Trường thông tin cụ thể", "Cách bảo vệ / Ghi chú"]}
                rows={[
                  ["Tài khoản", "Họ tên, email, mật khẩu, avatar, màu đại diện, ngôn ngữ (VI/EN), giao diện, múi giờ.", "Mật khẩu chỉ lưu dưới dạng scrypt hash có salt; hệ thống không bao giờ lưu plain-text."],
                  ["Mã OTP & Reset", "Mã xác thực email 6 số và token đặt lại mật khẩu.", "Chỉ lưu hash có khóa (keyed hash), tự hết hạn chỉ sau vài phút."],
                  ["Workspace & QA", "Thành viên, vai trò, lời mời, dự án, suites, test cases, revisions, requirements, kết quả chạy.", "Kiểm tra phân quyền RBAC trên mọi API request."],
                  ["Import bảng tính", "Các dòng test case bạn chọn xác nhận khi import từ Excel/CSV.", "File gốc được đọc cục bộ trong trình duyệt; file thô không gửi lên máy chủ."],
                  ["Phiên & Log kỹ thuật", "Bản ghi session, địa chỉ IP, đường dẫn API, mã lỗi và thời gian request.", "Phục vụ duy trì đăng nhập, giới hạn tốc độ (rate-limit) và điều tra sự cố."],
                ]}
              />
            </>
          ) : (
            <>
              <p>The inventory below documents the exact categories of data processed by the platform:</p>
              <LegalTable
                headers={["Category", "Specific Fields", "Protection & Engineering Notes"]}
                rows={[
                  ["Account Profile", "Name, email, password, avatar, accent colour, locale (EN/VI), theme, timezone.", "Passwords are stored exclusively as salted scrypt hashes; plaintext is never persisted."],
                  ["Verification & Reset", "6-digit email verification codes and password-reset tokens.", "Stored only as keyed hashes with short TTL measured in minutes."],
                  ["Workspace & QA Data", "Memberships, roles, invitations, projects, suites, test cases, revision history, requirements, test runs.", "Workspace membership & role checks are enforced on every API request."],
                  ["Spreadsheet Imports", "Only the confirmed rows mapped from imported Excel/CSV files.", "Files are parsed locally in your browser; raw spreadsheets are not uploaded."],
                  ["Session & Security Logs", "Session expiry metadata, IP address, HTTP path, status code, error traces.", "Used strictly for authentication continuity, rate limiting, and security auditing."],
                ]}
              />
            </>
          )}
        </Section>

        <Section {...S.use}>
          {isVi ? (
            <ul>
              <li><strong>Cung cấp Dịch vụ (Thực hiện hợp đồng):</strong> xác thực đăng nhập, quản lý workspace, đồng bộ GitHub CI và lưu lịch sử kiểm thử.</li>
              <li><strong>Gửi email giao dịch thiết yếu:</strong> mã OTP xác thực, đặt lại mật khẩu và lời mời tham gia workspace. Không gửi email quảng cáo nếu chưa có đồng ý.</li>
              <li><strong>Bảo vệ an toàn hệ thống (Lợi ích hợp pháp):</strong> chống brute-force mật khẩu, rate-limiting API và phát hiện lỗi vận hành.</li>
              <li><strong>Tuân thủ nghĩa vụ pháp lý</strong> khi có yêu cầu hợp pháp từ cơ quan có thẩm quyền.</li>
            </ul>
          ) : (
            <ul>
              <li><strong>Delivering the Service (Contract):</strong> sign-in, workspace collaboration, test management, CI integrations, and revision history.</li>
              <li><strong>Transactional service emails:</strong> OTP verification codes, password resets, and workspace invitations — never marketing without consent.</li>
              <li><strong>Security & reliability (Legitimate interest):</strong> brute-force throttling, abuse prevention, and diagnostics.</li>
              <li><strong>Legal compliance:</strong> fulfilling binding legal obligations where applicable.</li>
            </ul>
          )}
        </Section>

        <Section {...S.processors}>
          {isVi ? (
            <>
              <p>Chúng tôi chỉ chia sẻ dữ liệu với hạ tầng kỹ thuật cần thiết để vận hành hệ thống:</p>
              <LegalTable
                headers={["Nhóm nhà cung cấp", "Phạm vi xử lý", "Điều kiện kích hoạt"]}
                rows={[
                  ["Hạ tầng & PostgreSQL", "Lưu trữ cơ sở dữ liệu dự án, tài khoản và lịch sử chạy.", "Luôn kích hoạt khi bạn dùng Dịch vụ."],
                  ["Lưu trữ đối tượng (R2 / Storage)", "Lưu file yêu cầu SRS/PRD và ảnh/trace minh chứng chạy test.", "Khi bạn tải lên tài liệu hoặc reporter đẩy artifacts."],
                  ["SMTP Email Delivery", "Gửi email mã xác thực, reset mật khẩu và lời mời nhóm.", "Khi phát sinh tác vụ xác thực hoặc mời thành viên."],
                  ["Nhà cung cấp mô hình AI", "Phân tích yêu cầu, sinh test case, phân tích lỗi, review pull request và trả lời trợ lý.", "Chỉ gửi phần nội dung cần thiết khi một tính năng AI được dùng."],
                  ["GitHub API", "Đọc repository và pull request, kích hoạt workflow CI, ghi trạng thái lên pull request.", "Chỉ khi quản trị viên kết nối GitHub."],
                  ["Thanh toán (SePay, ngân hàng)", "Đối soát chuyển khoản VietQR với đơn hàng để kích hoạt gói.", "Chỉ khi workspace mua gói trả phí. Veriqa không lưu thông tin thẻ."],
                  ["Đăng nhập Google / Microsoft", "Xác minh danh tính khi bạn chọn đăng nhập bằng các tài khoản này.", "Chỉ khi bạn chọn cách đăng nhập đó."],
                  ["Slack, Notion", "Gửi cảnh báo lần chạy lỗi; nhập tài liệu yêu cầu.", "Chỉ khi quản trị viên bật tích hợp tương ứng."],
                ]}
              />
            </>
          ) : (
            <>
              <p>We share data solely with infrastructure sub-processors required to run the platform under strict contractual safeguards:</p>
              <LegalTable
                headers={["Sub-processor Category", "Processing Scope", "When Triggered"]}
                rows={[
                  ["Hosting & PostgreSQL", "Stores workspace projects, test cases, users, and execution records.", "Always active while using the Service."],
                  ["Object Storage (R2 / Local)", "Stores uploaded SRS/PRD files and Playwright evidence artifacts.", "When documents or test run artifacts are uploaded."],
                  ["SMTP Email Delivery", "Delivers verification OTPs, password resets, and invitations.", "Triggered on auth actions and workspace invites."],
                  ["AI model providers", "Analyses requirements, drafts test cases, explains failures, reviews pull requests and answers the assistant.", "Only the content needed, when an AI feature is used."],
                  ["GitHub API", "Reads repositories and pull requests, starts CI workflows, writes pull request statuses.", "Only when an admin connects GitHub."],
                  ["Payments (SePay, banks)", "Matches VietQR bank transfers to orders to start a plan.", "Only when a workspace buys a paid plan. Veriqa never stores card details."],
                  ["Google / Microsoft sign-in", "Confirms who you are when you sign in with those accounts.", "Only when you choose that way of signing in."],
                  ["Slack, Notion", "Posts failed-run alerts; imports requirement documents.", "Only when an admin turns the integration on."],
                ]}
              />
            </>
          )}
        </Section>

        <Section {...S.cookies}>
          {isVi ? (
            <LegalTable
              headers={["Tên khóa / Cookie", "Loại", "Mục đích"]}
              rows={[
                [<code>veriqa_session</code>, "Cookie thiết yếu (HTTP-only)", "Duy trì phiên đăng nhập an toàn; không thể tắt nếu muốn đăng nhập."],
                [<code>veriqa.locale</code>, "Local Storage", "Ghi nhớ lựa chọn ngôn ngữ giao diện (VI hoặc EN)."],
                [<code>veriqa.density</code>, "Local Storage", "Ghi nhớ chế độ hiển thị bảng dữ liệu (thoải mái / thu gọn)."],
                [<code>theme</code>, "Local Storage", "Ghi nhớ giao diện Sáng / Tối bạn đã chọn."],
              ]}
            />
          ) : (
            <LegalTable
              headers={["Key / Cookie", "Storage Type", "Purpose"]}
              rows={[
                [<code>veriqa_session</code>, "Essential Cookie (HTTP-only)", "Maintains your authenticated session securely; required for sign-in."],
                [<code>veriqa.locale</code>, "Local Storage", "Remembers your preferred interface language (EN or VI)."],
                [<code>veriqa.density</code>, "Local Storage", "Remembers your preferred table density (comfortable or compact)."],
                [<code>theme</code>, "Local Storage", "Remembers your selected Light or Dark appearance."],
              ]}
            />
          )}
          <p>
            {isVi
              ? "Không có cookie quảng cáo, pixel theo dõi hay trình phân tích hành vi bên thứ ba."
              : "We do not set advertising cookies, tracking pixels, or third-party behavioral analytics cookies."}
          </p>
        </Section>

        <Section {...S.security}>
          <InfoCallout title={isVi ? "Các lớp bảo vệ mặc định trong kiến trúc Veriqa" : "Security controls built into Veriqa"} tone="pass">
            {isVi
              ? "Kết nối HTTPS/TLS trên môi trường production; mật khẩu băm bằng scrypt kèm salt; token phiên, mã OTP và API token chỉ lưu dưới dạng hash; giới hạn tần suất request trên toàn bộ endpoint nhạy cảm; kiểm tra quyền workspace trên từng truy vấn. Nếu phát hiện sự cố rò rỉ ảnh hưởng tới dữ liệu của bạn, chúng tôi sẽ thông báo kịp thời theo quy định pháp luật."
              : "TLS encryption in transit in production; salted scrypt password hashing; hashed storage for session tokens, OTPs, and API tokens; rate limiting on authentication endpoints; and strict per-request workspace RBAC checks. If a security incident impacts your data, we notify affected users and authorities as required by law."}
          </InfoCallout>
        </Section>

        <Section {...S.retention}>
          {isVi ? (
            <LegalTable
              headers={["Loại dữ liệu", "Thời hạn lưu trữ"]}
              rows={[
                ["Thông tin tài khoản", "Lưu trong suốt thời gian tài khoản còn hoạt động cho tới khi bạn yêu cầu xóa."],
                ["Dữ liệu Workspace & Test case", "Lưu tới khi xóa. Test case xóa mềm có thể khôi phục; xóa dự án hoặc workspace sẽ xóa vĩnh viễn."],
                ["Mã OTP & Reset mật khẩu", "Tự động hết hạn sau vài phút và bị vô hiệu hóa ngay khi dùng xong."],
                ["Phiên đăng nhập", "Lưu tới khi đăng xuất hoặc hết hạn (tối đa 30 ngày nếu chọn “Ghi nhớ đăng nhập”)."],
                ["Nhật ký hoạt động", "Mọi thay đổi trong workspace (ai, lúc nào, làm gì, địa chỉ IP) được lưu tối đa 12 tháng rồi tự xoá."],
                ["Nhật ký lỗi hệ thống", "Lỗi máy chủ, email gửi hỏng và webhook bị từ chối được lưu 30 ngày để xử lý sự cố."],
                ["Hội thoại với trợ lý & chuyên gia", "Lưu cùng workspace; câu trả lời được dạy lại cho trợ lý không kèm thông tin định danh."],
                ["Tin nhắn qua form liên hệ", "Lưu trong hộp thư của Veriqa để trả lời bạn; xoá khi bạn yêu cầu."],
              ]}
            />
          ) : (
            <LegalTable
              headers={["Data Type", "Retention Period"]}
              rows={[
                ["Account profile", "Retained while your account remains active or until deletion is requested."],
                ["Workspace & QA content", "Retained until deleted. Soft-deleted cases may be restored temporarily; project/workspace deletion removes data permanently."],
                ["Verification & reset codes", "Expire within minutes and invalidate immediately after use."],
                ["Sessions", "Kept until you sign out or they expire (up to 30 days with “Keep me signed in”)."],
                ["Activity log", "Every change in a workspace (who, when, what, IP address) is kept for up to 12 months, then deleted."],
                ["System error log", "Server errors, emails that failed and refused webhooks are kept 30 days to fix problems."],
                ["Assistant & expert conversations", "Kept with the workspace; answers taught to the assistant carry nothing that identifies you."],
                ["Contact form messages", "Kept in Veriqa's mailbox to answer you; deleted on request."],
              ]}
            />
          )}
        </Section>

        <Section {...S.rights}>
          {isVi ? (
            <>
              <p>
                Theo <strong>Nghị định 13/2023/NĐ-CP</strong> về bảo vệ dữ liệu cá nhân tại Việt Nam và <strong>GDPR</strong> (nếu bạn ở EU/UK), bạn có các quyền sau:
              </p>
              <ul>
                <li><strong>Quyền được biết & truy cập:</strong> xem và nhận bản sao dữ liệu cá nhân của bạn — gửi yêu cầu tới <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>, chúng tôi gửi bản xuất trong vòng 30 ngày.</li>
                <li><strong>Quyền chỉnh sửa:</strong> tự cập nhật tên, avatar, ngôn ngữ, múi giờ ngay trong <Link href="/settings">Cài đặt → Hồ sơ</Link>.</li>
                <li><strong>Quyền xóa dữ liệu, hạn chế hoặc phản đối xử lý</strong> trong các trường hợp luật định — gửi yêu cầu qua email; chủ workspace có thể tự xoá project hoặc workspace bất cứ lúc nào.</li>
                <li><strong>Quyền rút lại sự đồng ý</strong> và khiếu nại lên cơ quan bảo vệ dữ liệu có thẩm quyền.</li>
              </ul>
            </>
          ) : (
            <>
              <p>
                Under Vietnam&apos;s <strong>Decree 13/2023/ND-CP</strong> on personal data protection and, where applicable, the EU/UK <strong>GDPR</strong>, you have the right to:
              </p>
              <ul>
                <li><strong>Access & portability:</strong> know what personal data we hold and receive a copy of it — email <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a> and we send the export within 30 days;</li>
                <li><strong>Rectification:</strong> update your profile, locale, and timezone directly in <Link href="/settings">Settings → Profile</Link>;</li>
                <li><strong>Erasure, restriction, or objection</strong> to processing where permitted by law — email us; workspace owners can delete a project or the whole workspace themselves at any time;</li>
                <li><strong>Withdraw consent</strong> and lodge a complaint with your supervisory authority.</li>
              </ul>
            </>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-4">
            <div className="min-w-0 flex-1 text-sm">
              <div className="font-semibold text-foreground">
                {isVi ? "Gửi yêu cầu quyền dữ liệu nhanh" : "Submit a privacy request"}
              </div>
              <div className="text-xs text-muted-foreground">
                {isVi ? "Gửi từ email tài khoản tới " : "Email from your registered address to "}
                <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>
              </div>
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={() => void copyRequestTemplate()}>
              {copiedTemplate ? <Check className="size-3.5 text-pass" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
              {copiedTemplate
                ? isVi
                  ? "Đã chép mẫu email"
                  : "Template copied"
                : isVi
                  ? "Chép mẫu email yêu cầu"
                  : "Copy request template"}
            </Button>
          </div>
        </Section>

        <Section {...S.children}>
          {isVi ? (
            <p>
              Dịch vụ dành cho mục đích công việc chuyên môn và không hướng tới người dưới 16 tuổi. Dữ liệu có thể được xử lý tại hạ tầng máy chủ đặt ngoài lãnh thổ của bạn với các biện pháp bảo vệ hợp đồng theo quy định pháp luật.
            </p>
          ) : (
            <p>
              The Service is intended for professional engineering teams and is not directed at anyone under 16. Where cross-border processing occurs via our sub-processors, we apply legally required contractual safeguards.
            </p>
          )}
        </Section>

        <Section {...S.changes}>
          {isVi ? (
            <p>
              Chúng tôi cập nhật chính sách này tại trang này và thông báo trước tới chủ tài khoản khi có thay đổi quan trọng. Xem thêm <Link href="/terms">Điều khoản dịch vụ</Link>. Liên hệ quyền riêng tư: <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>.
            </p>
          ) : (
            <p>
              Updates are posted on this page and material changes are communicated in advance. See also our <Link href="/terms">Terms of Service</Link>. Privacy inquiries: <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>.
            </p>
          )}
        </Section>

        {/* Next document navigation card */}
        <div className="mt-12 grid gap-3 border-t border-border pt-8 sm:grid-cols-2">
          <Link
            href="/terms"
            className="group flex items-center justify-between rounded-2xl border border-border bg-surface p-4 transition hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[var(--shadow-card)]"
          >
            <div>
              <div className="text-xs font-medium text-muted-foreground">{isVi ? "Tài liệu liên quan" : "Related document"}</div>
              <div className="mt-0.5 flex items-center gap-2 text-sm font-semibold text-foreground">
                <FileText className="size-4 text-primary" aria-hidden="true" />
                {isVi ? "Điều khoản dịch vụ" : "Terms of Service"}
              </div>
            </div>
            <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
          </Link>

          <Link
            href="/status"
            className="group flex items-center justify-between rounded-2xl border border-border bg-surface p-4 transition hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[var(--shadow-card)]"
          >
            <div>
              <div className="text-xs font-medium text-muted-foreground">{isVi ? "Giám sát vận hành" : "Live telemetry"}</div>
              <div className="mt-0.5 text-sm font-semibold text-foreground">
                {isVi ? "Trạng thái hệ thống" : "System Status"}
              </div>
            </div>
            <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
          </Link>
        </div>
      </Prose>
    </PublicPage>
  );
}

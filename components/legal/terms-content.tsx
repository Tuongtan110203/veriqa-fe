"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock3, FileCheck2, Scale } from "lucide-react";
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

export function TermsContent() {
  const { locale } = usePreferences();
  const isVi = locale === "vi";

  const sections = isVi
    ? [
        { id: "agreement", label: "Thỏa thuận & Phạm vi" },
        { id: "accounts", label: "Tài khoản, Workspace & Phân quyền" },
        { id: "your-content", label: "Quyền sở hữu dữ liệu của bạn" },
        { id: "acceptable-use", label: "Quy tắc sử dụng hợp lệ" },
        { id: "ai", label: "Tính năng AI & Tự kiểm duyệt" },
        { id: "integrations", label: "GitHub CI, Reporter & MCP" },
        { id: "plans", label: "Gói dịch vụ & Chi phí" },
        { id: "availability", label: "Mức độ sẵn sàng & Bảo trì" },
        { id: "termination", label: "Tạm ngưng, Chấm dứt & Xuất dữ liệu" },
        { id: "liability", label: "Bảo đảm & Giới hạn trách nhiệm" },
        { id: "law", label: "Luật điều chỉnh & Tranh chấp" },
        { id: "contact", label: "Cập nhật & Liên hệ" },
      ]
    : [
        { id: "agreement", label: "Agreement & Scope" },
        { id: "accounts", label: "Accounts, Workspaces & RBAC" },
        { id: "your-content", label: "Your Content & IP Ownership" },
        { id: "acceptable-use", label: "Acceptable Use & Security" },
        { id: "ai", label: "AI Features & Human Review" },
        { id: "integrations", label: "GitHub CI, Reporter & MCP" },
        { id: "plans", label: "Plans & Fees" },
        { id: "availability", label: "Availability & Status" },
        { id: "termination", label: "Termination & Data Export" },
        { id: "liability", label: "Warranties & Liability" },
        { id: "law", label: "Governing Law" },
        { id: "contact", label: "Updates & Contact" },
      ];

  const S = Object.fromEntries(sections.map((s, i) => [s.id, { id: s.id, n: i + 1, title: s.label }]));

  return (
    <PublicPage
      eyebrow={isVi ? `Pháp lý · ${LEGAL.version}` : `Legal · ${LEGAL.version}`}
      title={isVi ? "Điều khoản dịch vụ" : "Terms of Service"}
      description={
        isVi
          ? `Quy định rõ ràng khi sử dụng ${LEGAL.product}: quyền sở hữu dữ liệu QA của bạn, giới hạn sử dụng AI/CI và cam kết vận hành của chúng tôi.`
          : `Clear rules for using ${LEGAL.product}: who owns your QA artifacts, how AI & CI integrations behave, and what you can expect from us.`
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
            <Scale className="size-3.5 text-primary" aria-hidden="true" />
            {isVi ? `Luật áp dụng: ${LEGAL.governingLawVi}` : `Governed by ${LEGAL.governingLaw} law`}
          </span>
        </>
      }
      actions={<DocumentActions locale={locale} />}
      toc={sections}
    >
      <Prose>
        <KeyPoints
          title={isVi ? "Tóm tắt nhanh cho đội ngũ kỹ thuật" : "The short version (TL;DR)"}
          points={
            isVi
              ? [
                  <React.Fragment key={0}>
                    Toàn bộ test case, yêu cầu SRS, mã kịch bản và kết quả chạy <strong>thuộc quyền sở hữu của bạn</strong>.
                  </React.Fragment>,
                  <React.Fragment key={1}>
                    Chỉ chạy kiểm thử tự động trên hệ thống bạn sở hữu hoặc <strong>được cấp phép kiểm thử</strong>.
                  </React.Fragment>,
                  <React.Fragment key={2}>
                    Gợi ý từ AI (test case, phân tích lỗi, vá locator) có thể sai sót — luôn <strong>review trước khi áp dụng</strong>.
                  </React.Fragment>,
                  <React.Fragment key={3}>
                    Gói Free miễn phí mãi mãi; gói trả phí thanh toán trước theo tháng hoặc năm, <strong>không tự động gia hạn</strong>.
                  </React.Fragment>,
                ]
              : [
                  <React.Fragment key={0}>
                    Your test cases, requirements, scripts, and CI results <strong>belong exclusively to you</strong>.
                  </React.Fragment>,
                  <React.Fragment key={1}>
                    Only run automated tests against systems you own or are <strong>explicitly authorised to test</strong>.
                  </React.Fragment>,
                  <React.Fragment key={2}>
                    AI drafts, root-cause hypotheses, and healed locators are assistive — <strong>review before relying on them</strong>.
                  </React.Fragment>,
                  <React.Fragment key={3}>
                    The Free plan is free for ever; paid plans are paid in advance, monthly or yearly, and <strong>never renew automatically</strong>.
                  </React.Fragment>,
                ]
          }
        />

        <Section {...S.agreement}>
          {isVi ? (
            <>
              <p>
                Các điều khoản này điều chỉnh việc bạn truy cập và sử dụng <strong>{LEGAL.product}</strong> — nền tảng QA Engineering tích hợp AI giúp quản lý yêu cầu, sinh test case, chạy kiểm thử Playwright và phân tích lỗi CI (“Dịch vụ”) do {LEGAL.entity} (“chúng tôi”) cung cấp.
              </p>
              <p>
                Khi đăng ký tài khoản hoặc tham gia workspace qua lời mời, bạn xác nhận mình đủ 16 tuổi trở lên và đồng ý bị ràng buộc bởi điều khoản này. Nếu bạn đại diện cho doanh nghiệp hoặc tổ chức, bạn xác nhận có đủ thẩm quyền chấp nhận thay cho tổ chức đó.
              </p>
            </>
          ) : (
            <>
              <p>
                These Terms govern your access to and use of <strong>{LEGAL.product}</strong>, an AI-assisted QA engineering platform for managing requirements, authoring test cases, running Playwright suites, and diagnosing CI failures (the “Service”), provided by {LEGAL.entity} (“we”, “us”).
              </p>
              <p>
                By creating an account or accepting a workspace invitation, you confirm that you are at least 16 years old and agree to these Terms. If you use the Service on behalf of an organisation, you represent that you have authority to bind that organisation.
              </p>
            </>
          )}
        </Section>

        <Section {...S.accounts}>
          {isVi ? (
            <>
              <ul>
                <li>Cung cấp thông tin chính xác, xác minh email và tự bảo mật mật khẩu cũng như API token cá nhân. Mỗi tài khoản dành cho một người dùng duy nhất.</li>
                <li>Hoạt động nhóm diễn ra trong <strong>Workspace</strong>. Chủ sở hữu (Owner) chịu trách nhiệm quản lý thành viên, lời mời và phân quyền truy cập dữ liệu trong workspace.</li>
                <li>Nếu phát hiện truy cập trái phép hoặc lộ API token, hãy thu hồi token ngay trong Cài đặt và báo cho chúng tôi qua <a href={`mailto:${LEGAL.securityEmail}`}>{LEGAL.securityEmail}</a>.</li>
              </ul>
              <LegalTable
                headers={["Vai trò", "Phạm vi quyền hạn chính"]}
                rows={[
                  ["Owner", "Toàn quyền workspace: thanh toán/gói, xóa workspace, quản lý Admin/Member/Viewer, kết nối GitHub và API token."],
                  ["Admin", "Quản lý thành viên, cấu hình dự án, kết nối CI/GitHub, chỉnh sửa cài đặt AI và kiểm duyệt nội dung."],
                  ["Member (QA / SDET)", "Tạo & sửa yêu cầu, test case, chạy kiểm thử, kích hoạt workflow CI và xem báo cáo phân tích."],
                  ["Viewer", "Chỉ đọc dự án, test case, kết quả chạy và dashboard thống kê; không được chỉnh sửa hoặc trigger CI."],
                ]}
              />
            </>
          ) : (
            <>
              <ul>
                <li>Provide accurate registration details, verify your email address, and keep your password and personal API tokens confidential. Accounts are for individual use.</li>
                <li>Collaboration is scoped to <strong>Workspaces</strong>. Workspace owners manage membership, invitations, and permissions and are responsible for activity inside their workspace.</li>
                <li>Notify us promptly at <a href={`mailto:${LEGAL.securityEmail}`}>{LEGAL.securityEmail}</a> and revoke compromised tokens immediately if you suspect unauthorised access.</li>
              </ul>
              <LegalTable
                headers={["Role", "Primary Workspace Permissions"]}
                rows={[
                  ["Owner", "Full workspace control: lifecycle/deletion, role assignment, GitHub installation, API tokens, and billing ownership."],
                  ["Admin", "Manage members, project settings, CI integrations, AI model preferences, and all QA resources."],
                  ["Member (QA / SDET)", "Author requirements & test cases, execute runs, trigger configured CI workflows, and inspect analytics."],
                  ["Viewer", "Read-only access to projects, test suites, execution traces, and analytics; cannot mutate data or dispatch CI."],
                ]}
              />
            </>
          )}
        </Section>

        <Section {...S["your-content"]}>
          {isVi ? (
            <>
              <p>
                “Nội dung của bạn” bao gồm toàn bộ dự án, bộ test suite, test case, lịch sử chỉnh sửa (revisions), tài liệu SRS/PRD tải lên, mã Playwright, log, trace và screenshot kết quả chạy. <strong>Bạn giữ toàn quyền sở hữu trí tuệ đối với nội dung này.</strong>
              </p>
              <p>
                Bạn cấp cho chúng tôi quyền giới hạn chỉ để lưu trữ, sao lưu, xử lý kỹ thuật và hiển thị nội dung nhằm vận hành Dịch vụ cho workspace của bạn theo <Link href="/privacy">Chính sách bảo mật</Link>. Đối với file Excel/CSV import test case, trình duyệt đọc và phân tích cục bộ trước — chỉ những dòng bạn xác nhận mới được gửi lên máy chủ.
              </p>
              <InfoCallout title="Lưu ý bảo mật dữ liệu đầu vào" tone="pass">
                Không đưa mật khẩu thật của môi trường production, khóa bí mật ngân hàng, hoặc dữ liệu nhạy cảm của khách hàng thật vào nội dung test case hoặc prompt AI nếu không thực sự cần thiết và chưa được phép.
              </InfoCallout>
            </>
          ) : (
            <>
              <p>
                “Your Content” includes projects, suites, test cases, revision history, uploaded SRS/PRD files, Playwright scripts, execution logs, traces, and screenshots. <strong>You retain full ownership and intellectual property rights to Your Content.</strong>
              </p>
              <p>
                You grant us a limited, non-exclusive licence solely to host, process, transmit, and display Your Content as required to operate and secure the Service in accordance with our <Link href="/privacy">Privacy Policy</Link>. When importing spreadsheets, rows are parsed locally in your browser so only confirmed rows are transmitted.
              </p>
              <InfoCallout title="Input hygiene reminder" tone="pass">
                Avoid pasting live production secrets, payment credentials, or unmasked real customer PII into test cases or AI prompts unless strictly necessary and authorised.
              </InfoCallout>
            </>
          )}
        </Section>

        <Section {...S["acceptable-use"]}>
          {isVi ? (
            <>
              <p>Để đảm bảo an toàn hạ tầng cho mọi đội ngũ, bạn cam kết không:</p>
              <ul>
                <li>Sử dụng Veriqa hoặc Playwright runner để quét lỗ hổng, tấn công DDoS, dò mật khẩu hoặc tự động hóa trái phép lên hệ thống không thuộc quyền sở hữu/cho phép của bạn.</li>
                <li>Vượt qua giới hạn tốc độ (rate limit), truy cập trái phép vào workspace khác, hoặc khai thác lỗ hổng bảo mật thay vì báo cáo có trách nhiệm.</li>
                <li>Tải lên mã độc, nội dung vi phạm pháp luật hoặc vi phạm bản quyền bên thứ ba.</li>
                <li>Chia sẻ tài khoản dùng chung, bán lại quyền truy cập hoặc cào dữ liệu tự động để xây dựng sản phẩm cạnh tranh.</li>
              </ul>
            </>
          ) : (
            <>
              <p>To protect our infrastructure and all workspaces, you agree not to:</p>
              <ul>
                <li>Use Veriqa or connected runners to scan, stress-test, brute-force, or automate against systems you do not own or lack explicit authorisation to test;</li>
                <li>Bypass rate limits, probe or access other workspaces, or abuse authentication endpoints;</li>
                <li>Upload malware, unlawful material, or content infringing third-party intellectual property;</li>
                <li>Share individual accounts, resell the Service, or scrape the platform to build a competing service.</li>
              </ul>
            </>
          )}
        </Section>

        <Section {...S.ai}>
          {isVi ? (
            <>
              <p>
                Veriqa tích hợp các tính năng AI để phân tích tài liệu yêu cầu, đề xuất test case, gợi ý locator tự vá và tổng hợp giả thuyết nguyên nhân lỗi (Root-Cause Analysis). Đầu ra của AI mang tính hỗ trợ và có thể thiếu ngữ cảnh nghiệp vụ đặc thù.
              </p>
              <InfoCallout title="Con người luôn là người quyết định" tone="ai">
                Bạn chịu trách nhiệm review test case và kịch bản trước khi merge hoặc chạy trên môi trường thật. Khi bạn dùng một tính năng AI, chỉ phần nội dung cần thiết (ví dụ tài liệu yêu cầu, thay đổi của pull request, thông báo lỗi) được gửi tới nhà cung cấp mô hình AI mà Veriqa sử dụng. Chúng tôi không dùng nội dung workspace của bạn để huấn luyện mô hình AI. Mỗi gói có số lượt AI mỗi tháng; khi hết lượt, tính năng AI tạm dừng tới tháng sau hoặc khi bạn nâng gói.
              </InfoCallout>
              <p>
                Khi trợ lý AI không trả lời được, hoặc bạn bấm “Hỏi chuyên gia Veriqa”, cuộc trò chuyện đó sẽ được một thành viên đội Veriqa đọc và trả lời. Câu trả lời có thể được dùng (không kèm thông tin định danh) để trợ lý trả lời tốt hơn cho những câu hỏi tương tự.
              </p>
            </>
          ) : (
            <>
              <p>
                Veriqa uses AI models to extract acceptance criteria, suggest test cases, propose resilient locators, and generate failure root-cause hypotheses. Because probabilistic models can make mistakes, <strong>you must review AI output before relying on it in production releases.</strong>
              </p>
              <InfoCallout title="People stay in charge" tone="ai">
                When you use an AI feature, only the content it needs (for example a requirement document, a pull request&apos;s changes or an error message) is sent to the AI model provider Veriqa uses. We do not use your workspace content to train AI models. Each plan includes a number of AI turns a month; when they run out, AI features pause until the next month or until you upgrade.
              </InfoCallout>
              <p>
                When the assistant cannot answer, or you choose “Ask a Veriqa expert”, a member of the Veriqa team reads that conversation and replies. An answer may be reused, without anything that identifies you, to help the assistant answer similar questions.
              </p>
            </>
          )}
        </Section>

        <Section {...S.integrations}>
          {isVi ? (
            <p>
              Các tích hợp như GitHub (kết nối repository, GitHub Actions, trạng thái pull request), Playwright Reporter, Slack, Notion, đăng nhập Google / Microsoft hoặc MCP client bên ngoài vận hành theo điều khoản của bên thứ ba tương ứng. Bạn chủ động lựa chọn repo, nhánh và quyền token khi kết nối; bạn có thể ngắt kết nối hoặc thu hồi API token bất kỳ lúc nào trong trang Cài đặt workspace.
            </p>
          ) : (
            <p>
              Integrations such as GitHub (repository access, GitHub Actions, pull request statuses), our Playwright Reporter, Slack, Notion, Google / Microsoft sign-in, or external MCP clients are governed by their respective third-party terms. You control which repositories, branches, and API tokens are connected and may revoke them at any time from Workspace Settings.
            </p>
          )}
        </Section>

        <Section {...S.plans}>
          {isVi ? (
            <>
              <p>
                Veriqa có gói <strong>Free</strong> miễn phí và các gói trả phí <strong>Team</strong>, <strong>Business</strong> tính <strong>một mức giá cho cả workspace</strong> (không tính theo số người), cùng gói <strong>Enterprise</strong> theo thoả thuận. Giá hiện hành luôn được công bố trên trang chủ và trong Cài đặt → Thanh toán.
              </p>
              <ul>
                <li>Thanh toán trước theo tháng hoặc theo năm (trả năm tính bằng 10 tháng) qua chuyển khoản ngân hàng (VietQR). Gói được kích hoạt khi khoản tiền khớp với đơn hàng.</li>
                <li>Gói <strong>không tự động gia hạn</strong>. Khi hết thời hạn mà chưa gia hạn, workspace trở về gói Free và giữ nguyên dữ liệu; các giới hạn của gói Free sẽ áp dụng cho việc tạo mới.</li>
                <li>Mã giảm giá chỉ áp dụng theo điều kiện ghi kèm mã (gói, chu kỳ, số lượt, hạn dùng) và không quy đổi thành tiền.</li>
                <li>Workspace mới có thể dùng thử gói Business 14 ngày một lần, không cần thanh toán.</li>
                <li>Nếu bạn cho rằng mình bị tính tiền sai, hãy liên hệ trong vòng 14 ngày; mọi khoản hoàn tiền được xem xét theo từng trường hợp và chuyển lại bằng chuyển khoản.</li>
              </ul>
            </>
          ) : (
            <>
              <p>
                Veriqa has a <strong>Free</strong> plan and paid <strong>Team</strong> and <strong>Business</strong> plans with <strong>one price for the whole workspace</strong> (not per person), plus an <strong>Enterprise</strong> plan by agreement. Current prices are always published on our home page and in Settings → Billing.
              </p>
              <ul>
                <li>Plans are paid in advance, monthly or yearly (a year costs ten months), by bank transfer (VietQR). A plan starts once the payment matches its order.</li>
                <li>Plans <strong>do not renew automatically</strong>. When a plan ends without being renewed, the workspace returns to the Free plan and keeps its data; Free limits then apply to anything new.</li>
                <li>Discount codes apply only under the conditions shown with the code (plan, billing period, number of uses, end date) and have no cash value.</li>
                <li>A new workspace may try the Business plan for 14 days once, without paying.</li>
                <li>If you believe you were charged in error, contact us within 14 days; refunds are considered case by case and paid back by bank transfer.</li>
              </ul>
            </>
          )}
        </Section>

        <Section {...S.availability}>
          {isVi ? (
            <p>
              Chúng tôi theo dõi sức khỏe API, cơ sở dữ liệu và hệ thống gửi email theo thời gian thực tại trang <Link href="/status">Trạng thái hệ thống</Link>. Tuy nhiên, Dịch vụ không cam kết uptime tuyệt đối 100% và có thể tạm gián đoạn để bảo trì hoặc nâng cấp tính năng. Với các thay đổi làm giảm đáng kể khả năng sử dụng hiện có, chúng tôi sẽ thông báo hợp lý trước khi áp dụng.
            </p>
          ) : (
            <p>
              Real-time health of the web app, API, PostgreSQL database, and email delivery is published on our <Link href="/status">System Status</Link> page. While we strive for high reliability, uninterrupted availability is not guaranteed during maintenance or upstream outages. We provide reasonable advance notice for material feature deprecations.
            </p>
          )}
        </Section>

        <Section {...S.termination}>
          {isVi ? (
            <p>
              Bạn có thể ngừng sử dụng Dịch vụ hoặc yêu cầu xóa tài khoản/workspace bất cứ lúc nào. Chúng tôi có quyền tạm khóa tài khoản vi phạm nghiêm trọng điều khoản sử dụng hợp lệ hoặc gây rủi ro an ninh cho hệ thống. Sau khi chấm dứt, bạn có thể yêu cầu xuất dữ liệu hoặc xóa vĩnh viễn theo quy trình tại <Link href="/privacy">Chính sách bảo mật</Link>.
            </p>
          ) : (
            <p>
              You may stop using the Service at any time. We may suspend or terminate access if these Terms are materially breached or if an account poses a security risk, with reasonable notice where practicable. Upon closure, you may request an export or permanent deletion of your content as set out in our <Link href="/privacy">Privacy Policy</Link>.
            </p>
          )}
        </Section>

        <Section {...S.liability}>
          {isVi ? (
            <p>
              Dịch vụ được cung cấp trên cơ sở “nguyên trạng” (as is) và “theo khả năng sẵn sàng” (as available). Trong phạm vi tối đa pháp luật cho phép, chúng tôi không chịu trách nhiệm đối với các thiệt hại gián tiếp, mất lợi nhuận hoặc gián đoạn kinh doanh phát sinh từ việc sử dụng kết quả kiểm thử hoặc lỗi từ dịch vụ bên thứ ba. Tổng mức trách nhiệm tối đa (nếu có) không vượt quá số tiền bạn đã thanh toán cho chúng tôi trong 12 tháng liền kề trước khi phát sinh khiếu nại.
            </p>
          ) : (
            <p>
              The Service is provided “as is” and “as available”. To the fullest extent permitted by law, we disclaim implied warranties and are not liable for indirect, incidental, or consequential damages, lost profits, or third-party service failures. Our aggregate liability for any claim is capped at the fees you paid us for the Service in the 12 months preceding the claim (without limiting liability that cannot be excluded by law).
            </p>
          )}
        </Section>

        <Section {...S.law}>
          {isVi ? (
            <p>
              Các điều khoản này được điều chỉnh bởi pháp luật nước Cộng hòa Xã hội Chủ nghĩa {LEGAL.governingLawVi}. Mọi tranh chấp sẽ được ưu tiên giải quyết thông qua thương lượng thiện chí; trường hợp không đạt thỏa thuận, tranh chấp sẽ được giải quyết tại Tòa án có thẩm quyền tại {LEGAL.governingLawVi}.
            </p>
          ) : (
            <p>
              These Terms are governed by the laws of {LEGAL.governingLaw}. Disputes will first be addressed through good-faith negotiation; if unresolved, they will be submitted to the competent courts of {LEGAL.governingLaw}, subject to any mandatory consumer or data protection rights in your jurisdiction.
            </p>
          )}
        </Section>

        <Section {...S.contact}>
          {isVi ? (
            <p>
              Chúng tôi có thể cập nhật điều khoản này khi ra mắt tính năng mới. Với thay đổi trọng yếu, chủ sở hữu workspace sẽ nhận thông báo qua email hoặc trong ứng dụng trước ngày có hiệu lực. Mọi câu hỏi pháp lý xin gửi về <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>.
            </p>
          ) : (
            <p>
              We may revise these Terms as the platform evolves. For material updates, we will notify workspace owners via email or in-app notice before changes take effect. Legal inquiries: <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>.
            </p>
          )}
        </Section>

        {/* Next document navigation card */}
        <div className="mt-12 grid gap-3 border-t border-border pt-8 sm:grid-cols-2">
          <Link
            href="/privacy"
            className="group flex items-center justify-between rounded-2xl border border-border bg-surface p-4 transition hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[var(--shadow-card)]"
          >
            <div>
              <div className="text-xs font-medium text-muted-foreground">{isVi ? "Tài liệu tiếp theo" : "Next document"}</div>
              <div className="mt-0.5 flex items-center gap-2 text-sm font-semibold text-foreground">
                <FileCheck2 className="size-4 text-primary" aria-hidden="true" />
                {isVi ? "Chính sách bảo mật" : "Privacy Policy"}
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

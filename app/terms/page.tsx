import type { Metadata } from "next";
import Link from "next/link";
import { Prose, PublicPage, Toc } from "@/components/legal/public-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms of Service" };

const SECTIONS = [
  { id: "agreement", label: "The agreement" },
  { id: "accounts", label: "Accounts and workspaces" },
  { id: "your-content", label: "Your content" },
  { id: "acceptable-use", label: "Acceptable use" },
  { id: "ai", label: "AI features" },
  { id: "integrations", label: "Third-party services" },
  { id: "plans", label: "Plans and fees" },
  { id: "availability", label: "Availability and changes" },
  { id: "termination", label: "Suspension and termination" },
  { id: "liability", label: "Disclaimers and liability" },
  { id: "law", label: "Governing law" },
  { id: "contact", label: "Changes and contact" },
];

export default function TermsPage() {
  return (
    <PublicPage>
      <Prose>
        <h1>Terms of Service</h1>
        <p>Effective {LEGAL.effectiveDate}.</p>
        <Toc items={SECTIONS} />

        <h2 id="agreement">1. The agreement</h2>
        <p>
          These terms govern your use of {LEGAL.product}, an AI-assisted quality-assurance platform for managing test cases,
          requirements and test results (the “Service”), provided by {LEGAL.entity} (“we”, “us”). By creating an account or
          using the Service you agree to these terms. If you use the Service for an organisation, you confirm you may accept
          them on its behalf.
        </p>

        <h2 id="accounts">2. Accounts and workspaces</h2>
        <ul>
          <li>Give accurate information and keep your password secret. One account is for one person.</li>
          <li>You must verify your email address. You are responsible for activity under your account.</li>
          <li>
            Work happens in <strong>workspaces</strong>. The workspace owner controls its members and roles (owner, admin,
            member, viewer) and is responsible for the people they invite and the content stored there.
          </li>
          <li>Tell us promptly at <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a> if you suspect unauthorised access.</li>
        </ul>

        <h2 id="your-content">3. Your content</h2>
        <p>
          “Your content” is everything you or your workspace put into the Service: projects, test cases, steps, suites, tags,
          imported files, requirements and results. <strong>You keep all rights to it.</strong> You give us a limited licence
          to host, copy, process and display it only to provide, secure and improve the Service for you, as described in the{" "}
          <Link href="/privacy">Privacy Policy</Link>.
        </p>
        <p>
          You confirm you have the right to upload your content and that it doesn&apos;t infringe anyone&apos;s rights. Don&apos;t
          upload production secrets or real customer personal data into test cases unless you need to and are allowed to.
        </p>

        <h2 id="acceptable-use">4. Acceptable use</h2>
        <p>You must not:</p>
        <ul>
          <li>use the Service to test, scan or automate against systems you don&apos;t own or aren&apos;t authorised to test;</li>
          <li>break the law, infringe intellectual property, or upload malware or unlawful content;</li>
          <li>try to access other workspaces, probe or overload the Service, bypass rate limits or security controls;</li>
          <li>scrape the Service, resell it, or use it to build a competing product;</li>
          <li>share accounts or misrepresent who you are.</li>
        </ul>

        <h2 id="ai">5. AI features</h2>
        <p>
          Some features use AI models to analyse requirements and suggest test cases, scripts or failure explanations. AI output
          can be incomplete or wrong: <strong>review it before you rely on it.</strong> You are responsible for the tests you
          accept and run. When you use AI features, the relevant content is sent to the AI provider that processes it for us (or
          to the provider of your own API key, if you add one).
        </p>

        <h2 id="integrations">6. Third-party services</h2>
        <p>
          Integrations (for example CI systems, issue trackers or other test tools) are provided by third parties under their own
          terms. You choose what to connect and what data to share; we are not responsible for third-party services.
        </p>

        <h2 id="plans">7. Plans and fees</h2>
        <p>
          The Service is currently offered free of charge. If we introduce paid plans, we will publish prices and payment terms
          before you are charged, and nothing will be billed without your agreement.
        </p>

        <h2 id="availability">8. Availability and changes</h2>
        <p>
          We work to keep the Service available and show its current state on the <Link href="/status">Status</Link> page, but
          we don&apos;t guarantee uninterrupted operation. We may change or remove features; we will give reasonable notice of
          changes that materially reduce what you can do.
        </p>

        <h2 id="termination">9. Suspension and termination</h2>
        <p>
          You can stop using the Service at any time. We may suspend or close accounts that break these terms or put the Service
          or other users at risk, with notice where reasonable. After termination you can ask us to export or delete your
          content, as described in the Privacy Policy.
        </p>

        <h2 id="liability">10. Disclaimers and liability</h2>
        <p>
          The Service is provided “as is” and “as available”. To the extent the law allows, we disclaim implied warranties and are
          not liable for indirect or consequential losses, lost profits or lost data. Our total liability for any claim is
          limited to the amount you paid us for the Service in the 12 months before the claim. Nothing in these terms limits
          liability that cannot be limited by law.
        </p>

        <h2 id="law">11. Governing law</h2>
        <p>
          These terms are governed by the laws of {LEGAL.governingLaw}. Disputes will first be discussed in good faith; if they
          can&apos;t be resolved, they go to the competent courts of {LEGAL.governingLaw}, unless the law of your country gives
          you other mandatory rights.
        </p>

        <h2 id="contact">12. Changes and contact</h2>
        <p>
          We may update these terms. For material changes we will notify workspace owners by email or in the app before they take
          effect; continuing to use the Service afterwards means you accept them. Questions:{" "}
          <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>.
        </p>
      </Prose>
    </PublicPage>
  );
}

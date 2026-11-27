import type { Metadata } from "next";
import Link from "next/link";
import { Prose, PublicPage, Toc } from "@/components/legal/public-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy Policy" };

const SECTIONS = [
  { id: "summary", label: "Summary" },
  { id: "collect", label: "What we collect" },
  { id: "use", label: "How we use it" },
  { id: "processors", label: "Who processes it" },
  { id: "cookies", label: "Cookies and local storage" },
  { id: "security", label: "Security" },
  { id: "retention", label: "Retention and deletion" },
  { id: "rights", label: "Your rights" },
  { id: "children", label: "Children" },
  { id: "changes", label: "Changes and contact" },
];

export default function PrivacyPage() {
  return (
    <PublicPage>
      <Prose>
        <h1>Privacy Policy</h1>
        <p>Effective {LEGAL.effectiveDate}.</p>
        <Toc items={SECTIONS} />

        <h2 id="summary">1. Summary</h2>
        <ul>
          <li>We collect what we need to run your account and workspaces — nothing for advertising.</li>
          <li>We don&apos;t sell personal data and we don&apos;t use tracking cookies.</li>
          <li>Workspace content belongs to your organisation; we process it only to provide the Service.</li>
          <li>You can ask us for a copy of your data or to delete it at any time.</li>
        </ul>
        <p>
          {LEGAL.entity} is the controller of account data. For content your workspace stores, your organisation decides what is
          stored and we process it on its behalf.
        </p>

        <h2 id="collect">2. What we collect</h2>
        <h3>Account data</h3>
        <ul>
          <li>Name, email address and password (stored only as a salted scrypt hash — we never see it).</li>
          <li>Optional profile details: avatar image, colour, language and theme.</li>
          <li>Email verification and password-reset codes, stored only as keyed hashes and valid for minutes.</li>
        </ul>
        <h3>Workspace content</h3>
        <ul>
          <li>Workspaces, members, roles and invitations (the invited email address).</li>
          <li>Projects, suites, test cases, steps, tags and their edit history (who changed what, and when).</li>
          <li>
            Spreadsheets you import are read <strong>in your browser</strong>; only the rows you confirm are sent to us. The file
            itself is not uploaded.
          </li>
        </ul>
        <h3>Technical data</h3>
        <ul>
          <li>A session record (creation time and expiry) so you stay signed in.</li>
          <li>Server logs with IP address, request path, time and errors, used for security and debugging.</li>
        </ul>

        <h2 id="use">3. How we use it</h2>
        <ul>
          <li><strong>To provide the Service</strong> — sign-in, workspaces, collaboration, history (performance of our contract with you).</li>
          <li><strong>To send service emails</strong> — verification codes, password resets and invitations. No marketing emails without your consent.</li>
          <li><strong>To keep the Service secure</strong> — rate limits, abuse prevention, debugging (legitimate interest).</li>
          <li><strong>To meet legal obligations</strong> where they apply.</li>
        </ul>
        <p>We don&apos;t use your workspace content to train AI models.</p>

        <h2 id="processors">4. Who processes it</h2>
        <p>We share data only with service providers that help us run the Service, under contracts that limit their use of it:</p>
        <ul>
          <li><strong>Hosting and database</strong> — stores the Service&apos;s data.</li>
          <li><strong>Email delivery</strong> — sends verification, reset and invitation emails.</li>
          <li>
            <strong>AI provider</strong> — only when you use AI features: the requirement or test content you submit is sent to
            the model provider (or to the provider of the API key you add).
          </li>
        </ul>
        <p>
          We may disclose data if the law requires it. Data may be processed outside your country; where that happens we use
          appropriate safeguards required by applicable law.
        </p>

        <h2 id="cookies">5. Cookies and local storage</h2>
        <ul>
          <li>
            <strong>One essential cookie</strong>, <code>veriqa_session</code>: HTTP-only, keeps you signed in. Without it the
            Service can&apos;t work.
          </li>
          <li>
            <strong>Browser local storage</strong> for preferences only — e.g. your last selected workspace and project.
          </li>
          <li>No analytics, advertising or third-party tracking cookies.</li>
        </ul>

        <h2 id="security">6. Security</h2>
        <p>
          Connections are encrypted in production; passwords are hashed with scrypt; session tokens and one-time codes are stored
          only as hashes; sign-in and sign-up are rate-limited; access to every workspace is checked on each request. No system
          is perfectly secure — if we learn of a breach affecting your data, we will notify you and the authorities as the law
          requires.
        </p>

        <h2 id="retention">7. Retention and deletion</h2>
        <ul>
          <li>Account data: while your account exists.</li>
          <li>
            Workspace content: until it is deleted. Deleted test cases can be restored for a while; deleting a project or
            workspace removes its content permanently.
          </li>
          <li>Verification and reset codes: minutes. Sessions: until they expire or you sign out.</li>
          <li>Server logs: kept for a limited period for security, then deleted.</li>
        </ul>

        <h2 id="rights">8. Your rights</h2>
        <p>
          Depending on where you live — including under Vietnam&apos;s Decree 13/2023/ND-CP on personal data protection and, for
          people in the EU/UK, the GDPR — you may have the right to:
        </p>
        <ul>
          <li>know what personal data we hold and get a copy of it;</li>
          <li>correct it (most of it you can edit yourself in <Link href="/settings">Settings → Profile</Link>);</li>
          <li>have it deleted, or restrict or object to its processing;</li>
          <li>withdraw consent where processing is based on consent;</li>
          <li>complain to your data-protection authority.</li>
        </ul>
        <p>
          Email <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a> from your account&apos;s address. We answer
          within the time the law requires. Requests about workspace content may need the workspace owner&apos;s involvement.
        </p>

        <h2 id="children">9. Children</h2>
        <p>The Service is for professional use and not meant for anyone under 16. We don&apos;t knowingly collect their data.</p>

        <h2 id="changes">10. Changes and contact</h2>
        <p>
          We will post updates here and tell account holders about material changes before they apply. See also our{" "}
          <Link href="/terms">Terms of Service</Link>. Questions: <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>.
        </p>
      </Prose>
    </PublicPage>
  );
}

import type { Metadata } from "next";
import * as React from "react";
import Link from "next/link";
import { CalendarDays, Clock3, ShieldCheck } from "lucide-react";
import { KeyPoints, Prose, PublicPage, Section } from "@/components/legal/public-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy Policy" };

const SECTIONS = [
  { id: "who", label: "Who we are" },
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
/** Props for <Section>: id, number and title, in TOC order. */
const S = Object.fromEntries(SECTIONS.map((s, i) => [s.id, { id: s.id, n: i + 1, title: s.label }]));

export default function PrivacyPage() {
  return (
    <PublicPage
      eyebrow="Legal"
      title="Privacy Policy"
      description={<>What personal data {LEGAL.product} collects, why, who else handles it, and how you stay in control of it.</>}
      meta={
        <>
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5" /> Effective {LEGAL.effectiveDate}</span>
          <span className="inline-flex items-center gap-1.5"><Clock3 className="size-3.5" /> 6 min read</span>
          <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-3.5" /> Decree 13/2023/ND-CP · GDPR</span>
        </>
      }
      toc={SECTIONS}
    >
      <Prose>
        <KeyPoints
          points={[
            <React.Fragment key={0}>We collect what we need to run your account and workspaces — <strong>nothing for advertising</strong>.</React.Fragment>,
            <React.Fragment key={1}>We <strong>don&apos;t sell</strong> personal data and don&apos;t use tracking cookies.</React.Fragment>,
            <React.Fragment key={2}>Workspace content belongs to your organisation; we don&apos;t use it to train AI models.</React.Fragment>,
            <React.Fragment key={3}>You can ask for a copy of your data, or for it to be deleted, at any time.</React.Fragment>,
          ]}
        />

        <Section {...S.who}>
          <p>
            {LEGAL.entity} is the controller of account data (your profile and sign-in). For content your workspace stores — projects,
            test cases, requirements — your organisation decides what is stored and we process it on its behalf.
          </p>
        </Section>

        <Section {...S.collect}>
          <h3>Account data</h3>
          <ul>
            <li>Name, email address and password — the password is stored only as a salted scrypt hash; we never see it.</li>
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
        </Section>

        <Section {...S.use}>
          <ul>
            <li><strong>To provide the Service</strong> — sign-in, workspaces, collaboration and history (our contract with you).</li>
            <li><strong>To send service emails</strong> — verification codes, password resets and invitations. No marketing without your consent.</li>
            <li><strong>To keep the Service secure</strong> — rate limits, abuse prevention and debugging (legitimate interest).</li>
            <li><strong>To meet legal obligations</strong> where they apply.</li>
          </ul>
        </Section>

        <Section {...S.processors}>
          <p>We share data only with providers that help us run the Service, under contracts that limit how they use it:</p>
          <ul>
            <li><strong>Hosting and database</strong> — stores the Service&apos;s data.</li>
            <li><strong>Email delivery</strong> — sends verification, reset and invitation emails.</li>
            <li>
              <strong>AI provider</strong> — only when you use AI features: the requirement or test content you submit is sent to the
              model provider (or to the provider of the API key you add).
            </li>
          </ul>
          <p>
            We may disclose data when the law requires it. Data may be processed outside your country; where that happens we use the
            safeguards applicable law requires.
          </p>
        </Section>

        <Section {...S.cookies}>
          <ul>
            <li>
              <strong>One essential cookie</strong>, <code>veriqa_session</code>: HTTP-only, keeps you signed in. The Service can&apos;t
              work without it.
            </li>
            <li><strong>Browser local storage</strong> for preferences only — such as your last selected workspace and project.</li>
            <li>No analytics, advertising or third-party tracking cookies.</li>
          </ul>
        </Section>

        <Section {...S.security}>
          <p>
            Connections are encrypted in production; passwords are hashed with scrypt; session tokens and one-time codes are stored
            only as hashes; sign-in and sign-up are rate-limited; and access to every workspace is checked on each request. No system
            is perfectly secure — if a breach affects your data, we will notify you and the authorities as the law requires.
          </p>
        </Section>

        <Section {...S.retention}>
          <ul>
            <li>Account data: while your account exists.</li>
            <li>
              Workspace content: until it is deleted. Deleted test cases can be restored for a while; deleting a project or workspace
              removes its content permanently.
            </li>
            <li>Verification and reset codes: minutes. Sessions: until they expire or you sign out.</li>
            <li>Server logs: a limited period for security, then deleted.</li>
          </ul>
        </Section>

        <Section {...S.rights}>
          <p>
            Depending on where you live — including under Vietnam&apos;s Decree 13/2023/ND-CP on personal data protection and, for
            people in the EU/UK, the GDPR — you may have the right to:
          </p>
          <ul>
            <li>know what personal data we hold and get a copy of it;</li>
            <li>correct it — most of it you can edit yourself in <Link href="/settings">Settings → Profile</Link>;</li>
            <li>have it deleted, or restrict or object to its processing;</li>
            <li>withdraw consent where processing is based on consent;</li>
            <li>complain to your data-protection authority.</li>
          </ul>
          <p>
            Email <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a> from your account&apos;s address and we&apos;ll answer
            within the time the law requires. Requests about workspace content may need the workspace owner&apos;s involvement.
          </p>
        </Section>

        <Section {...S.children}>
          <p>The Service is for professional use and not meant for anyone under 16. We don&apos;t knowingly collect their data.</p>
        </Section>

        <Section {...S.changes}>
          <p>
            We post updates here and tell account holders about material changes before they apply. See also our{" "}
            <Link href="/terms">Terms of Service</Link>. Questions: <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>.
          </p>
        </Section>
      </Prose>
    </PublicPage>
  );
}

import type { Metadata } from "next";
import * as React from "react";
import Link from "next/link";
import { CalendarDays, Clock3, Scale } from "lucide-react";
import { KeyPoints, Prose, PublicPage, Section } from "@/components/legal/public-page";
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
/** Props for <Section>: id, number and title, in TOC order. */
const S = Object.fromEntries(SECTIONS.map((s, i) => [s.id, { id: s.id, n: i + 1, title: s.label }]));

export default function TermsPage() {
  return (
    <PublicPage
      eyebrow="Legal"
      title="Terms of Service"
      description={<>The rules for using {LEGAL.product}: what you can expect from us, and what we expect from you and your team.</>}
      meta={
        <>
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5" /> Effective {LEGAL.effectiveDate}</span>
          <span className="inline-flex items-center gap-1.5"><Clock3 className="size-3.5" /> 6 min read</span>
          <span className="inline-flex items-center gap-1.5"><Scale className="size-3.5" /> Governed by the laws of {LEGAL.governingLaw}</span>
        </>
      }
      toc={SECTIONS}
    >
      <Prose>
        <KeyPoints
          points={[
            <React.Fragment key={0}>Your test cases, requirements and results <strong>belong to you</strong>. We only use them to run the Service.</React.Fragment>,
            <React.Fragment key={1}>Only test systems you own or are <strong>authorised to test</strong>.</React.Fragment>,
            <React.Fragment key={2}>AI suggestions can be wrong — <strong>review them</strong> before you rely on them.</React.Fragment>,
            <React.Fragment key={3}>The Service is free today; we&apos;ll tell you before anything costs money.</React.Fragment>,
          ]}
        />

        <Section {...S.agreement}>
          <p>
            These terms govern your use of {LEGAL.product}, an AI-assisted quality-assurance platform for managing test cases,
            requirements and test results (the “Service”), provided by {LEGAL.entity} (“we”, “us”). By creating an account or using
            the Service you agree to these terms. If you use the Service for an organisation, you confirm you may accept them on its
            behalf.
          </p>
        </Section>

        <Section {...S.accounts}>
          <ul>
            <li>Give accurate information and keep your password secret. One account is for one person.</li>
            <li>You must verify your email address. You are responsible for activity under your account.</li>
            <li>
              Work happens in <strong>workspaces</strong>. The workspace owner controls its members and roles (owner, admin, member,
              viewer) and is responsible for the people they invite and the content stored there.
            </li>
            <li>Tell us promptly at <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a> if you suspect unauthorised access.</li>
          </ul>
        </Section>

        <Section {...S["your-content"]}>
          <p>
            “Your content” is everything you or your workspace put into the Service: projects, test cases, steps, suites, tags,
            imported files, requirements and results. <strong>You keep all rights to it.</strong> You give us a limited licence to
            host, copy, process and display it only to provide, secure and improve the Service for you, as described in the{" "}
            <Link href="/privacy">Privacy Policy</Link>.
          </p>
          <p>
            You confirm you have the right to upload your content and that it doesn&apos;t infringe anyone&apos;s rights. Don&apos;t put
            production secrets or real customer personal data into test cases unless you need to and are allowed to.
          </p>
        </Section>

        <Section {...S["acceptable-use"]}>
          <p>You must not:</p>
          <ul>
            <li>use the Service to test, scan or automate against systems you don&apos;t own or aren&apos;t authorised to test;</li>
            <li>break the law, infringe intellectual property, or upload malware or unlawful content;</li>
            <li>try to access other workspaces, probe or overload the Service, or bypass rate limits or security controls;</li>
            <li>scrape the Service, resell it, or use it to build a competing product;</li>
            <li>share accounts or misrepresent who you are.</li>
          </ul>
        </Section>

        <Section {...S.ai}>
          <p>
            Some features use AI models to analyse requirements and suggest test cases, scripts or failure explanations. AI output can
            be incomplete or wrong: <strong>review it before you rely on it.</strong> You are responsible for the tests you accept and
            run. When you use AI features, the relevant content is sent to the AI provider that processes it for us (or to the
            provider of your own API key, if you add one).
          </p>
        </Section>

        <Section {...S.integrations}>
          <p>
            Integrations (for example CI systems, issue trackers or other test tools) are provided by third parties under their own
            terms. You choose what to connect and what data to share; we are not responsible for third-party services.
          </p>
        </Section>

        <Section {...S.plans}>
          <p>
            The Service is currently offered free of charge. If we introduce paid plans, we will publish prices and payment terms
            before you are charged, and nothing will be billed without your agreement.
          </p>
        </Section>

        <Section {...S.availability}>
          <p>
            We work to keep the Service available and show its current state on the <Link href="/status">Status</Link> page, but we
            don&apos;t guarantee uninterrupted operation. We may change or remove features; we will give reasonable notice of changes
            that materially reduce what you can do.
          </p>
        </Section>

        <Section {...S.termination}>
          <p>
            You can stop using the Service at any time. We may suspend or close accounts that break these terms or put the Service or
            other users at risk, with notice where reasonable. After termination you can ask us to export or delete your content, as
            described in the Privacy Policy.
          </p>
        </Section>

        <Section {...S.liability}>
          <p>
            The Service is provided “as is” and “as available”. To the extent the law allows, we disclaim implied warranties and are
            not liable for indirect or consequential losses, lost profits or lost data. Our total liability for any claim is limited
            to the amount you paid us for the Service in the 12 months before the claim. Nothing in these terms limits liability that
            cannot be limited by law.
          </p>
        </Section>

        <Section {...S.law}>
          <p>
            These terms are governed by the laws of {LEGAL.governingLaw}. Disputes will first be discussed in good faith; if they
            can&apos;t be resolved, they go to the competent courts of {LEGAL.governingLaw}, unless the law of your country gives you
            other mandatory rights.
          </p>
        </Section>

        <Section {...S.contact}>
          <p>
            We may update these terms. For material changes we will notify workspace owners by email or in the app before they take
            effect; continuing to use the Service afterwards means you accept them. Questions:{" "}
            <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>.
          </p>
        </Section>
      </Prose>
    </PublicPage>
  );
}

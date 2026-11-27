/**
 * Facts the Terms / Privacy pages depend on. Placeholder values (contact addresses, legal entity) must be replaced
 * before a public launch — and both documents reviewed by a lawyer.
 */
export const LEGAL = {
  product: "Veriqa",
  /** TODO: registered company name and address. */
  entity: "Veriqa",
  /** TODO: real mailbox. */
  contactEmail: "legal@veriqa.example",
  /** TODO: real mailbox. */
  privacyEmail: "privacy@veriqa.example",
  governingLaw: "Vietnam",
  effectiveDate: "November 27, 2026",
} as const;

export const PUBLIC_LINKS = [
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/status", label: "Status" },
] as const;

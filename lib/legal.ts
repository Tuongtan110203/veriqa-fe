/**
 * Facts the Terms / Privacy / Status pages depend on. Placeholder values (contact addresses, legal entity)
 * must be replaced before a public launch — and both documents reviewed by legal counsel.
 */
export const LEGAL = {
  product: "Veriqa",
  /** TODO: registered company name and address. */
  entity: "Veriqa",
  /** TODO: real mailbox. */
  contactEmail: "legal@veriqa.example",
  /** TODO: real mailbox. */
  supportEmail: "support@veriqa.example",
  /** TODO: real mailbox. */
  privacyEmail: "privacy@veriqa.example",
  securityEmail: "security@veriqa.example",
  governingLaw: "Vietnam",
  governingLawVi: "Việt Nam",
  effectiveDate: "November 27, 2026",
  effectiveDateVi: "27 tháng 11, 2026",
  version: "v2.0",
} as const;

export const PUBLIC_LINKS = [
  { href: "/terms", label: "Terms", labelVi: "Điều khoản", title: "Terms of Service", titleVi: "Điều khoản dịch vụ" },
  { href: "/privacy", label: "Privacy", labelVi: "Bảo mật", title: "Privacy Policy", titleVi: "Chính sách bảo mật" },
  { href: "/status", label: "Status", labelVi: "Trạng thái", title: "System status", titleVi: "Trạng thái hệ thống" },
  { href: "/contact", label: "Contact", labelVi: "Liên hệ", title: "Contact us", titleVi: "Liên hệ" },
] as const;

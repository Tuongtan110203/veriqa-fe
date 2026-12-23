/**
 * Facts the Terms / Privacy / Status pages depend on. One personal mailbox receives everything until the
 * product has its own domain. Both documents are still drafts: have legal counsel review them before selling.
 */
export const LEGAL = {
  product: "Veriqa",
  /** Not a registered company yet: an independent product. Put the legal name and address here once there is one. */
  entity: "Veriqa",
  contactEmail: "veriqa1102@gmail.com",
  supportEmail: "veriqa1102@gmail.com",
  privacyEmail: "veriqa1102@gmail.com",
  securityEmail: "veriqa1102@gmail.com",
  governingLaw: "Vietnam",
  governingLawVi: "Việt Nam",
  effectiveDate: "December 23, 2026",
  effectiveDateVi: "23 tháng 12, 2026",
  version: "v3.0",
} as const;

export const PUBLIC_LINKS = [
  { href: "/terms", label: "Terms", labelVi: "Điều khoản", title: "Terms of Service", titleVi: "Điều khoản dịch vụ" },
  { href: "/privacy", label: "Privacy", labelVi: "Bảo mật", title: "Privacy Policy", titleVi: "Chính sách bảo mật" },
  { href: "/status", label: "Status", labelVi: "Trạng thái", title: "System status", titleVi: "Trạng thái hệ thống" },
  { href: "/contact", label: "Contact", labelVi: "Liên hệ", title: "Contact us", titleVi: "Liên hệ" },
] as const;

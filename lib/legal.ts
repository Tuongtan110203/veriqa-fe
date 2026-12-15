/**
 * Facts the Terms / Privacy / Status pages depend on. One personal mailbox receives everything until the
 * product has its own domain. Both documents are still drafts: have legal counsel review them before selling.
 */
export const LEGAL = {
  product: "Veriqa",
  /** Not a registered company yet: an independent product. Put the legal name and address here once there is one. */
  entity: "Veriqa",
  contactEmail: "tuongtan110203@gmail.com",
  supportEmail: "tuongtan110203@gmail.com",
  privacyEmail: "tuongtan110203@gmail.com",
  securityEmail: "tuongtan110203@gmail.com",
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

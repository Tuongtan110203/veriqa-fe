import type {
  Execution,
  FailureAnalysis,
  Member,
  Notification,
  Project,
  Requirement,
  ScriptFile,
  TestCase,
  TestRunResult,
} from "./types";

/* Deterministic PRNG so server & client render identical demo data */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export const currentUser: Member = {
  id: "u1",
  name: "Linh Nguyen",
  initials: "LN",
  role: "QA Lead",
  email: "linh.nguyen@auroralabs.io",
  color: "#8b7cf6",
};

export const members: Member[] = [
  currentUser,
  { id: "u2", name: "Bao Tran", initials: "BT", role: "Automation Engineer", email: "bao.tran@auroralabs.io", color: "#3987e5" },
  { id: "u3", name: "Ha Le", initials: "HL", role: "Manual QA", email: "ha.le@auroralabs.io", color: "#199e70" },
  { id: "u4", name: "Duc Pham", initials: "DP", role: "SDET", email: "duc.pham@auroralabs.io", color: "#d95926" },
  { id: "u5", name: "Sarah Chen", initials: "SC", role: "Engineering Manager", email: "sarah.chen@auroralabs.io", color: "#d55181" },
  { id: "u6", name: "David Miller", initials: "DM", role: "Frontend Engineer", email: "david.miller@auroralabs.io", color: "#c98500" },
];

export const memberByName = (name: string) => members.find((m) => m.name === name);

export const workspaces = [
  { id: "w1", name: "Aurora Labs", plan: "Business", initials: "AL", color: "#8b7cf6" },
  { id: "w2", name: "VinaTech QA Guild", plan: "Team", initials: "VQ", color: "#3987e5" },
  { id: "w3", name: "Personal", plan: "Free", initials: "LN", color: "#199e70" },
];

export const projects: Project[] = [
  {
    id: "p1",
    key: "VPW",
    name: "VinaPay Wallet",
    description: "Consumer e-wallet: top-up, QR payments, bill pay and P2P transfers via NAPAS.",
    environment: "Production",
    testCases: 1248,
    automated: 1032,
    passRate: 94.2,
    passTrend: [91, 92, 90, 93, 92, 94, 93, 95, 94, 94],
    lastExecution: "12 min ago",
    lastStatus: "Failed",
    owner: "Linh Nguyen",
    stack: ["React", "Node.js", "Playwright"],
    starred: true,
    color: "#3987e5",
  },
  {
    id: "p2",
    key: "SNC",
    name: "ShopNow Checkout",
    description: "Multi-vendor marketplace checkout, vouchers, COD and installment payments.",
    environment: "Staging",
    testCases: 862,
    automated: 610,
    passRate: 88.7,
    passTrend: [84, 85, 87, 86, 85, 88, 89, 87, 88, 89],
    lastExecution: "48 min ago",
    lastStatus: "Passed",
    owner: "Bao Tran",
    stack: ["Next.js", "Go", "Playwright"],
    starred: true,
    color: "#d95926",
  },
  {
    id: "p3",
    key: "MCP",
    name: "MediCare Patient Portal",
    description: "Appointment booking, e-prescriptions and lab results for a hospital network.",
    environment: "UAT",
    testCases: 534,
    automated: 402,
    passRate: 97.1,
    passTrend: [95, 96, 96, 97, 96, 97, 98, 97, 97, 97],
    lastExecution: "2 h ago",
    lastStatus: "Passed",
    owner: "Ha Le",
    stack: ["Angular", ".NET", "Playwright"],
    color: "#199e70",
  },
  {
    id: "p4",
    key: "FOT",
    name: "FleetOps TMS",
    description: "Transport management: route planning, driver app sync, proof-of-delivery.",
    environment: "Development",
    testCases: 391,
    automated: 214,
    passRate: 81.4,
    passTrend: [86, 84, 83, 80, 82, 79, 81, 80, 82, 81],
    lastExecution: "5 h ago",
    lastStatus: "Failed",
    owner: "Duc Pham",
    stack: ["Vue", "Java", "Playwright"],
    color: "#c98500",
  },
  {
    id: "p5",
    key: "CBA",
    name: "CoreBank Open API",
    description: "REST & webhook APIs for account info, payments initiation and KYC.",
    environment: "Staging",
    testCases: 1102,
    automated: 1060,
    passRate: 92.6,
    passTrend: [90, 91, 91, 92, 93, 92, 92, 93, 92, 93],
    lastExecution: "1 h ago",
    lastStatus: "Passed",
    owner: "Bao Tran",
    stack: ["Kotlin", "OpenAPI", "Playwright API"],
    color: "#d55181",
  },
  {
    id: "p6",
    key: "EDU",
    name: "EduSpark LMS",
    description: "Learning platform with live classes, quizzes and certificate issuing.",
    environment: "Development",
    testCases: 218,
    automated: 96,
    passRate: 76.3,
    passTrend: [70, 72, 71, 74, 73, 75, 74, 77, 76, 76],
    lastExecution: "Yesterday",
    lastStatus: "Cancelled",
    owner: "Ha Le",
    stack: ["Next.js", "Python", "Playwright"],
    color: "#9085e9",
  },
];

export const projectById = (id: string) => projects.find((p) => p.id === id)!;

/* ─────────────────────────── Requirements ─────────────────────────── */

export const requirements: Requirement[] = [
  {
    id: "REQ-244",
    title: "P2P transfer limits & daily caps",
    projectId: "p1",
    fileName: "Product Specs / Payments / P2P transfer limits",
    format: "NOTION",
    size: "Notion page",
    uploadedBy: "Linh Nguyen",
    uploadedAt: "Nov 25, 2026",
    status: "Analyzed",
    module: "Transfers",
    summary:
      "Defines per-transaction and daily limits for P2P transfers by KYC tier, plus behaviour when a limit is hit (inline error, upgrade-KYC prompt).",
    acceptanceCriteria: [
      { id: "AC1", text: "Tier 1 users cannot transfer more than 5,000,000 VND per transaction.", covered: true },
      { id: "AC2", text: "Daily cap of 20,000,000 VND resets at 00:00 GMT+7.", covered: true },
      { id: "AC3", text: "Hitting a limit shows the remaining allowance and a ‘Verify identity’ CTA.", covered: false },
    ],
    linkedCases: ["TC-1071"],
    coverage: 67,
    risks: ["Notion page edited after last analysis: Tier 2 cap changed 50M → 30M"],
    source: {
      kind: "notion",
      path: "Product Specs / Payments / P2P transfer limits",
      url: "https://www.notion.so/auroralabs/P2P-transfer-limits",
      lastSynced: "2 h ago",
      changed: "Edited by Sarah Chen · 25 min ago",
    },
  },
  {
    id: "REQ-241",
    title: "QR Payment at Merchant (VietQR)",
    projectId: "p1",
    fileName: "SRS_VietQR_Payment_v2.3.pdf",
    format: "PDF",
    size: "2.4 MB",
    uploadedBy: "Linh Nguyen",
    uploadedAt: "Nov 24, 2026",
    status: "Analyzed",
    module: "Payments",
    summary:
      "Users scan a merchant VietQR code, confirm amount, authenticate with PIN or biometrics, and receive an e-receipt. Transactions above 10,000,000 VND require OTP step-up.",
    acceptanceCriteria: [
      { id: "AC1", text: "Scanning a valid VietQR code pre-fills merchant name, account and amount.", covered: true },
      { id: "AC2", text: "Transactions over 10,000,000 VND require SMS OTP before confirmation.", covered: true },
      { id: "AC3", text: "Insufficient balance shows an inline error and a top-up shortcut.", covered: true },
      { id: "AC4", text: "Expired or tampered QR payloads are rejected with error code QR-403.", covered: false },
      { id: "AC5", text: "Successful payment shows e-receipt within 3 seconds and sends push notification.", covered: true },
    ],
    linkedCases: ["TC-1042", "TC-1043", "TC-1044", "TC-1047", "TC-1051"],
    coverage: 80,
    risks: ["AC4 has no negative-path test yet", "Ambiguous timeout for OTP resend (30s vs 60s)"],
  },
  {
    id: "REQ-238",
    title: "Voucher stacking rules at checkout",
    projectId: "p2",
    fileName: "PRD_Checkout_Vouchers.docx",
    format: "DOCX",
    size: "860 KB",
    uploadedBy: "Bao Tran",
    uploadedAt: "Nov 22, 2026",
    status: "Analyzed",
    module: "Checkout",
    summary:
      "Defines how platform vouchers, shop vouchers and free-shipping vouchers combine, including caps, minimum spend and priority order.",
    acceptanceCriteria: [
      { id: "AC1", text: "Max one platform voucher and one shop voucher per order.", covered: true },
      { id: "AC2", text: "Free-shipping voucher can stack with any other voucher type.", covered: true },
      { id: "AC3", text: "Discount never reduces order total below 1,000 VND.", covered: true },
      { id: "AC4", text: "Invalid voucher shows reason (expired, min spend, region).", covered: true },
    ],
    linkedCases: ["TC-2210", "TC-2211", "TC-2215", "TC-2218"],
    coverage: 100,
  },
  {
    id: "REQ-236",
    title: "Online appointment booking & rescheduling",
    projectId: "p3",
    fileName: "appointment-booking.md",
    format: "MD",
    size: "42 KB",
    uploadedBy: "Ha Le",
    uploadedAt: "Nov 20, 2026",
    status: "Analyzed",
    module: "Appointments",
    summary: "Patients book, reschedule or cancel appointments with specialists; slots lock for 5 minutes during checkout.",
    acceptanceCriteria: [
      { id: "AC1", text: "Available slots reflect doctor schedules in real time.", covered: true },
      { id: "AC2", text: "Selected slot is held for 5 minutes and released afterwards.", covered: false },
      { id: "AC3", text: "Rescheduling less than 2h before appointment is blocked.", covered: true },
    ],
    linkedCases: ["TC-3101", "TC-3104"],
    coverage: 67,
    risks: ["Slot-hold expiry not covered by automation"],
  },
  {
    id: "REQ-233",
    title: "Proof-of-delivery photo & e-signature",
    projectId: "p4",
    fileName: "POD_Requirements_FleetOps.pdf",
    format: "PDF",
    size: "5.1 MB",
    uploadedBy: "Duc Pham",
    uploadedAt: "Nov 25, 2026",
    status: "Analyzing",
    progress: 64,
    module: "Delivery",
    summary: "Drivers capture photo and recipient e-signature; data syncs when connectivity resumes.",
    acceptanceCriteria: [],
    linkedCases: [],
    coverage: 0,
  },
  {
    id: "REQ-230",
    title: "Account Information API (AISP) – consent flow",
    projectId: "p5",
    fileName: "openapi-aisp-consent.txt",
    format: "TXT",
    size: "118 KB",
    uploadedBy: "Bao Tran",
    uploadedAt: "Nov 18, 2026",
    status: "Analyzed",
    module: "Consent",
    summary: "Third-party providers request scoped consent; customers approve via bank app; tokens expire after 90 days.",
    acceptanceCriteria: [
      { id: "AC1", text: "Consent request returns 201 with consentId and redirect URL.", covered: true },
      { id: "AC2", text: "Revoked consent returns 403 CONSENT_REVOKED on subsequent calls.", covered: true },
      { id: "AC3", text: "Access tokens expire after 90 days; refresh rejected after revocation.", covered: true },
      { id: "AC4", text: "Rate limit of 60 req/min per TPP returns 429 with Retry-After.", covered: false },
    ],
    linkedCases: ["TC-5011", "TC-5012", "TC-5016"],
    coverage: 75,
  },
  {
    id: "REQ-228",
    title: "Quiz timer & auto-submit",
    projectId: "p6",
    fileName: "Quiz_Engine_Spec.docx",
    format: "DOCX",
    size: "1.2 MB",
    uploadedBy: "Ha Le",
    uploadedAt: "Nov 17, 2026",
    status: "Failed",
    module: "Assessments",
    summary: "",
    acceptanceCriteria: [],
    linkedCases: [],
    coverage: 0,
    error: "Document contains embedded objects that couldn't be parsed (page 7–9). Re-export without OLE objects or upload as PDF.",
  },
  {
    id: "REQ-225",
    title: "Bill payment – electricity (EVN)",
    projectId: "p1",
    fileName: "BillPay_EVN_Integration.pdf",
    format: "PDF",
    size: "1.8 MB",
    uploadedBy: "Ha Le",
    uploadedAt: "Nov 15, 2026",
    status: "Pending",
    module: "Bill Pay",
    summary: "",
    acceptanceCriteria: [],
    linkedCases: [],
    coverage: 0,
  },
];

/* ─────────────────────────── Test cases ─────────────────────────── */

const baseCases: Omit<TestCase, "preconditions" | "steps" | "tags">[] = [
  { id: "TC-1042", title: "Pay merchant via valid VietQR code", projectId: "p1", module: "Payments", priority: "Critical", type: "E2E", status: "Active", lastResult: "Passed", automated: true, owner: "Bao Tran", updated: "2h ago", requirementId: "REQ-241" },
  { id: "TC-1043", title: "Require OTP for payments above 10,000,000 VND", projectId: "p1", module: "Payments", priority: "Critical", type: "Functional", status: "Active", lastResult: "Failed", automated: true, owner: "Bao Tran", updated: "2h ago", requirementId: "REQ-241" },
  { id: "TC-1044", title: "Show top-up shortcut on insufficient balance", projectId: "p1", module: "Payments", priority: "High", type: "UI", status: "Active", lastResult: "Passed", automated: true, owner: "Ha Le", updated: "1d ago", requirementId: "REQ-241" },
  { id: "TC-1047", title: "E-receipt rendered within 3 seconds", projectId: "p1", module: "Payments", priority: "High", type: "Performance", status: "Active", lastResult: "Flaky", automated: true, owner: "Duc Pham", updated: "1d ago", requirementId: "REQ-241" },
  { id: "TC-1051", title: "Push notification after successful payment", projectId: "p1", module: "Notifications", priority: "Medium", type: "Functional", status: "Active", lastResult: "Passed", automated: false, owner: "Ha Le", updated: "3d ago", requirementId: "REQ-241" },
  { id: "TC-1060", title: "Login with biometric fallback to PIN", projectId: "p1", module: "Auth", priority: "Critical", type: "Smoke", status: "Active", lastResult: "Passed", automated: true, owner: "Linh Nguyen", updated: "4d ago" },
  { id: "TC-1063", title: "Lock account after 5 wrong PIN attempts", projectId: "p1", module: "Auth", priority: "High", type: "Security", status: "Active", lastResult: "Passed", automated: true, owner: "Duc Pham", updated: "5d ago" },
  { id: "TC-1071", title: "P2P transfer to saved contact", projectId: "p1", module: "Transfers", priority: "High", type: "Regression", status: "Active", lastResult: "Passed", automated: true, owner: "Bao Tran", updated: "6d ago" },
  { id: "TC-1078", title: "Transaction history filters by date range", projectId: "p1", module: "History", priority: "Low", type: "UI", status: "Draft", lastResult: "Not run", automated: false, owner: "Ha Le", updated: "1w ago" },
  { id: "TC-2210", title: "Apply platform + shop voucher together", projectId: "p2", module: "Checkout", priority: "High", type: "Functional", status: "Active", lastResult: "Passed", automated: true, owner: "Bao Tran", updated: "3h ago", requirementId: "REQ-238" },
  { id: "TC-2211", title: "Reject second platform voucher", projectId: "p2", module: "Checkout", priority: "Medium", type: "Functional", status: "Active", lastResult: "Passed", automated: true, owner: "Bao Tran", updated: "3h ago", requirementId: "REQ-238" },
  { id: "TC-2215", title: "Order total never below 1,000 VND", projectId: "p2", module: "Checkout", priority: "High", type: "Regression", status: "Active", lastResult: "Passed", automated: true, owner: "Duc Pham", updated: "1d ago", requirementId: "REQ-238" },
  { id: "TC-2218", title: "Expired voucher shows reason", projectId: "p2", module: "Checkout", priority: "Medium", type: "UI", status: "In Review", lastResult: "Not run", automated: false, owner: "Ha Le", updated: "1d ago", requirementId: "REQ-238" },
  { id: "TC-2230", title: "COD unavailable for orders over 20M VND", projectId: "p2", module: "Payments", priority: "High", type: "Functional", status: "Active", lastResult: "Failed", automated: true, owner: "Bao Tran", updated: "2d ago" },
  { id: "TC-2241", title: "Installment plan via credit card (0%)", projectId: "p2", module: "Payments", priority: "Medium", type: "E2E", status: "Active", lastResult: "Passed", automated: true, owner: "David Miller", updated: "2d ago" },
  { id: "TC-2256", title: "Cart persists across devices after login", projectId: "p2", module: "Cart", priority: "Medium", type: "Regression", status: "Active", lastResult: "Flaky", automated: true, owner: "Duc Pham", updated: "4d ago" },
  { id: "TC-3101", title: "Book specialist appointment", projectId: "p3", module: "Appointments", priority: "Critical", type: "E2E", status: "Active", lastResult: "Passed", automated: true, owner: "Ha Le", updated: "5h ago", requirementId: "REQ-236" },
  { id: "TC-3104", title: "Block reschedule within 2 hours", projectId: "p3", module: "Appointments", priority: "High", type: "Functional", status: "Active", lastResult: "Passed", automated: true, owner: "Ha Le", updated: "5h ago", requirementId: "REQ-236" },
  { id: "TC-3120", title: "Download lab result PDF", projectId: "p3", module: "Lab Results", priority: "Medium", type: "Functional", status: "Active", lastResult: "Passed", automated: true, owner: "Ha Le", updated: "2d ago" },
  { id: "TC-3132", title: "Session timeout after 15 min idle", projectId: "p3", module: "Auth", priority: "High", type: "Security", status: "Active", lastResult: "Skipped", automated: true, owner: "Duc Pham", updated: "3d ago" },
  { id: "TC-4012", title: "Optimize route with 25 drop-offs", projectId: "p4", module: "Routing", priority: "High", type: "Performance", status: "Active", lastResult: "Failed", automated: true, owner: "Duc Pham", updated: "6h ago" },
  { id: "TC-4019", title: "Driver app offline sync on reconnect", projectId: "p4", module: "Sync", priority: "Critical", type: "E2E", status: "Active", lastResult: "Failed", automated: true, owner: "Duc Pham", updated: "6h ago" },
  { id: "TC-4027", title: "Assign vehicle by capacity", projectId: "p4", module: "Dispatch", priority: "Medium", type: "Functional", status: "Draft", lastResult: "Not run", automated: false, owner: "Duc Pham", updated: "1w ago" },
  { id: "TC-5011", title: "Create consent returns 201 with consentId", projectId: "p5", module: "Consent", priority: "Critical", type: "API", status: "Active", lastResult: "Passed", automated: true, owner: "Bao Tran", updated: "1h ago", requirementId: "REQ-230" },
  { id: "TC-5012", title: "Revoked consent returns 403", projectId: "p5", module: "Consent", priority: "High", type: "API", status: "Active", lastResult: "Passed", automated: true, owner: "Bao Tran", updated: "1h ago", requirementId: "REQ-230" },
  { id: "TC-5016", title: "Refresh token rejected after revocation", projectId: "p5", module: "Auth", priority: "High", type: "Security", status: "Active", lastResult: "Passed", automated: true, owner: "Bao Tran", updated: "1d ago", requirementId: "REQ-230" },
  { id: "TC-5020", title: "Payment initiation idempotency key", projectId: "p5", module: "Payments", priority: "Critical", type: "API", status: "Active", lastResult: "Passed", automated: true, owner: "Bao Tran", updated: "2d ago" },
  { id: "TC-5033", title: "Webhook retry with exponential backoff", projectId: "p5", module: "Webhooks", priority: "Medium", type: "API", status: "In Review", lastResult: "Not run", automated: true, owner: "David Miller", updated: "3d ago" },
  { id: "TC-6004", title: "Quiz auto-submits when timer ends", projectId: "p6", module: "Assessments", priority: "High", type: "Functional", status: "Active", lastResult: "Failed", automated: true, owner: "Ha Le", updated: "1d ago" },
  { id: "TC-6010", title: "Certificate issued after course completion", projectId: "p6", module: "Certificates", priority: "Medium", type: "E2E", status: "Active", lastResult: "Passed", automated: false, owner: "Ha Le", updated: "4d ago" },
  { id: "TC-6015", title: "Join live class from calendar invite", projectId: "p6", module: "Live Class", priority: "Low", type: "Smoke", status: "Deprecated", lastResult: "Skipped", automated: false, owner: "David Miller", updated: "2w ago" },
];

const stepLibrary: Record<string, { pre: string; steps: TestCase["steps"]; tags: string[] }> = {
  Payments: {
    pre: "User is logged in with a verified wallet and balance of 15,000,000 VND.",
    steps: [
      { action: "Open the Scan QR screen from home", expected: "Camera viewfinder is displayed with torch toggle" },
      { action: "Scan merchant VietQR code", data: "QR: Highlands Coffee – 65,000 VND", expected: "Merchant name, account and amount are pre-filled" },
      { action: "Tap Confirm and authenticate with PIN", data: "PIN: 246810", expected: "Payment is processed and loading indicator shown" },
      { action: "Wait for e-receipt", expected: "Receipt shows transaction ID, amount and timestamp within 3s" },
    ],
    tags: ["payments", "vietqr", "critical-path"],
  },
  Checkout: {
    pre: "Cart contains items from 2 shops totalling 1,250,000 VND.",
    steps: [
      { action: "Proceed to checkout", expected: "Checkout summary shows items grouped by shop" },
      { action: "Apply platform voucher", data: "SALE11 (-100,000 VND)", expected: "Discount reflected in order total" },
      { action: "Apply shop voucher", data: "SHOPXINH (-50,000 VND)", expected: "Both vouchers listed, total recalculated" },
      { action: "Place order with e-wallet", expected: "Order confirmation page with order number" },
    ],
    tags: ["checkout", "vouchers"],
  },
  default: {
    pre: "Test environment is seeded with default fixtures.",
    steps: [
      { action: "Navigate to the feature entry point", expected: "Page loads without console errors" },
      { action: "Perform the primary action with valid data", expected: "System responds with success state" },
      { action: "Verify persisted state after refresh", expected: "Data is persisted and displayed correctly" },
    ],
    tags: ["regression"],
  },
};

export const testCases: TestCase[] = baseCases.map((c) => {
  const lib = stepLibrary[c.module] ?? stepLibrary.default;
  return { ...c, preconditions: lib.pre, steps: lib.steps, tags: [...lib.tags, c.type.toLowerCase()] };
});

/* ─────────────────────────── Automation scripts ─────────────────────────── */

const loginSpec = `import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import { users } from '../fixtures/users';

test.describe('Authentication – biometric fallback', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  // TC-1060: Login with biometric fallback to PIN
  test('falls back to PIN when biometrics unavailable', async ({ page }) => {
    const login = new LoginPage(page);
    await login.fillPhone(users.verified.phone);
    await login.mockBiometric({ available: false });

    await expect(login.pinPad).toBeVisible();
    await login.enterPin(users.verified.pin);

    await expect(page).toHaveURL(/\\/home/);
    await expect(page.getByTestId('balance')).toContainText('VND');
  });

  // TC-1063: Lock account after 5 wrong PIN attempts
  test('locks account after 5 failed attempts', async ({ page }) => {
    const login = new LoginPage(page);
    await login.fillPhone(users.verified.phone);

    for (let i = 0; i < 5; i++) {
      await login.enterPin('000000');
    }

    await expect(page.getByRole('alert')).toHaveText(
      /Account temporarily locked/i
    );
  });
});
`;

const qrSpec = `import { test, expect } from '@playwright/test';
import { WalletHome } from '../pages/wallet-home.page';
import { QrPaymentPage } from '../pages/qr-payment.page';
import { merchants } from '../fixtures/merchants';

/**
 * Generated by Veriqa from REQ-241 · QR Payment at Merchant
 * Reviewed by: Bao Tran
 */
test.describe('VietQR merchant payment', () => {
  test.use({ storageState: 'auth/verified-user.json' });

  // TC-1042: Pay merchant via valid VietQR code
  test('pays merchant with valid VietQR code', async ({ page }) => {
    const home = new WalletHome(page);
    const qr = new QrPaymentPage(page);

    await home.open();
    await home.tapScanQr();
    await qr.injectPayload(merchants.highlands.qr);

    await expect(qr.merchantName).toHaveText('Highlands Coffee');
    await expect(qr.amount).toHaveValue('65,000');

    await qr.confirmWithPin('246810');
    await expect(qr.receipt).toBeVisible({ timeout: 3_000 });
    await expect(qr.receipt).toContainText(/TXN-\\d{10}/);
  });

  // TC-1043: Require OTP for payments above 10,000,000 VND
  test('requires OTP for high-value payment', async ({ page }) => {
    const qr = new QrPaymentPage(page);
    await qr.openWith(merchants.electronics.qrHighValue);

    await qr.confirmWithPin('246810');
    const otp = page.getByTestId('otp-input');

    await expect(otp).toBeVisible();
    await otp.fill(await qr.readMockOtp());
    await page.getByRole('button', { name: 'Verify' }).click();

    await expect(qr.receipt).toBeVisible();
  });
});
`;

const voucherSpec = `import { test, expect } from '@playwright/test';
import { CheckoutPage } from '../pages/checkout.page';

test.describe('Checkout – voucher stacking', () => {
  // TC-2210: Apply platform + shop voucher together
  test('stacks platform and shop vouchers', async ({ page }) => {
    const checkout = new CheckoutPage(page);
    await checkout.openWithCart('two-shops-1250k');

    await checkout.applyVoucher('SALE11');
    await checkout.applyVoucher('SHOPXINH');

    await expect(checkout.appliedVouchers).toHaveCount(2);
    await expect(checkout.total).toHaveText('1.100.000 ₫');
  });

  // TC-2211: Reject second platform voucher
  test('rejects a second platform voucher', async ({ page }) => {
    const checkout = new CheckoutPage(page);
    await checkout.openWithCart('two-shops-1250k');
    await checkout.applyVoucher('SALE11');
    await checkout.applyVoucher('FREESHIP50');
    await checkout.applyVoucher('MEGA12');

    await expect(checkout.voucherError).toHaveText(
      'Only one platform voucher can be applied per order'
    );
  });
});
`;

const consentSpec = `import { test, expect } from '@playwright/test';

const BASE = process.env.API_BASE_URL ?? 'https://sandbox.corebank.local';

test.describe('AISP consent API', () => {
  let consentId: string;

  // TC-5011: Create consent returns 201 with consentId
  test('creates consent', async ({ request }) => {
    const res = await request.post(\`\${BASE}/v1/consents\`, {
      data: { scopes: ['accounts', 'balances'], expiresInDays: 90 },
    });

    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.consentId).toMatch(/^cns_[a-z0-9]{16}$/);
    consentId = body.consentId;
  });

  // TC-5012: Revoked consent returns 403
  test('rejects revoked consent', async ({ request }) => {
    await request.delete(\`\${BASE}/v1/consents/\${consentId}\`);
    const res = await request.get(\`\${BASE}/v1/accounts\`, {
      headers: { 'x-consent-id': consentId },
    });

    expect(res.status()).toBe(403);
    expect(await res.json()).toMatchObject({ code: 'CONSENT_REVOKED' });
  });
});
`;

const syncSpec = `import { test, expect } from '@playwright/test';
import { DriverApp } from '../pages/driver-app.page';

// TC-4019: Driver app offline sync on reconnect
test('syncs proof-of-delivery after reconnect', async ({ page, context }) => {
  const app = new DriverApp(page);
  await app.loginAs('driver-hcm-017');
  await app.openStop(3);

  await context.setOffline(true);
  await app.capturePhoto('fixtures/pod-box.jpg');
  await app.collectSignature();
  await app.markDelivered();

  await expect(app.syncBadge).toHaveText('1 pending');

  await context.setOffline(false);
  await expect(app.syncBadge).toHaveText('Synced', { timeout: 10_000 });
});
`;

const loginPage = `import { type Page, type Locator } from '@playwright/test';

export class LoginPage {
  readonly pinPad: Locator;

  constructor(private readonly page: Page) {
    this.pinPad = page.getByTestId('pin-pad');
  }

  async fillPhone(phone: string) {
    await this.page.getByLabel('Phone number').fill(phone);
    await this.page.getByRole('button', { name: 'Continue' }).click();
  }

  async mockBiometric({ available }: { available: boolean }) {
    await this.page.evaluate((a) => {
      (window as any).__biometric = { available: a };
    }, available);
  }

  async enterPin(pin: string) {
    for (const digit of pin) {
      await this.pinPad.getByRole('button', { name: digit }).click();
    }
  }
}
`;

const playwrightConfig = `import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 4 : undefined,
  reporter: [['html'], ['allure-playwright']],
  use: {
    baseURL: process.env.BASE_URL ?? 'https://staging.vinapay.local',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['iPhone 15'] } },
  ],
});
`;

export const scripts: ScriptFile[] = [
  { id: "s1", path: "tests/payments/qr-payment.spec.ts", name: "qr-payment.spec.ts", projectId: "p1", status: "In Review", linkedCases: ["TC-1042", "TC-1043"], author: "Veriqa", updated: "2h ago", lines: qrSpec.split("\n").length, lastRun: "Failed", code: qrSpec },
  { id: "s2", path: "tests/auth/login.spec.ts", name: "login.spec.ts", projectId: "p1", status: "Approved", linkedCases: ["TC-1060", "TC-1063"], author: "Bao Tran", updated: "4d ago", lines: loginSpec.split("\n").length, lastRun: "Passed", code: loginSpec },
  { id: "s3", path: "tests/checkout/vouchers.spec.ts", name: "vouchers.spec.ts", projectId: "p2", status: "Approved", linkedCases: ["TC-2210", "TC-2211"], author: "Bao Tran", updated: "3h ago", lines: voucherSpec.split("\n").length, lastRun: "Passed", code: voucherSpec },
  { id: "s4", path: "tests/api/consent.spec.ts", name: "consent.spec.ts", projectId: "p5", status: "AI Generated", linkedCases: ["TC-5011", "TC-5012"], author: "Veriqa", updated: "1h ago", lines: consentSpec.split("\n").length, lastRun: "Not run", code: consentSpec },
  { id: "s5", path: "tests/delivery/offline-sync.spec.ts", name: "offline-sync.spec.ts", projectId: "p4", status: "Draft", linkedCases: ["TC-4019"], author: "Duc Pham", updated: "6h ago", lines: syncSpec.split("\n").length, lastRun: "Failed", code: syncSpec },
  { id: "s6", path: "pages/login.page.ts", name: "login.page.ts", projectId: "p1", status: "Approved", linkedCases: [], author: "Bao Tran", updated: "1w ago", lines: loginPage.split("\n").length, lastRun: "Passed", code: loginPage },
  { id: "s7", path: "playwright.config.ts", name: "playwright.config.ts", projectId: "p1", status: "Approved", linkedCases: [], author: "Linh Nguyen", updated: "2w ago", lines: playwrightConfig.split("\n").length, lastRun: "Passed", code: playwrightConfig },
];

/* ─────────────────────────── Executions ─────────────────────────── */

export const executions: Execution[] = [
  { id: "RUN-2481", name: "Nightly regression · Payments", projectId: "p1", status: "Running", passed: 312, failed: 4, skipped: 2, flaky: 1, duration: 642, environment: "Staging", triggeredBy: "GitHub Actions", trigger: "CI", branch: "release/3.14", commit: "a91f2c4", startedAt: "Started 11 min ago", browsers: ["Chromium", "WebKit"], progress: 68 },
  { id: "RUN-2480", name: "Smoke · Production canary", projectId: "p1", status: "Failed", passed: 46, failed: 3, skipped: 0, flaky: 1, duration: 214, environment: "Production", triggeredBy: "Linh Nguyen", trigger: "Manual", branch: "main", commit: "7d3e018", startedAt: "Today, 09:42", browsers: ["Chromium"] },
  { id: "RUN-2479", name: "PR #1182 · Voucher stacking", projectId: "p2", status: "Passed", passed: 128, failed: 0, skipped: 3, flaky: 0, duration: 388, environment: "Staging", triggeredBy: "GitHub Actions", trigger: "CI", branch: "feat/voucher-caps", commit: "c22b9e1", startedAt: "Today, 09:05", browsers: ["Chromium", "Firefox"] },
  { id: "RUN-2478", name: "API contract suite", projectId: "p5", status: "Passed", passed: 486, failed: 0, skipped: 0, flaky: 2, duration: 156, environment: "Staging", triggeredBy: "Schedule", trigger: "Schedule", branch: "main", commit: "e4f0a77", startedAt: "Today, 08:30", browsers: ["API"] },
  { id: "RUN-2477", name: "UAT sign-off · Appointments", projectId: "p3", status: "Passed", passed: 211, failed: 0, skipped: 5, flaky: 0, duration: 932, environment: "UAT", triggeredBy: "Ha Le", trigger: "Manual", branch: "release/2.8", commit: "19ab6d2", startedAt: "Today, 07:58", browsers: ["Chromium", "WebKit"] },
  { id: "RUN-2476", name: "Driver sync E2E", projectId: "p4", status: "Failed", passed: 88, failed: 14, skipped: 6, flaky: 3, duration: 1204, environment: "Development", triggeredBy: "Duc Pham", trigger: "Manual", branch: "feat/offline-pod", commit: "5be1c90", startedAt: "Today, 05:11", browsers: ["Chromium"] },
  { id: "RUN-2475", name: "Nightly regression · Checkout", projectId: "p2", status: "Passed", passed: 604, failed: 2, skipped: 4, flaky: 3, duration: 1876, environment: "Staging", triggeredBy: "Schedule", trigger: "Schedule", branch: "main", commit: "b7710fe", startedAt: "Yesterday, 23:00", browsers: ["Chromium", "Firefox", "WebKit"] },
  { id: "RUN-2474", name: "Assessment module", projectId: "p6", status: "Cancelled", passed: 22, failed: 1, skipped: 41, flaky: 0, duration: 97, environment: "Development", triggeredBy: "David Miller", trigger: "Manual", branch: "fix/quiz-timer", commit: "0c4d5aa", startedAt: "Yesterday, 17:20", browsers: ["Chromium"] },
  { id: "RUN-2473", name: "Release 3.13 full regression", projectId: "p1", status: "Passed", passed: 1018, failed: 6, skipped: 8, flaky: 4, duration: 3412, environment: "Staging", triggeredBy: "Linh Nguyen", trigger: "Manual", branch: "release/3.13", commit: "fa02c31", startedAt: "Nov 23, 14:02", browsers: ["Chromium", "WebKit"] },
  { id: "RUN-2472", name: "Webhook resilience", projectId: "p5", status: "Failed", passed: 61, failed: 5, skipped: 0, flaky: 0, duration: 488, environment: "Staging", triggeredBy: "API token · ci-bot", trigger: "API", branch: "main", commit: "e4f0a77", startedAt: "Nov 23, 10:45", browsers: ["API"] },
  { id: "RUN-2471", name: "Smoke · Patient portal", projectId: "p3", status: "Passed", passed: 64, failed: 0, skipped: 0, flaky: 0, duration: 132, environment: "UAT", triggeredBy: "Schedule", trigger: "Schedule", branch: "main", commit: "3e9f1d0", startedAt: "Nov 23, 08:00", browsers: ["Chromium"] },
  { id: "RUN-2470", name: "Queued · Route optimizer perf", projectId: "p4", status: "Queued", passed: 0, failed: 0, skipped: 0, flaky: 0, duration: 0, environment: "Development", triggeredBy: "Duc Pham", trigger: "Manual", branch: "perf/routing", commit: "91c2b8e", startedAt: "Waiting for runner", browsers: ["Chromium"] },
];

export const executionById = (id: string) => executions.find((e) => e.id === id);

export function resultsFor(exec: Execution): TestRunResult[] {
  const r = rng(exec.id.split("").reduce((a, c) => a + c.charCodeAt(0), 0));
  const pool = testCases.filter((t) => t.projectId === exec.projectId);
  const src = pool.length ? pool : testCases.slice(0, 8);
  const failures = [
    "TimeoutError: locator.click: Timeout 10000ms exceeded waiting for getByTestId('otp-input')",
    "Error: expect(received).toHaveText(expected) — Expected: \"Synced\" Received: \"1 pending\"",
    "Error: expect(received).toBe(expected) — Expected: 200 Received: 502",
  ];
  const out: TestRunResult[] = [];
  const total = Math.min(14, Math.max(8, src.length + 4));
  for (let i = 0; i < total; i++) {
    const c = src[i % src.length];
    let status: TestRunResult["status"] = "Passed";
    if (i < Math.min(exec.failed, 3)) status = "Failed";
    else if (i === 3 && exec.flaky > 0) status = "Flaky";
    else if (i === total - 1 && exec.skipped > 0) status = "Skipped";
    out.push({
      id: `${exec.id}-${i}`,
      caseId: c.id,
      title: c.title + (i >= src.length ? " (webkit)" : ""),
      file: scripts.find((s) => s.linkedCases.includes(c.id))?.path ?? `tests/${c.module.toLowerCase().replace(/\s/g, "-")}.spec.ts`,
      browser: exec.browsers[i % exec.browsers.length],
      status,
      duration: Math.round(2 + r() * 28),
      retries: status === "Flaky" ? 1 : status === "Failed" ? 2 : 0,
      error: status === "Failed" ? failures[i % failures.length] : undefined,
    });
  }
  return out;
}

/* ─────────────────────────── Failure analysis ─────────────────────────── */

export const failures: FailureAnalysis[] = [
  {
    id: "FA-318",
    title: "OTP input never rendered for high-value QR payment",
    testCaseId: "TC-1043",
    testTitle: "Require OTP for payments above 10,000,000 VND",
    projectId: "p1",
    executionId: "RUN-2480",
    classification: "Product Bug",
    confidence: 87,
    status: "Investigating",
    occurrences: 9,
    firstSeen: "Nov 24, 16:12",
    lastSeen: "12 min ago",
    affectedTests: 3,
    errorMessage:
      "TimeoutError: locator.waitFor: Timeout 10000ms exceeded.\nCall log:\n  - waiting for getByTestId('otp-input') to be visible",
    stackTrace: `TimeoutError: locator.waitFor: Timeout 10000ms exceeded.
    at QrPaymentPage.confirmWithPin (pages/qr-payment.page.ts:48:21)
    at tests/payments/qr-payment.spec.ts:33:14
    at async Promise.all (index 0)

  Network (last 3 requests):
    POST /api/v2/payments/qr/confirm   200   412ms
    POST /api/v2/risk/step-up          500   88ms   {"code":"RISK_RULE_NOT_FOUND"}
    GET  /api/v2/wallet/balance        200   61ms`,
    evidence: [
      { label: "HTTP 500 from risk service", detail: "POST /api/v2/risk/step-up returned 500 with code RISK_RULE_NOT_FOUND in 9/9 failures.", source: "HAR · network log" },
      { label: "Started after deploy", detail: "First failure 4 minutes after risk-service v4.2.0 was deployed to Staging and Production.", source: "Deploy events" },
      { label: "Threshold-specific", detail: "Payments ≤ 10,000,000 VND (TC-1042) pass in the same runs; only step-up path fails.", source: "Execution history" },
      { label: "Screenshot", detail: "Confirmation spinner remains visible; no OTP sheet rendered after 10s.", source: "Playwright screenshot" },
    ],
    hypotheses: [
      { title: "Step-up rule missing after risk-service migration", detail: "v4.2.0 renamed rule IDs; the HIGH_VALUE_VND rule likely wasn't migrated, so the service throws instead of returning OTP challenge.", confidence: 87 },
      { title: "Frontend swallows 500 without fallback UI", detail: "Client keeps spinner on 5xx instead of surfacing an error — a secondary UX defect worth a separate ticket.", confidence: 64 },
      { title: "Stale feature flag in Staging", detail: "Less likely: flag otp_step_up_v2 could be off in one region only.", confidence: 18 },
    ],
    steps: [
      "Query risk-service rule table for HIGH_VALUE_VND in Staging and Production.",
      "Compare migration script 2026_11_24_rename_rules.sql against rule IDs referenced by payments-api.",
      "Replay the HAR against risk-service v4.1.3 to confirm regression boundary.",
      "Check frontend handling of /risk/step-up 5xx responses in PaymentConfirm.tsx.",
    ],
    fixes: [
      {
        title: "Restore step-up rule mapping",
        target: "risk-service · migrations",
        detail: "Add the missing rule alias so payments-api lookups resolve.",
        code: `INSERT INTO risk_rules (id, alias, threshold_vnd, action)
VALUES ('rr_hv_001', 'HIGH_VALUE_VND', 10000000, 'OTP_CHALLENGE');`,
      },
      {
        title: "Surface step-up errors in the UI",
        target: "web · PaymentConfirm.tsx",
        detail: "Show a retryable error state instead of an endless spinner when step-up fails.",
        code: `if (stepUp.isError) {
  return <PaymentError code="STEP_UP_FAILED" onRetry={stepUp.retry} />;
}`,
      },
      {
        title: "Harden the test with a network assertion",
        target: "tests/payments/qr-payment.spec.ts",
        detail: "Fail fast with a clear message when the step-up API errors.",
        code: `const stepUp = page.waitForResponse('**/risk/step-up');
await qr.confirmWithPin('246810');
expect((await stepUp).status(), 'risk step-up API').toBe(200);`,
      },
    ],
    relatedRuns: [
      { id: "RUN-2481", status: "Failed", when: "12 min ago", env: "Staging" },
      { id: "RUN-2480", status: "Failed", when: "Today, 09:42", env: "Production" },
      { id: "RUN-2473", status: "Passed", when: "Nov 23, 14:02", env: "Staging" },
      { id: "RUN-2466", status: "Passed", when: "Nov 22, 23:00", env: "Staging" },
    ],
  },
  {
    id: "FA-317",
    title: "Offline POD sync stuck at '1 pending'",
    testCaseId: "TC-4019",
    testTitle: "Driver app offline sync on reconnect",
    projectId: "p4",
    executionId: "RUN-2476",
    classification: "Flaky / Timing",
    confidence: 72,
    status: "New",
    occurrences: 14,
    firstSeen: "Nov 21, 05:10",
    lastSeen: "Today, 05:31",
    affectedTests: 6,
    errorMessage: 'Error: expect(locator).toHaveText(expected)\nExpected: "Synced"\nReceived: "1 pending"\nTimeout: 10000ms',
    stackTrace: `Error: expect(locator).toHaveText(expected)
    at tests/delivery/offline-sync.spec.ts:18:31

  Service worker log:
    [sw] background-sync registered: pod-queue
    [sw] online event received +2.1s
    [sw] retry scheduled in 15000ms (backoff=1)`,
    evidence: [
      { label: "Backoff exceeds assertion timeout", detail: "Service worker schedules the first retry at 15s; test waits 10s.", source: "Console log" },
      { label: "Passes on retry", detail: "11 of 14 failures pass on Playwright retry #1.", source: "Execution history" },
    ],
    hypotheses: [
      { title: "Test timeout shorter than sync backoff", detail: "The app behaves as designed; the test assertion window is too short.", confidence: 72 },
      { title: "Connectivity event not fired in headless Chromium", detail: "context.setOffline(false) may not trigger 'online' consistently in CI containers.", confidence: 31 },
    ],
    steps: ["Confirm backoff configuration in sw-config.ts.", "Run test locally with --repeat-each=20 and trace on."],
    fixes: [
      { title: "Trigger sync explicitly", target: "tests/delivery/offline-sync.spec.ts", detail: "Use a test hook to flush the queue rather than waiting for backoff.", code: `await page.evaluate(() => (window as any).__flushSyncQueue());` },
    ],
    relatedRuns: [
      { id: "RUN-2476", status: "Failed", when: "Today, 05:11", env: "Development" },
      { id: "RUN-2461", status: "Flaky", when: "Nov 22, 05:10", env: "Development" },
    ],
  },
  {
    id: "FA-315",
    title: "Webhook endpoint 502 under retry storm",
    testCaseId: "TC-5033",
    testTitle: "Webhook retry with exponential backoff",
    projectId: "p5",
    executionId: "RUN-2472",
    classification: "Environment",
    confidence: 81,
    status: "Resolved",
    occurrences: 5,
    firstSeen: "Nov 23, 10:46",
    lastSeen: "Nov 23, 10:52",
    affectedTests: 5,
    errorMessage: "Error: expect(received).toBe(expected)\nExpected: 200\nReceived: 502",
    stackTrace: `Error: expect(received).toBe(expected)
    at tests/api/webhooks.spec.ts:41:28
  Upstream: nginx-ingress  502 Bad Gateway  (pod webhook-relay-6f9 OOMKilled)`,
    evidence: [{ label: "Pod OOMKilled", detail: "webhook-relay pod restarted 3 times during the run.", source: "Kubernetes events" }],
    hypotheses: [{ title: "Staging relay under-provisioned", detail: "Memory limit 256Mi too low for 50 concurrent retries.", confidence: 81 }],
    steps: ["Raise memory limit to 512Mi in staging values.yaml."],
    fixes: [{ title: "Increase memory limit", target: "infra · helm/webhook-relay", detail: "resources.limits.memory: 512Mi" }],
    relatedRuns: [{ id: "RUN-2472", status: "Failed", when: "Nov 23, 10:45", env: "Staging" }],
  },
  {
    id: "FA-312",
    title: "Quiz auto-submit fires 1s late",
    testCaseId: "TC-6004",
    testTitle: "Quiz auto-submits when timer ends",
    projectId: "p6",
    executionId: "RUN-2474",
    classification: "Test Script Issue",
    confidence: 66,
    status: "New",
    occurrences: 3,
    firstSeen: "Nov 24, 17:21",
    lastSeen: "Yesterday, 17:24",
    affectedTests: 1,
    errorMessage: "Error: Timed out 5000ms waiting for expect(page).toHaveURL(/result/)",
    stackTrace: `Error: Timed out 5000ms waiting for expect(page).toHaveURL(/result/)
    at tests/assessments/quiz-timer.spec.ts:22:18`,
    evidence: [{ label: "Clock not mocked", detail: "Test waits real 60s timer with page.waitForTimeout.", source: "Script analysis" }],
    hypotheses: [{ title: "Use page.clock to control time", detail: "Real-time waits are non-deterministic in CI.", confidence: 66 }],
    steps: ["Replace waitForTimeout with page.clock.fastForward."],
    fixes: [{ title: "Mock clock", target: "tests/assessments/quiz-timer.spec.ts", detail: "Install fake timers.", code: `await page.clock.install();\nawait page.clock.fastForward('01:00');` }],
    relatedRuns: [{ id: "RUN-2474", status: "Failed", when: "Yesterday, 17:20", env: "Development" }],
  },
  {
    id: "FA-309",
    title: "COD validation uses outdated limit",
    testCaseId: "TC-2230",
    testTitle: "COD unavailable for orders over 20M VND",
    projectId: "p2",
    executionId: "RUN-2475",
    classification: "Test Data",
    confidence: 78,
    status: "Investigating",
    occurrences: 2,
    firstSeen: "Nov 23, 23:14",
    lastSeen: "Yesterday, 23:12",
    affectedTests: 2,
    errorMessage: "Error: expect(locator).toBeDisabled()\nReceived: enabled",
    stackTrace: `Error: expect(locator).toBeDisabled()
    at tests/checkout/cod.spec.ts:27:44`,
    evidence: [{ label: "Fixture total 19.9M", detail: "Cart fixture 'high-value' totals 19,900,000 VND after new tax rule.", source: "Fixture diff" }],
    hypotheses: [{ title: "Fixture no longer exceeds threshold", detail: "VAT change reduced displayed total below 20M.", confidence: 78 }],
    steps: ["Update fixtures/carts.json high-value cart to 21,000,000 VND."],
    fixes: [{ title: "Update test fixture", target: "fixtures/carts.json", detail: "Raise high-value cart total." }],
    relatedRuns: [{ id: "RUN-2475", status: "Failed", when: "Yesterday, 23:00", env: "Staging" }],
  },
];

/* ─────────────────────────── Analytics series ─────────────────────────── */

const days = (n: number) => {
  const out: string[] = [];
  const end = new Date(Date.UTC(2026, 10, 25));
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(end.getTime() - i * 86400000);
    out.push(d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }));
  }
  return out;
};

export const executionTrend = (() => {
  const r = rng(42);
  return days(30).map((date, i) => {
    const total = Math.round(1800 + r() * 900 + (i % 7 === 5 || i % 7 === 6 ? -700 : 0));
    const failed = Math.round(total * (0.035 + r() * 0.05 - i * 0.0007));
    const skipped = Math.round(total * (0.01 + r() * 0.015));
    return { date, passed: total - failed - skipped, failed, skipped, total };
  });
})();

export const passRateTrend = (() => {
  const r = rng(7);
  return days(30).map((date, i) => {
    const row: Record<string, number | string> = { date };
    projects.slice(0, 4).forEach((p, pi) => {
      const base = p.passRate - 3 + (i / 30) * 3;
      row[p.key] = Math.round((base + (r() - 0.5) * 3 - (pi === 3 ? Math.sin(i / 4) * 2 : 0)) * 10) / 10;
    });
    return row;
  });
})();

export const failureTrend = (() => {
  const r = rng(99);
  return days(12).map((date, i) => ({
    date,
    "Product Bug": Math.round(6 + r() * 8 + (i > 9 ? 6 : 0)),
    "Flaky / Timing": Math.round(10 + r() * 6 - i * 0.4),
    Environment: Math.round(2 + r() * 5),
    "Test Script Issue": Math.round(3 + r() * 4),
    "Test Data": Math.round(1 + r() * 3),
  }));
})();

export const durationTrend = (() => {
  const r = rng(13);
  return days(30).map((date, i) => ({
    date,
    p50: Math.round(14 + r() * 3 - i * 0.08),
    p95: Math.round(31 + r() * 7 - i * 0.12),
  }));
})();

export const coverageByModule = [
  { module: "Payments", coverage: 86, requirements: 18 },
  { module: "Auth", coverage: 94, requirements: 11 },
  { module: "Checkout", coverage: 91, requirements: 14 },
  { module: "Transfers", coverage: 78, requirements: 9 },
  { module: "Appointments", coverage: 72, requirements: 8 },
  { module: "Consent API", coverage: 88, requirements: 12 },
  { module: "Delivery", coverage: 54, requirements: 10 },
  { module: "Assessments", coverage: 41, requirements: 7 },
];

export const typeDistribution = [
  { type: "Functional", value: 1684 },
  { type: "Regression", value: 1122 },
  { type: "API", value: 846 },
  { type: "E2E", value: 512 },
  { type: "UI", value: 108 },
  { type: "Other", value: 83 },
];

export const notifications: Notification[] = [
  { id: "n1", title: "RUN-2480 failed on Production", body: "3 failures in Smoke · Production canary — AI grouped them into 1 root cause.", time: "9 min ago", kind: "fail", unread: true, href: "/executions/RUN-2480" },
  { id: "n2", title: "AI analysis ready: FA-318", body: "Likely Product Bug (87% confidence) in risk-service step-up.", time: "11 min ago", kind: "ai", unread: true, href: "/failure-analysis" },
  { id: "n3", title: "Bao Tran requested your review", body: "qr-payment.spec.ts · 2 tests generated from REQ-241", time: "2 h ago", kind: "mention", unread: true, href: "/automation" },
  { id: "n4", title: "UAT sign-off passed", body: "MediCare Patient Portal · 211 passed, 0 failed", time: "3 h ago", kind: "pass", unread: false, href: "/executions/RUN-2477" },
  { id: "n5", title: "Requirement analysis finished", body: "REQ-241 · 5 acceptance criteria, 1 coverage gap", time: "Yesterday", kind: "info", unread: false, href: "/requirements" },
];

export const aiInsights = [
  {
    id: "i1",
    tone: "fail" as const,
    title: "1 root cause behind 9 payment failures",
    body: "risk-service v4.2.0 returns 500 on OTP step-up. Affects VinaPay Wallet in Staging & Production.",
    href: "/failure-analysis",
    cta: "Open analysis",
  },
  {
    id: "i2",
    tone: "flaky" as const,
    title: "Flakiness up 18% in FleetOps TMS",
    body: "6 tests rely on real-time waits. Suggest switching to page.clock and network-idle assertions.",
    href: "/test-cases",
    cta: "Review tests",
  },
  {
    id: "i3",
    tone: "ai" as const,
    title: "Coverage gap in REQ-241",
    body: "AC4 (tampered QR payload) has no negative test. 3 test cases can be generated.",
    href: "/test-generator",
    cta: "Generate tests",
  },
];

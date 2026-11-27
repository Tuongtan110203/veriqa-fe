import type { Priority, Requirement, TestStep, TestType } from "@/lib/types";

export type GenStatus = "New" | "Accepted" | "Rejected";

export interface GenScenario {
  id: string;
  title: string;
  description: string;
  criteria: string[];
  kind: "Positive" | "Negative" | "Boundary" | "Security";
}

export interface GenCase {
  id: string;
  scenarioId: string;
  title: string;
  priority: Priority;
  type: TestType;
  status: GenStatus;
  criteria: string[];
  confidence: number;
  preconditions: string;
  steps: TestStep[];
  testData?: string;
}

const qrScenarios: GenScenario[] = [
  { id: "SC-1", title: "Successful merchant payment via VietQR", description: "Valid QR, sufficient balance, PIN authentication and receipt.", criteria: ["AC1", "AC5"], kind: "Positive" },
  { id: "SC-2", title: "High-value payment OTP step-up", description: "Threshold handling at and above 10,000,000 VND.", criteria: ["AC2"], kind: "Boundary" },
  { id: "SC-3", title: "Insufficient wallet balance", description: "Inline error and top-up shortcut.", criteria: ["AC3"], kind: "Negative" },
  { id: "SC-4", title: "Invalid, expired or tampered QR payload", description: "Reject with QR-403 and never call payment API.", criteria: ["AC4"], kind: "Security" },
];

const qrCases: Omit<GenCase, "status">[] = [
  {
    id: "GTC-001", scenarioId: "SC-1", title: "Pay merchant with valid static VietQR", priority: "Critical", type: "E2E", criteria: ["AC1", "AC5"], confidence: 96,
    preconditions: "Verified user, balance 15,000,000 VND, merchant Highlands Coffee active.",
    steps: [
      { action: "Open Scan QR from home", expected: "Camera viewfinder opens" },
      { action: "Scan static VietQR of Highlands Coffee", data: "000201010211...6304A1B2", expected: "Merchant name and account pre-filled; amount editable" },
      { action: "Enter 65,000 VND and confirm with PIN", data: "PIN 246810", expected: "Payment processing indicator shown" },
      { action: "Observe receipt", expected: "E-receipt displayed ≤ 3s with TXN ID; push notification received" },
    ],
  },
  {
    id: "GTC-002", scenarioId: "SC-1", title: "Pay merchant with dynamic QR (amount embedded)", priority: "High", type: "Functional", criteria: ["AC1"], confidence: 93,
    preconditions: "Verified user with sufficient balance.",
    steps: [
      { action: "Scan dynamic QR with amount 120,000 VND", expected: "Amount field pre-filled and read-only" },
      { action: "Confirm with biometrics", expected: "Payment succeeds and receipt matches amount" },
    ],
  },
  {
    id: "GTC-003", scenarioId: "SC-1", title: "Receipt and notification content match transaction", priority: "Medium", type: "UI", criteria: ["AC5"], confidence: 88,
    preconditions: "A completed QR payment exists.",
    steps: [
      { action: "Open receipt from transaction history", expected: "Merchant, amount, fee, time and TXN ID shown" },
      { action: "Open the related push notification", expected: "Deep-links to the same receipt" },
    ],
  },
  {
    id: "GTC-004", scenarioId: "SC-2", title: "Payment of exactly 10,000,000 VND does not require OTP", priority: "High", type: "Functional", criteria: ["AC2"], confidence: 91, testData: "amount = 10,000,000",
    preconditions: "Balance ≥ 10,000,000 VND.",
    steps: [
      { action: "Scan dynamic QR for 10,000,000 VND", expected: "Amount pre-filled" },
      { action: "Confirm with PIN", expected: "No OTP prompt; payment completes" },
    ],
  },
  {
    id: "GTC-005", scenarioId: "SC-2", title: "Payment of 10,000,001 VND triggers SMS OTP", priority: "Critical", type: "Functional", criteria: ["AC2"], confidence: 95, testData: "amount = 10,000,001",
    preconditions: "Balance ≥ 10,000,001 VND, registered phone can receive SMS.",
    steps: [
      { action: "Scan dynamic QR for 10,000,001 VND and confirm with PIN", expected: "OTP sheet displayed; SMS sent" },
      { action: "Enter valid OTP", data: "OTP from mock SMS gateway", expected: "Payment completes; receipt shown" },
    ],
  },
  {
    id: "GTC-006", scenarioId: "SC-2", title: "Wrong OTP three times cancels payment", priority: "High", type: "Security", criteria: ["AC2"], confidence: 84,
    preconditions: "High-value payment awaiting OTP.",
    steps: [
      { action: "Enter incorrect OTP 3 times", data: "000000", expected: "Error after each attempt; after 3rd, payment cancelled" },
      { action: "Check balance", expected: "Balance unchanged" },
    ],
  },
  {
    id: "GTC-007", scenarioId: "SC-3", title: "Insufficient balance shows inline error", priority: "High", type: "UI", criteria: ["AC3"], confidence: 94,
    preconditions: "Balance 50,000 VND.",
    steps: [
      { action: "Scan QR for 65,000 VND and confirm", expected: "Inline error ‘Số dư không đủ / Insufficient balance’" },
      { action: "Tap ‘Top up’ shortcut", expected: "Top-up screen opens with 15,000 VND suggested" },
    ],
  },
  {
    id: "GTC-008", scenarioId: "SC-3", title: "Balance check accounts for transaction fee", priority: "Medium", type: "Functional", criteria: ["AC3"], confidence: 71,
    preconditions: "Balance equals amount but not amount + fee.",
    steps: [{ action: "Pay merchant with 1,100 VND fee", expected: "Insufficient balance error shown before PIN entry" }],
  },
  {
    id: "GTC-009", scenarioId: "SC-4", title: "Expired dynamic QR rejected with QR-403", priority: "Critical", type: "Security", criteria: ["AC4"], confidence: 92,
    preconditions: "Dynamic QR generated > 15 minutes ago.",
    steps: [{ action: "Scan the expired QR", expected: "Error QR-403 ‘QR code expired’; no payment API call made" }],
  },
  {
    id: "GTC-010", scenarioId: "SC-4", title: "Tampered QR checksum (CRC) rejected", priority: "Critical", type: "Security", criteria: ["AC4"], confidence: 90, testData: "Payload with modified amount, original CRC",
    preconditions: "—",
    steps: [{ action: "Inject QR payload with altered amount field", expected: "Error QR-403; security event logged" }],
  },
  {
    id: "GTC-011", scenarioId: "SC-4", title: "Non-VietQR code shows unsupported message", priority: "Low", type: "Functional", criteria: ["AC4"], confidence: 82,
    preconditions: "—",
    steps: [{ action: "Scan a URL QR code", expected: "Message ‘This QR is not a payment code’ with option to open link" }],
  },
];

export function generateFor(req: Requirement, opts: { coverage: string; types: string[] }) {
  let scenarios: GenScenario[];
  let cases: Omit<GenCase, "status">[];
  if (req.id === "REQ-241") {
    scenarios = qrScenarios;
    cases = qrCases;
  } else {
    const ac = req.acceptanceCriteria.length
      ? req.acceptanceCriteria
      : [{ id: "AC1", text: req.summary || req.title, covered: false }];
    scenarios = ac.map((c, i) => ({
      id: `SC-${i + 1}`,
      title: c.text.length > 64 ? c.text.slice(0, 62) + "…" : c.text,
      description: `Derived from ${c.id}.`,
      criteria: [c.id],
      kind: (["Positive", "Negative", "Boundary", "Security"] as const)[i % 4],
    }));
    cases = scenarios.flatMap((s, i) => {
      const base = s.title.replace(/\.$/, "");
      const pri: Priority[] = ["Critical", "High", "Medium"];
      return [
        { id: "", scenarioId: s.id, title: `Verify: ${base}`, priority: pri[i % 3], type: "Functional" as TestType, criteria: s.criteria, confidence: 90 - i * 2, preconditions: "Default fixtures loaded.", steps: [{ action: "Perform the primary flow with valid data", expected: base }] },
        { id: "", scenarioId: s.id, title: `Reject invalid input for: ${base.toLowerCase()}`, priority: "Medium" as Priority, type: "Functional" as TestType, criteria: s.criteria, confidence: 80 - i * 2, preconditions: "Default fixtures loaded.", steps: [{ action: "Submit invalid or missing data", expected: "Validation message shown; no state change" }] },
      ];
    }).map((c, i) => ({ ...c, id: `GTC-${String(i + 1).padStart(3, "0")}` }));
  }
  if (opts.coverage === "smoke") cases = cases.filter((c) => c.priority === "Critical" || c.priority === "High").slice(0, 5);
  if (opts.coverage === "comprehensive")
    cases = [
      ...cases,
      ...cases.slice(0, 3).map((c, i) => ({ ...c, id: `GTC-${String(cases.length + i + 1).padStart(3, "0")}`, title: `${c.title} (WebKit / iOS)`, type: "UI" as TestType, priority: "Low" as Priority, confidence: c.confidence - 10 })),
    ];
  return { scenarios, cases: cases.map((c) => ({ ...c, status: "New" as GenStatus })) };
}

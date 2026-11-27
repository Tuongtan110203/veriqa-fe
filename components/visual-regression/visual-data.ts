export type VStatus = "Changed" | "New" | "Passed" | "Approved" | "Rejected";
export type RegionKind = "Regression" | "Intentional" | "Noise";
export type Scenario = "checkout" | "wallet" | "login" | "qr" | "history";

export interface DiffRegion {
  id: string;
  /** Position in % of the frame */
  x: number;
  y: number;
  w: number;
  h: number;
  kind: RegionKind;
  title: string;
  /** Confirmed, measured facts (DOM / pixel diff) */
  evidence: string[];
  /** AI reasoning — a hypothesis */
  reasoning: string;
  confidence: number;
  pixels: number;
}

export interface Snapshot {
  id: string;
  name: string;
  route: string;
  projectId: string;
  browser: "Chromium" | "Firefox" | "WebKit";
  viewport: string;
  device: "desktop" | "mobile";
  scenario: Scenario;
  status: VStatus;
  diff: number;
  baseline: string;
  regions: DiffRegion[];
  verdict: string;
}

const checkoutRegions: DiffRegion[] = [
  {
    id: "R1",
    x: 65, y: 39, w: 29.4, h: 18,
    kind: "Regression",
    title: "Order total pushed down by new voucher banner",
    evidence: ["div.order-total computed top: 170px → 196px (+26px)", "New node: div.voucher-banner (188×24)", "Pay button moves below the fold at 1366×768"],
    reasoning: "The voucher banner was added without reserving space, so the total and Pay button jump 26px. This matches a layout-shift regression (CLS +0.08), not the approved design.",
    confidence: 86,
    pixels: 18_420,
  },
  {
    id: "R2",
    x: 65, y: 59, w: 29.4, h: 10,
    kind: "Intentional",
    title: "Pay button colour changed",
    evidence: ["button.pay background: #0B5CFF → #FF6A3D", "Commit c22b9e1 touched tokens/brand.ts"],
    reasoning: "The new colour matches the brand token 'action.primary' updated in Figma file Checkout v2.4. Very likely an intended design change — approve to update the baseline.",
    confidence: 93,
    pixels: 6_016,
  },
  {
    id: "R3",
    x: 65, y: 84, w: 23.4, h: 4,
    kind: "Noise",
    title: "Timestamp text changed",
    evidence: ["text: “09:41:12” → “09:58:47”"],
    reasoning: "Rendered from Date.now(); changes on every run. Auto-ignored. Suggest adding a mask for [data-testid=price-updated-at].",
    confidence: 99,
    pixels: 412,
  },
];

const walletRegions: DiffRegion[] = [
  {
    id: "R1",
    x: 6.2, y: 19.2, w: 87.7, h: 7.7,
    kind: "Regression",
    title: "Balance amount truncated on WebKit",
    evidence: ["span.balance scrollWidth 242px > clientWidth 196px", "font-size 22px → 26px (WebKit only)", "Text ends with ellipsis “12.490.00…”"],
    reasoning: "A font-size change in the balance component overflows its card on iPhone viewports. Users cannot read their full balance — treat as a product bug.",
    confidence: 91,
    pixels: 9_870,
  },
  {
    id: "R2",
    x: 6.2, y: 57.7, w: 87.7, h: 17.3,
    kind: "Noise",
    title: "Promo banner rotated to a different campaign",
    evidence: ["img.promo src: campaign-1111.webp → campaign-black-friday.webp"],
    reasoning: "Banner is served by the CMS carousel and rotates per session. Auto-ignored — consider freezing the CMS fixture for visual runs.",
    confidence: 97,
    pixels: 21_300,
  },
];

const historyRegions: DiffRegion[] = [
  {
    id: "R1",
    x: 3.75, y: 20, w: 15, h: 70,
    kind: "Noise",
    title: "Relative dates in transaction list",
    evidence: ["8 text nodes changed: “2 days ago” → “3 days ago”"],
    reasoning: "Relative timestamps depend on the run date. Auto-ignored; the layout is otherwise identical.",
    confidence: 98,
    pixels: 2_140,
  },
];

export const snapshots: Snapshot[] = [
  { id: "VS-1042", name: "Checkout · Payment summary", route: "/checkout", projectId: "p1", browser: "Chromium", viewport: "Desktop 1440×900", device: "desktop", scenario: "checkout", status: "Changed", diff: 3.42, baseline: "Nov 20 · main@fa02c31", regions: checkoutRegions, verdict: "1 likely regression, 1 intentional design change, 1 noise region auto-ignored." },
  { id: "VS-1043", name: "Checkout · Payment summary", route: "/checkout", projectId: "p1", browser: "Firefox", viewport: "Desktop 1440×900", device: "desktop", scenario: "checkout", status: "Changed", diff: 3.38, baseline: "Nov 20 · main@fa02c31", regions: checkoutRegions, verdict: "Same changes as Chromium (VS-1042) — review once, apply to both." },
  { id: "VS-1050", name: "Wallet · Home balance", route: "/home", projectId: "p1", browser: "WebKit", viewport: "iPhone 15 · 390×844", device: "mobile", scenario: "wallet", status: "Changed", diff: 6.81, baseline: "Nov 22 · main@b7710fe", regions: walletRegions, verdict: "1 likely regression (WebKit only), 1 noise region auto-ignored." },
  { id: "VS-1051", name: "Wallet · Home balance", route: "/home", projectId: "p1", browser: "Chromium", viewport: "Pixel 8 · 412×915", device: "mobile", scenario: "wallet", status: "Passed", diff: 0.02, baseline: "Nov 22 · main@b7710fe", regions: [], verdict: "No visual difference above threshold." },
  { id: "VS-1060", name: "Merchant QR · Scan result", route: "/scan/result", projectId: "p1", browser: "Chromium", viewport: "iPhone 15 · 390×844", device: "mobile", scenario: "qr", status: "New", diff: 0, baseline: "—", regions: [], verdict: "New screen with no baseline. Review and approve to create one." },
  { id: "VS-1071", name: "Transactions · History list", route: "/history", projectId: "p1", browser: "Chromium", viewport: "Desktop 1440×900", device: "desktop", scenario: "history", status: "Passed", diff: 0.61, baseline: "Nov 20 · main@fa02c31", regions: historyRegions, verdict: "Only dynamic content changed. AI auto-passed this snapshot." },
  { id: "VS-1080", name: "Auth · Login", route: "/login", projectId: "p1", browser: "Chromium", viewport: "Desktop 1440×900", device: "desktop", scenario: "login", status: "Passed", diff: 0, baseline: "Nov 18 · main@3e9f1d0", regions: [], verdict: "Pixel-identical to baseline." },
  { id: "VS-1081", name: "Auth · Login", route: "/login", projectId: "p1", browser: "WebKit", viewport: "Desktop 1440×900", device: "desktop", scenario: "login", status: "Approved", diff: 0.94, baseline: "Nov 25 · release/3.14", regions: [], verdict: "Font smoothing difference approved by Bao Tran." },
];

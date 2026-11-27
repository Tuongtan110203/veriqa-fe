# Veriqa — UI/UX Prototype (Phase 1)

> Your AI-Powered QA Engineering Platform

High-fidelity, **interactive UI prototype** for review and approval. Everything runs on local mock data and client-side state.
There is **no** backend, database, authentication, AI/LLM integration, Playwright execution engine or payment processing.

## Run locally

Requirements: Node.js 20+ (tested on Node 24) and npm.

```powershell
cd D:\Veriqa-FE
npm install
npm run dev
```

Open http://localhost:3000. It redirects to `/dashboard`.

Production build:

```powershell
npm run build
npm run start
```

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui-style components on Radix (`components/ui`) · Lucide React · Recharts 3 · next-themes · Sonner (toasts) · cmdk (command palette)

## Design system — "Flight Deck"

| Token | Dark (default) | Light | Use |
|---|---|---|---|
| `background` | `#0A0B0D` | `#FBFBFA` | App canvas |
| `surface` | `#111214` | `#FFFFFF` | Panels, tables |
| `elevated` | `#18191C` | `#F4F4F3` | Hover, raised areas |
| `border` / `border-strong` | `#212226` / `#2C2D32` | `#E6E6E3` / `#D4D4D0` | 1px hairlines |
| `primary` | `#EDEDEF` | `#0D0E10` | High-contrast primary buttons |
| `ai` | `#9D90FA` | `#6A5AE0` | **Reserved for AI** (generate, insights, hypotheses) |
| `pass` / `fail` / `flaky` / `run` / `skip` | green / red / amber / blue / gray | — | Status, always paired with an icon + label |
| `chart-1…8` | validated colorblind-safe categorical order | — | Chart series identity |

- **Type:** Geist Sans (UI) and Geist Mono (IDs, code, durations). 13px body, 11–12px meta, 22–28px headings, tabular numbers.
- **Spacing:** 4px grid; page gutters 16/24/32px; panel padding 16–20px.
- **Shape:** radius 4–8px (no bubbly cards), 1px borders over heavy shadows, popovers use a single soft shadow.
- **AI vs evidence:** AI output uses a **dashed violet** container with a ✦ icon and a confidence score. Confirmed evidence uses **solid neutral** borders with a ✓ and a source label.
- **Layout:** 240px collapsible sidebar (56px rail, `[` shortcut) · 48px top bar · max content width 1400–1600px.

## Screens

| Route | Screen |
|---|---|
| `/dashboard` | Overview: KPIs, live run, execution trends, pass/fail distribution, recent runs, AI insights, recent projects, quick actions |
| `/projects` | Card/table views, search, environment filter, sort, star, archive with undo, create-project modal with validation |
| `/requirements` | Document list, drag-and-drop upload (PDF/DOCX/TXT/MD + rejection), live AI analysis, acceptance criteria, risks, traceability matrix, source view, error and empty states, **Import from Notion (MCP)**: connect flow, browse teamspaces/pages/databases, AI pre-scan, import with keep-in-sync, "changed in Notion" alerts with pull & re-analyze |
| `/test-generator` | Configure → streamed generation → scenarios and test cases, accept/reject/bulk, case preview with edit |
| `/test-cases` | Sortable, paginated table, 5 filter facets + chips, bulk actions, CSV export (opens in Excel), create dialog, detail drawer |
| `/automation` | IDE-style file explorer, tabs, syntax-highlighted Playwright TS, copy/edit/save, AI generation (streamed), review & approve checklist |
| `/executions` | History with status tabs, filters, live progress; `/executions/[id]` shows results with failure details, timeline, logs, screenshots and an Allure preview |
| `/failure-analysis` | Clustered failures, evidence vs hypotheses, stack trace, investigation checklist, fixes with patches, related runs, reclassification |
| `/visual-regression` | Visual Regression AI: baseline vs current screenshots (side-by-side / slider / pixel-diff), clickable diff regions, AI classification (regression / intentional / noise), measured DOM evidence, approve-as-baseline, reject & report bug, mask area, threshold, keyboard review (A / R / J / K / 1-3) |
| `/pull-requests` | PR Impact Analysis: PR cards with risk score, changed files → affected areas → impacted tests map, AI risk factors, smart test selection (Smart / +smoke / full), coverage gaps → generate tests, bot comment preview |
| `/ai-explorer` | AI Explorer agent: session setup (URL, goal, persona, time budget, guardrails, validation), live run with step log, moving agent cursor, findings (severity, evidence, AI note) → create test case / report bug, site map |
| `/self-healing` | Self-Healing: healing policy, heal events (pending / auto-applied / approved / rejected), measured evidence + highlighted element, AI locator candidates with confidence, diff patch, re-run verification, approve / reject-as-bug, open PR |
| `/analytics` | Quality score, pass rate trends (chart/table), coverage, failure trends, duration percentiles, project comparison, type distribution, export menu |
| `/settings` | General (theme/locale), workspace and members, profile and password, API keys and integrations, **MCP Server** (endpoint, permission level, tool toggles, client configs for Claude Code / Cursor / VS Code, activity log), notifications matrix, plans (USD/VND) |

Auth (no sidebar, split-screen): `/login` (SSO buttons, SSO by domain, error state with `wrong-pass`), `/register` (validation, strength meter, confirm password, `taken@veriqa.ai` state) → `/verify-email` (6-digit OTP, paste, resend cooldown, `000000` error) · `/forgot-password` → `/reset-password?token=…` (new + confirm password, `?token=expired` state) · `/logout` (from the Sign out menus).

Global: ⌘K / Ctrl+K command palette · ⌘J / Ctrl+J AI assistant · notifications · theme switcher · workspace switcher · docs dialog.

## Project structure

```
app/                 routes (one folder per screen)
components/
  ui/                shadcn-style primitives (button, dialog, sheet, select, tabs…)
  layout/            app shell, sidebar, top bar, command palette, AI assistant
  shared/            status badges, panels, charts chrome, code viewer, run dialog
  dashboard/ projects/ requirements/ test-generator/ test-cases/
  automation/ executions/ failure-analysis/ analytics/ settings/
lib/                 types, deterministic mock data, utils
```

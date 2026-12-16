<div align="center">

# Veriqa — Frontend

**AI-Powered QA Engineering Platform — Next.js Web Application**

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

[Live App](https://veriqa-fe.vercel.app) · [Backend Repo](https://github.com/Tuongtan110203/veriqa-be)

</div>

---

## Overview

`veriqa-fe` is the Next.js 16 (App Router) frontend for **Veriqa**, connected to the [`veriqa-be`](https://github.com/Tuongtan110203/veriqa-be) API and WebSocket server. It provides a unified workspace for QA engineers and engineering teams to author test plans, generate AI-powered test cases, run Playwright automation, triage failures, review visual diffs, and monitor release readiness.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 16 (App Router) · React 19 · TypeScript 5.9 |
| **Styling & UI** | Tailwind CSS v4 · Radix UI primitives (`components/ui`) · Lucide Icons |
| **Code & Docs** | Monaco Editor (`@monaco-editor/react`) · `@react-pdf/renderer` · `read-excel-file` |
| **Charts & UX** | Recharts 3 · `cmdk` (Command Palette `⌘K`) · `sonner` (Toasts) · `next-themes` |
| **Realtime & i18n** | WebSocket client (`lib/realtime.tsx`) · EN/VI localization (`lib/i18n`) |

---

## Features & Routes

### Core QA Workspace
- **`/dashboard`** — KPIs, live execution progress, pass/fail trends, AI insights, and recent projects.
- **`/projects`** — Project cards/tables, environments & matrix, archiving with undo, and project settings.
- **`/requirements`** — Document upload (PDF/DOCX/TXT/MD), AI criteria & risk extraction, traceability matrix, and Notion import/sync.
- **`/test-generator`** — Streaming AI scenario and test case generation with bulk accept/reject and inline editing.
- **`/test-cases`** & **`/shared-steps`** & **`/test-plans`** — Suite tree, filterable/paginated case table, revision history, shared steps, test plans, and CSV/PDF export.
- **`/automation`** — Monaco IDE file explorer for Playwright TypeScript scripts with AI generation and review workflows.
- **`/executions`** — Run history, live step-by-step results, logs, screenshots, Allure-style preview, and GitHub CI triggers.
- **`/bugs`** — Bug tracking linked to failed runs with comments, attachments, and Jira/Linear push.

### AI & Quality Intelligence
- **`/failure-analysis`** — Clustered failures, evidence vs. AI hypotheses, stack traces, and remediation patches.
- **`/visual-regression`** — Side-by-side / slider / pixel-diff viewer, mask regions, AI classification, and keyboard review shortcuts.
- **`/pull-requests`** — PR impact mapping (changed files → impacted tests), risk scores, and coverage gap generation.
- **`/ai-explorer`** — Autonomous AI browser exploration sessions, live step logs, findings, and site maps.
- **`/self-healing`** — Healing policies, locator drift candidates, diff patches, and one-click PR creation.
- **`/analytics`** — Quality scores, pass rate trends, duration percentiles, and cross-project comparisons.

### Auth, Onboarding, Billing & Settings
- **Auth & Invites**: `/login` (email/password + Google & Microsoft SSO), `/register`, `/verify-email` (6-digit OTP), `/forgot-password`, `/reset-password`, `/invite`, `/onboarding`, `/oauth`.
- **`/settings`**: Workspace & member management, profile & security, API keys, integrations (GitHub, Notion, Jira, Linear), MCP server config, notification matrix, and SePay billing plans.
- **Public & Legal**: `/share` (public shared reports), `/docs`, `/status`, `/contact`, `/privacy`, `/terms`.

---

## Project Structure

```text
veriqa-fe/
├── .github/workflows/
│   └── ci.yml                  # CI: npm ci → tsc --noEmit → next build
├── app/                        # Next.js App Router pages (one folder per route)
│   ├── ai-explorer/
│   ├── analytics/
│   ├── automation/
│   ├── bugs/
│   ├── dashboard/
│   ├── executions/
│   ├── failure-analysis/
│   ├── projects/
│   ├── pull-requests/
│   ├── requirements/
│   ├── self-healing/
│   ├── settings/
│   ├── shared-steps/
│   ├── test-cases/
│   ├── test-generator/
│   ├── test-plans/
│   ├── visual-regression/
│   └── (auth & public routes: login, register, verify-email, invite, share, docs, status...)
├── components/
│   ├── ui/                     # Reusable Radix + Tailwind UI primitives
│   ├── layout/                 # App shell, sidebar, topbar, command palette, AI assistant
│   ├── shared/                 # Badges, panels, code viewer, charts, dialogs
│   └── <feature>/              # Feature-specific components matching app/ routes
├── lib/
│   ├── ai/                     # AI streaming & prompt helpers
│   ├── api/                    # Typed REST API client modules
│   ├── docs/                   # In-app documentation data
│   ├── executions/             # Execution formatting & helpers
│   ├── i18n/                   # EN / VI translations
│   ├── projects/               # Project state & helpers
│   ├── test-cases/             # Test case helpers & export utilities
│   ├── realtime.tsx            # WebSocket realtime provider
│   ├── session.tsx             # Auth & workspace session context
│   ├── types.ts                # Shared TypeScript domain types
│   └── utils.ts                # Common utilities
├── public/                     # Static assets & Monaco worker files
├── scripts/
│   └── copy-monaco.mjs         # Postinstall script copying Monaco assets to public/
├── Dockerfile
└── package.json
```

---

## Getting Started (Local Development)

### Prerequisites

- **Node.js** 22+
- Running instance of [`veriqa-be`](https://github.com/Tuongtan110203/veriqa-be) (default `http://localhost:4000`)

### Setup

```bash
# 1. Install dependencies (also runs scripts/copy-monaco.mjs)
npm install

# 2. Configure API endpoint in .env.local
echo "NEXT_PUBLIC_API_URL=http://localhost:4000" > .env.local

# 3. Start development server
npm run dev
```

Open `http://localhost:3000`.

---

## Environment Variables

| Variable | Description | Example |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Base URL of the `veriqa-be` API server | `http://localhost:4000` (local) / `https://221.121.1.229.sslip.io` (prod) |

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Next.js dev server on port `3000` |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run build` | Build production bundle (`next build`) |
| `npm run start` | Start production server on port `3000` |

---

## CI/CD & Deployment

- **CI**: [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs `npm ci`, `npm run typecheck`, and `npm run build` on every `push` and `pull_request` to `main`.
- **CD**: Deployed on **Vercel** (`https://veriqa-fe.vercel.app`) with automatic builds on `main` and preview deployments for Pull Requests.

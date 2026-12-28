@AGENTS.md

# Veriqa FE

Next.js 16 app for Veriqa (port 3000); calls the Veriqa API in `D:\Veriqa-BE` (port 4000).

## Code layout

- `lib/api/client.ts` — fetch wrapper (cookie, envelope unwrap, `ApiError`).
- `lib/api/<module>.api.ts` — **one file per BE module** (`auth`, `profile`, `workspaces`, `projects`, `test-management`,
  `requirements`, `ai`, `health`): that module's response/request types + one call group per BE controller (`workspacesApi`, `membersApi`,
  `invitationsApi`, `suitesApi`, `testCasesApi`, `tagsApi` …). Import from the module file, e.g.
  `import { membersApi } from "@/lib/api/workspaces.api"`. Types used by several modules → `lib/api/types.ts`.
- `lib/ai/use-ai-settings.ts` — `useAiSettings()` (is AI ready for the workspace?) and `usePoll()` for background AI jobs.
- `lib/<feature>/` — non-HTTP helpers and hooks of a feature (`lib/test-cases/labels.ts`, `case-row.ts`, `suite-tree.ts`,
  `case-text.ts`, `import-rows.ts`, `revisions.ts`, `use-test-project.ts`; `lib/projects/use-workspace-projects.ts`).
- `lib/session.tsx` (session context), `lib/format.ts` (`timeAgo`), `lib/utils.ts` (`cn`), `lib/types.ts`
  (UI types).
- `components/<feature>/` — screens; `components/ui/` — primitives; `components/shared/` — cross-feature pieces.

## UI work → use the `ui-ux-pro-max` skill

`.claude/skills/ui-ux-pro-max/` (MIT, from nextlevelbuilder/ui-ux-pro-max-skill) holds UI/UX rules and searchable data.
Use it for any change to how a screen looks, moves or is interacted with. Its `scripts/search.py` needs Python 3;
without Python, read `references/quick-reference.md` (all rules) and the CSVs in `data/` directly.

The design system lives in `app/globals.css` (redesigned 2026-12-26 after the user's brief: an enterprise tool in the manner of
Linear, Vercel or GitHub). Font: **Inter** (`--font-inter`). **Light is the default theme**; dark is neutral graphite.

- White page, light neutral sidebar, hairline borders, white cards (`rounded-xl border border-border bg-surface`), almost no shadow.
  No gradients, glow, purple or decorative tints. Colour means something: blue = action / selected / in progress (AI too),
  green = passed, red = failed, amber = needs a look. `text-primary` is the link colour (`--link`), lighter than the button in dark.
  One exception, on purpose: the 3D stage beside the sign-in forms (`auth/tool-stage*`). Logos of other tools come from `BRANDS` (`shared/brand-marks`).
- Badges and tags are `rounded-tag`, 22 px high; labels are sentence case ("New test run").
- Heights: 36 px for buttons and inputs, 32 px (`size="sm"`, `h-8`) inside cards and toolbars, 28 px (`xs`) inside rows. Page title 22 px, card title 14 px.
- Windows from 1680 px show everything at 110 % (root font size in `globals.css`): write sizes in rem, also in brackets (`text-[0.8125rem]`, not `text-[13px]`); for inline styles use `rem()` from `lib/root-scale.ts`. The px in this file are at the normal size.
- Charts and bars use `bg-chart-pass` / `-fail` / `-warn` / `-block` / `-skip`; text uses `text-pass` / `text-fail` / `text-flaky` (≥ 4.5:1 measured).
- Reuse before writing: `PageContainer`, `PageHeader`, `EmptyState`, `ListSkeleton` (`shared/primitives`), `StatStrip`, `MasterList` + `FilterChips`,
  `Notice` (messages on a page), `NoProject` (project pages in an empty workspace), `SettingsPage` / `SettingsCard` / `SettingsRow` (Settings;
  the list of sections is `settings/sections.ts`).
- Dialogs: header and body `px-5`; `DialogFooter` is sticky, Cancel is `variant="ghost"`, and the error of a long form goes into the footer.
- Tables: columns that do not fit a tablet are hidden with container queries (`@[980px]:table-cell`), phones get cards.

- Colors only through tokens (`bg-surface`, `text-muted-foreground`, `text-pass` …) — no raw hex in components
  (exception: illustrative mocks). No `bg-foreground text-background` blocks for selection — use `bg-primary`.
- Text never below 12px (`text-2xs`). Exceptions: illustrative mocks and initial/letter badges next to a visible name.
- Icon-only controls need an accessible name: `aria-label`, or wrap them in `<Tooltip content="…">` (it sets the name).
- Actions shown on hover use `.reveal-on-hover` so keyboard and touch users can reach them; hit areas ≥ 24×24 px.
- Anything clickable is a `<button>` or `<Link>`; a clickable row/card also needs a focusable title button/link.
- Status always = icon + label, never color alone. Respect `prefers-reduced-motion` (handled globally).
- Async buttons: disable + spinner while busy. Destructive actions: confirm dialog or undo toast.

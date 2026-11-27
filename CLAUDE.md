@AGENTS.md

# Veriqa FE

Next.js 16 app for Veriqa (port 3000); calls the Veriqa API in `D:\Veriqa-BE` (port 4000).

## UI work → use the `ui-ux-pro-max` skill

`.claude/skills/ui-ux-pro-max/` (MIT, from nextlevelbuilder/ui-ux-pro-max-skill) holds UI/UX rules and searchable data.
Use it for any change to how a screen looks, moves or is interacted with. Its `scripts/search.py` needs Python 3;
without Python, read `references/quick-reference.md` (all rules) and the CSVs in `data/` directly.

The design system already lives in `app/globals.css` (semantic tokens for light + dark). Keep to it:

- Colors only through tokens (`bg-surface`, `text-muted-foreground`, `text-pass` …) — no raw hex in components.
- Text never below 12px (`text-2xs`). Exceptions: illustrative mocks and initial/letter badges next to a visible name.
- Icon-only controls need an accessible name: `aria-label`, or wrap them in `<Tooltip content="…">` (it sets the name).
- Actions shown on hover use `.reveal-on-hover` so keyboard and touch users can reach them; hit areas ≥ 24×24 px.
- Anything clickable is a `<button>` or `<Link>`; a clickable row/card also needs a focusable title button/link.
- Status always = icon + label, never color alone. Respect `prefers-reduced-motion` (handled globally).
- Async buttons: disable + spinner while busy. Destructive actions: confirm dialog or undo toast.

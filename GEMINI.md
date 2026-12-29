# SMK Technologies — UI & Copy Rules

Read `DESIGN.md` for palette, typography (`Instrument Serif` + `Inter`), and sharp `0px`/`4px` geometry. Apply these visual-first rules to every page, dashboard, modal, and demo view:

## 1. Visual-First, Not Text-First
- **Show, don't explain.** Replace descriptive paragraphs with structured visuals: KPI chips, progress rings/bars, SVG flow diagrams, step strips, compact tables, status pills, and interactive previews.
- **No eyebrow + H1 + subtitle stacks.** One short heading per page or panel. Never add a tracked-caps eyebrow (`uppercase tracking-[...]`) above a heading, and never add a subtitle sentence that just repeats the heading or sidebar navigation.
- **Compact headers.** Keep `WorkspaceShell` headers to one row: title + inline KPI/status chips + primary action (~64px desktop height).
- **Word limits.** Card/panel descriptions: prefer `0` words (visual + metric); max 8 words when a label is strictly needed. Empty states: icon + 3–5 word label + 1 action button.

## 2. Progressive Help Disclosure
- Hide necessary instructions (e.g., LeetCode bio steps, Roll Number/NAAC rationale, Firestore role constraints) behind the shared clickable `?` popover (`InfoTip`) — works on click/tap, closes on outside click and `Escape`. Never dump setup instructions into permanent paragraphs.

## 3. Data & Functional Integrity
- **Zero invented proof.** Never add fake metrics, placement percentages, testimonials, logos, or stock photos.
- **Code-native visuals only** unless real project screenshots/photos are supplied.
- **Verify changes.** Run `npm test` and `npm run build` after UI refactors, and confirm zero broken routes, forms, or handlers.

## 4. Keep Existing Design Tokens
- Use semantic CSS variables from `src/index.css` (dark `#020624` navy / light `#FFFFFF`, coral `#FA4028`, blue `#1D8CFF`, sharp `0px` cards, `4px` controls, `cursor-pointer` on interactive elements, visible `:focus-visible`).

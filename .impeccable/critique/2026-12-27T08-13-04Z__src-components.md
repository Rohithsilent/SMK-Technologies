---
target: src/components
total_score: 23
max_score: 40
na_heuristics: 
p0_count: 2
p1_count: 3
timestamp: 2026-12-27T08-13-04Z
slug: src-components
---
Method: dual-agent (A: a9060420-bf87-4dcd-aba6-8f39bf17db13 · B: e549befd-c060-403a-8071-9604ad99ea8a)

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3/4 | Strong `aria-live="polite"` test runner, 30s resend cooldown, `DEMO DATA` badge; weak static `RequireRole` loader, no dirty state in `AccountProfileView`, neutral success notice in `VerifyEmailGate`. |
| 2 | Match System / Real World | 3/4 | Authentic campus domain language (`22R01A0512`, TPO, NAAC/NBA, OA pass-rate); raw Firestore errors exposed in `AccountProfileView` and `RequireRole`; auth links mixed under `"Lab & Demos"`. |
| 3 | User Control and Freedom | 2/4 | `CampusBlueprint.tsx:87` breaks modal typing via `useFocusTrap`; `OnboardingModal.tsx:123` drops typed data silently; mobile `WorkspaceShell` rail lacks Escape/outside-click close; no email-change path in `VerifyEmailGate`. |
| 4 | Consistency and Standards | 2/4 | Shared `Button`, `editorial-panel`, `InfoTip`; shifting `Sign Out`/`Sign out` placement in `WorkspaceShell`; `5-Min Diagnostic` missing on desktop header; `aria-current="page"` on hash links; emerald utilities duplicated across 4 files. |
| 5 | Error Prevention | 1/4 | `useFocusTrap` steals focus mid-typing on every keystroke (`CampusBlueprint.tsx:87`); `OnboardingModal.tsx:303-315` swaps `button`/`submit` in same DOM slot without `key`; `Print` prints entire landing page behind modal; `AccountProfileView` permits no-op submit. |
| 6 | Recognition Rather Than Recall | 3/4 | Strong icon+label workspace rail, `KpiStrip`, `StepStrip`, ready test slots; `WorkspaceShell` hides `subtitle` behind generic `"About this page"`; `OnboardingModal` lacks LeetCode `InfoTip`; `CampusBlueprint` drops worst bottleneck (`DP`, 38%). |
| 7 | Flexibility and Efficiency | 2/4 | Good arrow/Home/End tablist keys and preset switching; `MarkdownRenderer` code blocks lack copy button; `CampusBlueprint` typing broken; `SiteHeader` close `X` excluded from drawer focus trap. |
| 8 | Aesthetic and Minimalist Design | 3/4 | Sharp `0px`/`4px` system, `Instrument Serif` + `Inter`, disciplined `EmptyState`, clean motion; stray eyebrows in `CampusBlueprint.tsx:264,342,479,545`; 7-link footer column; crowded 6-control sandbox toolbar. |
| 9 | Error Recovery | 2/4 | Good `<details>` in `ErrorBoundary`, Retry/Sign Out/Home in `RequireRole`, compile error banner; no field-level `aria-invalid`/`aria-describedby`; raw Firebase error strings; `ErrorBoundary` lacks `role="alert"` and in-place retry. |
| 10 | Help and Documentation | 2/4 | Good `InfoTip` pattern; lacks viewport collision flipping inside scrollable modals; missing on LeetCode (`OnboardingModal`) and disabled Email (`AccountProfileView`); generic `"About this page"` label in `WorkspaceShell`. |
| **Total** | | **23/40** | **Acceptable (57.5%)** |

## Design Specificity Verdict

**LLM assessment:** Grounded and unmistakably authored for **SMK TechVora**, with isolated leaks. `ApproachShowcase.tsx` (pointer trace + live Python/JS `Two Sum` runner + recruiter rubric), `CampusBlueprint.tsx` (2nd/3rd/Final Year cohorts, TPO readiness matrix marked `DEMO DATA`, NAAC/NBA syllabus proposal generator), and `OnboardingModal.tsx` (regional roll number format `22R01A0512`, branch/batch code) belong specifically to Indian B.Tech placement prep. Specificity slips where `CampusBlueprint.tsx:393` slices off the worst bottleneck (`Dynamic Programming States`, 38%), `SiteFooter.tsx:65-125` bundles auth links into `"Lab & Demos"`, and raw Firestore errors leak in `AccountProfileView.tsx` and `RequireRole.tsx`.

**Deterministic scan:**
- `detect.mjs --json src/components` (default & `--no-config`): exit `0`, **0 findings**.
- Companion `detect.mjs --json src/index.css` (default & `--no-config`): exit `2`, **5 findings** (`4` `side-tab` warnings + `1` `codex-grid-background` advisory):
  - **Borderline / context-dependent:** `side-tab` at `src/index.css:394,410` (`.editorial-step-tab.is-active`, used by `ApproachShowcase.tsx:186` — active tab state).
  - **Confirmed outside `src/components`:** `side-tab` at `src/index.css:2099,2259` (`.roadmap-outcome-node`, `.roadmap-drawer-tip` used in `src/RoadmapExplorer.tsx`).
  - **False positive / intentional:** `codex-grid-background` at `src/index.css:522` (`.platform-card-illustration`, drafting grid behind technical SVGs on `LandingPage.tsx:66`).
- **Static & WCAG 2.1 checks (all clean on prior debt!):**
  - Undefined CSS custom properties: **0** (all 10 `var(--...)` tokens resolve in `src/index.css`).
  - Raw hex literals: **0** (only 5 `rgba(...)`/`hsl(...)` shadow/stroke lines in `ThemeToggle.tsx:36,37,68` and `ui/button.tsx:12,14`).
  - `transition-all` usage: **0**.
  - Unguarded `text-emerald-400`: **0** (all 7 paired with `light:text-emerald-700`, **5.48:1** on `#FFFFFF`).
  - Sub-`11px` explicit classes: **0** (6 instances sit exactly at `text-[11px]`).
- **New WCAG 2.1 contrast defects caught independently by both A & B:**
  - `bg-emerald-500 text-white`: **2.54:1** (`visual-primitives.tsx:175`).
  - `text-path-accent` (`#FA4028`) in light mode: **3.60:1** on `#FFFFFF`, **3.37:1** on `#FCF6F3` (**50 occurrences** in `src/components/` — `--coral-ink` `#B82411` is **6.37:1** on `#FFFFFF`).
  - `bg-accent text-white` (`#FA4028`): **3.60:1** (**10 occurrences**; hover `#E1321C` is **4.49:1**).
  - `bg-[var(--svg-blue)] text-white`: **3.36:1** dark / **3.65:1** light (`ApproachShowcase.tsx:287`).
  - `text-[var(--svg-blue)]` in light mode: **3.65:1** on `#FFFFFF` (`ApproachShowcase.tsx:505`, `visual-primitives.tsx:98`).

**Visual overlays:** Unavailable / skipped — `src/components` is a shared component directory (17 modules, not a single route/URL) and no mutable Chrome DevTools injection surface was exposed in Assessment B. Fallback evidence used: `detect.mjs` (`src/components` + `src/index.css`), deterministic static scans, and exact WCAG 2.1 luminance math.

## Overall Impression

Code hygiene in `src/components/` is dramatically cleaner — zero dead tokens, zero raw hexes, zero `transition-all`, zero `detect.mjs` hits, and properly paired emerald text overrides. What keeps the score at **23/40** is deeper functional/a11y reality that static token cleanup couldn't catch: a real `useFocusTrap` keystroke focus-steal bug breaking the Syllabus Brief modal form, systemic WCAG AA contrast failures on `#FA4028` and `--svg-blue` text/fills, a print stylesheet that prints the entire landing page behind the proposal, and horizontal tab overflow on 320–375px phones.

## What's Working

1. **Interactive proof over fluff (`ApproachShowcase.tsx:355-465`)**: Editable Python/JS runner with 4 live edge cases and `aria-live="polite"` feedback directly on the landing page.
2. **Honest, domain-native data transparency (`CampusBlueprint.tsx:340-355`, `OnboardingModal.tsx:177-186`)**: Explicit `DEMO DATA` badge, syllabus mapped from real roadmaps, and regional roll-number conventions.
3. **Token & motion hygiene (`CelestialAtmosphere.tsx:10-78`, `ThemeToggle.tsx:1-106`, `visual-primitives.tsx:212-230`)**: Zero raw hexes, zero undefined tokens, zero `transition-all`, theme-scoped hero video with reduced-motion poster swap, and minimal `EmptyState`.

## Priority Issues

1. **[P0] `useFocusTrap` steals focus on every keystroke inside Custom Syllabus Brief modal**
   - **What**: `src/hooks/useMotion.ts:121-177` includes `onEscape` in its `useEffect` dependency array. `CampusBlueprint.tsx:87` passes inline `() => setShowBriefModal(false)`. Also affects `SiteHeader.tsx:59` and threatens `OnboardingModal.tsx:45`.
   - **Why it matters**: Every keystroke in `College Name` (`:503`), `Batch Size`, or `Delivery Mode` re-runs the trap effect and jumps focus back to the `X` close button (`:490`), breaking form typing.
   - **Fix**: Store `onEscape` in a `useRef` inside `useFocusTrap` so the `useEffect` depends only on `[active, containerRef]`.
   - **Suggested command**: `$impeccable harden`

2. **[P0] Systemic WCAG 2.1 AA contrast failures on Coral, Blue & Emerald fills/text**
   - **What**: `text-path-accent` (`#FA4028`) fails light mode at **3.60:1** (50 occurrences); `bg-accent text-white` fails at **3.60:1** (10 occurrences; hover `#E1321C` = **4.49:1**); `bg-[var(--svg-blue)] text-white` fails both themes (**3.36:1** dark / **3.65:1** light); light-mode `text-[var(--svg-blue)]` fails at **3.65:1**; `bg-emerald-500 text-white` fails at **2.54:1** (`visual-primitives.tsx:175`).
   - **Why it matters**: Buttons, tabs, avatars, KPI numbers, badges, and section labels fall below WCAG AA 4.5:1 across both themes.
   - **Fix**: Separate signal color (`#FA4028` for borders/bars/icons) from text/fill colors: map light-mode `--path-accent` or text uses to `--coral-ink` (`#B82411`, **6.37:1**), darken coral button/badge fills (`#C92914`, **5.4:1** with white), darken blue fills/light ink (`#0066CC`, **5.5:1**), and introduce semantic `--success-ink` / `--success-fill` tokens.
   - **Suggested command**: `$impeccable colorize`

3. **[P1] Printing Syllabus Brief prints the entire landing page behind it**
   - **What**: `CampusBlueprint.tsx:465-475` makes the modal overlay `print:static`, but never hides the surrounding landing page sections behind it.
   - **Why it matters**: `Print / Save as PDF` dumps the entire marketing site instead of a clean institutional PDF proposal.
   - **Fix**: Render via portal or toggle `print:hidden` on the non-modal app shell when `showBriefModal` is open.
   - **Suggested command**: `$impeccable harden`

4. **[P1] `CampusBlueprint` tablist overflows horizontally on 320–375px phones**
   - **What**: `CampusBlueprint.tsx:201` wraps 4 `whitespace-nowrap` tabs (~332px total) in `inline-flex shrink-0` without `overflow-x-auto` or `flex-wrap` (exceeds 232px inner width on 320px and 287px on 375px).
   - **Why it matters**: Clips `TPO Report` off-screen or causes horizontal page scroll on phones.
   - **Fix**: Switch tablist to `flex w-full overflow-x-auto sm:w-auto` (or `grid grid-cols-2 sm:inline-flex`) and bump height to `min-h-10`.
   - **Suggested command**: `$impeccable adapt`

5. **[P1] `OnboardingModal` swaps `Continue` (`button`) and `Save` (`submit`) in same DOM slot**
   - **What**: `OnboardingModal.tsx:303-315` replaces `type="button"` with `type="submit"` without distinct React `key`s or focus move. Also lacks LeetCode `InfoTip` (`:249`).
   - **Why it matters**: Rapid double-tap or Enter press on Step 1 can prematurely submit Step 2 before the student sees Phone/LeetCode/Invite fields.
   - **Fix**: Add distinct `key="next-btn"` / `key="submit-btn"`, focus `onb-phone` on advancing to Step 2, add an `InfoTip` for LeetCode bio steps (`GEMINI.md` §2), and guard dirty closes.
   - **Suggested command**: `$impeccable harden`

6. **[P2] Mobile `SiteHeader` close `X` outside focus trap, nav mismatch & `aria-current="page"`**
   - **What**: `SiteHeader.tsx:59` excludes header `X` button (`:274`) from `drawerRef`; `5-Min Diagnostic` appears on mobile (`:378`) but not desktop; hash scroll-spy links use `aria-current="page"` (`:203`).
   - **Why it matters**: Keyboard users cannot Tab to `X` to close the drawer; desktop misses a key CTA; screen readers confuse section anchors with separate pages.
   - **Fix**: Include a close button inside `drawerRef` (or trap header + drawer), switch hash links to `aria-current="location"`, and align desktop/mobile links.
   - **Suggested command**: `$impeccable polish`

7. **[P2] `CampusBlueprint` eyebrows, dropped worst bottleneck & `ApproachShowcase` starting solved**
   - **What**: `CampusBlueprint.tsx:264,342,479,545` retain eyebrow stacks above headings (`GEMINI.md` §1); `:393` drops worst bottleneck (`DP`, 38%) via `.slice(0, 3)`; `ApproachShowcase.tsx:102` starts `pointerFrame` at `2` (solved state).
   - **Why it matters**: Violates visual-first rules, hides the #1 cohort gap from TPOs, and spoils Stage 01's teaching trace.
   - **Fix**: Sort bottlenecks ascending by `passRatePct` before slicing, remove redundant eyebrows, and initialize `pointerFrame` to `0`.
   - **Suggested command**: `$impeccable distill`

## Persona Red Flags

- **Sam (Accessibility-Dependent)**: Focus rips out of `<input id="brief-college">` on every keystroke (`CampusBlueprint.tsx:87` + `useMotion.ts:121-177`); cannot Tab to mobile menu `X` (`SiteHeader.tsx:274`); AA contrast failures on `#FA4028` text/buttons (3.60:1), blue badge (3.36:1 / 3.65:1), emerald check (2.54:1); `aria-current="page"` on hash links (`SiteHeader.tsx:203`).
- **Casey (Mobile)**: `CampusBlueprint.tsx:201` tabs clip off-screen at 320–375px; ~28px tab/preset targets; `Profile` hidden under `640px` (`SiteHeader.tsx:222`); double-tap risk on `OnboardingModal.tsx:303-315`.
- **Riley (Stress Tester)**: `Print / Save as PDF` (`CampusBlueprint.tsx:605`) prints the whole landing page; typo'd email stuck in `VerifyEmailGate`; compile error pushes `ApproachShowcase` footer below `lg:h-[516px]`; 4+ `footerStats` crush inside `w-64` rail (`WorkspaceShell.tsx:218`).

## Minor Observations

- Duplicated initials helper in `WorkspaceShell.tsx:73-78`, `SiteHeader.tsx:48-53`, `AccountProfileView.tsx:37-42` — extract to `src/lib/utils.ts`.
- `WorkspaceShell.tsx:176` vs `:268`: inconsistent `Sign Out` button vs `Sign out` footer link; mobile rail lacks Escape/outside-click close; dead `eyebrow` prop (`:34,57`).
- `SiteFooter.tsx:65-125,97,181`: 7 links in `"Lab & Demos"`; hardcoded `/demo/transcript/arjun-cse26`; auth links shown when signed in; `"Back to top"` doesn't move focus.
- `visual-primitives.tsx:59,66-70,107-113,186`: `InfoTip` uses `mousedown` and lacks collision flipping; 3-item `KpiStrip` leaves empty cell on mobile; `StepStrip` `→` can dangle on wrap.
- `InlineCodeText.tsx:15` & `MarkdownRenderer.tsx:12,66-75,83`: relative `0.85em`/`0.88em` dips below `11px` inside `text-xs`; code blocks lack Copy button; blockquote has no visual marker beyond muted fill.
- `AccountProfileView.tsx:58,73,136,179`: raw Firestore errors, unexplained disabled email, no dirty check before enabling Save.
- `ErrorBoundary.tsx:45,65` & `RequireRole.tsx:26-34,72`: missing `role="alert"` / in-place retry; static loading text; tiny unpadded `Back to Home`.
- `VerifyEmailGate.tsx:86-93`: success notice uses neutral muted styling without check icon.
- `ThemeToggle.tsx:20` / `ThemeContext.tsx:72`: drops rapid double-clicks during 480ms transition; 36px height.
- `CampusBlueprint.tsx:192,390-430`: 6 OA bars squeeze to ~24px wide at `1024px`.

## Questions to Consider

1. **Dedicated `/proposal` route vs. modal**: Should the Custom Syllabus Brief move to a printable route instead of patching modal `@media print`?
2. **`ApproachShowcase` opening arc**: Start Stage 01 at `pointerFrame = 0` so learners discover the match, or drop straight into Stage 02's live runner without burying Stage 01?
3. **Separating signal Coral from text/fill Coral**: Will splitting `--accent` (borders/bars/icons) from `--coral-ink` (`#B82411`) / `--coral-fill` (`#C92914`) preserve the brand energy while fixing all 60+ AA failures in one stroke?

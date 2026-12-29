---
target: src/components
total_score: 24
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 2
timestamp: 2026-12-27T07-52-22Z
slug: src-components
---
Method: dual-agent (A: ace29a0b-229e-42db-b3f0-1223fcc17647 · B: 47e4f8e7-0b0e-484f-9128-0d681dc8e26e)

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3/4 | Strong scroll-spy, live sandbox `isRunning`, and save feedback; gaps in static `RequireRole` loading text, non-interactive `StepStrip` in `OnboardingModal`, and stale `user.emailVerified` check in `VerifyEmailGate`. |
| 2 | Match System / Real World | 3/4 | Authentic domain language (`OA`, `NAAC/NBA`, `TPO`, `University Roll No`, `Two Sum`); `ErrorBoundary.tsx:36,55` surfaces raw `operationType` / exception strings. |
| 3 | User Control and Freedom | 2/4 | `CampusBlueprint.tsx:399-559` modal lacks `Escape`, backdrop click, and focus trap; `OnboardingModal.tsx:95-120` lacks focus trap and scroll lock; `RequireRole.tsx:38-56` lacks Sign Out / Home escape hatch. |
| 4 | Consistency and Standards | 1/4 | `MarkdownRenderer.tsx` references 6 undefined CSS variables (white-on-white code blocks in light mode); `SiteHeader.tsx:140,367` duplicates `/demo` on mobile; `ui/button.tsx` lacks `outline`/`secondary` variants and default `cursor-pointer`; 93 raw hex matches across 13 of 17 components. |
| 5 | Error Prevention | 2/4 | `VerifyEmailGate.tsx:74-82` lacks resend cooldown/throttle UX; `OnboardingModal.tsx:66-70` mixes native `required` with manual trim checks; `CampusBlueprint.tsx:444-451` relies solely on HTML `min`/`max`. |
| 6 | Recognition Rather Than Recall | 3/4 | Strong visual dry-run, preset toggles, `InfoTip`, and `KpiStrip`; `AccountProfileView.tsx:203` says "Pending" with no resend CTA; `OnboardingModal` hides campus-critical rationale behind a `size-5` `?` icon. |
| 7 | Flexibility and Efficiency | 2/4 | Fast Python/JS and Brute/Optimal switching in `ApproachShowcase`; neither `ApproachShowcase` nor `CampusBlueprint` tablists support arrow-key navigation, and the code editor lacks a run shortcut. |
| 8 | Aesthetic and Minimalist Design | 3/4 | Crisp `0px`/`4px` geometry, `Instrument Serif` + `Inter`, disciplined `WorkspaceShell` header, compact `EmptyState`; `ApproachShowcase.tsx:10-36` tab copy runs 18–20 words (above `GEMINI.md` 8-word cap). |
| 9 | Error Recovery | 2/4 | Clear per-test expected/actual output in `ApproachShowcase`; `ErrorBoundary.tsx:55` dumps raw detail without guidance; `RequireRole.tsx:40-54` lacks Sign Out; `VerifyEmailGate.tsx:56` styles errors identically to notices without `role="alert"`. |
| 10 | Help and Documentation | 3/4 | `InfoTip` implements progressive disclosure well; `size-5` trigger is undersized, fixed `w-72` popover lacks edge collision handling, and `Escape` doesn't return focus to trigger. |
| **Total** | | **24/40** | **Acceptable (60%)** |

## Design Specificity Verdict

**LLM assessment:** Mostly authored for SMK TechVora, with localized drift and one broken legacy artifact. `ApproachShowcase.tsx` (Two Sum pointer dry-run, Python/JS live sandbox, brute vs. optimal diff, recruiter rubric), `CampusBlueprint.tsx` (2nd/3rd/Final Year batch configurator, TPO readiness matrix, printable NAAC/NBA brief), `CelestialAtmosphere.tsx` (theme-synced hero video with poster fallback and reduced-motion image swap), `ThemeToggle.tsx` (4px architectural shuttle), and `BrandSignature.tsx` could not belong to an unrelated product unchanged. `WorkspaceShell.tsx`, `ui/visual-primitives.tsx`, and `SiteFooter.tsx` strongly honor `DESIGN.md` and `GEMINI.md`. By contrast, `MarkdownRenderer.tsx` is a foreign leftover referencing 6 nonexistent design tokens, while `AccountProfileView.tsx`, `ErrorBoundary.tsx`, and `guards/RequireRole.tsx` feel closer to boilerplate, and 8+ files hand-roll button classes because `ui/button.tsx` lacks secondary/outline variants.

**Deterministic scan:** `node /home/rohith/.gemini/config/skills/impeccable/scripts/detect.mjs --json src/components` exited `0` with `0` findings (`[]`), confirmed under `--no-config` and text modes (no `.impeccable/` ignore rules). Because regex mode does not cross-resolve JSX class names into CSS, a companion run on `src/index.css` exited `2` with `5` findings (`4` `side-tab` warnings at lines `388, 404, 2093, 2253` and `1` `codex-grid-background` advisory at line `516`):
- **Borderline / context-dependent:** `side-tab` on `.editorial-step-tab.is-active` (`src/index.css:388,404`, used by `ApproachShowcase.tsx:163`) — marks active tab selection rather than a passive callout stripe.
- **Confirmed low–medium (outside `src/components`):** `side-tab` on `.roadmap-outcome-node` (`:2093`) and `.roadmap-drawer-tip` (`:2253`).
- **False positive / intentional:** `codex-grid-background` on `.platform-card-illustration` (`:516`, used on `LandingPage.tsx:66`) — legitimate blueprint background behind technical SVGs.
- **Static checks missed by regex detector:** Confirmed `6` undefined CSS vars in `MarkdownRenderer.tsx` (actively imported by `DemoStudentPage.tsx:229` and `StudentLearnPanel.tsx:192`), `93` raw hex occurrences across `68` lines in `13` of `17` component files (including `#0A84FF` vs `#1D8CFF` drift), and `6` `transition-all` uses (`ApproachShowcase.tsx:163,248`, `CampusBlueprint.tsx:361`, `SiteHeader.tsx:305`, `ThemeToggle.tsx:44,77`). `BrandSignature.tsx:45,49` `tracking-[...]` is an intentional wordmark lockup, and zero sub-`11px` font classes exist in `src/components/`.

**Visual overlays:** Skipped — `src/components` is a shared component directory (17 modules, not a single route/URL) and no mutable Chrome DevTools script-injection surface was available in the Assessment B runner. No reliable user-visible overlay is available; fallback evidence combines CLI `detect.mjs` output with direct source inspection.

## Overall Impression

The flagship components (`ApproachShowcase`, `CampusBlueprint`, `CelestialAtmosphere`, `WorkspaceShell`, `visual-primitives`) have genuine engineering-brand identity and discipline. That craft breaks down at the edges: a silently broken `MarkdownRenderer`, incomplete modal/tab accessibility, light-mode emerald contrast failures, auth-guard edge cases, and token/button drift. Fixing the single P0 token break and the P1 a11y/contrast batch would lift this from a brittle **24/40** to a confident **30+/40**.

## What's Working

1. **Flagship interactive pedagogy (`ApproachShowcase.tsx:152-446`)**: Zero-login live Python/JS sandbox with Brute vs. Optimal presets, 4 pre-rendered test-case slots (zero layout shift), and a visual pointer dry-run.
2. **Cohesive `WorkspaceShell` + progressive disclosure primitives (`WorkspaceShell.tsx:257-295`, `ui/visual-primitives.tsx:10-220`)**: Single-row workspace header pairing `Instrument Serif`, inline `InfoTip`, status chips, and actions honors `GEMINI.md` §1–§2 cleanly.
3. **Motion restraint and dual-theme hero craft (`CelestialAtmosphere.tsx:17-76`, `ThemeToggle.tsx:12-104`)**: Mounts only the active theme video with poster frames, static `<img>` fallback under `prefers-reduced-motion`, and an accessible `role="switch"` toggle.

## Priority Issues

1. **[P0] Undefined CSS tokens make `MarkdownRenderer` code blocks invisible in light mode**
   - **What**: `src/components/MarkdownRenderer.tsx:11,19,33,45,52,60,68-69,85,97,108-109,113` reference 6 undefined CSS variables (`--cobalt`, `--hairline`, `--ink`, `--ink-secondary`, `--paper-soft`, `--vermilion`). Actively imported by `src/features/demo/DemoStudentPage.tsx:229` and `src/features/student/StudentLearnPanel.tsx:192`. Line 68–69 sets `bg-[var(--cobalt)] text-white` (white text on transparent/white bg in light mode). Line 7 checks `token.length >= 2` instead of `> 2`, creating blank `<code>` chips for `` `` ``.
   - **Why it matters**: Actively rendered LMS and demo lesson notes lose styling in both themes and render fenced code blocks completely unreadable in light mode.
   - **Fix**: Map all 6 variables to semantic tokens in `src/index.css` (`border-border`, `bg-secondary`, `text-foreground`, `text-muted-foreground`, `text-path-accent`, and a guaranteed dark/high-contrast code surface). Change `token.length >= 2` to `token.length > 2` (or reuse `InlineCodeText`).
   - **Suggested command**: `$impeccable colorize` (then `$impeccable audit`)

2. **[P1] Unaccessible modals & incomplete ARIA tabs block keyboard and screen-reader users**
   - **What**: `CampusBlueprint.tsx:399-559` (Syllabus Brief dialog) has no `Escape` handler, focus trap, backdrop click-to-close, or body scroll lock. `OnboardingModal.tsx:95-120` has `Escape` + backdrop close, but no focus trap, scroll lock, or focus restoration. `ApproachShowcase.tsx:152-194` and `CampusBlueprint.tsx:169-279` lack `id`/`aria-controls`/`aria-labelledby` wiring and arrow-key navigation.
   - **Why it matters**: Keyboard users leak focus behind modals, cannot dismiss the Syllabus Brief dialog with `Escape`, and cannot arrow-navigate tabs in the two flagship home-page components.
   - **Fix**: Reuse `useFocusTrap` (`@/hooks/useMotion`, used in `SiteHeader.tsx:56`) + body scroll lock + trigger focus restoration on both modals; wire `id`/`aria-controls`/`aria-labelledby` and roving arrow-key selection on both tablists.
   - **Suggested command**: `$impeccable harden`

3. **[P1] Light-mode WCAG contrast failures on `text-emerald-500` & undersized `InfoTip` target**
   - **What**: `text-emerald-500` (`#10B981`, ~2.5:1 on `#FFFFFF`) appears at `ApproachShowcase.tsx:278,401,433`, `CampusBlueprint.tsx:290`, and `AccountProfileView.tsx:167,202`. `InfoTip` trigger (`ui/visual-primitives.tsx:54`) is `size-5` (20×20px) and its fixed `w-72` popover (`line 63`) lacks viewport collision handling or focus restoration on `Escape`.
   - **Why it matters**: Success/pass states and attendance metrics fail WCAG AA 4.5:1 in light mode, and the core progressive-help button fails WCAG 2.2 SC 2.5.8 (24×24px minimum) and clips on narrow phones.
   - **Fix**: Match `ui/visual-primitives.tsx:94` with a semantic emerald token or `text-emerald-400 light:text-emerald-700`; enlarge `InfoTip` hit target to at least `size-7` (or expand with `before:absolute before:-inset-2`), clamp popover width with `max-w-[calc(100vw-2rem)]`, and restore focus to the trigger on `Escape`.
   - **Suggested command**: `$impeccable audit`

4. **[P2] Broken/incomplete auth-guard & mobile-navigation flows**
   - **What**: `VerifyEmailGate.tsx:31-38` reads stale `user.emailVerified` right after `await refreshProfile()`, lacks `role="alert"` and error styling at line 56, and has no resend cooldown (`:74-82`). `RequireRole.tsx:38-56` gives no Sign Out / Home escape hatch or `role="alert"`. `SiteHeader.tsx:138-141` vs `:367-372` duplicates `/demo` on mobile (`"Demo"` and `"Interactive Demo"`). `WorkspaceShell.tsx:91-106` stacks a second mobile menu directly under `SiteHeader`'s hamburger button, and silently drops `identityActions` when `profileHref` is set (`:123-169`).
   - **Why it matters**: Auth edge cases can flash false errors or strand users; mobile workspace users face duplicate competing navigation bars.
   - **Fix**: Return the refreshed verification boolean from `refreshProfile()`, add a 30s resend cooldown and `role="alert"` error styling, add Sign Out to `RequireRole`, remove the duplicate `/demo` entry, consolidate workspace mobile nav into one trigger, and always render `identityActions`.
   - **Suggested command**: `$impeccable harden`

5. **[P2] Fragmented button primitives & 93 raw hex matches bypassing semantic tokens**
   - **What**: `ui/button.tsx` omits `outline`/`secondary` variants and default `cursor-pointer` (Tailwind v4 defaults `<button>` to `cursor: default`), causing hand-rolled button classes in 8+ files. Across 13 of 17 component files, 93 raw hex occurrences (68 lines) bypass `src/index.css` — including drifting blues (`#0A84FF` in `ApproachShowcase.tsx`/`CampusBlueprint.tsx` vs `#1D8CFF` in `ui/visual-primitives.tsx:93`).
   - **Why it matters**: Risks missing `cursor-pointer` (`GEMINI.md` §4), inconsistent focus rings, and dual-theme drift.
   - **Fix**: Add `cursor-pointer` and semantic `outline`/`accent` variants to `ui/button.tsx`, replace `#0A84FF`/`#1D8CFF` with `var(--svg-blue)` and raw hexes with CSS variables, and swap `transition-all` (6 occurrences) for targeted `transition-colors` / `transition-transform`.
   - **Suggested command**: `$impeccable distill`

## Persona Red Flags

- **Sam (Accessibility-Dependent)**: Opens `CampusBlueprint.tsx:399` modal — `Escape` does nothing, `Tab` escapes behind the backdrop. Arrows through `ApproachShowcase.tsx:152-186` tabs — no movement, no `aria-controls`. Switches to light mode — `PASS` labels (`text-emerald-500`) drop to ~2.5:1 and `MarkdownRenderer.tsx:68` code blocks disappear entirely. Closes `InfoTip` with `Escape` — focus drops to `<body>`.
- **Casey (Mobile)**: Views a 3-item `KpiStrip` (`ui/visual-primitives.tsx:101-104`) — inline `gridTemplateColumns: repeat(3, ...)` overrides `grid-cols-2`, crushing cells to ~100px on 320px screens. Opens mobile drawer — sees duplicate `"Demo"` / `"Interactive Demo"` links (`SiteHeader.tsx:140,367`) and, in workspace views, two stacked collapsible nav bars (`WorkspaceShell.tsx:91-106`). Taps right-edge `size-5` `InfoTip` — tiny hit target and `w-72` popover overflows viewport.
- **Jordan (First-Timer)**: Opens `OnboardingModal.tsx:125-259` — sees a 3-step `StepStrip` implying a guided wizard, yet hits 7 ungrouped inputs at once. Taps `"I've Verified — Refresh"` (`VerifyEmailGate.tsx:31-38`) — stale closure can falsely show `"Email is not verified yet"`. Hits a Firestore fetch error (`RequireRole.tsx:38-56`) — stranded with only `"Retry Loading Profile"`.

## Minor Observations

- `WorkspaceShell.tsx:33,56`: Dead deprecated prop `eyebrow?: string` destructured as `_eyebrow`.
- `WorkspaceShell.tsx:176-181`: Unlabeled `<nav>` landmarks inside `<aside>` — wire `aria-labelledby` or `aria-label={group.heading}`.
- `ApproachShowcase.tsx:10-36`: Step tab descriptions run 18–20 words (exceeds `GEMINI.md` §1 8-word cap).
- `ApproachShowcase.tsx:180` & `CampusBlueprint.tsx:286`: Duplicate responsive font classes (`sm:text-3xl ... sm:text-[1.75rem]`).
- `ApproachShowcase.tsx:193` & `CampusBlueprint.tsx:159`: Fixed `lg:h-[516px]` / `lg:h-[520px]` panels without `overflow-y-auto` risk clipping long errors.
- `ApproachShowcase.tsx:375`: Code `<textarea>` focus state is border-only (`outline-none focus-visible:border-[#FA4028]`) — add a 2px coral ring.
- `ApproachShowcase.tsx:287-363`: 6 controls packed into one toolbar row (exceeds working-memory ≤4 rule).
- `ErrorBoundary.tsx:48,55`: `"Workspace Recovery"` acts like an eyebrow above `<h1>`, and raw `displayDetail` should be tucked behind a toggle/`InfoTip`.
- `AccountProfileView.tsx:115,164,203`: Card `<h2>` matches hero `<h2>` scale; error banner uses `role="status"` instead of `role="alert"`; `"Pending"` email status has no resend action.
- `SiteFooter.tsx:64-129,167`: 7 links in `"Lab & Demos"`; JS `window.scrollTo({ behavior: "smooth" })` ignores `prefers-reduced-motion`.
- `CelestialAtmosphere.tsx:58`: `preload="auto"` eagerly downloads hero video on slow mobile connections.
- `CampusBlueprint.tsx:280-365`: `SAMPLE_COHORT_DATA` is labeled as sample, though a dashed border / `"DEMO DATA"` badge would sharpen `GEMINI.md` §3 compliance.
- `src/index.css:2093,2253` (adjacent, outside `src/components`): Static `side-tab` `border-left: 3px solid #FA4028` stripes on `.roadmap-outcome-node` and `.roadmap-drawer-tip`.
- `src/components/` passed minimum type-size check (no sub-`11px` classes found).

## Questions to Consider

1. **Unifying `MarkdownRenderer` with `src/index.css`**: Now that Assessment B confirmed `MarkdownRenderer.tsx` IS actively rendered in both `DemoStudentPage.tsx:229` and `StudentLearnPanel.tsx:192`, should it adopt the exact light/dark surface tokens from `src/index.css` or share a dedicated dark terminal block component?
2. **Real 2-step onboarding vs. flat form**: `OnboardingModal.tsx` displays a decorative 3-step `StepStrip` above 7 inputs. Should it split into Step 1 (required: Name, Roll No, Branch, Year) and Step 2 (optional: Phone, LeetCode, Invite Code)?
3. **Single mobile workspace navigation**: Inside `/portal` or `/tpo` on mobile, `SiteHeader` and `WorkspaceShell` stack two collapsible nav bars. Should `SiteHeader` suppress its drawer links when `mode="workspace"` and hand mobile navigation exclusively to `WorkspaceShell`?

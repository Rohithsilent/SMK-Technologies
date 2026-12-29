# Visual-First Declutter Implementation Plan

**Goal:** Strip redundant eyebrow labels and explanatory prose across all 29 SMK TechVora UI files and replace them with compact headers, code-native visuals (KPI strips, step strips, progress bars, mini SVG previews), and clickable `?` help popovers — keeping every route, Firebase handler, test, and `DESIGN.md` token intact.

**Architecture:** Introduce one tiny, dependency-free shared primitives module (`src/components/ui/visual-primitives.tsx`) holding `InfoTip`, `KpiStrip`, `StepStrip`, and `EmptyState`. Refactor `WorkspaceShell` first so all 9 dashboard/demo pages immediately collapse their 3-layer header stack, then sweep in 4 verified slices (Diagnostic/Verify/Auth → Dashboards → Demo Hub → Public Site).

---

## Baseline Metrics (Proven)
- Files audited: **29 TSX files** (11,835 lines)
- Tracked-caps kickers (`uppercase tracking-[...]`): **182** in target files (**186** repo-wide)
- `<p>` tags: **389** (`38` long paragraphs ≥12 words, **1,535** literal words)
- `WorkspaceShell` header props across 9 pages: **56 eyebrow words + 148 subtitle words = 204 extra words**
- Tests: **`npm test` → 10/10 pass**

## Target Metrics
- Tracked-caps kickers (`uppercase tracking-[...]`): **≤ 15** (only functional micro-badges where genuinely needed)
- `WorkspaceShell` mandatory `eyebrow` / `subtitle` props: **removed from default layout** (optional `meta` chips instead)
- Long explanatory `<p>` tags (≥12 words) outside legal/error/lesson Markdown content: **0**
- Tests & build: **`npm test` 10/10 pass · `npm run build` clean**

---

### Task 1: Shared Visual Primitives

**Files:**
- Create: `src/components/ui/visual-primitives.tsx`

**What it provides (strictly 4 focused primitives, reusing SMK CSS tokens, `0px`/`4px` geometry, `cursor-pointer`, keyboard-accessible):**
1. `InfoTip` — compact `?` icon button opening an anchored popover on click/tap; closes on outside click and `Escape`; supports dark/light tokens; zero permanent clutter.
2. `KpiStrip` — tight horizontal row of `{ label, value, tone?, icon? }` cells in `tabular-nums` with `1px` architectural hairlines (replaces prose summaries and repeated metric cards).
3. `StepStrip` — horizontal numbered step indicator (`1. Year → 2. Role → 3. Run`) with active/done states (replaces "how it works" paragraphs in Diagnostic, Onboarding, LeetCode verify, Verify Transcript).
4. `EmptyState` — icon + short 3–5 word label + optional `InfoTip` + 1 primary action button (replaces 20–30 word empty-state sentences).

**Verification:** `npx tsc --noEmit`

---

### Task 2: Collapse `WorkspaceShell` Header Stack (instant win across 9 pages)

**Files:**
- Modify: `src/components/WorkspaceShell.tsx`
- Modify: `src/features/demo/DemoShell.tsx`

**Changes:**
- Remove mandatory `eyebrow` and `subtitle` rendering; accept optional `statusChips?: ReactNode` and `helpContent?: ReactNode` (rendered via `InfoTip`).
- Tighten header padding from `py-5` multi-line stack to compact single-row bar (`py-3.5`, title `text-2xl sm:text-[26px]` + inline chips + right-aligned actions).
- Remove tracked-caps styling from the mobile menu toggle and identity card badge (clean sentence-case `11px`–`12px` labels).
- Replace the 23-word `DemoShell` banner sentence with a crisp pill: `Sample data · local only` + `InfoTip`.

**Verification:** `npx tsc --noEmit`

---

### Task 3: Tools & Entry Flows (`DiagnosticPage`, `VerifyTranscriptPage`, `AuthPage`, `OnboardingModal`)

**Files:**
- Modify: `src/pages/DiagnosticPage.tsx`
- Modify: `src/pages/VerifyTranscriptPage.tsx`
- Modify: `src/pages/AuthPage.tsx`
- Modify: `src/components/OnboardingModal.tsx`

**Changes:**
- **`DiagnosticPage`**:
  - Remove outer eyebrow + 20-word subtitle AND inner card eyebrow + 29-word setup paragraph.
  - Show `StepStrip` (`1. Big-O` → `2. Trace` → `3. Live Fix` → `4. Stack` → `5. Score`) with compact duration badge (`5 min · No login`).
  - Keep tactile Year & Role visual selector cards (with crisp 1-line company chips, zero sentences) + single `Start Diagnostic` CTA.
  - Use `KpiStrip` in results header and remove tracked-caps labels across active/results views.
- **`VerifyTranscriptPage`**:
  - Remove eyebrow + 16-word subtitle and 22-word empty-state paragraph.
  - Put lookup bar + Certificate ID toggle prominently at top with a crisp visual **verification blueprint card** (icon badges: `Roadmap`, `Timed OA`, `Capstone`, `Cert ID`) when empty.
- **`AuthPage`**:
  - Replace 29-word role disclaimer & 18-word NAAC paragraph with compact visual role tabs (`Student`, `TPO`, `Mentor`, `Admin`) + `InfoTip` for role/verification notes.
  - Strip all 13 tracked-caps kickers down to clean sentence-case form labels.
- **`OnboardingModal`**:
  - Replace 20-word Roll Number paragraph with a 3-node `StepStrip` (`Roll No` → `Branch` → `Invite Code`) + `InfoTip`.

**Verification:** `npx tsc --noEmit && npm run build`

---

### Task 4: Live Role Dashboards (`Student`, `Mentor`, `TPO`, `Admin`)

**Files:**
- Modify: `src/features/student/StudentPortalPage.tsx`
- Modify: `src/features/student/StudentLearnPanel.tsx`
- Modify: `src/features/student/StudentLeetCodePanel.tsx`
- Modify: `src/features/mentor/MentorDashboardPage.tsx`
- Modify: `src/features/mentor/MentorCurriculumPanel.tsx`
- Modify: `src/features/mentor/MentorOperationsPanel.tsx`
- Modify: `src/features/tpo/TpoDashboardPage.tsx`
- Modify: `src/features/admin/AdminDashboardPage.tsx`

**Changes:**
- Remove `eyebrow` / `subtitle` prose from all 4 dashboard `WorkspaceShell` usages; pass compact status/KPI chips (`Batch`, `OA Score`, `Role`) instead.
- Replace long instructions & empty states with `EmptyState` and `StepStrip`:
  - `StudentLeetCodePanel`: 25-word bio instruction → 3-step `StepStrip` (`Copy code` → `LeetCode Bio` → `Verify`) + `InfoTip`.
  - `StudentLearnPanel`: 25-word empty paragraph → `EmptyState` (`No lessons published yet` + icon).
  - `StudentPortalPage`: cut 21 tracked-caps kickers and 5 long `<p>` blurbs (onboarding prompt, certificate blurb, capstone helper) into compact visual cards + `InfoTip`.
  - `MentorOperationsPanel` / `MentorCurriculumPanel` / `MentorDashboardPage`: replace 16-word empty-session blurb with `EmptyState`; tighten card labels to sentence case.
  - `TpoDashboardPage`: replace 29-word unlinked-college & 26-word empty-cohort paragraphs with crisp `EmptyState` + `InfoTip` (`Ask Admin to link college`).
  - `AdminDashboardPage`: replace 17-word security blurb with compact shield chip + `InfoTip`; strip 14 tracked-caps kickers.

**Verification:** `npx tsc --noEmit && npm test && npm run build`

---

### Task 5: Demo Hub & Demo Views

**Files:**
- Modify: `src/features/demo/DemoHubPage.tsx`
- Modify: `src/features/demo/DemoStudentPage.tsx`
- Modify: `src/features/demo/DemoMentorPage.tsx`
- Modify: `src/features/demo/DemoTpoPage.tsx`
- Modify: `src/features/demo/DemoTranscriptPage.tsx`

**Changes:**
- **`DemoHubPage`**: Replace paragraph-heavy `TOUR_CARDS` with 4 compact visual preview cards (mini SVG wireframe/metric preview inside each card + title + 3-word tag + `Open`).
- **`DemoStudent`, `DemoMentor`, `DemoTpo`, `DemoTranscript`**: Remove `eyebrow` / `subtitle` prose, pass compact `Sample` badge + KPI chips, strip tracked-caps kickers, keep interactive controls intact.

**Verification:** `npx tsc --noEmit && npm run build`

---

### Task 6: Public Site, Guards & Error Pages

**Files:**
- Modify: `src/pages/LandingPage.tsx`
- Modify: `src/components/ApproachShowcase.tsx`
- Modify: `src/components/CampusBlueprint.tsx`
- Modify: `src/ProgramPage.tsx`
- Modify: `src/RoadmapExplorer.tsx`
- Modify: `src/components/SiteFooter.tsx`
- Modify: `src/components/guards/RequireRole.tsx`
- Modify: `src/components/guards/VerifyEmailGate.tsx`
- Modify: `src/pages/AccessDeniedPage.tsx`
- Modify: `src/pages/NotFoundPage.tsx`

**Changes:**
- **`LandingPage`**: Remove hero tracked-caps eyebrow and shorten hero lead sentence to ≤10 punchy words; remove `#programs` eyebrow + 18-word right-side explainer paragraph; tighten platform card footers to 3–6 words + arrow.
- **`ApproachShowcase`**: Remove 29-word intro paragraph; let the interactive 3-stage tab switcher (`Dry Run` / `Code Diff` / `Rubric`) lead immediately with zero preamble.
- **`CampusBlueprint`**: Remove 26-word & 16-word intro sentences and 12 tracked-caps labels; lead with the interactive Year pills + visual batch matrix + instant quote button.
- **`ProgramPage` & `RoadmapExplorer`**: Drop eyebrow kicker (`CODE · INTERACTIVE ROADMAP`) and trim `program.intro` down visually (keep specs bar front and center!); soften remaining 6 tracked-caps kickers in `RoadmapExplorer`.
- **`SiteFooter`, Guards, `AccessDeniedPage`, `NotFoundPage`**: Trim to crisp 1-line statements + icon + single action button; drop tracked-caps kickers.

**Verification:**
- Run `npm test` (must stay 10/10 pass)
- Run `npm run build` (must compile with zero TS/Vite errors)
- Re-run clutter metric node script (prove exact before/after drop in tracked-caps kickers, `<p>` count, long `<p>` count, and word count)
- Inspect live rendered pages at desktop (`1280×800`) and mobile (`375×812`) via dev server + browser check (or report clearly if headless capture isn't available)

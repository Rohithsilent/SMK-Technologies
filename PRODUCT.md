# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary (Campus B2B & Dual Funnel):** Indian B.Tech college Training & Placement Officers (TPOs), faculty coordinators, and campus cohorts evaluating or running structured placement-readiness training batches (`2nd Year`, `3rd Year`, `Final Year`), plus the students enrolling through those batches.
- **Role-specific workspace users:**
  - **Students (`/portal/*`):** B.Tech learners completing onboarding (`fullName`, `rollNo`, `branch`, `btechYear`, optional `phone` and `leetcodeUsername`), working through Markdown + code-lab lessons, verifying LeetCode submissions, taking timed OAs, tracking roadmap mastery, and submitting capstone projects.
  - **TPOs (`/tpo/*`):** Placement officers monitoring live college-scoped readiness tiers, attendance %, topic bottlenecks, weekly OA pass-rate trends, and NAAC/NBA-ready CSV/PDF exports.
  - **Mentors (`/mentor/*`):** Instructors managing cohorts, authoring Markdown lessons and custom multi-language OA assessments, assigning LeetCode problems, running 6-character live session attendance check-ins, resolving doubt threads, reviewing capstones, and issuing verifiable certificates.
  - **Admins (`/admin/*`):** Platform operators managing colleges, cohorts, and elevated role assignments.
- **Evaluators & Recruiters (Public / Unauthenticated):** Prospective colleges and students exploring `/`, `/programs/:slug`, `/diagnostic`, `/demo/*` (isolated sample sandbox), and `/verify/:handle` (credential lookup).

## Product Purpose

SMK TechVora is an engineering lab and campus-focused LMS that helps B.Tech students build placement-ready coding, DSA, full-stack web, and AI/ML skills while giving college TPOs and faculty measurable, audit-ready cohort visibility. Success means two coordinated outcomes: (1) campus partnership/batch enquiries converting from TPOs and faculty, and (2) students completing the 5-minute readiness diagnostic and onboarding into live campus cohorts.

## Positioning

Unlike generic video course platforms or isolated coding practice sites, SMK TechVora pairs public, zero-login hands-on proof (interactive Python/JS browser sandbox, 5-minute 4-axis readiness diagnostic, and 4 interactive syllabus roadmaps) directly with a college-scoped LMS that ties real classroom attendance, LeetCode bio-verified AC sync, mentor-authored timed multi-language OAs, and verifiable transcripts into live TPO readiness reporting—using authentic campus conventions (`Roll No`, branch/year cohorts, NAAC/NBA syllabus briefs).

## Operating Context

- **Evaluation & sales flow:** Colleges review the four tracks (`Python Programming`, `Data Structures & Algorithms`, `Full-Stack Web Development`, `AI & Machine Learning`), test the live Two Sum runner, configure batch blueprints (`2nd Year`, `3rd Year`, `Final Year`), generate printable Custom Syllabus Briefs, explore the isolated `/demo` sandbox (`Sample data`), and submit enquiries via `#contact` (saved directly to Firestore with optional copy/WhatsApp handoff).
- **Live cohort operations:** Students sign up with Google or Email/Password, verify email where required by role, and join cohorts via TPO/Mentor invite code or cohort assignment. Lessons are text/Markdown plus runnable code labs (no video embeds). Attendance uses live 6-character check-in codes or direct roster marking.
- **Technical runtime:** Client-side React 19 + Vite SPA backed by Firebase Auth, Cloud Firestore (strict default-deny security rules), in-browser Python/JS execution (`Pyodide` / browser sandbox), and Vercel serverless proxies (`/api/execute` for C++17/Java 17 via Judge0/Piston, `/api/leetcode` for LeetCode GraphQL bio verification and recent AC sync).
- **Explicit demo isolation:** Public `/demo/*` routes run strictly on local browser state with zero Auth or Firestore writes, clearly labeled as sample data.

## Capabilities and Constraints

- **Confirmed access & commercial model:** Campus-cohort invite-code access only. Public B2C pricing and Razorpay online checkout are intentionally postponed.
- **Confirmed public & LMS routes:** `/`, `/programs/:slug` (`python`, `dsa`, `web-development`, `machine-learning`), `/diagnostic`, `/verify` and `/verify/:handle`, `/register`, `/login`, `/forgot-password`, `/demo/*`, and strictly role-gated `/portal/*`, `/tpo/*`, `/mentor/*`, `/admin/*`.
- **Verification & privacy constraints:** Public transcripts (`/verify/:handle`) never expose personal email or phone numbers; elevated roles (`tpo`, `mentor`, `admin`) require verified email and admin/mentor role promotion.
- **Content constraints:** Text and runnable code labs only inside `/portal/learn` (no video lesson embeds). Visual-first UI with progressive help disclosure (`InfoTip` popovers) instead of permanent instruction paragraphs.
- **Deliberately undecided / deferred facts:**
  - Public B2C student pricing and Razorpay checkout timing.
  - Production WhatsApp/phone contact number (enquiry share link currently uses `wa.me/?text=` without a fixed target number).
  - Target geographic rollout beyond the existing Indian B.Tech campus framing.

## Brand Commitments

- **Name & tagline:** `SMK TechVora` · `Skills · Mentorship · Knowledge`.
- **Identity & domain authenticity:** Keep authentic college/campus context (`Roll No`, branch/batch code, TPO, NAAC/NBA reporting, OA pass-rate); never replace with generic studio branding.
- **Contact / enquiry target:** `localboy0909@gmail.com` (referenced in `DESIGN.md` and enquiry flows) plus direct Firestore enquiry intake.
- **Existing assets:** Brand logo mark `/brand/smk-mark.svg`, hero media (`night-hero.mp4`, `night-hero-frame.jpg`, `day-time.mp4`, `day-time-poster.jpg`), and `smk-logo.png` at repo root.
- **Binding visual authority:** Existing `DESIGN.md` and `GEMINI.md` govern visual tokens, typography, geometry, and copy rules; this `PRODUCT.md` does not modify them.

## Evidence on Hand

- **Real curriculum & interactive engines:** Four authored program roadmaps (`src/data/roadmaps.ts`), 100% topic-mapped micro-challenges (`src/lib/microChallenges.ts`), 4-axis diagnostic engine (`src/lib/diagnosticEngine.ts`), live Python/JS/C++/Java code runner (`src/lib/codeRunner.ts`), LeetCode sync/helper logic (`src/lib/lmsContent.ts`), and TPO analytics/syllabus brief builder (`src/lib/tpoAnalytics.ts`).
- **Explicitly labeled sample data:** `SAMPLE_COHORT_DATA` and `src/features/demo/demoFixtures.ts` (including `/demo/transcript/arjun-cse26`) are demonstration fixtures and must remain labeled as `DEMO DATA` / `Sample data`.
- **Absences — do not fabricate:** No verified placement percentages, partner college logos, testimonials, press mentions, customer counts, revenue figures, or stock photos are supplied. Do not invent any.

## Product Principles

1. **Proof before pitch:** Let students and TPOs try real code execution, diagnostic scoring, interactive roadmaps, and isolated demo dashboards before asking them to sign up or enquire.
2. **Campus-authentic truth:** Use real college terminology, real curriculum-mapped syllabus outputs, and honest `DEMO DATA` labels—never invented placement claims or vanity metrics.
3. **Visual-first, progressive detail:** Communicate status, readiness, and workflows through structured UI, KPIs, and interactive previews; tuck procedural instructions behind accessible help popovers.
4. **Strict role and sandbox isolation:** Keep unauthenticated demos strictly read-only in local browser state and enforce verified-email role boundaries across Student, TPO, Mentor, and Admin workspaces.

## Accessibility & Inclusion

- Meet WCAG 2.1 AA contrast (`≥ 4.5:1` for body/control text and fills, `≥ 3:1` for large text) across both dark and light themes.
- Preserve keyboard operability (`:focus-visible`, logical tab order, focus trapping with `Escape` restoration in drawers/modals, arrow-key navigation in tablists) and screen-reader status announcements (`aria-live="polite"`, `role="alert"`).
- Respect `prefers-reduced-motion` (static hero poster fallback and reduced transitions) and keep mobile usability down to `320px`–`390px` viewports with adequate touch targets and crisp `≥ 11px` micro-labels.

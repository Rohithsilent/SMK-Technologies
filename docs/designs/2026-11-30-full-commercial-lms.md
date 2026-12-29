# SMK TechVora — Campus-Focused Working Engineering LMS Design

**Date:** 2026-11-30  
**Status:** Validated (Campus-First Scope; Commercial Razorpay Postponed)  
**Goal:** Evolve SMK TechVora into a fully working, live **Campus Engineering LMS** for B.Tech cohorts—featuring Email/Password + Google Auth, B.Tech student onboarding (Roll No, Branch, Year, LeetCode handle), interactive Markdown + code-lab lessons, verified LeetCode handle sync & lecturer problem assignments, dynamic mentor-authored OA assessments, live session attendance, doubt threads, automated completion certificates, and real computed TPO analytics—while preserving an explicit public **Demo Tour** toggle. *(Commercial B2C Razorpay checkout and public pricing are intentionally postponed to a subsequent phase.)*

---

## 1. Campus-First Decisions

1. **Access & Enrollment Model:**
   - **Campus Cohort Access:** Students sign up with Google or Email/Password, complete B.Tech onboarding (`fullName`, `rollNo`, `branch`, `btechYear`, `phone`, optional `leetcodeUsername`), and unlock full LMS tracks by redeeming their college TPO/Mentor **Cohort Invite Code** (or being assigned a cohort in Mentor Studio).
   - **Explicit Demo Tour:** Public visitors and un-enrolled accounts retain access to `/diagnostic`, `#approach`, `/verify/arjun-cse26`, `/tpo` sample preview, and an explicit `"Explore Demo Tour"` switch in `/portal`—strictly separated from live Firestore writes.
2. **Core LMS Modules:**
   - **Interactive Lessons (`/portal/learn`):** Structured Markdown notes + runnable Pyodide/JS/C++/Java code drills per stage (`lessons`, `lesson_progress`), plus topic-level **Doubt Threads (`topic_doubts`)** with mentor replies. *(Text & code labs only; no video embeds.)*
   - **LeetCode Integration (`/portal/leetcode` + `/api/leetcode.ts`):** Students verify their LeetCode username via bio token (`SMK-XXXX`); `/api/leetcode.ts` queries LeetCode GraphQL (`matchedUser` stats + `recentAcSubmissionList`) to auto-sync lecturer-assigned LeetCode slugs (`leetcode_assignments`, `leetcode_completions`), with an in-app SMK code-runner fallback for older historical solves.
   - **Dynamic OA Engine (`/portal/assessments`):** Mentors author custom multi-language problems (`oa_problems`) and publish timed assessments (`oa_assessments`) selecting problems from the bank.
   - **Live Session Attendance (`batch_sessions`, `session_attendance`):** Trainers generate 6-char live check-in codes (or mark the batch roster directly) so student attendance percentages are real.
   - **Real TPO Command Center (`/tpo`):** Dynamically computes Roll No, Branch, Attendance %, Topic Bottlenecks, LeetCode completion counts, and Weekly OA Trends from live Firestore records.
   - **Completion Certificates (`/verify/:handle`):** Mentors issue verifiable completion certificates (`certificates`) linked on student transcripts.

---

## 2. System Architecture

```
Browser SPA (React 19 + Vite + Tailwind v4)
  ├── Public Lab: /, /programs/:slug, /diagnostic, /verify/:handle
  ├── Campus LMS Workspace (LmsWorkspaceShell):
  │     ├── /portal (Overview, Live Session Check-In, Batch Invite Link, Explicit Demo Tour)
  │     ├── /portal/learn (Markdown Lessons + Live Code Labs + Doubt Threads)
  │     ├── /portal/leetcode (Verified LeetCode Handle + Lecturer-Assigned Slugs)
  │     ├── /portal/assessments (Dynamic Mentor-Authored Timed OA IDE)
  │     ├── /portal/roadmap (85-Topic Verified Mastery)
  │     └── /portal/projects (Capstone Submissions + Certificates)
  ├── /tpo (Live College-Scoped Analytics + Explicit Sample Demo Toggle)
  └── /mentor (Colleges/Cohorts/Roles, Lessons, LeetCode Assignments, OA Builder, Attendance, Doubts, Capstones & Certificates)
        │
        ├── Firebase Auth (Google + Email/Password) & Cloud Firestore (Strict Default-Deny Rules)
        └── Vercel Serverless Functions (/api/*)
              ├── /api/execute (Judge0 / Piston C++17 & Java 17 proxy; Pyodide runs Python in-browser)
              └── /api/leetcode (LeetCode GraphQL proxy for bio token verification & AC submission sync)
```

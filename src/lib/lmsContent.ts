import type { CodeTestCase, SupportedLanguage } from "./codeRunner"
import type { OaProblem, OaTier } from "./oaEngine"
import { programs } from "../data/roadmaps"

export type ProgramSlug = "python" | "dsa" | "web-development" | "machine-learning"
export type BtechBranch = "CSE" | "IT" | "ECE" | "AI&DS" | "EEE" | "MECH" | "OTHER"

export const BTECH_BRANCHES: BtechBranch[] = ["CSE", "IT", "ECE", "AI&DS", "EEE", "MECH", "OTHER"]

export interface LeetCodeStats {
  easy: number
  medium: number
  hard: number
  total: number
  lastSyncedAt?: string
}

export interface LeetCodeRecentAcItem {
  id: string
  title: string
  titleSlug: string
  timestamp: string
}

export interface LeetCodeSyncResponse {
  verified: boolean
  username: string
  stats: { easy: number; medium: number; hard: number; total: number }
  recentAc: LeetCodeRecentAcItem[]
  matchedSlugs: string[]
  matchedCount?: number
  lastSyncedAt?: string
  message?: string
}

export type LessonDocumentKind = "pdf" | "ppt" | "slides"

export interface LessonRecord {
  id: string
  programSlug: ProgramSlug
  stageId: string
  orderIndex: number
  title: string
  summary: string
  // Target cohort: empty or "all-cohorts" means visible to all active cohorts
  cohortId?: string
  // Resource-first lesson fields (PDF/PPT notes & recorded/Meet videos)
  documentUrl?: string
  documentTitle?: string
  documentKind?: LessonDocumentKind
  videoUrl?: string
  videoTitle?: string
  // Legacy optional text/code fields kept for backwards compatibility
  markdownBody?: string
  starterLanguage?: SupportedLanguage
  functionName?: string
  starterCode?: string
  testCasesJson?: string
  published: boolean
  createdBy: string
  updatedAt?: unknown
}

export interface EmbeddedResourceInfo {
  provider: "youtube" | "drive" | "slides" | "docs" | "loom" | "vimeo" | "direct-video" | "direct-pdf" | "office" | "link"
  label: string
  embedUrl: string | null
  openUrl: string
  renderMode: "iframe" | "video" | "link"
}

export function sanitizeResourceUrl(raw: string | undefined): string | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null
    return parsed.toString()
  } catch {
    return null
  }
}

export function detectDocumentKind(url: string, fallback: LessonDocumentKind = "pdf"): LessonDocumentKind {
  const lower = url.toLowerCase()
  if (lower.includes("docs.google.com/presentation")) return "slides"
  if (/\.pptx?(\?|#|$)/i.test(lower)) return "ppt"
  if (/\.pdf(\?|#|$)/i.test(lower)) return "pdf"
  return fallback
}

export function getVideoEmbedInfo(rawUrl: string | undefined): EmbeddedResourceInfo | null {
  const openUrl = sanitizeResourceUrl(rawUrl)
  if (!openUrl) return null

  let url: URL
  try {
    url = new URL(openUrl)
  } catch {
    return null
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, "")
  const path = url.pathname

  // YouTube (watch, youtu.be, shorts, live, embed)
  if (host === "youtu.be") {
    const id = path.split("/").filter(Boolean)[0]
    if (id) {
      return {
        provider: "youtube",
        label: "YouTube",
        embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(id)}`,
        openUrl,
        renderMode: "iframe",
      }
    }
  }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    const vParam = url.searchParams.get("v")
    const segMatch = path.match(/^\/(?:embed|shorts|live)\/([^/?#]+)/i)
    const id = vParam || segMatch?.[1]
    if (id) {
      return {
        provider: "youtube",
        label: "YouTube",
        embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(id)}`,
        openUrl,
        renderMode: "iframe",
      }
    }
  }

  // Google Drive (including recorded Google Meet videos stored on Drive)
  if (host === "drive.google.com") {
    const fileMatch = path.match(/\/file\/d\/([^/?#]+)/i)
    const id = fileMatch?.[1] || url.searchParams.get("id")
    if (id) {
      return {
        provider: "drive",
        label: "Google Drive Video",
        embedUrl: `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`,
        openUrl,
        renderMode: "iframe",
      }
    }
  }

  // Loom
  if (host === "loom.com") {
    const loomMatch = path.match(/\/(?:share|embed)\/([^/?#]+)/i)
    if (loomMatch?.[1]) {
      return {
        provider: "loom",
        label: "Loom",
        embedUrl: `https://www.loom.com/embed/${encodeURIComponent(loomMatch[1])}`,
        openUrl,
        renderMode: "iframe",
      }
    }
  }

  // Vimeo
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const vimeoMatch = path.match(/\/(?:video\/)?(\d+)/)
    if (vimeoMatch?.[1]) {
      return {
        provider: "vimeo",
        label: "Vimeo",
        embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
        openUrl,
        renderMode: "iframe",
      }
    }
  }

  // Direct video files (mp4, webm, ogg, mov)
  if (/\.(mp4|webm|ogg|mov)(\?|#|$)/i.test(path)) {
    return {
      provider: "direct-video",
      label: "Video File",
      embedUrl: openUrl,
      openUrl,
      renderMode: "video",
    }
  }

  return {
    provider: "link",
    label: host === "meet.google.com" ? "Google Meet" : "Video Link",
    embedUrl: null,
    openUrl,
    renderMode: "link",
  }
}

export function getDocumentEmbedInfo(
  rawUrl: string | undefined,
  kind?: LessonDocumentKind,
): EmbeddedResourceInfo | null {
  const openUrl = sanitizeResourceUrl(rawUrl)
  if (!openUrl) return null

  let url: URL
  try {
    url = new URL(openUrl)
  } catch {
    return null
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, "")
  const path = url.pathname

  // Google Slides
  if (host === "docs.google.com") {
    const slidesMatch = path.match(/\/presentation\/d\/([^/?#]+)/i)
    if (slidesMatch?.[1]) {
      return {
        provider: "slides",
        label: "Google Slides",
        embedUrl: `https://docs.google.com/presentation/d/${encodeURIComponent(slidesMatch[1])}/embed?start=false&loop=false`,
        openUrl,
        renderMode: "iframe",
      }
    }
    const docsMatch = path.match(/\/document\/d\/([^/?#]+)/i)
    if (docsMatch?.[1]) {
      return {
        provider: "docs",
        label: "Google Docs",
        embedUrl: `https://docs.google.com/document/d/${encodeURIComponent(docsMatch[1])}/preview`,
        openUrl,
        renderMode: "iframe",
      }
    }
  }

  // Google Drive (PDF or PPT hosted on Drive)
  if (host === "drive.google.com") {
    const fileMatch = path.match(/\/file\/d\/([^/?#]+)/i)
    const id = fileMatch?.[1] || url.searchParams.get("id")
    if (id) {
      return {
        provider: "drive",
        label: kind === "ppt" ? "Drive PPT" : "Drive PDF",
        embedUrl: `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`,
        openUrl,
        renderMode: "iframe",
      }
    }
  }

  // Direct PPT / PPTX -> Microsoft Office Web Viewer
  if (/\.pptx?(\?|#|$)/i.test(path) || kind === "ppt") {
    return {
      provider: "office",
      label: "PPT Presentation",
      embedUrl: `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(openUrl)}`,
      openUrl,
      renderMode: "iframe",
    }
  }

  // Direct PDF (including Firebase Storage download URLs with token query params)
  if (/\.pdf(\?|#|$)/i.test(path) || path.toLowerCase().includes(".pdf") || kind === "pdf") {
    return {
      provider: "direct-pdf",
      label: "PDF Notes",
      embedUrl: openUrl,
      openUrl,
      renderMode: "iframe",
    }
  }

  return {
    provider: "link",
    label: "Notes Link",
    embedUrl: null,
    openUrl,
    renderMode: "link",
  }
}

export function getLessonCohortId(lesson: Pick<LessonRecord, "cohortId">): string {
  const raw = (lesson.cohortId ?? "").trim()
  return raw || "all-cohorts"
}

export function isLessonVisibleToCohort(
  lesson: Pick<LessonRecord, "cohortId">,
  cohortId: string | undefined,
): boolean {
  const target = getLessonCohortId(lesson)
  if (target === "all-cohorts") return true
  if (!cohortId) return false
  return target === cohortId
}

export interface RoadmapStageOption {
  id: string
  title: string
  order: number
}

export function getRoadmapStages(programSlug: ProgramSlug): RoadmapStageOption[] {
  const program = programs.find((p) => p.slug === programSlug)
  if (!program) return []
  return program.stages.map((s, idx) => ({ id: s.id, title: s.title, order: idx + 1 }))
}

export function getRoadmapStageLabel(programSlug: ProgramSlug, stageId: string): string {
  const stage = getRoadmapStages(programSlug).find((s) => s.id === stageId)
  return stage ? `Stage ${stage.order} · ${stage.title}` : stageId
}

export interface LessonProgressRecord {
  id: string
  userId: string
  lessonId: string
  programSlug: ProgramSlug
  completedAt?: unknown
}

export interface LeetCodeAssignmentRecord {
  id: string
  cohortId: string
  programSlug: ProgramSlug
  title: string
  slug: string
  difficulty: "Easy" | "Medium" | "Hard"
  dueDate: string
  notes: string
  starterLanguage?: "python" | "javascript"
  functionName?: string
  starterCode?: string
  testCasesJson?: string
  createdBy: string
  createdAt?: unknown
}

export interface LeetCodeCompletionRecord {
  id: string
  userId: string
  collegeId?: string
  assignmentId: string
  slug: string
  verifiedVia: "leetcode_graphql" | "smk_sandbox"
  leetcodeHandle: string
  completedAt?: unknown
}

export interface OaProblemRecord {
  id: string
  title: string
  tier: OaTier
  difficulty: "Easy" | "Medium" | "Hard"
  companyStyle?: string
  durationMinutes?: number
  statement: string
  constraints: string[]
  optimalTime: string
  optimalSpace: string
  complexityNotes: string
  roadmapSlug: ProgramSlug
  roadmapStageId: string
  roadmapTopicLabel: string
  functionNamesJson: string
  starterCodeJson: string
  testCasesJson: string
  published: boolean
  createdBy: string
  createdAt?: unknown
}

export interface BatchSessionRecord {
  id: string
  collegeId: string
  cohortId: string
  title: string
  sessionDate: string
  checkInCode: string
  active: boolean
  closedAt?: unknown
  createdBy: string
  createdAt?: unknown
}

export interface SessionAttendanceRecord {
  id: string
  sessionId: string
  cohortId: string
  collegeId: string
  userId: string
  studentName: string
  status: "present" | "absent"
  source?: "qr_code" | "mentor"
  recordedAt?: unknown
}

export interface TopicDoubtRecord {
  id: string
  userId: string
  studentName: string
  programSlug: ProgramSlug
  contextId: string
  contextLabel: string
  question: string
  status: "open" | "answered"
  mentorReply: string
  repliedBy: string
  createdAt?: unknown
  repliedAt?: unknown
}

export interface CertificateRecord {
  id: string
  userId: string
  studentName: string
  studentHandle: string
  programSlug: ProgramSlug
  programTitle: string
  cohortName: string
  issuedBy: string
  issuedAt?: unknown
}

export type MarkdownBlock =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "code"; language: string; code: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "blockquote"; text: string }
  | { type: "divider" }

export function parseJsonSafely<T>(raw: string | undefined, fallback: T): T {
  if (!raw || !raw.trim()) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function extractLeetCodeSlug(input: string): string {
  const trimmed = input.trim().toLowerCase()
  if (!trimmed) return ""
  const withoutQuery = trimmed.split("?")[0]?.split("#")[0] ?? trimmed
  const match = withoutQuery.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i)
  if (match?.[1]) {
    return match[1].toLowerCase()
  }
  return withoutQuery
    .replace(/^https?:\/\//, "")
    .replace(/^\/+|\/+$/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export function isAssignmentMatchingCohort(
  assignmentCohortId: string | undefined,
  studentCohortId: string | undefined,
): boolean {
  const target = (assignmentCohortId ?? "").trim()
  if (!target || target === "all-cohorts") return true
  if (!studentCohortId) return false
  return target === studentCohortId
}

export function formatRelativeSyncTime(iso: string | undefined, nowMs = Date.now()): string {
  if (!iso) return "Never synced"
  const parsed = Date.parse(iso)
  if (!Number.isFinite(parsed)) return "Never synced"
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000))
  if (diffSec < 45) return "Just now"
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDays = Math.floor(diffHr / 24)
  return `${diffDays}d ago`
}

export function matchLeetCodeAssignments(
  recentAc: { titleSlug: string }[],
  assignedSlugs: string[],
): string[] {
  const acSet = new Set(recentAc.map((item) => extractLeetCodeSlug(item.titleSlug)).filter(Boolean))
  const matched: string[] = []
  for (const rawSlug of assignedSlugs) {
    const normalized = extractLeetCodeSlug(rawSlug)
    if (normalized && acSet.has(normalized) && !matched.includes(normalized)) {
      matched.push(normalized)
    }
  }
  return matched
}

export function lessonTestCases(lesson: Pick<LessonRecord, "testCasesJson">): CodeTestCase[] {
  return parseJsonSafely<CodeTestCase[]>(lesson.testCasesJson, [])
}

export function assignmentTestCases(assignment: Pick<LeetCodeAssignmentRecord, "testCasesJson">): CodeTestCase[] {
  return parseJsonSafely<CodeTestCase[]>(assignment.testCasesJson, [])
}

export function oaRecordToProblem(record: OaProblemRecord, assessmentId = "oa-campus-live"): OaProblem {
  const functionNames = parseJsonSafely<Record<SupportedLanguage, string>>(record.functionNamesJson, {
    python: "solve",
    cpp: "solve",
    java: "solve",
    javascript: "solve",
  })
  const starterCode = parseJsonSafely<Record<SupportedLanguage, string>>(record.starterCodeJson, {
    python: `def ${functionNames.python}():\n    pass\n`,
    javascript: `function ${functionNames.javascript}() {\n}\n`,
    cpp: `// C++17 solution\n`,
    java: `// Java 17 solution\n`,
  })
  const testCases = parseJsonSafely<CodeTestCase[]>(record.testCasesJson, [])

  const mappedTier =
    record.tier === "Product Engineering" ? "Product Core" : record.tier

  return {
    id: record.id,
    assessmentId,
    title: record.title,
    tier: mappedTier,
    pattern: record.roadmapTopicLabel || "Problem Solving",
    companyStyle: record.companyStyle || "SMK Campus Cohort Bank",
    difficulty: record.difficulty,
    durationMinutes: record.durationMinutes ?? 30,
    statement: record.statement,
    constraints: record.constraints,
    optimalTime: record.optimalTime || "O(N)",
    optimalSpace: record.optimalSpace || "O(1)",
    complexityNotes: record.complexityNotes,
    hints: [
      `Target complexity: ${record.optimalTime || "O(N)"} time and ${record.optimalSpace || "O(1)"} space.`,
      record.complexityNotes || `Revise ${record.roadmapTopicLabel || "the linked roadmap topic"} for the core pattern.`,
    ],
    roadmapSlug: record.roadmapSlug === "python" ? "python" : "dsa",
    roadmapStageId: record.roadmapStageId || "dsa-s1",
    roadmapTopicLabel: record.roadmapTopicLabel || "Problem Solving",
    functionNames,
    starterCode,
    testCases,
  }
}

export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n")
  const blocks: MarkdownBlock[] = []
  let idx = 0

  while (idx < lines.length) {
    const line = lines[idx] ?? ""
    const trimmed = line.trim()

    if (!trimmed) {
      idx += 1
      continue
    }

    if (trimmed.startsWith("```")) {
      const language = trimmed.slice(3).trim() || "text"
      const codeLines: string[] = []
      idx += 1
      while (idx < lines.length && !(lines[idx] ?? "").trim().startsWith("```")) {
        codeLines.push(lines[idx] ?? "")
        idx += 1
      }
      idx += 1
      blocks.push({ type: "code", language, code: codeLines.join("\n") })
      continue
    }

    if (trimmed === "---" || trimmed === "***") {
      blocks.push({ type: "divider" })
      idx += 1
      continue
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/)
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3
      blocks.push({ type: "heading", level, text: headingMatch[2].trim() })
      idx += 1
      continue
    }

    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = []
      while (idx < lines.length && (lines[idx] ?? "").trim().startsWith(">")) {
        quoteLines.push((lines[idx] ?? "").trim().replace(/^>\s?/, ""))
        idx += 1
      }
      blocks.push({ type: "blockquote", text: quoteLines.join(" ") })
      continue
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = []
      while (idx < lines.length && /^[-*]\s+/.test((lines[idx] ?? "").trim())) {
        items.push((lines[idx] ?? "").trim().replace(/^[-*]\s+/, ""))
        idx += 1
      }
      blocks.push({ type: "list", ordered: false, items })
      continue
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = []
      while (idx < lines.length && /^\d+\.\s+/.test((lines[idx] ?? "").trim())) {
        items.push((lines[idx] ?? "").trim().replace(/^\d+\.\s+/, ""))
        idx += 1
      }
      blocks.push({ type: "list", ordered: true, items })
      continue
    }

    const paraLines: string[] = []
    while (idx < lines.length) {
      const curr = (lines[idx] ?? "").trim()
      if (
        !curr ||
        curr.startsWith("```") ||
        curr.startsWith("#") ||
        curr.startsWith(">") ||
        curr === "---" ||
        /^[-*]\s+/.test(curr) ||
        /^\d+\.\s+/.test(curr)
      ) {
        break
      }
      paraLines.push(curr)
      idx += 1
    }
    if (paraLines.length > 0) {
      blocks.push({ type: "paragraph", text: paraLines.join(" ") })
    }
  }

  return blocks
}

export const DEMO_LESSONS: LessonRecord[] = [
  {
    id: "demo-lesson-py-hash",
    programSlug: "python",
    stageId: "py-s3",
    orderIndex: 1,
    title: "Hash Maps for O(1) Complement Lookups",
    summary: "Eliminate nested O(N^2) pair loops in placement OAs using Python dictionaries.",
    markdownBody: `## Why Nested Loops Fail 10^5 Constraints

When an online assessment sets \`nums.length <= 10^5\`, an \`O(N^2)\` nested loop performs roughly \`5 x 10^9\` operations and hits **Time Limit Exceeded (TLE)**.

### Mental Model
Store each visited value in a dictionary \`seen[val] = index\` **after** checking whether \`target - val\` already exists.

> Checking before inserting guarantees you never pair an element with itself.

\`\`\`python
def count_pairs_divisible_or_target(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
    return []
\`\`\`

### Campus Drill Requirement
Implement \`two_sum(nums, target)\` in the lab editor on the right and pass all 3 hidden/visible test cases to mark this lesson complete.`,
    starterLanguage: "python",
    functionName: "two_sum",
    starterCode: `def two_sum(nums, target):\n    # Write your solution here\n    return []\n`,
    testCasesJson: JSON.stringify([
      { id: "dl-1", label: "Standard pair", args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { id: "dl-2", label: "Duplicate values [3,3]", args: [[3, 3], 6], expected: [0, 1] },
      { id: "dl-3", label: "Negatives [-4, 1, 9, 4]", args: [[-4, 1, 9, 4], 0], expected: [0, 3], hidden: true },
    ]),
    published: true,
    createdBy: "demo-mentor",
  },
  {
    id: "demo-lesson-dsa-window",
    programSlug: "dsa",
    stageId: "dsa-s2",
    orderIndex: 1,
    title: "Prefix Sum + HashMap on Negative Arrays",
    summary: "Why sliding window breaks on negative integers and how prefix frequencies solve subarray sums.",
    markdownBody: `## Shrinking Window vs Prefix Frequency

Standard two-pointer shrinking assumes adding an element **increases** the sum and removing an element **decreases** it. With negative values, that monotonic invariant breaks.

### Formula
If \`prefix[r] - prefix[l - 1] == k\`, then at step \`r\` we simply count how many times \`prefix[r] - k\` appeared earlier.

- Seed the map with \`{0: 1}\` for subarrays starting at index \`0\`
- Always add \`freq[curr - k]\` **before** updating \`freq[curr] += 1\`
- Time Complexity: \`O(N)\`, Space Complexity: \`O(N)\``,
    starterLanguage: "python",
    functionName: "subarray_sum",
    starterCode: `def subarray_sum(nums, k):\n    # Write your solution here\n    return 0\n`,
    testCasesJson: JSON.stringify([
      { id: "dw-1", label: "All ones", args: [[1, 1, 1], 2], expected: 2 },
      { id: "dw-2", label: "Negatives + zero", args: [[1, -1, 0], 0], expected: 3 },
      { id: "dw-3", label: "Single match", args: [[3, 4, 7, 2, -3, 1, 4, 2], 7], expected: 4, hidden: true },
    ]),
    published: true,
    createdBy: "demo-mentor",
  },
  {
    id: "demo-lesson-web-async",
    programSlug: "web-development",
    stageId: "web-s2",
    orderIndex: 1,
    title: "Debounce & Rate-Limit Utilities in Pure JavaScript",
    summary: "Write deterministic state reducers and array batching helpers used in full-stack UI coding rounds.",
    markdownBody: `## Frontend Machine-Coding Fundamentals

Campus full-stack interviews frequently test clean pure-JS data transformations without frameworks.

### Key Patterns
- Avoid mutating caller arrays in place unless explicitly specified
- Handle empty inputs cleanly (\`[] -> []\`)
- Keep helper functions small and deterministic for unit tests

Implement \`chunkArray(items, size)\` in the JavaScript lab to group paginated API results safely.`,
    starterLanguage: "javascript",
    functionName: "chunkArray",
    starterCode: `function chunkArray(items, size) {\n  // Write your solution here\n  return [];\n}\n`,
    testCasesJson: JSON.stringify([
      { id: "dweb-1", label: "Even split", args: [[1, 2, 3, 4], 2], expected: [[1, 2], [3, 4]] },
      { id: "dweb-2", label: "Remainder tail", args: [[1, 2, 3, 4, 5], 2], expected: [[1, 2], [3, 4], [5]] },
    ]),
    published: true,
    createdBy: "demo-mentor",
  },
]

export const DEMO_LEETCODE_ASSIGNMENTS: LeetCodeAssignmentRecord[] = [
  {
    id: "demo-lc-two-sum",
    cohortId: "demo-cohort",
    programSlug: "dsa",
    title: "Two Sum",
    slug: "two-sum",
    difficulty: "Easy",
    dueDate: "Week 1",
    notes: "Use an O(N) hash map. Avoid nested loops.",
    starterLanguage: "python",
    functionName: "two_sum",
    starterCode: `def two_sum(nums, target):\n    # Write your solution here\n    return []\n`,
    testCasesJson: JSON.stringify([
      { id: "dlc-1", label: "Basic", args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { id: "dlc-2", label: "Duplicates", args: [[3, 3], 6], expected: [0, 1] },
    ]),
    createdBy: "demo-mentor",
  },
  {
    id: "demo-lc-max-subarray",
    cohortId: "demo-cohort",
    programSlug: "dsa",
    title: "Maximum Subarray",
    slug: "maximum-subarray",
    difficulty: "Medium",
    dueDate: "Week 2",
    notes: "Kadane's algorithm handling all-negative arrays cleanly.",
    starterLanguage: "python",
    functionName: "max_subarray",
    starterCode: `def max_subarray(nums):\n    # Write your solution here\n    return 0\n`,
    testCasesJson: JSON.stringify([
      { id: "dlc-3", label: "Mixed", args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { id: "dlc-4", label: "All negative", args: [[-5, -2, -9]], expected: -2 },
    ]),
    createdBy: "demo-mentor",
  },
]

export const DEMO_BATCH_SESSIONS: BatchSessionRecord[] = [
  {
    id: "demo-session-1",
    collegeId: "demo-college",
    cohortId: "demo-cohort",
    title: "Sliding Window & Prefix Sum Live Lab",
    sessionDate: "2026-11-30",
    checkInCode: "SMK401",
    active: true,
    createdBy: "demo-mentor",
  },
  {
    id: "demo-session-2",
    collegeId: "demo-college",
    cohortId: "demo-cohort",
    title: "Product OA Mock Debrief & Edge Cases",
    sessionDate: "2026-11-28",
    checkInCode: "SMK398",
    active: false,
    createdBy: "demo-mentor",
  },
]

export const DEMO_TOPIC_DOUBTS: TopicDoubtRecord[] = [
  {
    id: "demo-doubt-1",
    userId: "demo-student",
    studentName: "Demo Campus Student",
    programSlug: "dsa",
    contextId: "demo-lesson-dsa-window",
    contextLabel: "Prefix Sum + HashMap",
    question: "Why do we initialize freq = {0: 1} before iterating the array?",
    status: "answered",
    mentorReply:
      "Initializing {0: 1} handles subarrays that start right at index 0. When cumulative sum equals k, curr - k is 0, so we count that whole prefix once.",
    repliedBy: "SMK Faculty Mentor",
    createdAt: "2026-11-29",
    repliedAt: "2026-11-29",
  },
]

export const DEMO_CERTIFICATES: CertificateRecord[] = [
  {
    id: "SMK-CERT-DEMO-2026",
    userId: "demo-student",
    studentName: "Demo Campus Student",
    studentHandle: "arjun-cse26",
    programSlug: "dsa",
    programTitle: "DSA & Competitive Interview Readiness",
    cohortName: "Demo CSE 2026 Batch",
    issuedBy: "SMK Academic Board",
    issuedAt: "2026-11-30",
  },
]

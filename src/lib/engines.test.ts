import test from "node:test"
import assert from "node:assert/strict"
import { programs } from "../data/roadmaps"
import { runSandboxedCode } from "./codeRunner"
import { computeDiagnosticResult, DIAGNOSTIC_DEBUG_CHALLENGE } from "./diagnosticEngine"
import { CURATED_CHALLENGES, getMicroChallengeForTopic } from "./microChallenges"
import {
  detectDocumentKind,
  extractLeetCodeSlug,
  formatRelativeSyncTime,
  getDocumentEmbedInfo,
  getLessonCohortId,
  getRoadmapStages,
  getVideoEmbedInfo,
  isAssignmentMatchingCohort,
  isLessonVisibleToCohort,
  matchLeetCodeAssignments,
  oaRecordToProblem,
  parseMarkdownBlocks,
  sanitizeResourceUrl,
} from "./lmsContent"
import {
  deriveRotatingCode,
  hashDeviceToken,
  verifyRotatingCode,
} from "../../api/_lib/attendanceToken"
import {
  buildHeatmapWeeks,
  computeCodingActivity,
  computeStreaksFromActivity,
  toIsoDayKey,
} from "./codingActivity"
import { OA_PROBLEMS } from "./oaEngine"
import {
  buildCohortAnalyticsFromTelemetry,
  buildSyllabusBrief,
  computeTierPercentages,
  generateCohortCsv,
  SAMPLE_COHORT_DATA,
} from "./tpoAnalytics"

test("codeRunner executes Python optimal Two Sum and passes all test cases", async () => {
  const res = await runSandboxedCode({
    language: "python",
    functionName: "two_sum",
    code: `def two_sum(nums, target):
  seen = {}
  for i, num in enumerate(nums):
    need = target - num
    if need in seen:
      return [seen[need], i]
    seen[num] = i
  return []`,
    testCases: DIAGNOSTIC_DEBUG_CHALLENGE.testCases,
  })
  assert.equal(res.compileError, undefined)
  assert.equal(res.allPassed, true)
  assert.equal(res.passedCount, 3)
})

test("codeRunner detects the intentional self-pairing bug in diagnostic Python starter", async () => {
  const res = await runSandboxedCode({
    language: "python",
    functionName: DIAGNOSTIC_DEBUG_CHALLENGE.functionNamePython,
    code: DIAGNOSTIC_DEBUG_CHALLENGE.buggyPython,
    testCases: DIAGNOSTIC_DEBUG_CHALLENGE.testCases,
  })
  assert.equal(res.compileError, undefined)
  assert.equal(res.allPassed, false)
})

const REFERENCE_SOLUTIONS: Record<string, Record<"python" | "javascript" | "cpp" | "java", string>> = {
  "oa-two-sum": {
    python: `def two_sum(nums, target):
  seen = {}
  for i, num in enumerate(nums):
    need = target - num
    if need in seen:
      return [seen[need], i]
    seen[num] = i
  return []`,
    cpp: `vector<int> twoSum(vector<int>& nums, int target) {
  unordered_map<int, int> seen;
  for (int i = 0; i < nums.size(); i++) {
    int need = target - nums[i];
    if (seen.count(need)) {
      return {seen[need], i};
    }
    seen[nums[i]] = i;
  }
  return {};
}`,
    java: `public int[] twoSum(int[] nums, int target) {
  Map<Integer, Integer> seen = new HashMap<>();
  for (int i = 0; i < nums.length; i++) {
    int need = target - nums[i];
    if (seen.containsKey(need)) {
      return new int[]{seen.get(need), i};
    }
    seen.put(nums[i], i);
  }
  return new int[]{};
}`,
    javascript: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) {
      return [seen.get(need), i];
    }
    seen.set(nums[i], i);
  }
  return [];
}`,
  },
  "oa-max-subarray": {
    python: `def max_subarray(nums):
  best = nums[0]
  curr = nums[0]
  for i in range(1, len(nums)):
    curr = max(nums[i], curr + nums[i])
    best = max(best, curr)
  return best`,
    cpp: `int maxSubArray(vector<int>& nums) {
  int best = nums[0];
  int curr = nums[0];
  for (int i = 1; i < nums.size(); i++) {
    curr = max(nums[i], curr + nums[i]);
    best = max(best, curr);
  }
  return best;
}`,
    java: `public int maxSubArray(int[] nums) {
  int best = nums[0];
  int curr = nums[0];
  for (int i = 1; i < nums.length; i++) {
    curr = Math.max(nums[i], curr + nums[i]);
    best = Math.max(best, curr);
  }
  return best;
}`,
    javascript: `function maxSubArray(nums) {
  let best = nums[0];
  let curr = nums[0];
  for (let i = 1; i < nums.length; i++) {
    curr = Math.max(nums[i], curr + nums[i]);
    best = Math.max(best, curr);
  }
  return best;
}`,
  },
  "oa-subarray-sum-k": {
    python: `def subarray_sum(nums, k):
  freq = {0: 1}
  prefix = 0
  count = 0
  for num in nums:
    prefix += num
    count += freq.get(prefix - k, 0)
    freq[prefix] = freq.get(prefix, 0) + 1
  return count`,
    cpp: `int subarraySum(vector<int>& nums, int k) {
  unordered_map<int, int> freq;
  freq[0] = 1;
  int prefix = 0;
  int count = 0;
  for (int i = 0; i < nums.size(); i++) {
    prefix += nums[i];
    if (freq.count(prefix - k)) {
      count += freq[prefix - k];
    }
    freq[prefix] = freq[prefix] + 1;
  }
  return count;
}`,
    java: `public int subarraySum(int[] nums, int k) {
  Map<Integer, Integer> freq = new HashMap<>();
  freq.put(0, 1);
  int prefix = 0;
  int count = 0;
  for (int i = 0; i < nums.length; i++) {
    prefix += nums[i];
    count += freq.getOrDefault(prefix - k, 0);
    freq.put(prefix, freq.getOrDefault(prefix, 0) + 1);
  }
  return count;
}`,
    javascript: `function subarraySum(nums, k) {
  const freq = new Map([[0, 1]]);
  let prefix = 0;
  let count = 0;
  for (const num of nums) {
    prefix += num;
    count += freq.get(prefix - k) || 0;
    freq.set(prefix, (freq.get(prefix) || 0) + 1);
  }
  return count;
}`,
  },
  "oa-longest-unique-substr": {
    python: `def longest_unique(s):
  last = {}
  left = 0
  best = 0
  for right, ch in enumerate(s):
    if ch in last and last[ch] >= left:
      left = last[ch] + 1
    last[ch] = right
    best = max(best, right - left + 1)
  return best`,
    cpp: `int longestUnique(string s) {
  unordered_map<char, int> lastSeen;
  int left = 0;
  int best = 0;
  for (int right = 0; right < s.size(); right++) {
    char ch = s[right];
    if (lastSeen.count(ch) && lastSeen[ch] >= left) {
      left = lastSeen[ch] + 1;
    }
    lastSeen[ch] = right;
    best = max(best, right - left + 1);
  }
  return best;
}`,
    java: `public int longestUnique(String s) {
  Map<Character, Integer> lastSeen = new HashMap<>();
  int left = 0;
  int best = 0;
  for (int right = 0; right < s.length(); right++) {
    char ch = s.charAt(right);
    if (lastSeen.containsKey(ch) && lastSeen.get(ch) >= left) {
      left = lastSeen.get(ch) + 1;
    }
    lastSeen.put(ch, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    javascript: `function longestUnique(s) {
  const last = new Map();
  let left = 0;
  let best = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if (last.has(ch) && last.get(ch) >= left) {
      left = last.get(ch) + 1;
    }
    last.set(ch, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
  },
}

test("OA starterCode contains boilerplate only and does not pass test suites", async () => {
  for (const problem of OA_PROBLEMS) {
    for (const lang of ["python", "javascript", "cpp", "java"] as const) {
      const res = await runSandboxedCode({
        language: lang,
        functionName: problem.functionNames[lang],
        code: problem.starterCode[lang],
        testCases: problem.testCases,
      })
      assert.equal(
        res.allPassed,
        false,
        `${problem.id} (${lang}) starterCode should be boilerplate, not a passing solution`,
      )
    }
  }
})

test("codeRunner executes core OA reference solutions across Python, JS, C++, and Java", async () => {
  for (const [problemId, solutions] of Object.entries(REFERENCE_SOLUTIONS)) {
    const problem = OA_PROBLEMS.find((p) => p.id === problemId)
    assert.ok(problem, `Missing OA problem ${problemId}`)
    for (const lang of ["python", "javascript", "cpp", "java"] as const) {
      const res = await runSandboxedCode({
        language: lang,
        functionName: problem.functionNames[lang],
        code: solutions[lang],
        testCases: problem.testCases,
      })
      assert.equal(
        res.compileError,
        undefined,
        `${problem.id} (${lang}) had compileError: ${res.compileError}`,
      )
      assert.equal(
        res.allPassed,
        true,
        `${problem.id} (${lang}) passed ${res.passedCount}/${res.totalCount}`,
      )
    }
  }
})

test("codingActivity computes streaks, difficulty breakdown, and 365-day heatmap grid", () => {
  assert.equal(toIsoDayKey(new Date("2026-12-29T08:00:00Z")), "2026-12-29")
  assert.equal(toIsoDayKey(null), null)

  const streaks = computeStreaksFromActivity(
    {
      "2026-12-20": 2,
      "2026-12-21": 1,
      "2026-12-22": 4,
      "2026-12-23": 1,
      "2026-12-28": 2,
      "2026-12-29": 3,
    },
    "2026-12-29",
  )
  assert.deepEqual(streaks, { activeDays: 6, currentStreak: 2, longestStreak: 4 })

  const activity = computeCodingActivity(
    [
      { problemId: "oa-two-sum", status: "failed", submittedAt: "2026-12-28T10:00:00Z" },
      { problemId: "oa-two-sum", status: "passed", submittedAt: "2026-12-29T10:00:00Z" },
      { problemId: "oa-two-sum", status: "passed", submittedAt: "2026-12-29T11:00:00Z" },
      { problemId: "oa-subarray-sum-k", status: "partial", submittedAt: "2026-12-29T12:00:00Z" },
    ],
    OA_PROBLEMS,
    "2026-12-29",
  )
  assert.equal(activity.totalSubmissions, 4)
  assert.equal(activity.solvedProblemIds.size, 1)
  assert.equal(activity.attemptedProblemIds.size, 2)
  assert.equal(activity.solvedByDifficulty.easy, 1)
  assert.equal(activity.dailyActivity["2026-12-29"], 3)
  assert.equal(activity.currentStreak, 2)

  const weeks = buildHeatmapWeeks(activity.dailyActivity, "2026-12-29")
  assert.ok(weeks.length >= 52 && weeks.length <= 54)
  assert.equal(weeks[0]?.cells.length, 7)
  const todayCell = weeks.flatMap((w) => w.cells).find((c) => c.date === "2026-12-29")
  assert.ok(todayCell && todayCell.count === 3 && todayCell.level === 2)
})

test("diagnosticEngine computes accurate 4-axis readiness bands and roadmap deep links", () => {
  const high = computeDiagnosticResult({
    btechYear: "3rd Year",
    targetTier: "Product Startup / Engineering",
    answers: {
      "diag-q1-complexity": "c",
      "diag-q2-trace": "a",
      "diag-q4-stack-web": "b",
      "diag-q5-stack-arch": "d",
    },
    debugPassed: true,
    elapsedSeconds: 95,
  })
  assert.equal(high.readinessBand, "Product-Ready")
  assert.ok(high.overallScore >= 85)
  assert.equal(high.studyPlan.length, 3)
  assert.ok(high.studyPlan[0].href.startsWith("/programs/"))

  const low = computeDiagnosticResult({
    btechYear: "2nd Year",
    targetTier: "Service / Mass Recruiter",
    answers: {
      "diag-q1-complexity": "b",
      "diag-q2-trace": "b",
      "diag-q4-stack-web": "a",
      "diag-q5-stack-arch": "a",
    },
    debugPassed: false,
    elapsedSeconds: 300,
  })
  assert.equal(low.readinessBand, "Foundation")
  assert.equal(low.recommendedSlug, "python")
})

test("tpoAnalytics computes tier percentages, escapes CSV, and builds syllabus brief from roadmaps", () => {
  const pct = computeTierPercentages(SAMPLE_COHORT_DATA.tierDistribution)
  assert.equal(pct.foundationPct + pct.assessmentReadyPct + pct.productReadyPct, 100)

  const csv = generateCohortCsv(SAMPLE_COHORT_DATA.students)
  const lines = csv.split("\n")
  assert.equal(lines.length, SAMPLE_COHORT_DATA.students.length + 1)
  assert.ok(lines[0].includes("Readiness Tier"))
  assert.ok(lines[1].includes("Arjun Reddy"))

  // Security regression: CSV formula injection payloads must be neutralized with leading apostrophe
  const poisonedCsv = generateCohortCsv([
    {
      ...SAMPLE_COHORT_DATA.students[0],
      rollNo: "=CMD|' /C calc'!A0",
      name: "+SUM(1,2)",
      handle: "@evil",
    },
  ])
  const dataRow = poisonedCsv.split("\n")[1]
  assert.ok(dataRow.startsWith("'=CMD"), `Expected neutralized =CMD cell, got: ${dataRow}`)
  assert.ok(dataRow.includes("'+SUM(1,2)"))
  assert.ok(dataRow.includes("'@evil"))

  // Accuracy regression: blank rollNo stays '—' and OTHER branch is not mislabeled CSE
  const otherSummary = buildCohortAnalyticsFromTelemetry(
    [
      {
        id: "u-other",
        userId: "u-other",
        collegeId: "col-1",
        cohortId: "coh-1",
        displayName: "Meera",
        handle: "meera-other",
        branch: "OTHER",
        btechYear: "2nd Year",
        diagnosticScore: 52,
        verifiedTopicsCount: 2,
        oaPassedCount: 0,
        oaBestRatio: 0,
        capstoneStatus: "None",
      },
    ],
    "Test College",
  )
  assert.equal(otherSummary.students[0].rollNo, "—")
  assert.equal(otherSummary.students[0].branch, "OTHER")

  const brief = buildSyllabusBrief({
    collegeName: "JNTU Hyderabad",
    batchKey: "third-year",
    batchSize: 180,
    deliveryMode: "Offline Campus Lab",
  })
  assert.equal(brief.collegeName, "JNTU Hyderabad")
  assert.equal(brief.batchSize, 180)
  assert.ok(brief.modules.length >= 4)
})

test("microChallenges covers 100% of roadmap topics with varied answer keys", () => {
  const counts: Record<string, number> = { a: 0, b: 0, c: 0 }
  let totalTopics = 0
  for (const program of programs) {
    for (const stage of program.stages) {
      for (const topic of stage.topics) {
        totalTopics += 1
        assert.ok(
          CURATED_CHALLENGES[topic.id],
          `Missing curated micro-challenge for topic ${topic.id} (${topic.title})`,
        )
        const challenge = getMicroChallengeForTopic(topic)
        assert.equal(challenge.options.length, 3)
        counts[challenge.correctId] = (counts[challenge.correctId] ?? 0) + 1
      }
    }
  }
  assert.equal(totalTopics, 85)
  assert.ok(counts.a >= 20 && counts.b >= 20 && counts.c >= 20)
})

test("tpoAnalytics aggregates live Firestore cohort telemetry into accurate readiness tiers", () => {
  const summary = buildCohortAnalyticsFromTelemetry(
    [
      {
        id: "u1",
        userId: "u1",
        collegeId: "col-1",
        cohortId: "coh-1",
        displayName: "Aarav Sharma",
        handle: "aarav-cse",
        btechYear: "3rd Year",
        diagnosticScore: 86,
        verifiedTopicsCount: 12,
        oaPassedCount: 3,
        oaBestRatio: 100,
        capstoneStatus: "Verified",
      },
      {
        id: "u2",
        userId: "u2",
        collegeId: "col-1",
        cohortId: "coh-1",
        displayName: "Priya Nair",
        handle: "priya-it",
        btechYear: "3rd Year",
        diagnosticScore: 64,
        verifiedTopicsCount: 5,
        oaPassedCount: 1,
        oaBestRatio: 70,
        capstoneStatus: "Pending Review",
      },
      {
        id: "u3",
        userId: "u3",
        collegeId: "col-1",
        cohortId: "coh-1",
        displayName: "Kiran Rao",
        handle: "kiran-ece",
        btechYear: "2nd Year",
        diagnosticScore: 35,
        verifiedTopicsCount: 1,
        oaPassedCount: 0,
        oaBestRatio: 25,
        capstoneStatus: "None",
      },
    ],
    "CBIT Hyderabad",
  )

  assert.equal(summary.isSampleData, false)
  assert.equal(summary.totalStudents, 3)
  assert.deepEqual(summary.tierDistribution, {
    foundation: 1,
    assessmentReady: 1,
    productReady: 1,
  })
  assert.equal(summary.avgOaPassRate, 65)
  assert.equal(summary.students[0].tier, "Product-Tier")
  assert.equal(summary.students[2].tier, "Foundation / At-Risk")
})

test("lmsContent normalizes LeetCode slugs, matches recent ACs, parses Markdown safely, and converts dynamic OA problems", () => {
  assert.equal(extractLeetCodeSlug("https://leetcode.com/problems/two-sum/description/?envType=study-plan"), "two-sum")
  assert.equal(extractLeetCodeSlug("  Maximum-Subarray "), "maximum-subarray")

  const matched = matchLeetCodeAssignments(
    [
      { titleSlug: "two-sum" },
      { titleSlug: "valid-parentheses" },
    ],
    ["https://leetcode.com/problems/two-sum/", "maximum-subarray", "valid-parentheses"],
  )
  assert.deepEqual(matched, ["two-sum", "valid-parentheses"])

  const blocks = parseMarkdownBlocks("# Title\n\nIntro with `code`.\n\n- A\n- B\n\n```python\nprint(1)\n```")
  assert.equal(blocks[0]?.type, "heading")
  assert.equal(blocks[1]?.type, "paragraph")
  assert.equal(blocks[2]?.type, "list")
  assert.equal(blocks[3]?.type, "code")

  const oaProblem = oaRecordToProblem({
    id: "prob-live-1",
    title: "Live Array Check",
    tier: "Product Engineering",
    difficulty: "Medium",
    statement: "Return sorted indices matching target.",
    constraints: ["1 <= n <= 10^5"],
    optimalTime: "O(N)",
    optimalSpace: "O(N)",
    complexityNotes: "HashMap pass.",
    roadmapSlug: "dsa",
    roadmapStageId: "dsa-s2",
    roadmapTopicLabel: "Hashing",
    functionNamesJson: JSON.stringify({ python: "solve", javascript: "solve", cpp: "solve", java: "solve" }),
    starterCodeJson: JSON.stringify({ python: "def solve(x):\n    return x\n", javascript: "function solve(x){return x;}", cpp: "", java: "" }),
    testCasesJson: JSON.stringify([{ id: "t1", label: "Visible", args: [[1, 2]], expected: [1, 2] }]),
    published: true,
    createdBy: "mentor-1",
  })
  assert.equal(oaProblem.id, "prob-live-1")
  assert.equal(oaProblem.testCases.length, 1)
  assert.equal(oaProblem.functionNames.python, "solve")
})

test("lmsContent parses PDF/PPT/Slides documents and Meet/YouTube/Loom/Vimeo/MP4 videos safely", () => {
  assert.equal(sanitizeResourceUrl("javascript:alert(1)"), null)
  assert.equal(sanitizeResourceUrl("data:text/html,<script>"), null)
  assert.equal(detectDocumentKind("https://docs.google.com/presentation/d/abc123/edit"), "slides")
  assert.equal(detectDocumentKind("https://example.com/deck.pptx"), "ppt")
  assert.equal(detectDocumentKind("https://example.com/notes.pdf"), "pdf")

  const yt = getVideoEmbedInfo("https://youtu.be/dQw4w9WgXcQ")
  assert.equal(yt?.provider, "youtube")
  assert.equal(yt?.embedUrl, "https://www.youtube.com/embed/dQw4w9WgXcQ")
  assert.equal(yt?.renderMode, "iframe")

  const ytWatch = getVideoEmbedInfo("https://www.youtube.com/watch?v=abcDEF123&t=42s")
  assert.equal(ytWatch?.embedUrl, "https://www.youtube.com/embed/abcDEF123")

  const driveVid = getVideoEmbedInfo("https://drive.google.com/file/d/1XyZ999/view?usp=sharing")
  assert.equal(driveVid?.provider, "drive")
  assert.equal(driveVid?.embedUrl, "https://drive.google.com/file/d/1XyZ999/preview")

  const loom = getVideoEmbedInfo("https://www.loom.com/share/a1b2c3d4")
  assert.equal(loom?.embedUrl, "https://www.loom.com/embed/a1b2c3d4")

  const vimeo = getVideoEmbedInfo("https://vimeo.com/123456789")
  assert.equal(vimeo?.embedUrl, "https://player.vimeo.com/video/123456789")

  const mp4 = getVideoEmbedInfo("https://cdn.example.com/class-1.mp4")
  assert.equal(mp4?.renderMode, "video")

  const meet = getVideoEmbedInfo("https://meet.google.com/abc-defg-hij")
  assert.equal(meet?.label, "Google Meet")
  assert.equal(meet?.renderMode, "link")

  const slides = getDocumentEmbedInfo("https://docs.google.com/presentation/d/slideId1/edit")
  assert.equal(slides?.provider, "slides")
  assert.equal(
    slides?.embedUrl,
    "https://docs.google.com/presentation/d/slideId1/embed?start=false&loop=false",
  )

  const ppt = getDocumentEmbedInfo("https://cdn.example.com/trees.pptx", "ppt")
  assert.equal(ppt?.provider, "office")
  assert.equal(ppt?.renderMode, "iframe")
  assert.ok(ppt?.embedUrl?.startsWith("https://view.officeapps.live.com/op/embed.aspx?src="))

  const pdf = getDocumentEmbedInfo("https://cdn.example.com/notes.pdf", "pdf")
  assert.equal(pdf?.provider, "direct-pdf")
  assert.equal(pdf?.embedUrl, "https://cdn.example.com/notes.pdf")

  assert.equal(getDocumentEmbedInfo("javascript:alert(1)", "pdf"), null)
})

test("attendanceToken rotates 6-char codes every 20s with 1-step grace and scopes device locks per session", () => {
  const secret = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
  const baseMs = 1_700_000_000_000
  const step = Math.floor(baseMs / 20_000)
  const code = deriveRotatingCode(secret, step)

  assert.equal(code.length, 6)
  assert.ok(/^[A-HJ-NP-Z2-9]{6}$/.test(code), "code alphabet should avoid ambiguous 0/O/1/I chars")
  assert.equal(verifyRotatingCode(secret, code, baseMs), true)
  assert.equal(verifyRotatingCode(secret, code.toLowerCase(), baseMs + 20_000), true) // previous step grace
  assert.equal(verifyRotatingCode(secret, code, baseMs + 40_000), false) // expired after 2 steps
  assert.equal(verifyRotatingCode(secret, "AAAAAA", baseMs), false)

  const lockA1 = hashDeviceToken("sess-1", "device-abc")
  const lockA2 = hashDeviceToken("sess-1", "device-abc")
  const lockB = hashDeviceToken("sess-2", "device-abc")
  assert.equal(lockA1, lockA2)
  assert.notEqual(lockA1, lockB)
})

test("lmsContent lesson cohort visibility and roadmap stage dropdown helpers work cleanly", () => {
  assert.equal(getLessonCohortId({}), "all-cohorts")
  assert.equal(getLessonCohortId({ cohortId: "" }), "all-cohorts")
  assert.equal(getLessonCohortId({ cohortId: "coh-1" }), "coh-1")

  assert.equal(isLessonVisibleToCohort({}, "coh-1"), true)
  assert.equal(isLessonVisibleToCohort({ cohortId: "all-cohorts" }, "coh-2"), true)
  assert.equal(isLessonVisibleToCohort({ cohortId: "coh-1" }, "coh-1"), true)
  assert.equal(isLessonVisibleToCohort({ cohortId: "coh-1" }, "coh-2"), false)
  assert.equal(isLessonVisibleToCohort({ cohortId: "coh-1" }, ""), false)

  const dsaStages = getRoadmapStages("dsa")
  assert.ok(dsaStages.length >= 5)
  assert.equal(dsaStages[0]?.id, "dsa-s1")
  assert.equal(getRoadmapStages("python")[0]?.id, "py-s1")
  assert.equal(getRoadmapStages("web-development")[0]?.id, "web-s1")
  assert.equal(getRoadmapStages("machine-learning")[0]?.id, "ml-s1")
})

test("lmsContent LeetCode cohort matching and relative sync time formatting work accurately", () => {
  assert.equal(isAssignmentMatchingCohort("", "coh-1"), true)
  assert.equal(isAssignmentMatchingCohort("all-cohorts", "coh-1"), true)
  assert.equal(isAssignmentMatchingCohort("all-cohorts", ""), true)
  assert.equal(isAssignmentMatchingCohort("coh-1", "coh-1"), true)
  assert.equal(isAssignmentMatchingCohort("coh-1", "coh-2"), false)

  const now = 1_700_000_000_000
  assert.equal(formatRelativeSyncTime(undefined, now), "Never synced")
  assert.equal(formatRelativeSyncTime(new Date(now - 10_000).toISOString(), now), "Just now")
  assert.equal(formatRelativeSyncTime(new Date(now - 4 * 60_000).toISOString(), now), "4m ago")
  assert.equal(formatRelativeSyncTime(new Date(now - 2 * 3600_000).toISOString(), now), "2h ago")
  assert.equal(formatRelativeSyncTime(new Date(now - 3 * 86400_000).toISOString(), now), "3d ago")
})

test("tpoAnalytics live signals aggregate real rollNo, branch, attendance, LeetCode counts, bottlenecks, and OA trend", () => {
  const summary = buildCohortAnalyticsFromTelemetry(
    [
      {
        id: "s1",
        userId: "s1",
        collegeId: "col-9",
        cohortId: "coh-9",
        displayName: "Sneha K",
        handle: "sneha-k26",
        rollNo: "22R01A0501",
        branch: "IT",
        btechYear: "3rd Year",
        diagnosticScore: 90,
        verifiedTopicsCount: 4,
        oaPassedCount: 2,
        oaBestRatio: 100,
        attendancePct: 95,
        leetcodeSolvedCount: 44,
        capstoneStatus: "Verified",
      },
    ],
    "VNR VJIET",
    {
      topicMastery: [{ userId: "s1", programSlug: "python", topicId: "py-s1-t1", topicTitle: "Variables & Types" }],
      oaSubmissions: [
        { passedCount: 1, totalCount: 2 },
        { passedCount: 2, totalCount: 2 },
      ],
    },
  )

  assert.equal(summary.students[0]?.rollNo, "22R01A0501")
  assert.equal(summary.students[0]?.branch, "IT")
  assert.equal(summary.students[0]?.attendancePct, 95)
  assert.equal(summary.students[0]?.leetcodeSolved, 44)
  assert.equal(summary.avgAttendancePct, 95)
  assert.ok(summary.bottlenecks.length > 0)
  assert.equal(summary.oaTrend[0]?.passRatePct, 50)
  assert.equal(summary.oaTrend[1]?.passRatePct, 100)
})

import {
  getDefaultRouteForRole,
  getRoleLabel,
  getWorkspaceLabelForPath,
} from "../types/lms"

test("role routing helpers isolate all four dashboards strictly", () => {
  assert.equal(getDefaultRouteForRole("student"), "/portal")
  assert.equal(getDefaultRouteForRole("tpo"), "/tpo")
  assert.equal(getDefaultRouteForRole("mentor"), "/mentor")
  assert.equal(getDefaultRouteForRole("admin"), "/admin")
  assert.equal(getDefaultRouteForRole(undefined), "/portal")

  assert.equal(getRoleLabel("admin"), "Platform Admin")
  assert.equal(getRoleLabel("mentor"), "Faculty Mentor")
  assert.equal(getRoleLabel("tpo"), "College TPO")
  assert.equal(getRoleLabel("student"), "Student")

  assert.equal(getWorkspaceLabelForPath("/admin/users"), "Admin Console")
  assert.equal(getWorkspaceLabelForPath("/mentor/capstones"), "Mentor Studio")
  assert.equal(getWorkspaceLabelForPath("/tpo/reports"), "TPO Command Center")
  assert.equal(getWorkspaceLabelForPath("/demo/tpo"), "Interactive Demo")
  assert.equal(getWorkspaceLabelForPath("/portal/assessments"), "Student Portal")
})
